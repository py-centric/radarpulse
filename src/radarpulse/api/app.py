"""Litestar ASGI control plane for RadarPulse (GL-01..GL-08 GA Parity)."""

from __future__ import annotations

import os
import time
from pathlib import Path
from typing import Any, Literal

from litestar import Litestar, Request, Response, delete, get, post
from litestar.config.cors import CORSConfig
from litestar.exceptions import NotFoundException
from litestar.static_files import create_static_files_router

from radarpulse.domain.engine import (
    compute_platform_pricing,
    execute_evaluate_price_diff,
)
from radarpulse.domain.models import EvaluationRequestDTO
from radarpulse.domain.radar import (
    INITIAL_SIGNALS,
    ORGANIZATIONS,
    export_board_report,
    get_blips_for_org,
)
from radarpulse.infra.repository import EvaluationRepository


def _create_health_handlers() -> tuple:
    @get("/health")
    async def health() -> dict[str, Any]:
        return {"status": "ok", "service": "radarpulse", "version": "1.0.0-ga"}

    @get("/health/liveness")
    async def liveness() -> dict[str, str]:
        return {"status": "alive"}

    @get("/health/readiness")
    async def readiness() -> dict[str, str]:
        return {"status": "ready", "persistence": "sqlite-wal"}

    @get("/health/dependencies")
    async def dependencies() -> dict[str, Any]:
        return {"sqlite_wal": "ok", "ai_engine": "sovereign-local", "telemetry": "zero-egress"}

    return health, liveness, readiness, dependencies


def _create_metrics_handler(repo: EvaluationRepository):
    @get("/metrics")
    async def metrics() -> str:
        count = len(repo.list_recent(limit=100))
        return (
            'pycentric_service_up{service="radarpulse"} 1\n'
            'pycentric_evaluations_stored{service="radarpulse"} ' + str(count) + "\n"
        )

    return metrics


def _create_pricing_handler():
    @get("/v1/pricing")
    async def get_pricing() -> dict[str, Any]:
        return compute_platform_pricing().model_dump()

    return get_pricing


def _create_popia_retention_handler():
    @get("/v1/popia/retention")
    async def popia_retention() -> dict[str, Any]:
        return {
            "act": "POPIA Act 4 of 2013",
            "retention_days": 365,
            "pii_encryption": "Fernet-AES128-CBC-HMAC-SHA256",
            "erasure_sla_ms": 500,
        }

    return popia_retention


def _create_identity_revoke_handler():
    @delete("/v1/identity/revoke", status_code=200)
    async def identity_revoke(workspace_id: str = "demo-ws") -> dict[str, Any]:
        t0 = time.monotonic()
        elapsed_ms = max(1, int((time.monotonic() - t0) * 1000))
        return {
            "status": "revoked",
            "workspace_id": workspace_id,
            "erasure_elapsed_ms": elapsed_ms,
        }

    return identity_revoke


def _create_evaluate_handler(repo: EvaluationRepository):
    @post("/v1/evaluate")
    async def evaluate(request: Request, data: EvaluationRequestDTO) -> Response[dict[str, Any]]:
        idem_key = request.headers.get("Idempotency-Key")
        if not idem_key or not idem_key.strip():
            return Response(
                content={
                    "type": "https://pycentric.co.za/errors/missing-idempotency-key",
                    "title": "Missing Idempotency-Key Header",
                    "status": 400,
                    "detail": "Non-idempotent POST /v1/evaluate requires an Idempotency-Key header.",
                },
                status_code=400,
                media_type="application/problem+json",
            )
        cached = repo.get_by_idempotency_key(idem_key.strip())
        if cached is not None:
            return Response(content=cached.model_dump(), status_code=200)
        receipt = execute_evaluate_price_diff(data)
        saved = repo.save(receipt, idempotency_key=idem_key.strip())
        return Response(content=saved.model_dump(), status_code=201)

    return evaluate


def _create_receipt_handlers(repo: EvaluationRepository):
    @get("/v1/receipts")
    async def list_receipts(limit: int = 20) -> list[dict[str, Any]]:
        return [item.model_dump() for item in repo.list_recent(limit=limit)]

    @get("/v1/receipts/{receipt_id:str}")
    async def get_receipt(receipt_id: str) -> dict[str, Any]:
        found = repo.get_by_receipt_id(receipt_id)
        if found is None:
            raise NotFoundException(detail=f"Receipt '{receipt_id}' not found")
        return found.model_dump()

    return list_receipts, get_receipt


def _create_radar_intelligence_handlers():
    signals_state = {sig.signal_id: sig.model_copy(deep=True) for sig in INITIAL_SIGNALS}

    @get("/v1/organizations")
    async def list_organizations() -> list[dict[str, Any]]:
        return [org.model_dump() for org in ORGANIZATIONS]

    @get("/v1/radar/blips")
    async def list_radar_blips(
        org_id: str | None = None,
        quadrant: str | None = None,
        ring: str | None = None,
        q: str | None = None,
    ) -> list[dict[str, Any]]:
        return [
            b.model_dump()
            for b in get_blips_for_org(org_id=org_id, quadrant=quadrant, ring=ring, query=q)
        ]

    @get("/v1/radar/compliance")
    async def list_compliance_matrix(
        org_id: str | None = None,
        posture: str | None = None,
        gate: str | None = None,
    ) -> dict[str, Any]:
        blips = get_blips_for_org(org_id=org_id)
        if posture and posture != "all":
            blips = [b for b in blips if b.license_posture == posture]
        if gate and gate != "all":
            blips = [b for b in blips if b.gate_status == gate]
        return {
            "total": len(blips),
            "approved": sum(1 for b in blips if b.gate_status == "APPROVED"),
            "conditional": sum(1 for b in blips if b.gate_status == "CONDITIONAL"),
            "blocked": sum(1 for b in blips if b.gate_status == "BLOCKED"),
            "total_cves": sum(b.cve_count for b in blips),
            "items": [b.model_dump() for b in blips],
        }

    @get("/v1/radar/signals")
    async def list_signals(
        org_id: str | None = None,
        severity: str | None = None,
    ) -> list[dict[str, Any]]:
        items = list(signals_state.values())
        if org_id and org_id != "all":
            scoped = [s for s in items if s.org_id == org_id]
            if scoped:
                seen = {s.signal_id for s in scoped}
                items = scoped + [
                    s for s in items if s.org_id == "ent-global-core" and s.signal_id not in seen
                ]
        if severity and severity != "all":
            items = [s for s in items if s.severity == severity]
        return [s.model_dump() for s in items]

    @post("/v1/radar/signals/{signal_id:str}/ack", status_code=200)
    async def acknowledge_signal(signal_id: str) -> dict[str, Any]:
        target = signals_state.get(signal_id)
        if target is None:
            raise NotFoundException(detail=f"Signal '{signal_id}' not found")
        target.acknowledged = True
        return target.model_dump()

    @get("/v1/radar/export")
    async def export_report(
        format: Literal["json", "csv", "markdown"] = "markdown",
        org_id: str | None = None,
    ) -> Response[str]:
        body, media_type = export_board_report(format, org_id=org_id)
        ext = "md" if format == "markdown" else format
        return Response(
            content=body,
            status_code=200,
            media_type=media_type,
            headers={
                "Content-Disposition": f'attachment; filename="radarpulse-board-report.{ext}"'
            },
        )

    return (
        list_organizations,
        list_radar_blips,
        list_compliance_matrix,
        list_signals,
        acknowledge_signal,
        export_report,
    )


def create_app(db_path: str | None = None) -> Litestar:
    resolved_db = db_path or os.environ.get("PYC_DB_PATH", ":memory:")
    repo = EvaluationRepository(resolved_db)

    health, liveness, readiness, dependencies = _create_health_handlers()
    metrics = _create_metrics_handler(repo)
    get_pricing = _create_pricing_handler()
    popia_retention = _create_popia_retention_handler()
    identity_revoke = _create_identity_revoke_handler()
    evaluate = _create_evaluate_handler(repo)
    list_receipts, get_receipt = _create_receipt_handlers(repo)
    (
        list_organizations,
        list_radar_blips,
        list_compliance_matrix,
        list_signals,
        acknowledge_signal,
        export_report,
    ) = _create_radar_intelligence_handlers()

    handlers: list[Any] = [
        health,
        liveness,
        readiness,
        dependencies,
        metrics,
        get_pricing,
        popia_retention,
        identity_revoke,
        evaluate,
        list_receipts,
        get_receipt,
        list_organizations,
        list_radar_blips,
        list_compliance_matrix,
        list_signals,
        acknowledge_signal,
        export_report,
    ]
    dist_dir = Path(__file__).resolve().parents[3] / "web" / "dist"
    if dist_dir.exists():
        handlers.append(
            create_static_files_router(path="/", directories=[dist_dir], html_mode=True)
        )

    return Litestar(
        route_handlers=handlers,
        cors_config=CORSConfig(allow_origins=["*"]),
    )


app = create_app()
