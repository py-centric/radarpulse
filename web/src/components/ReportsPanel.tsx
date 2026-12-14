import React, { useEffect, useState } from "react";
import type { ExportFormat, Organization } from "../types";

interface ReportsPanelProps {
  org: Organization | undefined;
  onNotify: (msg: string) => void;
}

export function ReportsPanel({ org, onNotify }: ReportsPanelProps) {
  const [format, setFormat] = useState<ExportFormat>("markdown");
  const [content, setContent] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const orgId = org?.org_id ?? "ent-global-core";

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch(`/v1/radar/export?format=${format}&org_id=${encodeURIComponent(orgId)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`Export API returned ${res.status}`);
        return res.text();
      })
      .then((text) => {
        if (active) setContent(text);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to generate report");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [format, orgId]);

  function handleDownload() {
    const ext = format === "markdown" ? "md" : format;
    const mime =
      format === "json"
        ? "application/json"
        : format === "csv"
          ? "text/csv;charset=utf-8"
          : "text/markdown;charset=utf-8";
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `radarpulse-${orgId}-board-report.${ext}`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify(`Exported ${ext.toUpperCase()} Board & ADR report for ${org?.name ?? orgId}`);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(content);
      onNotify(`Copied ${format.toUpperCase()} report payload to clipboard`);
    } catch {
      onNotify("Clipboard unavailable in headless context; use Download instead");
    }
  }

  return (
    <section className="panel" aria-label="Exportable Board and ADR Reports">
      <div className="toolbar">
        <div>
          <h2 style={{ margin: 0, fontSize: 16 }}>Board &amp; Architecture Decision Record (ADR) Exports</h2>
          <p style={{ margin: "0.15rem 0 0", fontSize: 12, color: "var(--fg-muted)" }}>
            Generate audit-ready OSS governance, license gate, and CVE posture packets for{" "}
            <strong>{org?.name ?? orgId}</strong>.
          </p>
        </div>

        <div className="filter-group">
          <div className="filter-group" role="group" aria-label="Report Format">
            {(["markdown", "json", "csv"] as ExportFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                className="chip"
                aria-pressed={format === fmt}
                onClick={() => setFormat(fmt)}
              >
                {fmt.toUpperCase()}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-sm" onClick={handleCopy} disabled={!content}>
            Copy
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleDownload} disabled={!content}>
            Download .{format === "markdown" ? "md" : format}
          </button>
        </div>
      </div>

      {error ? (
        <div className="banner banner-error" role="alert">
          <span>Report generation error: {error}</span>
        </div>
      ) : loading ? (
        <div style={{ display: "grid", gap: "0.5rem" }} aria-busy="true">
          <div className="skeleton" style={{ width: "60%" }} />
          <div className="skeleton" style={{ width: "90%" }} />
          <div className="skeleton" style={{ width: "80%" }} />
        </div>
      ) : (
        <pre className="code-preview mono" aria-label="Report Preview">
          {content}
        </pre>
      )}
    </section>
  );
}
