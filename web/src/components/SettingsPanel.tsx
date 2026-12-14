import React, { useState } from "react";
import {
  formatZarFromCents,
  type Organization,
  type PopiaRetention,
  type PricingTier,
  type ThemeMode,
} from "../types";

interface SettingsPanelProps {
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
  org: Organization | undefined;
  popia: PopiaRetention | null;
  pricing: PricingTier | null;
  onNotify: (msg: string) => void;
}

export function SettingsPanel({
  theme,
  onThemeChange,
  org,
  popia,
  pricing,
  onNotify,
}: SettingsPanelProps) {
  const [blockStrongCopyleft, setBlockStrongCopyleft] = useState(true);
  const [requireCycloneDx, setRequireCycloneDx] = useState(true);
  const [blockReachableCritical, setBlockReachableCritical] = useState(true);
  const [erasureResult, setErasureResult] = useState<string | null>(null);

  async function handleTestErasure() {
    const ws = org?.org_id ?? "ent-global-core";
    try {
      const res = await fetch(`/v1/identity/revoke?workspace_id=${encodeURIComponent(ws)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      const msg = `Revoked session keys for ${data.workspace_id} in ${data.erasure_elapsed_ms}ms (SLA < 500ms)`;
      setErasureResult(msg);
      onNotify(msg);
    } catch {
      setErasureResult("Erasure endpoint unavailable in offline mode");
    }
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "1.1rem" }}>
      <section className="panel" aria-label="Appearance and Accessibility Settings">
        <h2 style={{ margin: "0 0 0.25rem", fontSize: 16 }}>Display &amp; Contrast Profile</h2>
        <p style={{ margin: "0 0 0.9rem", fontSize: 12, color: "var(--fg-muted)" }}>
          WCAG 2.2 AA/AAA enterprise palettes with 1px structural hairlines and tabular numeric telemetry.
        </p>
        <div className="filter-group" role="group" aria-label="Theme Selection">
          {(
            [
              { id: "obsidian", label: "Obsidian Dark" },
              { id: "ivory", label: "Daylight Ivory" },
              { id: "high-contrast", label: "High-Contrast AAA" },
            ] as { id: ThemeMode; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              className="chip"
              aria-pressed={theme === item.id}
              onClick={() => onThemeChange(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <h3 style={{ margin: "1.25rem 0 0.5rem", fontSize: 14 }}>OSI &amp; Vulnerability Gate Policies</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem", fontSize: 13 }}>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={blockStrongCopyleft}
              onChange={(e) => setBlockStrongCopyleft(e.target.checked)}
            />
            Enforce [INV-LICENSE-OSI]: Auto-block AGPL / GPL / BSL-1.1 dependencies
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={requireCycloneDx}
              onChange={(e) => setRequireCycloneDx(e.target.checked)}
            />
            Require CycloneDX 1.6 VEX attestation on all GA releases
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={blockReachableCritical}
              onChange={(e) => setBlockReachableCritical(e.target.checked)}
            />
            Fail CI merge gates on reachable CVEs with CVSS &gt;= 7.5
          </label>
        </div>
      </section>

      <section className="panel" aria-label="POPIA Compliance and Commercial Tier">
        <h2 style={{ margin: "0 0 0.25rem", fontSize: 16 }}>POPIA Section 19 &amp; Sovereign SLA</h2>
        <p style={{ margin: "0 0 0.9rem", fontSize: 12, color: "var(--fg-muted)" }}>
          Cryptographic retention controls and integer minor-unit commercial telemetry.
        </p>

        <div className="inspector-grid">
          <div className="kv-box">
            <div className="kv-label">Statutory Regime</div>
            <div className="kv-val">{popia?.act ?? "POPIA Act 4 of 2013"}</div>
          </div>
          <div className="kv-box">
            <div className="kv-label">Erasure SLA</div>
            <div className="kv-val tabular">&lt; {popia?.erasure_sla_ms ?? 500} ms</div>
          </div>
          <div className="kv-box">
            <div className="kv-label">PII Cipher</div>
            <div className="kv-val mono" style={{ fontSize: 12 }}>
              {popia?.pii_encryption ?? "Fernet-AES128-CBC-HMAC-SHA256"}
            </div>
          </div>
          <div className="kv-box">
            <div className="kv-label">Sovereign Tier</div>
            <div className="kv-val tabular">
              {pricing ? `${formatZarFromCents(pricing.monthly_zar_cents)}/mo` : "R6,200/mo"}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", marginTop: "0.9rem" }}>
          <button type="button" className="btn btn-sm" onClick={handleTestErasure}>
            Verify Cryptographic Erasure SLA
          </button>
          {erasureResult && (
            <span className="badge badge-pass" role="status">
              {erasureResult}
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
