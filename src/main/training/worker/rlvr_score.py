"""Reward grouping and Harbor result reading. No model libraries, so tests can import it."""


def advantages(rewards, attempts):
    """Group-relative advantages, plus the mean reward and the share that scored 1."""
    rewards = [float(reward) for reward in rewards]
    if attempts < 2 or len(rewards) % attempts != 0:
        raise ValueError("Attempts must form complete groups of at least 2.")
    scaled = []
    means = []
    for start in range(0, len(rewards), attempts):
        group = rewards[start:start + attempts]
        mean = sum(group) / attempts
        variance = sum((value - mean) ** 2 for value in group) / (attempts - 1)
        std = variance ** 0.5
        means.append(mean)
        scaled.extend((value - mean) / (std + 1e-4) for value in group)
    passed = sum(reward >= 1 for reward in rewards) / len(rewards)
    return scaled, sum(means) / len(means), passed


def mask_from_spans(length, spans):
    """1 where the token being predicted is inside an assistant span. `spans` index the full sequence."""
    mask = [0.0] * (length - 1)
    for start, end in spans:
        for token in range(max(int(start), 1), int(end)):
            if token - 1 < len(mask):
                mask[token - 1] = 1.0
    return mask


def attempt_from(result):
    """Verifier reward and the exact conversation, or None when the verifier did not score it."""
    rewards = ((result or {}).get("verifier_result") or {}).get("rewards") or {}
    reward = next((float(value) for value in rewards.values() if isinstance(value, (int, float)) and not isinstance(value, bool)), None)
    if reward is None:
        return None
    raw = (((result.get("agent_result") or {}).get("metadata") or {}).get("all_messages"))
    messages = []
    if isinstance(raw, list):
        for message in raw:
            if not isinstance(message, dict) or not isinstance(message.get("role"), str) or not isinstance(message.get("content"), str):
                messages = None
                break
            messages.append({"role": message["role"], "content": message["content"]})
    else:
        messages = None
    return {"reward": reward, "messages": messages}
