"""Typer CLI for RadarPulse enforcing [INV-STDOUT-JSON]."""

from __future__ import annotations

import json
import sys

import typer

from radarpulse.domain.engine import compute_platform_pricing, execute_evaluate_price_diff
from radarpulse.domain.models import EvaluationRequestDTO

app = typer.Typer(help="RadarPulse: Stealth Competitor Price, Tender and Regulatory Change-Radar")


@app.command("doctor")
def doctor() -> None:
    """Emit machine-readable health status to stdout."""
    payload = {"status": "ok", "service": "radarpulse", "license": "MIT"}
    sys.stdout.write(json.dumps(payload) + "\n")


@app.command("pricing")
def pricing() -> None:
    """Emit canonical ZAR-cent pricing tier JSON to stdout."""
    sys.stdout.write(compute_platform_pricing().model_dump_json() + "\n")


@app.command("evaluate")
def evaluate(
    workspace_id: str = typer.Option("demo-ws", help="Workspace identifier"),
    target_ref: str = typer.Option("https://example.co.za", help="Target reference"),
    quantity: int = typer.Option(1, min=1, help="Batch quantity"),
) -> None:
    """Run core domain evaluation and print JSON receipt to stdout."""
    req = EvaluationRequestDTO(
        workspace_id=workspace_id,
        target_ref=target_ref,
        quantity=quantity,
    )
    receipt = execute_evaluate_price_diff(req)
    sys.stdout.write(receipt.model_dump_json() + "\n")


if __name__ == "__main__":
    app()
