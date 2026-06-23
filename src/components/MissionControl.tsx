import { useMemo, useState } from "react";
import { useSquadStore } from "@/store/useSquadStore";
import { useMissionData } from "@/hooks/useMissionData";
import type { Agent } from "@/types/state";
import "@/styles/mission.css";

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function elapsed(startedAt: string | null): string {
  if (!startedAt) return "--:--:--";
  const secs = Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);
  const h = String(Math.floor(secs / 3600)).padStart(2, "0");
  const m = String(Math.floor((secs % 3600) / 60)).padStart(2, "0");
  const s = String(secs % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function fmt(n: number, dec = 4): string {
  return n.toFixed(dec);
}

// ─── SUB-COMPONENTS ───────────────────────────────────────────────────────────

function AgentRow({ agent }: { agent: Agent }) {
  const statusColor: Record<string, string> = {
    working:   "var(--mc-cyan)",
    delivering:"var(--mc-amber)",
    done:      "var(--mc-green)",
    idle:      "var(--mc-dim)",
    checkpoint:"var(--mc-amber)",
  };
  const color = statusColor[agent.status] ?? "var(--mc-dim)";
  const isWorking = agent.status === "working";

  return (
    <div className="mc-agent-row" style={{ borderLeft: `2px solid ${color}` }}>
      <span className="mc-agent-icon">{agent.icon}</span>
      <span className="mc-agent-name">{agent.name}</span>
      <span
        className={`mc-agent-status ${isWorking ? "mc-blink" : ""}`}
        style={{ color }}
      >
        {agent.status.toUpperCase()}
      </span>
    </div>
  );
}

function SquadPanel({ title, squadCode, side }: { title: string; squadCode: string; side: "left" | "right" }) {
  const squadState = useSquadStore((s) => s.activeStates.get(squadCode));
  const agents     = squadState?.agents ?? [];
  const status     = squadState?.status ?? "idle";

  const statusColor = status === "running" ? "var(--mc-cyan)" :
                      status === "completed" ? "var(--mc-green)" : "var(--mc-dim)";

  return (
    <div className={`mc-squad-panel mc-squad-${side}`}>
      <div className="mc-panel-header">
        <span className="mc-panel-title">{title}</span>
        <span className="mc-panel-status" style={{ color: statusColor }}>
          {status.toUpperCase()}
        </span>
      </div>
      <div className="mc-panel-scanline" />
      <div className="mc-agents-list">
        {agents.length === 0 ? (
          <div className="mc-empty">EM ESPERA</div>
        ) : (
          agents.map((a) => <AgentRow key={a.id} agent={a} />)
        )}
      </div>
      {squadState && (
        <div className="mc-step-indicator">
          <span className="mc-step-label">STEP</span>
          <div className="mc-step-bar">
            <div
              className="mc-step-fill"
              style={{ width: `${(squadState.step.current / Math.max(squadState.step.total, 1)) * 100}%` }}
            />
          </div>
          <span className="mc-step-num">{squadState.step.current}/{squadState.step.total}</span>
        </div>
      )}
    </div>
  );
}

function MainDisplay() {
  const activeStates = useSquadStore((s) => s.activeStates);
  const runtime = useMissionData();

  const running = useMemo(() =>
    [...activeStates.entries()].find(([, v]) => v.status === "running"),
    [activeStates]
  );

  const [squadCode, squadState] = running ?? [null, null];
  const interrupt = runtime.systemFlags?.INTERRUPT_PROTOCOL ?? false;
  const globalStatus = runtime.systemFlags?.global_status ?? "RUNNING";

  return (
    <div className="mc-main-display">
      {/* Top bar inside main display */}
      <div className="mc-main-header">
        <span className="mc-main-title">OPERAÇÃO ATIVA</span>
        {squadState && (
          <span className="mc-elapsed mc-blink-slow">
            T+ {elapsed(squadState.startedAt)}
          </span>
        )}
      </div>

      {interrupt && (
        <div className="mc-interrupt-banner mc-blink">
          ⚠ INTERRUPT PROTOCOL — GUTO PROCESSANDO ORDEM DO DIRETOR
        </div>
      )}

      {globalStatus === "BUDGET_REACHED_LOCK" && (
        <div className="mc-budget-banner mc-blink">
          ⛔ BUDGET_REACHED_LOCK — OPERAÇÕES SUSPENSAS
        </div>
      )}

      {squadState ? (
        <>
          <div className="mc-active-squad">
            <span className="mc-label">SQUAD</span>
            <span className="mc-value-large">{squadCode?.toUpperCase()}</span>
          </div>

          <div className="mc-step-main">
            <div className="mc-step-bar-main">
              <div
                className="mc-step-fill-main"
                style={{ width: `${(squadState.step.current / Math.max(squadState.step.total, 1)) * 100}%` }}
              />
            </div>
            <div className="mc-step-info">
              <span>{squadState.step.label || "—"}</span>
              <span>{squadState.step.current} / {squadState.step.total}</span>
            </div>
          </div>

          {squadState.handoff && (
            <div className="mc-handoff">
              <span className="mc-label">HANDOFF</span>
              <span className="mc-handoff-msg">
                {squadState.handoff.from} → {squadState.handoff.to}: {squadState.handoff.message}
              </span>
            </div>
          )}

          {/* Working agents highlight */}
          <div className="mc-working-agents">
            {squadState.agents.filter(a => a.status === "working").map(a => (
              <div key={a.id} className="mc-working-badge mc-blink">
                {a.icon} {a.name.split(" ")[0]}
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="mc-idle-state">
          <div className="mc-idle-icon">🛸</div>
          <div className="mc-idle-text">AGUARDANDO MISSÃO</div>
          <div className="mc-idle-sub">
            {[...activeStates.values()].filter(v => v.status === "completed").length} missões concluídas
          </div>
        </div>
      )}

      {/* Guto + Marta status strip */}
      <div className="mc-ops-strip">
        <GutoStatus />
        <MartaStatus />
      </div>
    </div>
  );
}

function GutoStatus() {
  const runtime = useMissionData();
  const interrupt = runtime.systemFlags?.INTERRUPT_PROTOCOL;
  const guto = runtime.metrics?.agents_consumption?.guto_gestor;

  return (
    <div className="mc-ops-card">
      <span className="mc-ops-icon">🤵</span>
      <div className="mc-ops-info">
        <span className="mc-ops-name">GUTO GESTOR</span>
        <span className="mc-ops-role">COO · E-mail Bridge</span>
        <span className={`mc-ops-state ${interrupt ? "mc-blink" : ""}`}
          style={{ color: interrupt ? "var(--mc-amber)" : "var(--mc-green)" }}>
          {interrupt ? "● PROCESSANDO" : "● IDLE · ESCUTANDO"}
        </span>
        {guto && (
          <span className="mc-ops-cost">
            ${fmt(guto.cost_usd, 4)} USD gastos
          </span>
        )}
      </div>
    </div>
  );
}

function MartaStatus() {
  const runtime = useMissionData();
  const health = runtime.health;
  const offlineCount = health
    ? Object.values(health.services).filter(s => s.status === "CRITICAL_OFFLINE").length
    : 0;

  return (
    <div className="mc-ops-card">
      <span className="mc-ops-icon">📊</span>
      <div className="mc-ops-info">
        <span className="mc-ops-name">MARTA MÉTRICAS</span>
        <span className="mc-ops-role">FinOps · SRE</span>
        <span className="mc-ops-state"
          style={{ color: offlineCount > 0 ? "var(--mc-red)" : "var(--mc-green)" }}>
          {offlineCount > 0 ? `⚠ ${offlineCount} SERVIÇO(S) OFFLINE` : "● TODOS SISTEMAS OK"}
        </span>
        {health && (
          <span className="mc-ops-cost">
            Último check: {new Date(health.last_global_check).toLocaleTimeString("pt-BR")}
          </span>
        )}
      </div>
    </div>
  );
}

function ApiHealthBoard() {
  const runtime = useMissionData();
  const services = runtime.health?.services ?? {};

  const labels: Record<string, string> = {
    anthropic_api:        "ANTHROPIC",
    apify_api:            "APIFY",
    mercado_pago_sandbox: "MERC.PAGO",
    correios_api:         "CORREIOS",
    whatsapp_api:         "WHATSAPP",
  };

  return (
    <div className="mc-health-board">
      {Object.entries(labels).map(([key, label]) => {
        const svc = services[key];
        const online = svc?.status === "ONLINE";
        return (
          <div key={key} className={`mc-health-item ${online ? "" : "mc-blink"}`}>
            <div className="mc-health-dot" style={{
              background: online ? "var(--mc-green)" : "var(--mc-red)",
              boxShadow: `0 0 8px ${online ? "var(--mc-green)" : "var(--mc-red)"}`,
            }} />
            <span className="mc-health-label">{label}</span>
            <span className="mc-health-code" style={{ color: online ? "var(--mc-green)" : "var(--mc-red)" }}>
              {svc ? (online ? "GO" : `NO-GO ${svc.last_http_code}`) : "---"}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function CostBar() {
  const runtime = useMissionData();
  const m = runtime.metrics;

  if (!m) return <div className="mc-cost-bar"><span className="mc-dim">Aguardando métricas...</span></div>;

  const session = m.session_total.cost_usd;
  const anthropicBal = m.wallets.anthropic_balance_usd;
  const apifyBal = m.wallets.apify_balance_usd;

  // Top consumers
  const topAgents = Object.entries(m.agents_consumption)
    .filter(([, v]) => v.cost_usd > 0)
    .sort(([, a], [, b]) => b.cost_usd - a.cost_usd)
    .slice(0, 4);

  return (
    <div className="mc-cost-bar">
      <div className="mc-cost-wallets">
        <span className="mc-cost-item">
          <span className="mc-label">ANTHROPIC</span>
          <span className="mc-value" style={{ color: anthropicBal < 10 ? "var(--mc-red)" : "var(--mc-cyan)" }}>
            ${fmt(anthropicBal, 2)}
          </span>
        </span>
        <span className="mc-cost-sep">│</span>
        <span className="mc-cost-item">
          <span className="mc-label">APIFY</span>
          <span className="mc-value" style={{ color: apifyBal < 2 ? "var(--mc-red)" : "var(--mc-cyan)" }}>
            ${fmt(apifyBal, 2)}
          </span>
        </span>
        <span className="mc-cost-sep">│</span>
        <span className="mc-cost-item">
          <span className="mc-label">SESSÃO</span>
          <span className="mc-value mc-amber">${fmt(session, 4)}</span>
        </span>
        <span className="mc-cost-sep">│</span>
        <span className="mc-cost-item">
          <span className="mc-label">RUNS</span>
          <span className="mc-value">{m.session_total.runs}</span>
        </span>
      </div>
      {topAgents.length > 0 && (
        <div className="mc-cost-agents">
          {topAgents.map(([id, v]) => (
            <span key={id} className="mc-cost-agent-item">
              {id.replace(/_/g, " ").toUpperCase()}:
              <span className="mc-amber"> ${fmt(v.cost_usd, 4)}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── SHUTDOWN BUTTON ─────────────────────────────────────────────────────────

function ShutdownButton() {
  const [phase, setPhase] = useState<"idle" | "confirm" | "done">("idle");
  const [loading, setLoading] = useState(false);

  async function handleShutdown() {
    setLoading(true);
    try {
      await fetch("/api/shutdown", { method: "POST" });
      setPhase("done");
    } catch {
      alert("Erro ao enviar sinal de shutdown.");
    } finally {
      setLoading(false);
    }
  }

  if (phase === "done") {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 11, color: "var(--mc-red)", letterSpacing: 2, fontWeight: 700 }}>
          🔴 SHUTDOWN ENVIADO
        </span>
        <span style={{ fontSize: 10, color: "var(--mc-dim)" }}>
          Guto e Marta encerram em até 10s
        </span>
      </div>
    );
  }

  if (phase === "confirm") {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 11, color: "var(--mc-amber)", letterSpacing: 1 }}>
          Confirmar shutdown?
        </span>
        <button
          onClick={handleShutdown}
          disabled={loading}
          style={{
            background: "#ff335522",
            border: "1px solid var(--mc-red)",
            color: "var(--mc-red)",
            padding: "3px 14px",
            borderRadius: 4,
            cursor: loading ? "wait" : "pointer",
            fontSize: 11,
            fontFamily: "inherit",
            letterSpacing: 1,
            fontWeight: 700,
          }}
        >
          {loading ? "..." : "⛔ CONFIRMAR"}
        </button>
        <button
          onClick={() => setPhase("idle")}
          style={{
            background: "transparent",
            border: "1px solid var(--mc-border)",
            color: "var(--mc-dim)",
            padding: "3px 10px",
            borderRadius: 4,
            cursor: "pointer",
            fontSize: 11,
            fontFamily: "inherit",
          }}
        >
          CANCELAR
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setPhase("confirm")}
      style={{
        background: "transparent",
        border: "1px solid #ff335555",
        color: "#ff335588",
        padding: "3px 12px",
        borderRadius: 4,
        cursor: "pointer",
        fontSize: 10,
        fontFamily: "inherit",
        letterSpacing: 2,
        transition: "all 0.2s",
      }}
      onMouseEnter={e => {
        (e.target as HTMLButtonElement).style.borderColor = "var(--mc-red)";
        (e.target as HTMLButtonElement).style.color = "var(--mc-red)";
      }}
      onMouseLeave={e => {
        (e.target as HTMLButtonElement).style.borderColor = "#ff335555";
        (e.target as HTMLButtonElement).style.color = "#ff335588";
      }}
    >
      ⛔ ENCERRAR OPERAÇÃO
    </button>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────

export function MissionControl() {
  const globalStatus = useMissionData().systemFlags?.global_status ?? "RUNNING";

  return (
    <div className="mc-root">

      {/* ── TOP MISSION HEADER ── */}
      <div className="mc-top-header">
        <div className="mc-logo">
          <span className="mc-logo-icon">🛸</span>
          <span className="mc-logo-text">R FABRIC OPS</span>
          <span className="mc-logo-sub">MISSION CONTROL</span>
        </div>
        <div className="mc-global-status">
          <span className="mc-label">STATUS</span>
          <span
            className={globalStatus === "RUNNING" ? "mc-blink-slow" : "mc-blink"}
            style={{ color: globalStatus === "RUNNING" ? "var(--mc-green)" : "var(--mc-red)", fontWeight: 700 }}
          >
            ● {globalStatus}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div className="mc-header-date">
            {new Date().toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" }).toUpperCase()}
          </div>
          <ShutdownButton />
        </div>
      </div>

      {/* ── MAIN GRID ── */}
      <div className="mc-grid">
        <SquadPanel title="SQUAD 1 · NICHO HUNTER" squadCode="nicho-hunter" side="left" />
        <MainDisplay />
        <SquadPanel title="SQUAD 2 · SITE BUILDER" squadCode="site-builder" side="right" />
      </div>

      {/* ── API HEALTH BOARD (GO/NO-GO) ── */}
      <ApiHealthBoard />

      {/* ── COST TRACKER ── */}
      <CostBar />

    </div>
  );
}
