import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./styles.css";
import {
  formatZarFromCents,
  type NavView,
  type Organization,
  type PopiaRetention,
  type PricingTier,
  type QuadrantId,
  type RadarBlip,
  type ReceiptItem,
  type RingId,
  type SignalAlert,
  type ThemeMode,
} from "./types";
import { RadarVisualizer } from "./components/RadarVisualizer";
import { ComplianceMatrix } from "./components/ComplianceMatrix";
import { SignalFeed } from "./components/SignalFeed";
import { ReportsPanel } from "./components/ReportsPanel";
import { SettingsPanel } from "./components/SettingsPanel";
import { ReceiptModal, ShortcutsModal } from "./components/Modals";

const RBAC_ROLES = [
  "Principal Enterprise Architect",
  "VP Security & Compliance",
  "Staff Governance Auditor",
] as const;

const NAV_ITEMS: { id: NavView; label: string; short: string; keyHint: string }[] = [
  { id: "radar", label: "Tech Radar", short: "TR", keyHint: "1" },
  { id: "compliance", label: "CVE & License Matrix", short: "CM", keyHint: "2" },
  { id: "signals", label: "Signals & Drift", short: "SD", keyHint: "3" },
  { id: "reports", label: "Board & ADR Reports", short: "BR", keyHint: "4" },
  { id: "settings", label: "Governance & Settings", short: "GS", keyHint: "5" },
];

export function App() {
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [theme, setTheme] = useState<ThemeMode>("obsidian");
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [view, setView] = useState<NavView>("radar");
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [activeOrgId, setActiveOrgId] = useState<string>("ent-global-core");
  const [rbacRole, setRbacRole] = useState<string>(RBAC_ROLES[0]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [ringFilter, setRingFilter] = useState<RingId | "all">("all");
  const [quadrantFilter, setQuadrantFilter] = useState<QuadrantId | "all">("all");
  const [blips, setBlips] = useState<RadarBlip[]>([]);
  const [selectedBlip, setSelectedBlip] = useState<RadarBlip | null>(null);
  const [signals, setSignals] = useState<SignalAlert[]>([]);
  const [receipts, setReceipts] = useState<ReceiptItem[]>([]);
  const [popia, setPopia] = useState<PopiaRetention | null>(null);
  const [pricing, setPricing] = useState<PricingTier | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [apiConnected, setApiConnected] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(true);
  const [shortcutsOpen, setShortcutsOpen] = useState<boolean>(false);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptItem | null>(null);
  const [evalBusy, setEvalBusy] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document
      .querySelector('meta[name="color-scheme"]')
      ?.setAttribute("content", theme === "ivory" ? "light" : "dark");
  }, [theme]);

  const cycleTheme = useCallback(() => {
    setTheme((prev) =>
      prev === "obsidian" ? "ivory" : prev === "ivory" ? "high-contrast" : "obsidian"
    );
  }, []);

  const loadPortfolioData = useCallback(async (orgId: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [orgsRes, blipsRes, signalsRes, receiptsRes, popiaRes, pricingRes] = await Promise.all([
        fetch("/v1/organizations"),
        fetch(`/v1/radar/blips?org_id=${encodeURIComponent(orgId)}`),
        fetch(`/v1/radar/signals?org_id=${encodeURIComponent(orgId)}`),
        fetch("/v1/receipts?limit=25"),
        fetch("/v1/popia/retention"),
        fetch("/v1/pricing"),
      ]);
      if (!orgsRes.ok || !blipsRes.ok) {
        throw new Error("Control plane returned a non-200 response");
      }
      const [orgsJson, blipsJson, signalsJson, receiptsJson, popiaJson, pricingJson] =
        await Promise.all([
          orgsRes.json(),
          blipsRes.json(),
          signalsRes.json(),
          receiptsRes.json(),
          popiaRes.json(),
          pricingRes.json(),
        ]);
      setOrgs(Array.isArray(orgsJson) ? orgsJson : []);
      setBlips(Array.isArray(blipsJson) ? blipsJson : []);
      setSignals(Array.isArray(signalsJson) ? signalsJson : []);
      setReceipts(Array.isArray(receiptsJson) ? receiptsJson : []);
      setPopia(popiaJson ?? null);
      setPricing(pricingJson ?? null);
      setApiConnected(true);
    } catch (err: unknown) {
      setApiConnected(false);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to reach RadarPulse Litestar control plane on :8000"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPortfolioData(activeOrgId);
  }, [activeOrgId, loadPortfolioData]);

  // Global enterprise keyboard navigation
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (event.key === "?" && !inInput) {
        event.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }
      if (inInput) return;

      if (event.key === "/") {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (event.key === "t") {
        cycleTheme();
      } else if (event.key === "1") {
        setView("radar");
      } else if (event.key === "2") {
        setView("compliance");
      } else if (event.key === "3") {
        setView("signals");
      } else if (event.key === "4") {
        setView("reports");
      } else if (event.key === "5") {
        setView("settings");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cycleTheme]);

  const activeOrg = useMemo(
    () => orgs.find((o) => o.org_id === activeOrgId) ?? orgs[0],
    [orgs, activeOrgId]
  );

  const filteredBlips = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return blips.filter((b) => {
      if (ringFilter !== "all" && b.ring !== ringFilter) return false;
      if (quadrantFilter !== "all" && b.quadrant !== quadrantFilter) return false;
      if (
        needle &&
        !b.name.toLowerCase().includes(needle) &&
        !b.license_spdx.toLowerCase().includes(needle) &&
        !b.adr_ref.toLowerCase().includes(needle) &&
        !b.owner_team.toLowerCase().includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [blips, ringFilter, quadrantFilter, searchQuery]);

  const kpis = useMemo(() => {
    const adoptCount = blips.filter((b) => b.ring === "adopt").length;
    const blockedCount = blips.filter((b) => b.gate_status === "BLOCKED").length;
    const openSignals = signals.filter((s) => !s.acknowledged).length;
    const exposureCents = signals
      .filter((s) => !s.acknowledged)
      .reduce((acc, s) => acc + s.estimated_exposure_zar_cents, 0);
    return { adoptCount, blockedCount, openSignals, exposureCents };
  }, [blips, signals]);

  const handleRunEvaluation = useCallback(
    async (workspaceId: string, targetRef: string, quantity: number) => {
      setEvalBusy(true);
      const idemKey = `rp-ui-${Date.now()}-${quantity}`;
      try {
        const res = await fetch("/v1/evaluate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": idemKey,
          },
          body: JSON.stringify({
            workspace_id: workspaceId,
            target_ref: targetRef,
            quantity,
          }),
        });
        if (!res.ok) throw new Error(`Evaluation failed (${res.status})`);
        const data: ReceiptItem = await res.json();
        setReceipts((prev) => [data, ...prev.filter((r) => r.sha256_receipt !== data.sha256_receipt)]);
        setStatusBanner(
          `Audit persisted: ${data.status} | Risk ${data.risk_score}/100 | Receipt ${data.sha256_receipt.slice(0, 12)}`
        );
      } catch (err: unknown) {
        setStatusBanner(err instanceof Error ? err.message : "Evaluation request failed");
      } finally {
        setEvalBusy(false);
      }
    },
    []
  );

  const handleEvaluateBlip = useCallback(
    async (blip: RadarBlip) => {
      const target =
        blip.gate_status === "BLOCKED"
          ? `http://unverified-${blip.blip_id}.internal`
          : `https://registry.pycentric.co.za/${blip.blip_id}@${blip.version}`;
      await handleRunEvaluation(activeOrgId, target, Math.max(1, Math.round(blip.adoption_pct / 10)));
    },
    [activeOrgId, handleRunEvaluation]
  );

  const handleAcknowledgeSignal = useCallback(async (signalId: string) => {
    try {
      const res = await fetch(`/v1/radar/signals/${encodeURIComponent(signalId)}/ack`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Acknowledge failed");
      const updated: SignalAlert = await res.json();
      setSignals((prev) => prev.map((s) => (s.signal_id === signalId ? updated : s)));
      setStatusBanner(`Signal ${signalId} acknowledged and logged to governance stream.`);
    } catch {
      setStatusBanner("Could not acknowledge signal while offline.");
    }
  }, []);

  const [calmMode, setCalmMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem("pycentric_calm_mode") === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.dataset.calm = calmMode ? "true" : "false";
    try {
      window.localStorage.setItem("pycentric_calm_mode", String(calmMode));
    } catch {
      // Ignore storage errors
    }
  }, [calmMode]);

  const themeLabel =
    theme === "obsidian" ? "Obsidian" : theme === "ivory" ? "Ivory" : "High-Contrast";

  return (
    <div className={collapsed ? "app-shell collapsed" : "app-shell"}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <aside className="rail" aria-label="Primary Platform Navigation">
        <div className="brand-lockup">
          <div className="brand-mark-wrap">
            <div className="brand-mark" aria-hidden="true">
              RP
            </div>
            {!collapsed && (
              <div>
                <div className="brand-name">RadarPulse</div>
                <div className="brand-sub">OSS &amp; Tech Radar</div>
              </div>
            )}
          </div>
          <button
            type="button"
            className="btn btn-icon"
            aria-label={collapsed ? "Expand navigation rail" : "Collapse navigation rail"}
            onClick={() => setCollapsed((c) => !c)}
          >
            {collapsed ? ">" : "<"}
          </button>
        </div>

        <nav className="rail-nav">
          {NAV_ITEMS.map((item) => {
            const badgeCount =
              item.id === "radar"
                ? blips.length
                : item.id === "signals"
                  ? kpis.openSignals
                  : undefined;
            return (
              <button
                key={item.id}
                type="button"
                className="rail-item"
                aria-current={view === item.id ? "page" : undefined}
                onClick={() => setView(item.id)}
              >
                <span className="rail-item-left">
                  <span className="mono" style={{ fontSize: 11, color: "var(--brand-accent)", fontWeight: 700 }}>
                    {collapsed ? item.short : item.keyHint}
                  </span>
                  {!collapsed && <span>{item.label}</span>}
                </span>
                {!collapsed && badgeCount !== undefined && (
                  <span className="rail-count tabular">{badgeCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="rail-footer">
            <div className="rail-meta">
              Portfolio: <strong className="mono">{activeOrg?.portfolio_code ?? "GEC-01"}</strong>
            </div>
            <div className="rail-meta">
              Regime: <strong>{activeOrg?.compliance_tier ?? "SOC2 + POPIA"}</strong>
            </div>
          </div>
        )}
      </aside>

      <div className="workspace-col">
        <header className="topbar">
          <div className="topbar-left">
            <select
              aria-label="Select Organization Portfolio"
              className="select-control"
              value={activeOrgId}
              onChange={(e) => {
                setActiveOrgId(e.target.value);
                setSelectedBlip(null);
              }}
            >
              {orgs.length === 0 ? (
                <option value="ent-global-core">Global Enterprise Core (GEC-01)</option>
              ) : (
                orgs.map((o) => (
                  <option key={o.org_id} value={o.org_id}>
                    {o.name} ({o.portfolio_code})
                  </option>
                ))
              )}
            </select>

            <div className="search-wrap">
              <input
                ref={searchRef}
                type="search"
                className="input-control"
                aria-label="Search technologies, SPDX licenses, or ADRs"
                placeholder="Search blips, SPDX, ADRs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <span className="kbd-hint" aria-hidden="true">
                /
              </span>
            </div>
          </div>

          <div className="topbar-right">
            <div className="session-pill" title="Active RBAC Session Role">
              <span className={apiConnected ? "status-dot" : "status-dot degraded"} />
              <select
                aria-label="Session RBAC Role"
                value={rbacRole}
                onChange={(e) => setRbacRole(e.target.value)}
                style={{
                  border: 0,
                  background: "transparent",
                  color: "var(--fg-primary)",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {RBAC_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setCalmMode((prev) => !prev)}
              aria-pressed={calmMode}
              title="Calm Mode (reduce motion & saturate)"
            >
              {calmMode ? "Calm: On" : "Calm"}
            </button>

            <button type="button" className="btn btn-sm" onClick={cycleTheme} aria-label="Switch Theme">
              Theme: {themeLabel}
            </button>

            <button
              type="button"
              className="btn btn-sm"
              aria-label="Keyboard Shortcuts"
              onClick={() => setShortcutsOpen(true)}
            >
              Shortcuts (?)
            </button>
          </div>
        </header>

        <main id="main-content" className="content">
          {showOnboarding && (
            <div className="banner" role="region" aria-label="Enterprise Onboarding Guidance">
              <div style={{ fontSize: 13 }}>
                <strong>Executive Radar Workspace Ready:</strong> Inspect concentric radar blips, verify{" "}
                <span className="mono">[INV-LICENSE-OSI]</span> compliance gates, triage drift signals, or export signed
                Board &amp; ADR packs. Press <kbd>?</kbd> for keyboard navigation.
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setShowOnboarding(false)}
              >
                Dismiss
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="banner banner-error" role="alert">
              <span>Control plane connectivity notice: {errorMsg}</span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => void loadPortfolioData(activeOrgId)}
              >
                Retry Sync
              </button>
            </div>
          )}

          {statusBanner && (
            <div className="banner" role="status" aria-live="polite">
              <span>{statusBanner}</span>
              <button type="button" className="btn btn-sm" onClick={() => setStatusBanner(null)}>
                Clear
              </button>
            </div>
          )}

          <div className="page-header">
            <div>
              <h1 className="page-title">
                {view === "radar" && "Enterprise Technology Intelligence Radar"}
                {view === "compliance" && "CVE & License Posture Compliance Matrix"}
                {view === "signals" && "Ecosystem Signal Feed & Drift Telemetry"}
                {view === "reports" && "Board & Architecture Decision Reports"}
                {view === "settings" && "Governance Policies & Sovereign Controls"}
              </h1>
              <p className="page-subtitle">
                {activeOrg
                  ? `${activeOrg.name} | ${activeOrg.region} | ${activeOrg.active_repos} monitored repositories | ${activeOrg.compliance_tier}`
                  : "Sovereign OSS, CVE reachability, and technology adoption intelligence"}
              </p>
            </div>
            <div className="filter-group">
              <button type="button" className="btn btn-sm" onClick={() => setView("reports")}>
                Export Board Pack
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setView("signals")}
              >
                Run Sovereign Audit
              </button>
            </div>
          </div>

          <section className="kpi-strip" aria-label="Portfolio Governance Metrics">
            <div className="panel kpi-card">
              <span className="kpi-label">Adopt Ring Technologies</span>
              <span className="kpi-value tabular">{kpis.adoptCount}</span>
              <span className="kpi-delta tabular">of {blips.length} tracked portfolio blips</span>
            </div>
            <div className="panel kpi-card">
              <span className="kpi-label">Blocked Policy Gates</span>
              <span
                className="kpi-value tabular"
                style={{ color: kpis.blockedCount > 0 ? "var(--status-fail-fg)" : "var(--status-pass-fg)" }}
              >
                {kpis.blockedCount}
              </span>
              <span className="kpi-delta">AGPL / BSL-1.1 / Reachable CVEs</span>
            </div>
            <div className="panel kpi-card">
              <span className="kpi-label">Open Drift Signals</span>
              <span className="kpi-value tabular">{kpis.openSignals}</span>
              <span className="kpi-delta tabular">
                Est. exposure {formatZarFromCents(kpis.exposureCents)}
              </span>
            </div>
            <div className="panel kpi-card">
              <span className="kpi-label">SQLite WAL Receipts</span>
              <span className="kpi-value tabular">{receipts.length}</span>
              <span className="kpi-delta">SHA-256 tamper-evident ledger</span>
            </div>
          </section>

          {loading ? (
            <section className="panel" aria-busy="true" aria-label="Loading portfolio telemetry">
              <div style={{ display: "grid", gap: "0.75rem" }}>
                <div className="skeleton" style={{ width: "40%" }} />
                <div className="skeleton" style={{ width: "100%", height: 220 }} />
              </div>
            </section>
          ) : (
            <>
              {view === "radar" && (
                <RadarVisualizer
                  blips={filteredBlips}
                  selectedBlip={selectedBlip}
                  onSelectBlip={setSelectedBlip}
                  onEvaluateBlip={(blip) => void handleEvaluateBlip(blip)}
                  ringFilter={ringFilter}
                  onRingFilterChange={setRingFilter}
                  quadrantFilter={quadrantFilter}
                  onQuadrantFilterChange={setQuadrantFilter}
                />
              )}

              {view === "compliance" && (
                <ComplianceMatrix
                  blips={filteredBlips}
                  onEvaluateBlip={(blip) => void handleEvaluateBlip(blip)}
                />
              )}

              {view === "signals" && (
                <SignalFeed
                  signals={signals}
                  receipts={receipts}
                  orgId={activeOrgId}
                  onAcknowledge={handleAcknowledgeSignal}
                  onRunEvaluation={handleRunEvaluation}
                  onInspectReceipt={setActiveReceipt}
                  evalBusy={evalBusy}
                />
              )}

              {view === "reports" && (
                <ReportsPanel org={activeOrg} onNotify={(msg) => setStatusBanner(msg)} />
              )}

              {view === "settings" && (
                <SettingsPanel
                  theme={theme}
                  onThemeChange={setTheme}
                  org={activeOrg}
                  popia={popia}
                  pricing={pricing}
                  onNotify={(msg) => setStatusBanner(msg)}
                />
              )}
            </>
          )}
        </main>

        <footer className="app-footer">
          <span>RadarPulse GA v1.0.0 | Open-Core MIT License | Zero External Telemetry</span>
          <span>PyCentric Enterprise OSS &amp; Tech Radar | POPIA Section 19 Sovereign Execution</span>
        </footer>
      </div>

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <ReceiptModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
    </div>
  );
}
