import React, { useMemo, useState } from "react";
import {
  formatZarFromCents,
  type ReceiptItem,
  type SignalAlert,
  type SignalSeverity,
} from "../types";

interface SignalFeedProps {
  signals: SignalAlert[];
  receipts: ReceiptItem[];
  orgId: string;
  onAcknowledge: (signalId: string) => Promise<void>;
  onRunEvaluation: (workspaceId: string, targetRef: string, quantity: number) => Promise<void>;
  onInspectReceipt: (receipt: ReceiptItem) => void;
  evalBusy: boolean;
}

function severityBadge(sev: SignalSeverity): string {
  if (sev === "CRITICAL" || sev === "HIGH") return "badge badge-fail";
  if (sev === "MEDIUM") return "badge badge-warn";
  return "badge badge-info";
}

export function SignalFeed({
  signals,
  receipts,
  orgId,
  onAcknowledge,
  onRunEvaluation,
  onInspectReceipt,
  evalBusy,
}: SignalFeedProps) {
  const [sevFilter, setSevFilter] = useState<SignalSeverity | "all">("all");
  const [workspaceId, setWorkspaceId] = useState<string>(orgId);
  const [targetRef, setTargetRef] = useState<string>("https://registry.enterprise.co.za/pkg/litestar");
  const [quantity, setQuantity] = useState<number>(4);

  const visibleSignals = useMemo(() => {
    if (sevFilter === "all") return signals;
    return signals.filter((s) => s.severity === sevFilter);
  }, [signals, sevFilter]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onRunEvaluation(workspaceId, targetRef, quantity);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
      <section className="panel" aria-label="Ecosystem Signal Feed and Dependency Drift Alerts">
        <div className="toolbar">
          <div>
            <h2 style={{ margin: 0, fontSize: 16 }}>Ecosystem Signal Feed &amp; Dependency Drift</h2>
            <p style={{ margin: "0.15rem 0 0", fontSize: 12, color: "var(--fg-muted)" }}>
              Real-time CVE reachability, upstream license re-licensing, and regulatory drift alerts
            </p>
          </div>
          <div className="filter-group" role="group" aria-label="Filter Signals by Severity">
            {(["all", "CRITICAL", "HIGH", "MEDIUM", "LOW"] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                className="chip"
                aria-pressed={sevFilter === sev}
                onClick={() => setSevFilter(sev)}
              >
                {sev === "all" ? `All (${signals.length})` : sev}
              </button>
            ))}
          </div>
        </div>

        {visibleSignals.length === 0 ? (
          <div className="empty-state">No drift signals match the selected severity filter.</div>
        ) : (
          <div className="signal-list">
            {visibleSignals.map((sig) => (
              <article key={sig.signal_id} className="signal-card">
                <div className="signal-card-top">
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                    <span className={severityBadge(sig.severity)}>{sig.severity}</span>
                    <span className="badge badge-info">{sig.category.replace("_", " ").toUpperCase()}</span>
                    <span className="mono" style={{ fontSize: 12, color: "var(--fg-secondary)" }}>
                      {sig.package_name}
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                    <span className="tabular" style={{ fontSize: 12, color: "var(--fg-muted)" }}>
                      Est. Exposure: <strong>{formatZarFromCents(sig.estimated_exposure_zar_cents)}</strong>
                    </span>
                    {sig.acknowledged ? (
                      <span className="badge badge-pass">ACKNOWLEDGED</span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onAcknowledge(sig.signal_id)}
                      >
                        Acknowledge
                      </button>
                    )}
                  </div>
                </div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{sig.title}</div>
                <div style={{ fontSize: 12.5, color: "var(--fg-secondary)" }}>{sig.impact_summary}</div>
                <div style={{ fontSize: 12, color: "var(--fg-muted)" }}>
                  <strong style={{ color: "var(--fg-primary)" }}>Remediation:</strong> {sig.recommended_action}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="panel" aria-label="Sovereign Target Evaluation Workbench">
        <h2 style={{ margin: "0 0 0.25rem", fontSize: 16 }}>Sovereign Target &amp; Diff Evaluation</h2>
        <p style={{ margin: "0 0 0.9rem", fontSize: 12, color: "var(--fg-muted)" }}>
          Execute an idempotent compliance and price-diff evaluation persisted to the SQLite WAL SHA-256 ledger.
        </p>

        <form className="eval-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="eval-workspace">Workspace / Portfolio</label>
            <input
              id="eval-workspace"
              className="input-control"
              value={workspaceId}
              onChange={(e) => setWorkspaceId(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="eval-target">Target Package or Endpoint Reference</label>
            <input
              id="eval-target"
              className="input-control"
              value={targetRef}
              onChange={(e) => setTargetRef(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="eval-qty">Workloads</label>
            <input
              id="eval-qty"
              type="number"
              min={1}
              max={500}
              className="input-control tabular"
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={evalBusy}>
            {evalBusy ? "Evaluating..." : "Execute Evaluation"}
          </button>
        </form>

        <div style={{ marginTop: "1rem" }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Status</th>
                  <th scope="col">Workspace</th>
                  <th scope="col">Target Reference</th>
                  <th scope="col">Risk Score</th>
                  <th scope="col">Evaluated Value</th>
                  <th scope="col">SHA-256 Receipt</th>
                  <th scope="col">Inspect</th>
                </tr>
              </thead>
              <tbody>
                {receipts.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ color: "var(--fg-muted)", textAlign: "center", padding: "1.5rem" }}>
                      No evaluation receipts logged in this session. Submit a target above to write an immutable SQLite WAL receipt.
                    </td>
                  </tr>
                ) : (
                  receipts.map((item) => (
                    <tr key={item.sha256_receipt}>
                      <td>
                        <span className={item.status === "PASS" ? "badge badge-pass" : "badge badge-warn"}>
                          {item.status}
                        </span>
                      </td>
                      <td className="mono">{item.workspace_id}</td>
                      <td>{item.target_ref}</td>
                      <td className="tabular">{item.risk_score}/100</td>
                      <td className="tabular">{formatZarFromCents(item.estimated_value_zar_cents)}</td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {item.sha256_receipt.slice(0, 14)}...
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onInspectReceipt(item)}
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
