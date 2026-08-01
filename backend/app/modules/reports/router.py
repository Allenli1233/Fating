from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_session
from app.modules.reports.schemas import (
    DemoAcceptRequest,
    DemoPaymentRead,
    DemoPaymentRequest,
    ReportPayload,
    SynastryRequest,
)
from app.modules.reports.service import (
    ConsentRequired,
    LockedReport,
    create_demo_payment,
    demo_accept_synastry,
    generate_report,
    relationship_report,
    request_synastry,
)


router = APIRouter(prefix="/api", tags=["reports"])


@router.post("/matches/{match_id}/synastry-request")
def create_synastry_request(
    match_id: str,
    payload: SynastryRequest,
    session: Session = Depends(get_session),
) -> dict[str, str]:
    try:
        request_id = request_synastry(session, match_id, payload.requester_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return {"request_id": request_id, "status": "pending_other_user"}


@router.post("/synastry-requests/{request_id}/demo-accept")
def accept_demo_synastry(
    request_id: str,
    payload: DemoAcceptRequest,
    session: Session = Depends(get_session),
) -> dict[str, str]:
    try:
        demo_accept_synastry(session, request_id, payload.user_id)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return {"status": "accepted"}


@router.get("/matches/{match_id}/relationship-report", response_model=ReportPayload)
def get_relationship_report(
    match_id: str,
    viewer_id: str,
    session: Session = Depends(get_session),
) -> ReportPayload:
    try:
        return relationship_report(session, match_id, viewer_id)
    except ConsentRequired as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc


@router.post("/demo-payments", response_model=DemoPaymentRead)
def make_demo_payment(
    payload: DemoPaymentRequest,
    session: Session = Depends(get_session),
) -> DemoPaymentRead:
    try:
        payment = create_demo_payment(
            session, payload.user_id, payload.report_type, payload.display_price_cents
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return DemoPaymentRead(payment_id=payment.id, status=payment.status, is_demo=True)


@router.get("/reports/personal/{report_type}", response_model=ReportPayload)
def get_paid_report(
    report_type: str,
    user_id: str,
    session: Session = Depends(get_session),
) -> ReportPayload:
    try:
        return generate_report(report_type, {"user_id": user_id}, session=session)
    except LockedReport as exc:
        raise HTTPException(status_code=402, detail=str(exc)) from exc

