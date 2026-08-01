from typing import Any

from pydantic import BaseModel


class ReportPayload(BaseModel):
    report_id: str
    task_type: str
    source: str
    content: dict[str, Any]


class SynastryRequest(BaseModel):
    requester_id: str


class DemoAcceptRequest(BaseModel):
    user_id: str


class DemoPaymentRequest(BaseModel):
    user_id: str
    report_type: str
    display_price_cents: int


class DemoPaymentRead(BaseModel):
    payment_id: str
    status: str
    is_demo: bool

