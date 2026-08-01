"""points 模块请求/响应模型（PRD 9 积分）。"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel


class BalanceRead(BaseModel):
    """GET /api/points/balance 的响应：当前积分余额。"""

    points_balance: int


class RedeemRequest(BaseModel):
    """POST /api/points/redeem 的请求体。

    package:
      - single: 10 分兑换 1 次推荐
      - triple: 20 分兑换 3 次推荐
    """

    package: Literal["single", "triple"]


class RedeemResult(BaseModel):
    """兑换成功后的响应：扣分后的余额 + 本次获得的推荐次数。"""

    points_balance: int
    recommendations_granted: int
