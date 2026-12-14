import React, { useEffect, useRef } from "react";
import { formatZarFromCents, type ReceiptItem } from "../types";

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  const ref = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    if (!open && dlg.open) dlg.close();
  }, [open]);

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="shortcuts-title">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
        <h2 id="shortcuts-title" style={{ margin: 0, fontSize: 16 }}>
          Keyboard Shortcuts
        </h2>
        <button type="button" className="btn btn-sm" onClick={onClose}>
          Close (Esc)
        </button>
      </div>
      <div>
        <div className="shortcut-row">
          <span>Navigate to Tech Radar Quadrant</span>
          <kbd>1</kbd>
        </div>
        <div className="shortcut-row">
          <span>Navigate to CVE &amp; License Matrix</span>
          <kbd>2</kbd>
        </div>
        <div className="shortcut-row">
          <span>Navigate to Signals &amp; Drift Feed</span>
          <kbd>3</kbd>
        </div>
        <div className="shortcut-row">
          <span>Navigate to Board &amp; ADR Reports</span>
          <kbd>4</kbd>
        </div>
        <div className="shortcut-row">
          <span>Navigate to Governance &amp; Settings</span>
          <kbd>5</kbd>
        </div>
        <div className="shortcut-row">
          <span>Focus Global Portfolio Search</span>
          <kbd>/</kbd>
        </div>
        <div className="shortcut-row">
          <span>Cycle Theme (Obsidian / Ivory / High-Contrast)</span>
          <kbd>t</kbd>
        </div>
        <div className="shortcut-row">
          <span>Open or Close Keyboard Shortcuts</span>
          <kbd>?</kbd>
        </div>
      </div>
    </dialog>
  );
}

interface ReceiptModalProps {
  receipt: ReceiptItem | null;
  onClose: () => void;
}

export function ReceiptModal({ receipt, onClose }: ReceiptModalProps) {
  const ref = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (receipt && !dlg.open) dlg.showModal();
    if (!receipt && dlg.open) dlg.close();
  }, [receipt]);

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="receipt-modal-title">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
        <h2 id="receipt-modal-title" style={{ margin: 0, fontSize: 16 }}>
          Immutable SHA-256 Evaluation Receipt
        </h2>
        <button type="button" className="btn btn-sm" onClick={onClose}>
          Close
        </button>
      </div>
      {receipt && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem", fontSize: 13 }}>
          <div className="kv-box">
            <div className="kv-label">SHA-256 Digest</div>
            <div className="mono" style={{ fontSize: 11.5, wordBreak: "break-all", marginTop: 2 }}>
              {receipt.sha256_receipt}
            </div>
          </div>
          <div className="inspector-grid" style={{ margin: 0 }}>
            <div className="kv-box">
              <div className="kv-label">Status &amp; Risk</div>
              <div className="kv-val tabular">
                {receipt.status} ({receipt.risk_score}/100)
              </div>
            </div>
            <div className="kv-box">
              <div className="kv-label">Evaluated Value</div>
              <div className="kv-val tabular">{formatZarFromCents(receipt.estimated_value_zar_cents)}</div>
            </div>
          </div>
          <div>
            <div className="kv-label" style={{ marginBottom: 4 }}>
              Verification Findings
            </div>
            <ul style={{ margin: 0, paddingLeft: "1.15rem", color: "var(--fg-secondary)" }}>
              {receipt.findings.map((finding, idx) => (
                <li key={idx}>{finding}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </dialog>
  );
}
