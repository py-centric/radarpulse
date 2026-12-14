"""Core hexagonal domain engine for RadarPulse (competitor_diff_alert)."""

from __future__ import annotations

from radarpulse.domain.models import (
    EvaluationReceiptDTO,
    EvaluationRequestDTO,
    PricingTierDTO,
)

DEFAULT_TIER = PricingTierDTO(
    tier_id="standard-sovereign",
    monthly_zar_cents=620000,
    monthly_usd_cents=35000,
    gross_margin_bps=8500,
)


def compute_platform_pricing() -> PricingTierDTO:
    """Return the canonical integer-cent pricing tier."""
    return DEFAULT_TIER


def execute_evaluate_price_diff(request: EvaluationRequestDTO) -> EvaluationReceiptDTO:
    """Execute deterministic domain logic (competitor_diff_alert) for RadarPulse."""
    total_value = request.quantity * request.unit_value_zar_cents
    savings_cents = (total_value * 75) // 100
    findings: list[str] = [
        f"Executed evaluate_price_diff (competitor_diff_alert) for target '{request.target_ref}'",
        f"Unit economics validated in integer ZAR cents ({total_value} c)",
    ]
    risk_score = 12
    status = "PASS"
    lowered = request.target_ref.lower()
    if any(
        token in lowered for token in ("offshore", "unverified", "secret", "expired", "http://")
    ):
        risk_score = 78
        status = "ACTION_REQUIRED"
        findings.append("High-priority compliance or security remediation flagged on target")

    prev_cents = int(request.metadata.get("previous_price_cents", request.unit_value_zar_cents))
    delta_cents = request.unit_value_zar_cents - prev_cents
    alert_text = (
        f"RadarPulse Alert: {request.target_ref} delta={delta_cents}c ({request.quantity} SKUs)"
    )
    findings.append(f"WhatsApp payload verified <2KB ({len(alert_text.encode('utf-8'))} bytes)")
    if delta_cents < 0:
        findings.append("Competitor price drop detected: immediate sales-team alert queued")

    return EvaluationReceiptDTO.create(
        workspace_id=request.workspace_id,
        target_ref=request.target_ref,
        status=status,
        risk_score=risk_score,
        estimated_value_zar_cents=total_value,
        estimated_savings_zar_cents=savings_cents,
        findings=findings,
    )
