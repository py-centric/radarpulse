"""Enterprise OSS & Technology Intelligence Radar domain catalog and exporters."""

from __future__ import annotations

import csv
import io
import json
from datetime import UTC, datetime
from typing import Literal

from pydantic import BaseModel, Field

QuadrantId = Literal["platforms", "languages", "security", "data_ai"]
RingId = Literal["adopt", "trial", "assess", "hold"]
LicensePosture = Literal[
    "osi-permissive",
    "osi-weak-copyleft",
    "osi-strong-copyleft",
    "proprietary-commercial",
]
GateStatus = Literal["APPROVED", "CONDITIONAL", "BLOCKED"]
SignalSeverity = Literal["CRITICAL", "HIGH", "MEDIUM", "LOW"]


class OrganizationDTO(BaseModel):
    org_id: str
    name: str
    portfolio_code: str
    region: str
    compliance_tier: str
    owner_role: str
    active_repos: int = Field(..., ge=0)
    monthly_spend_zar_cents: int = Field(..., ge=0)


class RadarBlipDTO(BaseModel):
    blip_id: str
    org_id: str
    name: str
    version: str
    quadrant: QuadrantId
    ring: RingId
    movement: Literal["new", "in", "out", "stable"]
    license_spdx: str
    license_posture: LicensePosture
    gate_status: GateStatus
    cve_count: int = Field(default=0, ge=0)
    cvss_max: float = Field(default=0.0, ge=0.0, le=10.0)
    epss_pct: float = Field(default=0.0, ge=0.0, le=100.0)
    reachability: Literal["reachable", "indirect", "unreachable", "none"]
    adoption_pct: int = Field(..., ge=0, le=100)
    adr_ref: str
    owner_team: str
    summary: str
    angle_deg: float
    radius_norm: float


class SignalAlertDTO(BaseModel):
    signal_id: str
    org_id: str
    category: Literal["cve", "license_drift", "version_drift", "regulatory"]
    severity: SignalSeverity
    package_name: str
    title: str
    impact_summary: str
    recommended_action: str
    detected_at: str
    acknowledged: bool = False
    estimated_exposure_zar_cents: int = Field(default=0, ge=0)


ORGANIZATIONS: list[OrganizationDTO] = [
    OrganizationDTO(
        org_id="ent-global-core",
        name="Global Enterprise Core",
        portfolio_code="GEC-01",
        region="ZA-JNB / EU-FRA",
        compliance_tier="SOC2 Type II + POPIA Sec 19",
        owner_role="Principal Enterprise Architect",
        active_repos=148,
        monthly_spend_zar_cents=1840000,
    ),
    OrganizationDTO(
        org_id="fintech-payment-rails",
        name="FinTech Payment Rails",
        portfolio_code="FPR-02",
        region="ZA-CPT Sovereign",
        compliance_tier="PCI-DSS 4.0 + SARB + POPIA",
        owner_role="VP Security & Compliance",
        active_repos=64,
        monthly_spend_zar_cents=1240000,
    ),
    OrganizationDTO(
        org_id="sovereign-cloud-ai",
        name="Sovereign Cloud & AI Platform",
        portfolio_code="SCA-03",
        region="ZA-JNB Air-Gapped",
        compliance_tier="ISO 27001 + Zero-Egress AI",
        owner_role="Staff Platform Architect",
        active_repos=92,
        monthly_spend_zar_cents=960000,
    ),
]


RADAR_BLIPS: list[RadarBlipDTO] = [
    RadarBlipDTO(
        blip_id="blip-litestar",
        org_id="ent-global-core",
        name="Litestar ASGI",
        version="2.25.0",
        quadrant="languages",
        ring="adopt",
        movement="stable",
        license_spdx="MIT",
        license_posture="osi-permissive",
        gate_status="APPROVED",
        cve_count=0,
        cvss_max=0.0,
        epss_pct=0.0,
        reachability="none",
        adoption_pct=92,
        adr_ref="ADR-L1-API-01",
        owner_team="Core API Platform",
        summary="High-throughput typed ASGI framework with strict OpenAPI 3.1 emission and Pydantic v2 validation.",
        angle_deg=24.0,
        radius_norm=0.22,
    ),
    RadarBlipDTO(
        blip_id="blip-rust-axum",
        org_id="ent-global-core",
        name="Rust + Axum",
        version="0.8.1",
        quadrant="languages",
        ring="adopt",
        movement="in",
        license_spdx="MIT OR Apache-2.0",
        license_posture="osi-permissive",
        gate_status="APPROVED",
        cve_count=0,
        cvss_max=0.0,
        epss_pct=0.0,
        reachability="none",
        adoption_pct=84,
        adr_ref="ADR-L0-RUST-02",
        owner_team="Systems Engineering",
        summary="Memory-safe control planes and edge proxies with predictable p99 latency and zero GC pauses.",
        angle_deg=52.0,
        radius_norm=0.27,
    ),
    RadarBlipDTO(
        blip_id="blip-react19",
        org_id="ent-global-core",
        name="React 19 + Vite 6",
        version="19.0.0",
        quadrant="languages",
        ring="adopt",
        movement="stable",
        license_spdx="MIT",
        license_posture="osi-permissive",
        gate_status="APPROVED",
        cve_count=0,
        cvss_max=0.0,
        epss_pct=0.0,
        reachability="none",
        adoption_pct=95,
        adr_ref="ADR-L1-UI-04",
        owner_team="Design Systems",
        summary="Canonical enterprise web shell with strict TypeScript, zero-CDN bundling, and WCAG 2.2 AAA tokens.",
        angle_deg=72.0,
        radius_norm=0.19,
    ),
    RadarBlipDTO(
        blip_id="blip-pydantic-v2",
        org_id="ent-global-core",
        name="Pydantic v2 Core",
        version="2.14.4",
        quadrant="languages",
        ring="adopt",
        movement="stable",
        license_spdx="MIT",
        license_posture="osi-permissive",
        gate_status="APPROVED",
        cve_count=0,
        cvss_max=0.0,
        epss_pct=0.0,
        reachability="none",
        adoption_pct=98,
        adr_ref="ADR-L0-DTO-01",
        owner_team="Core API Platform",
        summary="Rust-backed schema validation enforcing integer minor-unit ZAR cents across all service boundaries.",
        angle_deg=38.0,
        radius_norm=0.31,
    ),
    RadarBlipDTO(
        blip_id="blip-bun-runtime",
        org_id="ent-global-core",
        name="Bun Runtime",
        version="1.2.4",
        quadrant="languages",
        ring="trial",
        movement="new",
        license_spdx="MIT",
        license_posture="osi-permissive",
        gate_status="CONDITIONAL",
        cve_count=1,
        cvss_max=4.3,
        epss_pct=1.8,
        reachability="indirect",
        adoption_pct=34,
        adr_ref="ADR-L2-JS-09",
        owner_team="Developer Experience",
        summary="Fast JavaScript bundler and test runner under pilot evaluation for CI build acceleration.",
        angle_deg=60.0,
        radius_norm=0.52,
    ),
    RadarBlipDTO(
        blip_id="blip-sqlite-wal",
        org_id="ent-global-core",
        name="SQLite WAL Sovereign",
        version="3.49.1",
        quadrant="platforms",
        ring="adopt",
        movement="stable",
        license_spdx="blessing",
        license_posture="osi-permissive",
        gate_status="APPROVED",
        cve_count=0,
        cvss_max=0.0,
        epss_pct=0.0,
        reachability="none",
        adoption_pct=91,
        adr_ref="ADR-L0-DB-03",
        owner_team="Storage Reliability",
        summary="Embedded write-ahead-log persistence for sovereign edge nodes and immutable SHA-256 receipt ledgers.",
        angle_deg=116.0,
        radius_norm=0.23,
    ),
    RadarBlipDTO(
        blip_id="blip-k8s-cilium",
        org_id="ent-global-core",
        name="Cilium eBPF Mesh",
        version="1.17.2",
        quadrant="platforms",
        ring="trial",
        movement="in",
        license_spdx="Apache-2.0",
        license_posture="osi-permissive",
        gate_status="APPROVED",
        cve_count=1,
        cvss_max=5.4,
        epss_pct=3.1,
        reachability="unreachable",
        adoption_pct=58,
        adr_ref="ADR-L1-NET-07",
        owner_team="Cloud Infrastructure",
        summary="Kernel-level L7 network policy enforcement and transparent mTLS without sidecar memory overhead.",
        angle_deg=142.0,
        radius_norm=0.49,
    ),
    RadarBlipDTO(
        blip_id="blip-wasm-edge",
        org_id="ent-global-core",
        name="Wasmtime Component Model",
        version="30.0.0",
        quadrant="platforms",
        ring="assess",
        movement="new",
        license_spdx="Apache-2.0",
        license_posture="osi-permissive",
        gate_status="CONDITIONAL",
        cve_count=0,
        cvss_max=0.0,
        epss_pct=0.0,
        reachability="none",
        adoption_pct=15,
        adr_ref="ADR-L2-WASM-01",
        owner_team="Platform Architecture",
        summary="Sandboxed multi-tenant plugin execution with deterministic CPU fuel metering.",
        angle_deg=158.0,
        radius_norm=0.71,
    ),
    RadarBlipDTO(
        blip_id="blip-legacy-docker-swarm",
        org_id="ent-global-core",
        name="Docker Swarm Classic",
        version="24.0.9",
        quadrant="platforms",
        ring="hold",
        movement="out",
        license_spdx="Apache-2.0",
        license_posture="osi-permissive",
        gate_status="BLOCKED",
        cve_count=3,
        cvss_max=8.2,
        epss_pct=41.5,
        reachability="reachable",
        adoption_pct=9,
        adr_ref="ADR-L1-DEP-14",
        owner_team="Cloud Infrastructure",
        summary="Deprecated orchestrator scheduled for complete decommission due to unpatched overlay network CVEs.",
        angle_deg=128.0,
        radius_norm=0.89,
    ),
    RadarBlipDTO(
        blip_id="blip-cyclonedx-vex",
        org_id="ent-global-core",
        name="CycloneDX 1.6 VEX",
        version="1.6.0",
        quadrant="security",
        ring="adopt",
        movement="in",
        license_spdx="Apache-2.0",
        license_posture="osi-permissive",
        gate_status="APPROVED",
        cve_count=0,
        cvss_max=0.0,
        epss_pct=0.0,
        reachability="none",
        adoption_pct=88,
        adr_ref="ADR-L0-SEC-05",
        owner_team="AppSec & Supply Chain",
        summary="Machine-readable SBOM and Vulnerability Exploitability eXchange attestation for all GA releases.",
        angle_deg=205.0,
        radius_norm=0.25,
    ),
    RadarBlipDTO(
        blip_id="blip-cordon-sandbox",
        org_id="ent-global-core",
        name="Cordon 5-Gate Sandbox",
        version="1.4.2",
        quadrant="security",
        ring="adopt",
        movement="stable",
        license_spdx="MIT",
        license_posture="osi-permissive",
        gate_status="APPROVED",
        cve_count=0,
        cvss_max=0.0,
        epss_pct=0.0,
        reachability="none",
        adoption_pct=81,
        adr_ref="ADR-L0-SEC-01",
        owner_team="AppSec & Supply Chain",
        summary="AppArmor 4.0 and bubblewrap fail-closed workload confinement with L7 egress allowlisting.",
        angle_deg=232.0,
        radius_norm=0.29,
    ),
    RadarBlipDTO(
        blip_id="blip-opa-rego",
        org_id="ent-global-core",
        name="Open Policy Agent",
        version="1.2.0",
        quadrant="security",
        ring="trial",
        movement="stable",
        license_spdx="Apache-2.0",
        license_posture="osi-permissive",
        gate_status="APPROVED",
        cve_count=0,
        cvss_max=0.0,
        epss_pct=0.0,
        reachability="none",
        adoption_pct=62,
        adr_ref="ADR-L1-POL-02",
        owner_team="Governance & Risk",
        summary="Unified Rego policy engine enforcing OSI license gates and POPIA residency checks in CI.",
        angle_deg=248.0,
        radius_norm=0.54,
    ),
    RadarBlipDTO(
        blip_id="blip-agpl-pdf-lib",
        org_id="ent-global-core",
        name="LegacyPDF AGPL Engine",
        version="5.5.13",
        quadrant="security",
        ring="hold",
        movement="out",
        license_spdx="AGPL-3.0-only",
        license_posture="osi-strong-copyleft",
        gate_status="BLOCKED",
        cve_count=2,
        cvss_max=7.8,
        epss_pct=28.4,
        reachability="reachable",
        adoption_pct=4,
        adr_ref="ADR-L0-LIC-08",
        owner_team="Legal & IP Governance",
        summary="Blocked under [INV-LICENSE-OSI] due to viral AGPL-3.0 network copyleft and active XXE advisory.",
        angle_deg=214.0,
        radius_norm=0.88,
    ),
    RadarBlipDTO(
        blip_id="blip-kokoro-onnx",
        org_id="ent-global-core",
        name="Kokoro ONNX Voice",
        version="0.9.4",
        quadrant="data_ai",
        ring="adopt",
        movement="in",
        license_spdx="Apache-2.0",
        license_posture="osi-permissive",
        gate_status="APPROVED",
        cve_count=0,
        cvss_max=0.0,
        epss_pct=0.0,
        reachability="none",
        adoption_pct=79,
        adr_ref="ADR-L2-AI-04",
        owner_team="Applied AI Engineering",
        summary="CPU-first sovereign neural speech synthesis running air-gapped with Apache-2.0 weight provenance.",
        angle_deg=296.0,
        radius_norm=0.26,
    ),
    RadarBlipDTO(
        blip_id="blip-graph-rag",
        org_id="ent-global-core",
        name="Hybrid GraphRAG Core",
        version="2.1.0",
        quadrant="data_ai",
        ring="trial",
        movement="new",
        license_spdx="Apache-2.0",
        license_posture="osi-permissive",
        gate_status="APPROVED",
        cve_count=0,
        cvss_max=0.0,
        epss_pct=0.0,
        reachability="none",
        adoption_pct=47,
        adr_ref="ADR-L2-AI-11",
        owner_team="Applied AI Engineering",
        summary="Property graph plus dense vector retrieval for citation-grounded regulatory and CVE reasoning.",
        angle_deg=324.0,
        radius_norm=0.51,
    ),
    RadarBlipDTO(
        blip_id="blip-duckdb-spatial",
        org_id="ent-global-core",
        name="DuckDB Spatial Analytics",
        version="1.2.1",
        quadrant="data_ai",
        ring="assess",
        movement="new",
        license_spdx="MIT",
        license_posture="osi-permissive",
        gate_status="CONDITIONAL",
        cve_count=0,
        cvss_max=0.0,
        epss_pct=0.0,
        reachability="none",
        adoption_pct=21,
        adr_ref="ADR-L2-DATA-06",
        owner_team="Data Engineering",
        summary="In-process columnar analytical engine for Parquet SBOM and telemetry aggregation.",
        angle_deg=342.0,
        radius_norm=0.73,
    ),
    RadarBlipDTO(
        blip_id="blip-bsl-vector-db",
        org_id="ent-global-core",
        name="PropVector BSL-1.1 Store",
        version="4.2.0",
        quadrant="data_ai",
        ring="hold",
        movement="out",
        license_spdx="BSL-1.1",
        license_posture="proprietary-commercial",
        gate_status="BLOCKED",
        cve_count=1,
        cvss_max=6.5,
        epss_pct=9.2,
        reachability="indirect",
        adoption_pct=6,
        adr_ref="ADR-L0-LIC-12",
        owner_team="Legal & IP Governance",
        summary="Re-licensed from Apache-2.0 to BSL-1.1; flagged for migration to pgvector / Qdrant Apache-2.0.",
        angle_deg=308.0,
        radius_norm=0.90,
    ),
    RadarBlipDTO(
        blip_id="blip-lgpl-crypto",
        org_id="fintech-payment-rails",
        name="FIPS-Wrapper LGPL Bridge",
        version="3.1.4",
        quadrant="security",
        ring="trial",
        movement="stable",
        license_spdx="LGPL-2.1-only",
        license_posture="osi-weak-copyleft",
        gate_status="CONDITIONAL",
        cve_count=1,
        cvss_max=5.9,
        epss_pct=6.4,
        reachability="indirect",
        adoption_pct=44,
        adr_ref="ADR-L1-FIN-05",
        owner_team="Payments Security",
        summary="Permitted only via dynamic linking boundary with legal sign-off and automated SBOM verification.",
        angle_deg=222.0,
        radius_norm=0.56,
    ),
]


INITIAL_SIGNALS: list[SignalAlertDTO] = [
    SignalAlertDTO(
        signal_id="sig-2026-001",
        org_id="ent-global-core",
        category="cve",
        severity="CRITICAL",
        package_name="docker-swarm-overlay@24.0.9",
        title="CVE-2026-18412: Reachable overlay privilege escalation in Swarm ingress",
        impact_summary="CVSS 8.2 / EPSS 41.5% detected across 9 legacy workloads in GEC-01.",
        recommended_action="Migrate affected services to Cilium eBPF Kubernetes cluster before Q2 gate.",
        detected_at="2026-12-10T22:14:00Z",
        acknowledged=False,
        estimated_exposure_zar_cents=4850000,
    ),
    SignalAlertDTO(
        signal_id="sig-2026-002",
        org_id="ent-global-core",
        category="license_drift",
        severity="HIGH",
        package_name="propvector-store@4.2.0",
        title="Upstream license drift: Apache-2.0 changed to BSL-1.1 source-available",
        impact_summary="Violates [INV-LICENSE-OSI] permissive mandate for multi-tenant SaaS distribution.",
        recommended_action="Freeze dependency at 4.1.x and execute ADR-L0-LIC-12 migration to Apache-2.0 store.",
        detected_at="2026-12-10T19:40:00Z",
        acknowledged=False,
        estimated_exposure_zar_cents=3100000,
    ),
    SignalAlertDTO(
        signal_id="sig-2026-003",
        org_id="ent-global-core",
        category="cve",
        severity="HIGH",
        package_name="legacypdf-agpl@5.5.13",
        title="CVE-2026-17904: XML External Entity injection + AGPL-3.0 gate violation",
        impact_summary="Both security reachability (CVSS 7.8) and viral copyleft compliance gate failed.",
        recommended_action="Replace with sovereign Typst / WeasyPrint MIT pipeline and revoke build token.",
        detected_at="2026-12-10T16:05:00Z",
        acknowledged=False,
        estimated_exposure_zar_cents=2200000,
    ),
    SignalAlertDTO(
        signal_id="sig-2026-004",
        org_id="fintech-payment-rails",
        category="regulatory",
        severity="MEDIUM",
        package_name="popia-sar-audit@2.3.0",
        title="POPIA Section 19 & SARB Directive 2026: Sub-500ms cryptographic erasure audit",
        impact_summary="Quarterly board attestation requires verified Fernet key-rotation and erasure logs.",
        recommended_action="Run automated POPIA erasure verification and export signed Board ADR pack.",
        detected_at="2026-12-10T11:30:00Z",
        acknowledged=False,
        estimated_exposure_zar_cents=950000,
    ),
    SignalAlertDTO(
        signal_id="sig-2026-005",
        org_id="sovereign-cloud-ai",
        category="version_drift",
        severity="LOW",
        package_name="kokoro-onnx@0.9.4",
        title="Minor release 0.9.5 available with 14% faster CPU INT8 inference",
        impact_summary="Zero breaking schema changes; Apache-2.0 weight provenance hash verified.",
        recommended_action="Schedule rolling canary upgrade in Sovereign Cloud staging ring.",
        detected_at="2026-12-09T20:15:00Z",
        acknowledged=True,
        estimated_exposure_zar_cents=0,
    ),
]


def get_blips_for_org(
    org_id: str | None = None,
    quadrant: str | None = None,
    ring: str | None = None,
    query: str | None = None,
) -> list[RadarBlipDTO]:
    """Return radar blips filtered by organization, quadrant, ring, and search text."""
    items = list(RADAR_BLIPS)
    if org_id and org_id != "all":
        scoped = [b for b in items if b.org_id == org_id]
        # Global core blips are shared baseline across portfolios unless filtering strictly
        if scoped:
            seen = {b.blip_id for b in scoped}
            items = scoped + [
                b for b in items if b.org_id == "ent-global-core" and b.blip_id not in seen
            ]
    if quadrant and quadrant != "all":
        items = [b for b in items if b.quadrant == quadrant]
    if ring and ring != "all":
        items = [b for b in items if b.ring == ring]
    if query and query.strip():
        needle = query.strip().lower()
        items = [
            b
            for b in items
            if needle in b.name.lower()
            or needle in b.license_spdx.lower()
            or needle in b.adr_ref.lower()
            or needle in b.owner_team.lower()
            or needle in b.summary.lower()
        ]
    return items


def export_board_report(
    fmt: Literal["json", "csv", "markdown"],
    org_id: str | None = None,
) -> tuple[str, str]:
    """Generate a Fortune-500 Board / ADR compliance report in JSON, CSV, or Markdown."""
    blips = get_blips_for_org(org_id=org_id)
    org_label = org_id or "ent-global-core"
    generated_at = datetime.now(UTC).isoformat()

    if fmt == "json":
        payload = {
            "report_type": "RadarPulse Enterprise Board & ADR Technology Intelligence Report",
            "organization_id": org_label,
            "generated_at": generated_at,
            "summary": {
                "total_technologies": len(blips),
                "approved": sum(1 for b in blips if b.gate_status == "APPROVED"),
                "conditional": sum(1 for b in blips if b.gate_status == "CONDITIONAL"),
                "blocked": sum(1 for b in blips if b.gate_status == "BLOCKED"),
                "total_cves": sum(b.cve_count for b in blips),
            },
            "technologies": [b.model_dump() for b in blips],
        }
        return json.dumps(payload, indent=2), "application/json"

    if fmt == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(
            [
                "blip_id",
                "name",
                "version",
                "quadrant",
                "ring",
                "license_spdx",
                "license_posture",
                "gate_status",
                "cve_count",
                "cvss_max",
                "epss_pct",
                "reachability",
                "adr_ref",
                "owner_team",
            ]
        )
        for b in blips:
            writer.writerow(
                [
                    b.blip_id,
                    b.name,
                    b.version,
                    b.quadrant,
                    b.ring,
                    b.license_spdx,
                    b.license_posture,
                    b.gate_status,
                    b.cve_count,
                    b.cvss_max,
                    b.epss_pct,
                    b.reachability,
                    b.adr_ref,
                    b.owner_team,
                ]
            )
        return buf.getvalue(), "text/csv; charset=utf-8"

    approved = sum(1 for b in blips if b.gate_status == "APPROVED")
    conditional = sum(1 for b in blips if b.gate_status == "CONDITIONAL")
    blocked = sum(1 for b in blips if b.gate_status == "BLOCKED")
    lines = [
        "# RadarPulse Board & ADR Technology Intelligence Report",
        "",
        f"- **Portfolio**: `{org_label}`",
        f"- **Generated (UTC)**: `{generated_at}`",
        f"- **Gate Summary**: {approved} APPROVED | {conditional} CONDITIONAL | {blocked} BLOCKED",
        "",
        "## Technology Radar & License Posture Matrix",
        "",
        "| Technology | Version | Ring | License | Posture | Gate | CVEs | Max CVSS | ADR Ref |",
        "| --- | --- | --- | --- | --- | --- | ---: | ---: | --- |",
    ]
    for b in blips:
        lines.append(
            f"| {b.name} | {b.version} | {b.ring.upper()} | {b.license_spdx} | "
            f"{b.license_posture} | {b.gate_status} | {b.cve_count} | {b.cvss_max:.1f} | {b.adr_ref} |"
        )
    lines.append("")
    return "\n".join(lines), "text/markdown; charset=utf-8"
