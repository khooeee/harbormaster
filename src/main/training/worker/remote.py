"""Small SSH entry point. Only the trainer needs uv, control commands use system Python."""
import base64
import fcntl
import json
import os
from pathlib import Path
import re
import select
import shutil
import signal
import subprocess
import sys
import traceback

ROOT = Path.home() / ".local/share/skipper/trainings"
LOG = Path("train.log")
RESULT = Path("result.json")
STOP = Path("stop")
os.umask(0o077)
os.environ["PATH"] += os.pathsep + str(Path.home() / ".local/bin")


def check():
    if not sys.platform.startswith("linux"):
        raise RuntimeError("The SSH machine must run Linux.")
    if not shutil.which("uv"):
        raise RuntimeError("Install uv on the SSH machine first.")
    if not shutil.which("nvidia-smi"):
        raise RuntimeError("The SSH machine needs an NVIDIA driver.")
    names = subprocess.check_output(["nvidia-smi", "--query-gpu=name", "--format=csv,noheader"],
                                    text=True, timeout=10).strip()
    if not names or "No devices" in names:
        raise RuntimeError("No NVIDIA GPU found.")
    return names


def terminate(process):
    if process.poll() is None:
        os.killpg(process.pid, signal.SIGTERM)
        try:
            process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            os.killpg(process.pid, signal.SIGKILL)
            process.wait()


def saved_adapter():
    folder = Path("adapters")
    return (folder / "adapter_model.safetensors").is_file() or (folder / "adapters.safetensors").is_file()


def supervise(args, script="train.py"):
    """The session leader owns the lock until the result is durable, even if SSH disconnects."""
    status = "error"
    try:
        with subprocess.Popen(["uv", "run", "--no-project", "--script", script, *args],
                              start_new_session=True) as process:
            while process.poll() is None:
                if STOP.exists():
                    terminate(process)
                    status = "stopped"
                    break
                try:
                    process.wait(timeout=1)
                except subprocess.TimeoutExpired:
                    pass
            if process.returncode == 0 and status != "stopped":
                if not saved_adapter():
                    raise RuntimeError("No adapter was saved.")
                status = "finished"
    except Exception:
        traceback.print_exc()
    temp = RESULT.with_suffix(".tmp")
    temp.write_text(json.dumps(status))
    temp.replace(RESULT)


def receive(name, size):
    with Path(name).open("xb") as target:
        while size > 0:
            chunk = sys.stdin.buffer.read(min(size, 1024 * 1024))
            if not chunk:
                raise EOFError("Upload interrupted")
            target.write(chunk)
            size -= len(chunk)


def launch_rlvr(folder, request):
    scripts = request.get("scripts")
    if not isinstance(scripts, dict) or any(not re.fullmatch(r"rlvr(_[a-z]+)?\.py", name) for name in scripts):
        raise ValueError("Unexpected worker script.")
    if not isinstance(request.get("score"), str):
        raise ValueError("Missing score helper.")
    if not shutil.which("docker"):
        raise RuntimeError("Install Docker on the SSH machine. RLVR runs each task in a container.")
    folder.mkdir(parents=True)
    os.chdir(folder)
    with open("lock", "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        for name, text in scripts.items():
            Path(name).write_text(text)
        Path("rlvr_score.py").write_text(request["score"])
        Path("rlvr.json").write_text(json.dumps(request["config"]))
        if request.get("dataset"):
            receive("dataset.tgz", int(request["dataset"]))
            Path("dataset").mkdir()
            subprocess.check_call(["tar", "-xzf", "dataset.tgz", "-C", "dataset"])
        if request.get("adapter"):
            Path("start-adapter").mkdir()
            receive("adapter.tgz", int(request["adapter"]))
            subprocess.check_call(["tar", "-xzf", "adapter.tgz", "-C", "start-adapter"])
        with LOG.open("ab") as output, open(os.devnull) as empty:
            if os.fork() == 0:
                os.setsid()
                os.dup2(empty.fileno(), 0)
                os.dup2(output.fileno(), 1)
                os.dup2(output.fileno(), 2)
                supervise([], "rlvr_cuda.py")
                os._exit(0)


def launch(folder):
    check()
    request = json.loads(sys.stdin.buffer.readline())
    if request.get("kind") == "rlvr":
        launch_rlvr(folder, request)
        return
    folder.mkdir(parents=True)
    os.chdir(folder)
    with open("lock", "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        Path("data").mkdir()
        Path("train.py").write_text(request["script"])
        receive("data/train.jsonl", request["train"])
        receive("data/valid.jsonl", request["valid"])
        with LOG.open("ab") as output, open(os.devnull) as empty:
            if os.fork() == 0:
                os.setsid()
                os.dup2(empty.fileno(), 0)
                os.dup2(output.fileno(), 1)
                os.dup2(output.fileno(), 2)
                supervise(request["args"])
                os._exit(0)


def state():
    try:
        with open("lock", "a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            return json.loads(RESULT.read_text()) if RESULT.exists() else "error"
    except BlockingIOError:
        return "running"


def serve():
    """Unlike training, a test server must release its GPU when the tunnel closes."""
    args = json.loads(sys.stdin.buffer.readline())
    server = subprocess.Popen(["uv", *args], stdin=subprocess.DEVNULL, start_new_session=True)

    def stop(_signum, _frame):
        terminate(server)
        raise SystemExit(0)

    signal.signal(signal.SIGHUP, stop)
    signal.signal(signal.SIGTERM, stop)
    try:
        while server.poll() is None:
            if select.select([sys.stdin.buffer], [], [], 1)[0] and not sys.stdin.buffer.read(1):
                break
    finally:
        terminate(server)
    return server.returncode or 0


def main():
    action, key = sys.argv[1:3]
    if action == "check":
        print(check())
        return
    if not re.fullmatch(r"[a-f0-9]{32}", key):
        raise ValueError("Invalid job key")
    folder = ROOT / key
    if action == "start":
        launch(folder)
        return
    if not folder.is_dir():
        if action == "status":
            print(json.dumps(dict(status="error", log="", error="Remote job directory missing.")))
            return
        if action == "delete":
            return
        raise ValueError("Remote job directory missing.")
    os.chdir(folder)
    if action == "status":
        status = state()
        offset = int(sys.argv[3])
        data = b""
        if LOG.exists():
            with LOG.open("rb") as log:
                log.seek(offset)
                data = log.read(512 * 1024)
                if log.read(1):
                    status = "running"  # More output to transfer before the final status.
        print(json.dumps(dict(status=status, log=base64.b64encode(data).decode("ascii"))))
    elif action == "stop":
        STOP.touch()
    elif action == "serve":
        sys.exit(serve())
    elif action in ("weights", "config"):
        name = "adapter_model.safetensors" if action == "weights" else "adapter_config.json"
        with (Path("adapters") / name).open("rb") as source:
            shutil.copyfileobj(source, sys.stdout.buffer)
    elif action == "delete":
        if state() == "running":
            raise RuntimeError("Training is still running.")
        os.chdir(ROOT)
        shutil.rmtree(folder)
    else:
        raise ValueError("Unknown SSH command")


if __name__ == "__main__":
    main()
