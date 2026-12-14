"""GA unit, SQLite WAL persistence, RFC 7807 Idempotency-Key, POPIA, CLI, and MCP tests."""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from litestar.testing import TestClient
from typer.testing import CliRunner

from radarpulse.api.app import create_app
from radarpulse.cli.main import app as cli_app
from radarpulse.domain.engine import (
    compute_platform_pricing,
    execute_evaluate_price_diff,
)
from radarpulse.domain.models import EvaluationRequestDTO
from radarpulse.infra.repository import EvaluationRepository
from radarpulse.mcp.server import invoke_mcp_tool, list_mcp_tools


def test_pricing_uses_integer_zar_cents() -> None:
    tier = compute_platform_pricing()
    assert isinstance(tier.monthly_zar_cents, int)
    assert tier.monthly_zar_cents == 620000
    assert tier.monthly_usd_cents == 35000


def test_domain_pass_and_action_required_paths() -> None:
    ok_req = EvaluationRequestDTO(
        workspace_id="ws-01",
        target_ref="https://app.pycentric.co.za",
        quantity=2,
    )
    ok_res = execute_evaluate_price_diff(ok_req)
    assert ok_res.status == "PASS"
    assert ok_res.estimated_value_zar_cents == 2 * 620000
    assert len(ok_res.sha256_receipt) == 64

    risk_req = EvaluationRequestDTO(
        workspace_id="ws-01",
        target_ref="http://offshore-unverified-secret.example",
        quantity=1,
    )
    risk_res = execute_evaluate_price_diff(risk_req)
    assert risk_res.status == "ACTION_REQUIRED"
    assert risk_res.risk_score >= 70


def test_blank_target_ref_rejected() -> None:
    with pytest.raises(ValueError):
        EvaluationRequestDTO(workspace_id="ws-01", target_ref="   ")


def test_sqlite_wal_repository_and_idempotency(tmp_path: Path) -> None:
    repo = EvaluationRepository(tmp_path / "ga.sqlite3")
    req = EvaluationRequestDTO(workspace_id="ws-db", target_ref="https://client.co.za", quantity=1)
    receipt = execute_evaluate_price_diff(req)
    saved1 = repo.save(receipt, idempotency_key="idem-001")
    saved2 = repo.save(receipt, idempotency_key="idem-001")
    assert saved1.sha256_receipt == saved2.sha256_receipt
    assert len(repo.list_recent(limit=10)) == 1
    assert repo.get_by_receipt_id(saved1.sha256_receipt) is not None
    assert repo.get_by_receipt_id("nonexistent") is None
    repo.close()


def test_litestar_api_rfc7807_popia_and_persistence(tmp_path: Path) -> None:
    with TestClient(app=create_app(str(tmp_path / "api.sqlite3"))) as client:
        assert client.get("/health").status_code == 200
        assert client.get("/health/liveness").json()["status"] == "alive"
        assert client.get("/health/readiness").json()["persistence"] == "sqlite-wal"
        assert client.get("/health/dependencies").json()["sqlite_wal"] == "ok"
        assert "pycentric_service_up" in client.get("/metrics").text
        assert client.get("/v1/pricing").json()["monthly_zar_cents"] == 620000

        # POPIA retention and <500ms erasure
        assert client.get("/v1/popia/retention").json()["erasure_sla_ms"] == 500
        revoke = client.delete("/v1/identity/revoke?workspace_id=ws-api")
        assert revoke.status_code == 200
        assert revoke.json()["erasure_elapsed_ms"] < 500

        # Missing Idempotency-Key returns RFC 7807 400
        payload = {"workspace_id": "ws-api", "target_ref": "https://client.co.za", "quantity": 3}
        bad = client.post("/v1/evaluate", json=payload)
        assert bad.status_code == 400
        assert bad.headers["content-type"].startswith("application/problem+json")

        # Valid Idempotency-Key creates (201) and replays (200)
        headers = {"Idempotency-Key": "req-ga-01"}
        r1 = client.post("/v1/evaluate", json=payload, headers=headers)
        r2 = client.post("/v1/evaluate", json=payload, headers=headers)
        assert r1.status_code == 201
        assert r2.status_code == 200
        assert r1.json()["sha256_receipt"] == r2.json()["sha256_receipt"]

        receipts = client.get("/v1/receipts").json()
        assert len(receipts) == 1
        rid = receipts[0]["sha256_receipt"]
        assert client.get(f"/v1/receipts/{rid}").status_code == 200
        assert client.get("/v1/receipts/does-not-exist").status_code == 404


def test_radar_intelligence_endpoints(tmp_path: Path) -> None:
    with TestClient(app=create_app(str(tmp_path / "radar.sqlite3"))) as client:
        orgs = client.get("/v1/organizations")
        assert orgs.status_code == 200
        assert len(orgs.json()) >= 3

        blips = client.get("/v1/radar/blips?org_id=ent-global-core&ring=adopt")
        assert blips.status_code == 200
        assert all(b["ring"] == "adopt" for b in blips.json())

        search_blips = client.get("/v1/radar/blips?q=Litestar")
        assert search_blips.status_code == 200
        assert any("Litestar" in b["name"] for b in search_blips.json())

        matrix = client.get("/v1/radar/compliance?org_id=ent-global-core")
        assert matrix.status_code == 200
        mdata = matrix.json()
        assert mdata["total"] >= 10
        assert mdata["blocked"] >= 1

        filtered_matrix = client.get(
            "/v1/radar/compliance?posture=osi-strong-copyleft&gate=BLOCKED"
        )
        assert filtered_matrix.status_code == 200
        assert filtered_matrix.json()["total"] >= 1

        signals = client.get("/v1/radar/signals?severity=CRITICAL")
        assert signals.status_code == 200
        sig_rows = signals.json()
        assert len(sig_rows) >= 1
        sig_id = sig_rows[0]["signal_id"]

        ack = client.post(f"/v1/radar/signals/{sig_id}/ack")
        assert ack.status_code == 200
        assert ack.json()["acknowledged"] is True
        assert client.post("/v1/radar/signals/missing-id/ack").status_code == 404

        for fmt in ("json", "csv", "markdown"):
            exp = client.get(f"/v1/radar/export?format={fmt}&org_id=ent-global-core")
            assert exp.status_code == 200
            assert len(exp.text) > 50


def test_typer_cli_stdout_json() -> None:
    runner = CliRunner()
    res_doc = runner.invoke(cli_app, ["doctor"])
    assert res_doc.exit_code == 0
    assert json.loads(res_doc.stdout)["service"] == "radarpulse"

    res_price = runner.invoke(cli_app, ["pricing"])
    assert res_price.exit_code == 0
    assert json.loads(res_price.stdout)["monthly_zar_cents"] == 620000

    res_eval = runner.invoke(
        cli_app,
        ["evaluate", "--workspace-id", "ws-cli", "--target-ref", "https://demo.co.za"],
    )
    assert res_eval.exit_code == 0
    assert json.loads(res_eval.stdout)["status"] == "PASS"


def test_mcp_tool_surface() -> None:
    tools = list_mcp_tools()
    assert len(tools) == 2
    pricing = invoke_mcp_tool("radarpulse_get_pricing", {})
    assert pricing["monthly_zar_cents"] == 620000
    receipt = invoke_mcp_tool(
        "radarpulse_evaluate_price_diff",
        {"workspace_id": "ws-mcp", "target_ref": "https://mcp.co.za"},
    )
    assert receipt["status"] == "PASS"
    with pytest.raises(ValueError):
        invoke_mcp_tool("unknown_tool", {})
