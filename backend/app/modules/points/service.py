"""points 模块业务逻辑（PRD 9 积分）。

职责：查询余额、用积分兑换推荐次数。兑换会扣减 `User.points_balance`、
写入一条 `PointLedger`（reason="redeem"，delta 为负），并返回本次获得的推荐次数。

关于「推荐次数」：当前 matching 端每日给固定额度，推荐次数由那边的日额度体现。
本端点先落实「扣分 + 记账 + 返回获得次数」这一可演示闭环，是否真正增加当日
可用额度留待后续与 matching 对接（见 router 说明 / notes）。
"""

from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.models.entities import PointLedger, User


@dataclass(frozen=True)
class Package:
    cost: int
    recommendations: int


# 兑换套餐定价（PRD 9）：single=10 分→1 次，triple=20 分→3 次。
REDEEM_PACKAGES: dict[str, Package] = {
    "single": Package(cost=10, recommendations=1),
    "triple": Package(cost=20, recommendations=3),
}


class InsufficientPointsError(Exception):
    """余额不足以完成兑换。上层应转成 422。"""


def get_balance(user: User) -> int:
    """返回用户当前积分余额。"""
    return user.points_balance


def redeem(session: Session, user: User, package: str) -> tuple[int, int]:
    """用积分兑换推荐次数。

    返回 (扣分后的余额, 本次获得的推荐次数)。
    余额不足时抛 InsufficientPointsError；未知套餐抛 KeyError（由 schema 层的
    Literal 兜底，正常不会到这里）。
    """
    plan = REDEEM_PACKAGES[package]
    if user.points_balance < plan.cost:
        raise InsufficientPointsError(
            f"insufficient points: need {plan.cost}, have {user.points_balance}"
        )
    user.points_balance -= plan.cost
    session.add(
        PointLedger(
            user_id=user.id,
            delta=-plan.cost,
            reason="redeem",
            reference_id=package,
        )
    )
    session.commit()
    return user.points_balance, plan.recommendations
