"""Strongly typed domain DTOs enforcing [INV-ZAR-CENTS] integer minor units."""

from __future__ import annotations

from datetime import UTC, datetime
from hashlib import sha256
from typing import Any

from pydantic import BaseModel, Field, field_validator


class PricingTierDTO(BaseModel):
    """Commercial subscription tier strictly using 64-bit integer minor units."""

    tier_id: str = Field(..., min_length=2, max_length=64)
    monthly_zar_cents: int = Field(..., ge=0)
    monthly_usd_cents: int = Field(..., ge=0)
    gross_margin_bps: int = Field(default=8500, ge=0, le=10000)


class EvaluationRequestDTO(BaseModel):
    """Primary domain action payload for RadarPulse."""

    workspace_id: str = Field(..., min_length=2, max_length=64)
    target_ref: str = Field(..., min_length=1, max_length=512)
    quantity: int = Field(default=1, ge=1, le=10000)
    unit_value_zar_cents: int = Field(default=620000, ge=0)
    metadata: dict[str, Any] = Field(default_factory=dict)

    @field_validator("target_ref")
    @classmethod
    def sanitize_target_ref(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("target_ref must not be blank")
        return cleaned


class EvaluationReceiptDTO(BaseModel):
    """Deterministic, tamper-evident domain execution receipt."""

    venture: str = "radarpulse"
    action: str = "evaluate_price_diff"
    workspace_id: str
    target_ref: str
    status: str
    risk_score: int = Field(..., ge=0, le=100)
    estimated_value_zar_cents: int = Field(..., ge=0)
    estimated_savings_zar_cents: int = Field(..., ge=0)
    findings: list[str]
    sha256_receipt: str
    generated_at: str

    @classmethod
    def create(
        cls,
        *,
        workspace_id: str,
        target_ref: str,
        status: str,
        risk_score: int,
        estimated_value_zar_cents: int,
        estimated_savings_zar_cents: int,
        findings: list[str],
    ) -> EvaluationReceiptDTO:
        timestamp = datetime.now(UTC).isoformat()
        digest_input = (
            f"radarpulse|evaluate_price_diff|{workspace_id}|{target_ref}|"
            f"{status}|{risk_score}|{estimated_value_zar_cents}"
        )
        digest = sha256(digest_input.encode("utf-8")).hexdigest()
        return cls(
            workspace_id=workspace_id,
            target_ref=target_ref,
            status=status,
            risk_score=risk_score,
            estimated_value_zar_cents=estimated_value_zar_cents,
            estimated_savings_zar_cents=estimated_savings_zar_cents,
            findings=findings,
            sha256_receipt=digest,
            generated_at=timestamp,
        )
