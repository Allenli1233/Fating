"""最小可用的会话令牌鉴权。

设计取舍（M1）：产品是「先填出生信息、匿名社交」，没有账号密码。我们为每个访客
签发一个无状态的 HMAC 签名令牌（不落库、当前不过期），客户端通过
`Authorization: Bearer <token>` 携带。服务端从令牌解析出 user_id 并加载 User，
以此作为「当前身份」——彻底取代此前由客户端自报 user_id 的做法（越权/IDOR 的根因）。

局限（后续里程碑处理）：令牌无过期与吊销、无多设备管理、无密码/找回。这是把
「自报身份」升级为「不可伪造身份」的最小一步，不是完整账号体系。
"""

from __future__ import annotations

import base64
import hmac
from hashlib import sha256

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_session
from app.models.entities import User


def _b64e(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def _b64d(text: str) -> bytes:
    padding = "=" * (-len(text) % 4)
    return base64.urlsafe_b64decode(text + padding)


def _sign(user_id: str) -> str:
    digest = hmac.new(settings.secret_key.encode(), user_id.encode(), sha256).digest()
    return _b64e(digest)


def issue_token(user_id: str) -> str:
    """为给定用户签发会话令牌。"""
    return f"{_b64e(user_id.encode())}.{_sign(user_id)}"


def decode_token(token: str) -> str | None:
    """校验签名并返回 user_id；无效返回 None。"""
    try:
        payload_b64, signature = token.split(".", 1)
        user_id = _b64d(payload_b64).decode()
    except (ValueError, UnicodeDecodeError):
        return None
    if not hmac.compare_digest(signature, _sign(user_id)):
        return None
    return user_id


def get_current_user(
    authorization: str | None = Header(default=None),
    session: Session = Depends(get_session),
) -> User:
    """受保护接口的依赖：从 Bearer 令牌解析并加载当前用户。"""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="missing bearer token"
        )
    user_id = decode_token(authorization[7:].strip())
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="invalid token"
        )
    user = session.get(User, user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="user not found"
        )
    return user


def require_admin(x_admin_token: str | None = Header(default=None)) -> None:
    """保护破坏性/管理接口。需请求头 `X-Admin-Token` 与配置的 admin_token 一致。"""
    expected = settings.admin_token
    if not expected or not hmac.compare_digest(x_admin_token or "", expected):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="admin token required"
        )
