from dataclasses import dataclass
import hashlib


@dataclass(frozen=True)
class BotReply:
    text: str
    typing_delay_ms: int
    next_cursor: int


SCRIPTS = {
    "wood-forest": [
        (("徒步", "旅行", "周末"), "我也常去徒步。你更喜欢沿途看风景，还是挑战一条新路线？"),
        (("咖啡", "休息"), "我喜欢能安静坐很久的咖啡店，你会点固定口味还是尝试新品？"),
        ((), "系统说我们属于彼此推动型，也许可以从最近想做的一件小事聊起。"),
    ],
    "default": [
        (("电影",), "最近有没有一部让你看完还想继续讨论的电影？"),
        (("旅行", "城市"), "如果临时多出一天假期，你会留在城市里还是去自然里？"),
        ((), "我有点好奇，你通常会因为什么瞬间觉得和一个人聊得来？"),
    ],
}


def scripted_reply(character_key: str, text: str, cursor: int) -> BotReply:
    script = SCRIPTS.get(character_key, SCRIPTS["default"])
    selected_index: int | None = None
    for index, (keywords, _) in enumerate(script):
        if keywords and any(keyword in text for keyword in keywords):
            selected_index = index
            break
    if selected_index is None:
        selected_index = cursor % len(script)
    reply_text = script[selected_index][1]
    digest = hashlib.sha256(f"{character_key}|{text}|{cursor}".encode()).digest()
    delay = 600 + int.from_bytes(digest[:2], "big") % 601
    return BotReply(
        text=reply_text,
        typing_delay_ms=delay,
        next_cursor=(selected_index + 1) % len(script),
    )

