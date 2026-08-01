from typing import Any

from pydantic import BaseModel


class ReportPayload(BaseModel):
    report_id: str
    task_type: str
    source: str
    content: dict[str, Any]


class DemoPaymentRequest(BaseModel):
    # user_id 已移除：付款人身份由会话令牌决定，不能由客户端指定。
    report_type: str
    display_price_cents: int


class DemoPaymentRead(BaseModel):
    payment_id: str
    status: str
    is_demo: bool
