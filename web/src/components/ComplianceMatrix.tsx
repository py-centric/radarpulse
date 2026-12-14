import React, { useMemo, useState } from "react";
import {
  POSTURE_LABELS,
  RING_LABELS,
  type GateStatus,
  type LicensePosture,
  type RadarBlip,
} from "../types";

interface ComplianceMatrixProps {
  blips: RadarBlip[];
  onEvaluateBlip: (blip: RadarBlip) => void;
}

function gateBadge(status: GateStatus): string {
  if (status === "APPROVED") return "badge badge-pass";
  if (status === "CONDITIONAL") return "badge badge-warn";
  return "badge badge-fail";
}

function postureBadge(posture: LicensePosture): string {
  if (posture === "osi-permissive") return "badge badge-pass";
  if (posture === "osi-weak-copyleft") return "badge badge-warn";
  return "badge badge-fail";
}

export function ComplianceMatrix({ blips, onEvaluateBlip }: ComplianceMatrixProps) {
  const [postureFilter, setPostureFilter] = useState<LicensePosture | "all">("all");
  const [gateFilter, setGateFilter] = useState<GateStatus | "all">("all");
  const [onlyVulnerable, setOnlyVulnerable] = useState<boolean>(false);

  const filtered = useMemo(() => {
    return blips.filter((b) => {
      if (postureFilter !== "all" && b.license_posture !== postureFilter) return false;
      if (gateFilter !== "all" && b.gate_status !== gateFilter) return false;
      if (onlyVulnerable && b.cve_count === 0) return false;
      return true;
    });
  }, [blips, postureFilter, gateFilter, onlyVulnerable]);

  const counts = useMemo(() => {
    return {
      approved: blips.filter((b) => b.gate_status === "APPROVED").length,
      conditional: blips.filter((b) => b.gate_status === "CONDITIONAL").length,
      blocked: blips.filter((b) => b.gate_status === "BLOCKED").length,
      reachableCves: blips
        .filter((b) => b.reachability === "reachable")
        .reduce((acc, b) => acc + b.cve_count, 0),
    };
  }, [blips]);

  return (
    <section className="panel" aria-label="CVE and License Posture Compliance Matrix">
      <div className="toolbar">
        <div className="filter-group" role="group" aria-label="Gate Status Filter">
          <button
            type="button"
            className="chip"
            aria-pressed={gateFilter === "all"}
            onClick={() => setGateFilter("all")}
          >
            All Gates ({blips.length})
          </button>
          <button
            type="button"
            className="chip"
            aria-pressed={gateFilter === "APPROVED"}
            onClick={() => setGateFilter("APPROVED")}
          >
            Approved ({counts.approved})
          </button>
          <button
            type="button"
            className="chip"
            aria-pressed={gateFilter === "CONDITIONAL"}
            onClick={() => setGateFilter("CONDITIONAL")}
          >
            Conditional ({counts.conditional})
          </button>
          <button
            type="button"
            className="chip"
            aria-pressed={gateFilter === "BLOCKED"}
            onClick={() => setGateFilter("BLOCKED")}
          >
            Blocked ({counts.blocked})
          </button>
        </div>

        <div className="filter-group">
          <select
            aria-label="Filter by License Posture"
            className="select-control"
            value={postureFilter}
            onChange={(e) => setPostureFilter(e.target.value as LicensePosture | "all")}
          >
            <option value="all">All License Postures</option>
            <option value="osi-permissive">OSI Permissive (MIT / Apache-2.0)</option>
            <option value="osi-weak-copyleft">Weak Copyleft (LGPL / MPL)</option>
            <option value="osi-strong-copyleft">Strong Copyleft (AGPL / GPL)</option>
            <option value="proprietary-commercial">Proprietary / BSL-1.1</option>
          </select>
          <button
            type="button"
            className="chip"
            aria-pressed={onlyVulnerable}
            onClick={() => setOnlyVulnerable((v) => !v)}
          >
            CVEs Only ({counts.reachableCves} Reachable)
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: 0, fontWeight: 600, color: "var(--fg-primary)" }}>
            No dependencies match the selected compliance posture filters.
          </p>
          <p style={{ margin: "0.35rem 0 0.85rem", fontSize: 12 }}>
            Adjust the gate status, license tier, or CVE filter to view the full matrix.
          </p>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setPostureFilter("all");
              setGateFilter("all");
              setOnlyVulnerable(false);
            }}
          >
            Reset Matrix Filters
          </button>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Technology</th>
                <th scope="col">Ring</th>
                <th scope="col">SPDX</th>
                <th scope="col">License Posture</th>
                <th scope="col">CVEs</th>
                <th scope="col">CVSS / EPSS</th>
                <th scope="col">Reachability</th>
                <th scope="col">Policy Gate</th>
                <th scope="col">ADR</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.blip_id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{item.name}</div>
                    <div className="mono tabular" style={{ fontSize: 11, color: "var(--fg-muted)" }}>
                      v{item.version} | {item.owner_team}
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-info">{RING_LABELS[item.ring]}</span>
                  </td>
                  <td className="mono">{item.license_spdx}</td>
                  <td>
                    <span className={postureBadge(item.license_posture)}>
                      {POSTURE_LABELS[item.license_posture]}
                    </span>
                  </td>
                  <td className="tabular" style={{ fontWeight: 600 }}>
                    {item.cve_count}
                  </td>
                  <td className="tabular mono">
                    {item.cvss_max.toFixed(1)} / {item.epss_pct.toFixed(1)}%
                  </td>
                  <td>
                    <span
                      className={
                        item.reachability === "reachable"
                          ? "badge badge-fail"
                          : item.reachability === "indirect"
                            ? "badge badge-warn"
                            : "badge badge-pass"
                      }
                    >
                      {item.reachability.toUpperCase()}
                    </span>
                  </td>
                  <td>
                    <span className={gateBadge(item.gate_status)}>{item.gate_status}</span>
                  </td>
                  <td className="mono" style={{ fontSize: 12 }}>
                    {item.adr_ref}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onEvaluateBlip(item)}
                    >
                      Audit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
