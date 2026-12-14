import React, { useMemo, useState } from "react";
import {
  QUADRANT_LABELS,
  RING_LABELS,
  POSTURE_LABELS,
  type QuadrantId,
  type RadarBlip,
  type RingId,
} from "../types";

interface RadarVisualizerProps {
  blips: RadarBlip[];
  selectedBlip: RadarBlip | null;
  onSelectBlip: (blip: RadarBlip) => void;
  onEvaluateBlip: (blip: RadarBlip) => void;
  ringFilter: RingId | "all";
  onRingFilterChange: (ring: RingId | "all") => void;
  quadrantFilter: QuadrantId | "all";
  onQuadrantFilterChange: (quadrant: QuadrantId | "all") => void;
}

const CX = 280;
const CY = 280;
const MAX_R = 236;
const RINGS: { id: RingId; label: string; r: number }[] = [
  { id: "adopt", label: "ADOPT", r: MAX_R * 0.34 },
  { id: "trial", label: "TRIAL", r: MAX_R * 0.6 },
  { id: "assess", label: "ASSESS", r: MAX_R * 0.8 },
  { id: "hold", label: "HOLD", r: MAX_R },
];

function gateColor(status: RadarBlip["gate_status"]): string {
  if (status === "APPROVED") return "var(--status-pass-fg)";
  if (status === "CONDITIONAL") return "var(--status-warn-fg)";
  return "var(--status-fail-fg)";
}

function gateBadgeClass(status: RadarBlip["gate_status"]): string {
  if (status === "APPROVED") return "badge badge-pass";
  if (status === "CONDITIONAL") return "badge badge-warn";
  return "badge badge-fail";
}

export function RadarVisualizer({
  blips,
  selectedBlip,
  onSelectBlip,
  onEvaluateBlip,
  ringFilter,
  onRingFilterChange,
  quadrantFilter,
  onQuadrantFilterChange,
}: RadarVisualizerProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const positioned = useMemo(() => {
    return blips.map((b, idx) => {
      const rad = (b.angle_deg * Math.PI) / 180;
      const dist = Math.min(Math.max(b.radius_norm, 0.1), 0.94) * MAX_R;
      const x = CX + Math.cos(rad) * dist;
      const y = CY - Math.sin(rad) * dist;
      return { blip: b, x, y, index: idx + 1 };
    });
  }, [blips]);

  const active = selectedBlip ?? blips[0] ?? null;

  return (
    <div className="radar-layout">
      <section className="panel" aria-label="Interactive Technology Radar Visualizer">
        <div className="toolbar">
          <div className="filter-group" role="group" aria-label="Filter by Ring">
            <button
              type="button"
              className="chip"
              aria-pressed={ringFilter === "all"}
              onClick={() => onRingFilterChange("all")}
            >
              All Rings ({blips.length})
            </button>
            {(["adopt", "trial", "assess", "hold"] as RingId[]).map((r) => (
              <button
                key={r}
                type="button"
                className="chip"
                aria-pressed={ringFilter === r}
                onClick={() => onRingFilterChange(r)}
              >
                {RING_LABELS[r]}
              </button>
            ))}
          </div>
          <select
            aria-label="Filter by Quadrant"
            className="select-control"
            value={quadrantFilter}
            onChange={(e) => onQuadrantFilterChange(e.target.value as QuadrantId | "all")}
          >
            <option value="all">All Quadrants</option>
            {(Object.keys(QUADRANT_LABELS) as QuadrantId[]).map((q) => (
              <option key={q} value={q}>
                {QUADRANT_LABELS[q]}
              </option>
            ))}
          </select>
        </div>

        <div className="radar-svg-wrap">
          <svg
            viewBox="0 0 560 560"
            className="radar-svg"
            role="img"
            aria-label="Enterprise Technology Radar Quadrant Plot"
          >
            {/* Concentric Ring Surfaces */}
            {[...RINGS].reverse().map((ring, revIdx) => {
              const fillIdx = 3 - revIdx;
              return (
                <circle
                  key={ring.id}
                  cx={CX}
                  cy={CY}
                  r={ring.r}
                  fill={`var(--radar-ring-fill-${fillIdx})`}
                  stroke="var(--hairline-strong)"
                  strokeWidth="1"
                />
              );
            })}

            {/* Quadrant Hairline Axes */}
            <line x1={CX - MAX_R} y1={CY} x2={CX + MAX_R} y2={CY} stroke="var(--hairline-strong)" strokeWidth="1" />
            <line x1={CX} y1={CY - MAX_R} x2={CX} y2={CY + MAX_R} stroke="var(--hairline-strong)" strokeWidth="1" />

            {/* Quadrant Titles */}
            <text x={CX + MAX_R - 6} y={28} textAnchor="end" fill="var(--fg-muted)" fontSize="11" fontWeight="600">
              LANGUAGES &amp; FRAMEWORKS
            </text>
            <text x={CX - MAX_R + 6} y={28} textAnchor="start" fill="var(--fg-muted)" fontSize="11" fontWeight="600">
              PLATFORMS &amp; RUNTIME
            </text>
            <text x={CX - MAX_R + 6} y={544} textAnchor="start" fill="var(--fg-muted)" fontSize="11" fontWeight="600">
              SECURITY &amp; GOVERNANCE
            </text>
            <text x={CX + MAX_R - 6} y={544} textAnchor="end" fill="var(--fg-muted)" fontSize="11" fontWeight="600">
              DATA &amp; AI ENGINES
            </text>

            {/* Ring Labels along horizontal axis */}
            {RINGS.map((ring, idx) => {
              const prevR = idx === 0 ? 0 : RINGS[idx - 1].r;
              const midR = (prevR + ring.r) / 2;
              return (
                <text
                  key={ring.id}
                  x={CX + midR}
                  y={CY - 5}
                  textAnchor="middle"
                  fill="var(--fg-muted)"
                  fontSize="9.5"
                  fontWeight="700"
                  letterSpacing="0.06em"
                >
                  {ring.label}
                </text>
              );
            })}

            {/* Interactive Blips */}
            {positioned.map(({ blip, x, y, index }) => {
              const isSelected = active?.blip_id === blip.blip_id;
              const isHovered = hoveredId === blip.blip_id;
              const color = gateColor(blip.gate_status);

              return (
                <g
                  key={blip.blip_id}
                  transform={`translate(${x}, ${y})`}
                  style={{ cursor: "pointer" }}
                  tabIndex={0}
                  role="button"
                  aria-label={`${blip.name} (${RING_LABELS[blip.ring]}, ${blip.gate_status})`}
                  onClick={() => onSelectBlip(blip)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectBlip(blip);
                    }
                  }}
                  onMouseEnter={() => setHoveredId(blip.blip_id)}
                  onMouseLeave={() => setHoveredId(null)}
                >
                  {(isSelected || isHovered) && (
                    <circle r="15" fill="none" stroke="var(--brand-accent)" strokeWidth="2" />
                  )}
                  {blip.movement === "in" ? (
                    <polygon points="0,-10 10,8 -10,8" fill={color} stroke="var(--bg-page)" strokeWidth="1.5" />
                  ) : blip.movement === "out" ? (
                    <polygon points="0,10 10,-8 -10,-8" fill={color} stroke="var(--bg-page)" strokeWidth="1.5" />
                  ) : blip.movement === "new" ? (
                    <polygon points="0,-10 10,0 0,10 -10,0" fill={color} stroke="var(--bg-page)" strokeWidth="1.5" />
                  ) : (
                    <circle r="9" fill={color} stroke="var(--bg-page)" strokeWidth="1.5" />
                  )}
                  <text
                    y="3.5"
                    textAnchor="middle"
                    fill="#0b0f19"
                    fontSize="9"
                    fontWeight="800"
                    className="tabular"
                    style={{ pointerEvents: "none" }}
                  >
                    {index}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="radar-legend" aria-label="Radar Symbol Legend">
            <span className="legend-item">
              <span className="legend-swatch" style={{ background: "var(--status-pass-fg)" }} />
              Approved
            </span>
            <span className="legend-item">
              <span className="legend-swatch" style={{ background: "var(--status-warn-fg)" }} />
              Conditional
            </span>
            <span className="legend-item">
              <span className="legend-swatch" style={{ background: "var(--status-fail-fg)" }} />
              Blocked
            </span>
            <span className="legend-item">Circle: Stable</span>
            <span className="legend-item">Diamond: New</span>
            <span className="legend-item">Triangle Up: Moved In</span>
            <span className="legend-item">Triangle Down: Moved Out</span>
          </div>
        </div>
      </section>

      <aside className="panel" aria-label="Selected Technology Blip Inspector">
        {!active ? (
          <div className="empty-state">
            <p style={{ margin: 0, fontWeight: 600, color: "var(--fg-primary)" }}>
              No technologies match the active radar filter.
            </p>
            <p style={{ margin: "0.35rem 0 0.85rem", fontSize: 12 }}>
              Reset ring or quadrant filters to inspect portfolio technologies.
            </p>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                onRingFilterChange("all");
                onQuadrantFilterChange("all");
              }}
            >
              Reset Radar Filters
            </button>
          </div>
        ) : (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem" }}>
              <div>
                <div style={{ fontSize: 11, color: "var(--fg-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  {QUADRANT_LABELS[active.quadrant]} / {RING_LABELS[active.ring]}
                </div>
                <h2 style={{ margin: "0.2rem 0 0", fontSize: 18, letterSpacing: "-0.02em" }}>
                  {active.name}{" "}
                  <span className="mono tabular" style={{ fontSize: 12, color: "var(--fg-muted)", fontWeight: 500 }}>
                    v{active.version}
                  </span>
                </h2>
              </div>
              <span className={gateBadgeClass(active.gate_status)}>{active.gate_status}</span>
            </div>

            <p style={{ margin: "0.75rem 0", color: "var(--fg-secondary)", fontSize: 13 }}>
              {active.summary}
            </p>

            <div className="inspector-grid">
              <div className="kv-box">
                <div className="kv-label">SPDX License</div>
                <div className="kv-val mono">{active.license_spdx}</div>
              </div>
              <div className="kv-box">
                <div className="kv-label">License Posture</div>
                <div className="kv-val">{POSTURE_LABELS[active.license_posture]}</div>
              </div>
              <div className="kv-box">
                <div className="kv-label">CVEs / Max CVSS</div>
                <div className="kv-val tabular">
                  {active.cve_count} / {active.cvss_max.toFixed(1)}
                </div>
              </div>
              <div className="kv-box">
                <div className="kv-label">EPSS / Reachability</div>
                <div className="kv-val tabular">
                  {active.epss_pct.toFixed(1)}% ({active.reachability})
                </div>
              </div>
              <div className="kv-box">
                <div className="kv-label">Portfolio Adoption</div>
                <div className="kv-val tabular">{active.adoption_pct}%</div>
              </div>
              <div className="kv-box">
                <div className="kv-label">Architecture Decision</div>
                <div className="kv-val mono">{active.adr_ref}</div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginTop: "0.85rem", paddingTop: "0.85rem", borderTop: "1px solid var(--hairline)" }}>
              <span style={{ fontSize: 12, color: "var(--fg-muted)" }}>
                Owner: <strong style={{ color: "var(--fg-primary)" }}>{active.owner_team}</strong>
              </span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onEvaluateBlip(active)}
              >
                Run Sovereign Audit
              </button>
            </div>

            <div style={{ marginTop: "1.1rem" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--fg-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.45rem" }}>
                Indexed Portfolio Blips ({blips.length})
              </div>
              <div style={{ maxHeight: 210, overflowY: "auto", border: "1px solid var(--hairline)", borderRadius: 6 }}>
                {blips.map((b, i) => (
                  <button
                    key={b.blip_id}
                    type="button"
                    onClick={() => onSelectBlip(b)}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "0.5rem",
                      padding: "0.45rem 0.65rem",
                      border: 0,
                      borderBottom: "1px solid var(--hairline)",
                      background: active.blip_id === b.blip_id ? "var(--brand-soft)" : "transparent",
                      color: "var(--fg-primary)",
                      cursor: "pointer",
                      fontSize: 12.5,
                      textAlign: "left",
                    }}
                  >
                    <span className="tabular">
                      <strong className="mono" style={{ color: "var(--fg-muted)", marginRight: 6 }}>
                        {String(i + 1).padStart(2, "0")}
                      </strong>
                      {b.name}
                    </span>
                    <span className={gateBadgeClass(b.gate_status)}>{b.ring.toUpperCase()}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
