"""OpenAI 兼容的 chat/completions 客户端（仅用标准库 urllib，不加依赖）。

对外只暴露 generate_json(task_type, facts)：
  - 读取 settings.openai_api_key/base_url/model；
  - key 为空 → raise RuntimeError("llm disabled")，让上层回退模板；
  - 任何网络错误 / 超时 / 解析失败一律向上抛，绝不吞异常。
"""

from __future__ import annotations

import json
import urllib.error
import urllib.request

from app.core.config import settings

TIMEOUT_SECONDS = 20

SYSTEM_PROMPT = (
    "你是命理内容助手，只输出 JSON，不要输出任何解释或额外文字。"
    "措辞一律使用“倾向/可能/适合探索”这类温和、非决定论的表达，"
    "严禁出现“克夫/克妻/命中注定/保证收益”等词汇。"
)


def _build_user_prompt(task_type: str, facts: dict) -> str:
    facts_json = json.dumps(facts, ensure_ascii=False)
    return (
        f"请根据以下事实为报告类型「{task_type}」生成对应内容，"
        f"仅返回一个 JSON 对象，键值围绕该报告类型组织，措辞遵守系统要求。\n"
        f"事实数据（JSON）：{facts_json}"
    )


def _strip_code_fence(content: str) -> str:
    """剥离可能包裹返回内容的 ```json ... ``` 代码块围栏。"""
    text = content.strip()
    if text.startswith("```"):
        # 去掉起始围栏行（```或```json）
        newline = text.find("\n")
        if newline != -1:
            text = text[newline + 1 :]
        # 去掉结尾围栏
        if text.rstrip().endswith("```"):
            text = text.rstrip()[: -3]
    return text.strip()


def generate_json(task_type: str, facts: dict) -> dict:
    """调用 LLM 生成 JSON 报告内容。无 key 或任何异常都向上抛。"""
    api_key = settings.openai_api_key
    if not api_key:
        raise RuntimeError("llm disabled")

    url = f"{settings.openai_base_url.rstrip('/')}/chat/completions"
    body = {
        "model": settings.openai_model,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": _build_user_prompt(task_type, facts)},
        ],
        "temperature": 0.7,
        "max_tokens": 1200,
    }
    data = json.dumps(body).encode("utf-8")
    request = urllib.request.Request(
        url,
        data=data,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
        raw = response.read().decode("utf-8")

    payload = json.loads(raw)
    content = payload["choices"][0]["message"]["content"]
    parsed = json.loads(_strip_code_fence(content))
    if not isinstance(parsed, dict):
        raise ValueError("llm content is not a JSON object")
    return parsed
