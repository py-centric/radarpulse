"""FastMCP-compatible tool definitions for RadarPulse."""

from __future__ import annotations

from typing import Any

from radarpulse.domain.engine import compute_platform_pricing, execute_evaluate_price_diff
from radarpulse.domain.models import EvaluationRequestDTO


def list_mcp_tools() -> list[dict[str, str]]:
    return [
        {
            "name": "radarpulse_evaluate_price_diff",
            "description": "Detects semantic competitor price, SKU, and regulatory portal diffs while formatting <2KB WhatsApp Cloud API alert payloads in integer ZAR cents.",
        },
        {
            "name": "radarpulse_get_pricing",
            "description": "Return canonical integer ZAR-cent pricing tier.",
        },
    ]


def invoke_mcp_tool(name: str, arguments: dict[str, Any]) -> dict[str, Any]:
    if name == "radarpulse_get_pricing":
        return compute_platform_pricing().model_dump()
    if name == "radarpulse_evaluate_price_diff":
        req = EvaluationRequestDTO(**arguments)
        return execute_evaluate_price_diff(req).model_dump()
    raise ValueError(f"Unknown MCP tool: {name}")
