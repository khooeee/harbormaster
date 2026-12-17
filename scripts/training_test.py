"""Exercise the Python workers without a GPU, an SSH account or model downloads."""
import base64
import contextlib
import io
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src/main/training/worker"))
import remote
import train


class AdapterTest(unittest.TestCase):
    def setUp(self):
        self.addCleanup(os.chdir, Path.cwd())

    def test_mlx_loader_sees_only_the_last_trained_layers(self):
        with tempfile.TemporaryDirectory() as folder:
            os.chdir(folder)
            Path("adapters").mkdir()
            config = {
                "num_layers": 36,
                "lora_parameters": {
                    "rank": 8, "scale": 20.0, "dropout": 0.0,
                    "keys": [f"model.layers.{index}.mlp.up_proj" for index in range(20, 36)],
                },
            }
            Path("adapters/adapter_config.json").write_text(json.dumps(config))
            train.publish_mlx_adapter()
            saved = json.loads(Path("adapters/adapter_config.json").read_text())
            self.assertEqual(saved, {
                "fine_tune_type": "lora",
                "num_layers": 16,
                "lora_parameters": {"rank": 8, "scale": 20.0, "dropout": 0.0},
            })

    def test_a_gap_in_the_trained_layers_is_refused(self):
        with tempfile.TemporaryDirectory() as folder:
            os.chdir(folder)
            Path("adapters").mkdir()
            Path("adapters/adapter_config.json").write_text(json.dumps({
                "num_layers": 4,
                "lora_parameters": {"keys": ["model.layers.1.mlp.up_proj", "model.layers.3.mlp.up_proj"]},
            }))
            with self.assertRaises(RuntimeError):
                train.publish_mlx_adapter()


class ReplyTest(unittest.TestCase):
    def test_only_final_response_is_supervised(self):
        class Tokenizer:
            def apply_chat_template(self, messages, **kwargs):
                return [1, 2, 3, 4] if kwargs.get("add_generation_prompt") else [1, 2, 3, 4, 5, 6]

        row = {"messages": ["instruction", "first reply", "output", "second reply"]}
        encoded = train.encode(row, Tokenizer(), 6)
        self.assertEqual(encoded["labels"], [-100] * 4 + [5, 6])
        with self.assertRaises(ValueError):
            train.encode(row, Tokenizer(), 5)


class RemoteTest(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.TemporaryDirectory()
        self.addCleanup(self.root.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        self.key = "a" * 32
        self.folder = Path(self.root.name) / self.key
        root = patch.object(remote, "ROOT", Path(self.root.name))
        root.start()
        self.addCleanup(root.stop)

    def command(self, action, offset=0):
        output = io.StringIO()
        with patch.object(sys, "argv", ["remote", action, self.key, str(offset)]), contextlib.redirect_stdout(output):
            remote.main()
        return output.getvalue()

    def test_binary_upload_separates_splits_and_refuses_replacement(self):
        header = dict(script="print(0)", train=3, valid=2, args=[])
        data = json.dumps(header).encode() + b"\n" + "口".encode() + b"{}"
        with patch.object(remote, "check"), patch("os.fork", return_value=123), patch.object(sys, "stdin") as source:
            source.buffer = io.BytesIO(data)
            self.command("start")
            self.assertEqual(Path("data/train.jsonl").read_text(), "口")
            self.assertEqual(Path("data/valid.jsonl").read_text(), "{}")
            source.buffer = io.BytesIO(data)
            with self.assertRaises(FileExistsError):
                self.command("start")

    def test_reconnect_by_byte_offset_stop_and_final_state(self):
        self.folder.mkdir()
        (self.folder / "train.log").write_bytes(b"old\nnew\n")
        with (self.folder / "lock").open("w") as lock:
            remote.fcntl.flock(lock, remote.fcntl.LOCK_EX)
            update = json.loads(self.command("status", 4))
            self.assertEqual(update["status"], "running")
            self.assertEqual(base64.b64decode(update["log"]), b"new\n")
            with self.assertRaises(RuntimeError):
                self.command("delete")
            self.command("stop")
            self.assertTrue((self.folder / "stop").exists())
            (self.folder / "result.json").write_text('"stopped"')
        self.assertEqual(json.loads(self.command("status", 8)), dict(status="stopped", log=""))
        self.command("delete")
        self.assertFalse(self.folder.exists())

    def test_missing_and_interrupted_jobs_do_not_stay_running(self):
        self.assertEqual(json.loads(self.command("status"))["status"], "error")
        self.folder.mkdir()
        self.assertEqual(json.loads(self.command("status"))["status"], "error")

    def test_only_an_opaque_job_id_can_select_a_directory(self):
        self.key = ".."
        with self.assertRaises(ValueError):
            self.command("delete")


if __name__ == "__main__":
    unittest.main()
