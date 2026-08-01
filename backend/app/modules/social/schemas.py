"""social 模块 Pydantic schema。

覆盖 M4（PRD 3.8 / 4.6）：结束匹配、拉黑、举报、继续（保存为联系人）。
"""

from __future__ import annotations

from pydantic import BaseModel, Field


class ReportCreate(BaseModel):
    """举报请求体。reason 为举报原因文本。"""

    reason: str = Field(min_length=1)


class StatusResponse(BaseModel):
    """通用状态响应，如 {"status": "blocked"} / {"status": "reported"}。"""

    status: str


class MatchEndResponse(BaseModel):
    """结束匹配的响应。"""

    status: str


class ContinueResponse(BaseModel):
    """继续（保存为联系人）响应。

    both_continued 为 True 表示双方均已选择继续，此时 match.status 置为 "contact"。
    status 返回当前 match 的最新状态（active / contact）。
    """

    both_continued: bool
    status: str
