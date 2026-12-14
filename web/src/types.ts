export type ThemeMode = "obsidian" | "ivory" | "high-contrast";
export type NavView = "radar" | "compliance" | "signals" | "reports" | "settings";
export type QuadrantId = "languages" | "platforms" | "security" | "data_ai";
export type RingId = "adopt" | "trial" | "assess" | "hold";
export type LicensePosture =
  | "osi-permissive"
  | "osi-weak-copyleft"
  | "osi-strong-copyleft"
  | "proprietary-commercial";
export type GateStatus = "APPROVED" | "CONDITIONAL" | "BLOCKED";
export type SignalSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
export type ExportFormat = "markdown" | "json" | "csv";

export interface Organization {
  org_id: string;
  name: string;
  portfolio_code: string;
  region: string;
  compliance_tier: string;
  owner_role: string;
  active_repos: number;
  monthly_spend_zar_cents: number;
}

export interface RadarBlip {
  blip_id: string;
  org_id: string;
  name: string;
  version: string;
  quadrant: QuadrantId;
  ring: RingId;
  movement: "new" | "in" | "out" | "stable";
  license_spdx: string;
  license_posture: LicensePosture;
  gate_status: GateStatus;
  cve_count: number;
  cvss_max: number;
  epss_pct: number;
  reachability: "reachable" | "indirect" | "unreachable" | "none";
  adoption_pct: number;
  adr_ref: string;
  owner_team: string;
  summary: string;
  angle_deg: number;
  radius_norm: number;
}

export interface SignalAlert {
  signal_id: string;
  org_id: string;
  category: "cve" | "license_drift" | "version_drift" | "regulatory";
  severity: SignalSeverity;
  package_name: string;
  title: string;
  impact_summary: string;
  recommended_action: string;
  detected_at: string;
  acknowledged: boolean;
  estimated_exposure_zar_cents: number;
}

export interface ReceiptItem {
  sha256_receipt: string;
  workspace_id: string;
  target_ref: string;
  status: string;
  risk_score: number;
  estimated_value_zar_cents: number;
  estimated_savings_zar_cents: number;
  findings: string[];
  generated_at: string;
}

export interface PopiaRetention {
  act: string;
  retention_days: number;
  pii_encryption: string;
  erasure_sla_ms: number;
}

export interface PricingTier {
  tier_id: string;
  monthly_zar_cents: number;
  monthly_usd_cents: number;
  gross_margin_bps: number;
}

export const QUADRANT_LABELS: Record<QuadrantId, string> = {
  languages: "Languages & Frameworks",
  platforms: "Platforms & Runtime",
  security: "Security & Governance",
  data_ai: "Data & AI Engines",
};

export const RING_LABELS: Record<RingId, string> = {
  adopt: "Adopt",
  trial: "Trial",
  assess: "Assess",
  hold: "Hold",
};

export const POSTURE_LABELS: Record<LicensePosture, string> = {
  "osi-permissive": "OSI Permissive",
  "osi-weak-copyleft": "Weak Copyleft",
  "osi-strong-copyleft": "Strong Copyleft",
  "proprietary-commercial": "Proprietary / BSL",
};

export function formatZarFromCents(cents: number): string {
  const rands = cents / 100;
  return `R${rands.toLocaleString("en-ZA", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}
