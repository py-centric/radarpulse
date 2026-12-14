"""RadarPulse acceptance-style use case scenario tests (AC-1..AC-5).

Covers signal ingestion, deduplication, deterministic scoring, Quadlet
MemoryMax budget validation, and malformed feed fail-closed handling.
"""

from __future__ import annotations

from pathlib import Path

import pytest
from litestar.testing import TestClient

from radarpulse.api.app import create_app
from radarpulse.domain.engine import execute_evaluate_price_diff
from radarpulse.domain.models import EvaluationRequestDTO

QUADLET_PATH = Path("deploy/radarpulse.container")
MEMORY_BUDGET_BYTES = 1024 * 1024 * 1024


def _parse_memory_size(value: str) -> int:
    """Parse a systemd memory size (e.g. 1024M, 1G) into bytes."""
    value = value.strip().upper()
    multipliers = {"K": 1024, "M": 1024**2, "G": 1024**3, "T": 1024**4}
    unit = value[-1]
    if unit in multipliers:
        return int(value[:-1]) * multipliers[unit]
    return int(value)


def test_ac1_signal_ingestion(tmp_path: Path) -> None:
    """Signals are ingested through the radar feed and can be acknowledged."""
    with TestClient(app=create_app(str(tmp_path / "ac1.sqlite3"))) as client:
        response = client.get("/v1/radar/signals?severity=CRITICAL")
        assert response.status_code == 200
        signals = response.json()
        assert len(signals) >= 1
        required = {
            "signal_id",
            "org_id",
            "category",
            "severity",
            "package_name",
            "title",
            "impact_summary",
            "recommended_action",
            "detected_at",
            "acknowledged",
        }
        for signal in signals:
            assert required.issubset(signal.keys())
        first_id = signals[0]["signal_id"]
        ack = client.post(f"/v1/radar/signals/{first_id}/ack")
        assert ack.status_code == 200
        assert ack.json()["acknowledged"] is True
        assert client.post(f"/v1/radar/signals/{first_id}/ack").status_code == 200


def test_ac2_deduplication(tmp_path: Path) -> None:
    """Identical Idempotency-Key replays return the same receipt (dedupe)."""
    payload = {
        "workspace_id": "ws-ac2",
        "target_ref": "https://dedupe.co.za",
        "quantity": 4,
        "unit_value_zar_cents": 150000,
    }
    headers = {"Idempotency-Key": "idem-ac2-001"}
    with TestClient(app=create_app(str(tmp_path / "ac2.sqlite3"))) as client:
        first = client.post("/v1/evaluate", json=payload, headers=headers)
        replay = client.post("/v1/evaluate", json=payload, headers=headers)
        assert first.status_code == 201
        assert replay.status_code == 200
        assert first.json()["sha256_receipt"] == replay.json()["sha256_receipt"]
        receipts = client.get("/v1/receipts").json()
        assert len(receipts) == 1


def test_ac3_deterministic_scoring() -> None:
    """Identical inputs produce identical scores, risk levels and receipts."""
    request = EvaluationRequestDTO(
        workspace_id="ws-ac3",
        target_ref="https://deterministic.co.za",
        quantity=5,
        unit_value_zar_cents=200000,
    )
    receipt_a = execute_evaluate_price_diff(request)
    receipt_b = execute_evaluate_price_diff(request)
    dumped_a = receipt_a.model_dump(exclude={"generated_at"})
    dumped_b = receipt_b.model_dump(exclude={"generated_at"})
    assert dumped_a == dumped_b
    assert receipt_a.status == "PASS"
    assert receipt_a.risk_score == 12
    assert receipt_a.estimated_value_zar_cents == 1000000
    assert receipt_a.estimated_savings_zar_cents == 750000

    # Unsafe targets fail closed to ACTION_REQUIRED deterministically.
    risky = EvaluationRequestDTO(
        workspace_id="ws-ac3",
        target_ref="http://offshore-unverified.example",
        quantity=1,
    )
    for _ in range(3):
        risky_receipt = execute_evaluate_price_diff(risky)
        assert risky_receipt.status == "ACTION_REQUIRED"
        assert risky_receipt.risk_score >= 70


def test_ac4_quadlet_memorymax_budget_validation() -> None:
    """deploy/radarpulse.container must declare MemoryMax=1024M within budget."""
    assert QUADLET_PATH.is_file()
    settings: dict[str, str] = {}
    for raw_line in QUADLET_PATH.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if line.startswith("MemoryMax="):
            settings["memory_max"] = line.split("=", 1)[1].strip()
    assert settings.get("memory_max") == "1024M"
    declared_bytes = _parse_memory_size(settings["memory_max"])
    assert declared_bytes <= MEMORY_BUDGET_BYTES


def test_ac5_malformed_feed_fail_closed(tmp_path: Path) -> None:
    """Malformed feeds are rejected fail-closed: no receipt, 4xx responses."""
    with TestClient(app=create_app(str(tmp_path / "ac5.sqlite3"))) as client:
        # Missing Idempotency-Key: fail closed with RFC 7807 problem+json.
        bad = client.post(
            "/v1/evaluate",
            json={"workspace_id": "ws-ac5", "target_ref": "https://x.co.za", "quantity": 1},
        )
        assert bad.status_code == 400
        assert bad.headers["content-type"].startswith("application/problem+json")
        # Incomplete payload: fail closed with 400.
        incomplete = client.post(
            "/v1/evaluate",
            json={"workspace_id": "ws-ac5"},
            headers={"Idempotency-Key": "idem-ac5-02"},
        )
        assert incomplete.status_code == 400
        # Domain layer rejects blank target_ref fail-closed.
        with pytest.raises(ValueError):
            EvaluationRequestDTO(
                workspace_id="ws-ac5",
                target_ref="   ",
                quantity=1,
            )
        assert len(client.get("/v1/receipts").json()) == 0
