import { useMissionData } from '@/hooks/useMissionData';
import '@/styles/telao.css';

const AGENT_LABELS: Record<string, string> = {
  silvia_sondagem  : 'Sílvia',
  artur_avaliador  : 'Artur',
  rafael_ranqueador: 'Rafael',
  livia_lei        : 'Lívia',
  diego_design     : 'Diego',
  carlos_codigo    : 'Carlos',
  ivan_integrador  : 'Ivan',
  bruno_blindado   : 'Bruno',
  vera_veredito    : 'Vera',
  guto_gestor      : 'Guto',
};

const SERVICE_LABELS: Record<string, string> = {
  anthropic_api        : 'Anthropic',
  apify_api            : 'Apify',
  mercado_pago_sandbox : 'Merc.Pago',
  correios_api         : 'Correios',
  whatsapp_api         : 'WhatsApp',
};

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className="telao-bar-track">
      <div className="telao-bar-fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function MartaTelao() {
  const { metrics, health, systemFlags } = useMissionData();

  const consumption  = metrics?.agents_consumption ?? {};
  const sessionTotal = metrics?.session_total.cost_usd ?? 0;
  // maxCost reserved for future proportional bars
  // const maxCost = Math.max(...Object.values(consumption).map(v => v.cost_usd), 0.0001);
  const services     = health?.services ?? {};
  const interrupt    = systemFlags?.INTERRUPT_PROTOCOL ?? false;

  const knownAgents = Object.keys(AGENT_LABELS);
  const agents = knownAgents.map(id => ({
    id,
    label: AGENT_LABELS[id],
    data : consumption[id] ?? { input_tokens: 0, output_tokens: 0, cost_usd: 0 },
  }));

  return (
    <div className="telao-root">

      {/* Screen bezel */}
      <div className="telao-bezel">

        {/* Header bar */}
        <div className="telao-header">
          <span className="telao-title">📊 MARTA MÉTRICAS</span>
          <span className={`telao-interrupt ${interrupt ? 'telao-blink' : ''}`}
            style={{ color: interrupt ? '#ffaa00' : '#3a5a3a' }}>
            {interrupt ? '⚡ GUTO ON' : '● ON-CALL'}
          </span>
        </div>

        {/* Wallets */}
        {metrics && (
          <div className="telao-wallets">
            <div className="telao-wallet-card">
              <span className="telao-wallet-label">ANTHROPIC</span>
              <span className="telao-wallet-value" style={{
                color: metrics.wallets.anthropic_balance_usd < 10 ? '#ff5555' : '#00ff88'
              }}>
                ${metrics.wallets.anthropic_balance_usd.toFixed(2)}
              </span>
            </div>
            <div className="telao-wallet-card">
              <span className="telao-wallet-label">APIFY</span>
              <span className="telao-wallet-value" style={{
                color: metrics.wallets.apify_balance_usd < 2 ? '#ff5555' : '#00ff88'
              }}>
                ${metrics.wallets.apify_balance_usd.toFixed(2)}
              </span>
            </div>
            <div className="telao-wallet-card">
              <span className="telao-wallet-label">SESSÃO</span>
              <span className="telao-wallet-value" style={{ color: '#ffaa00' }}>
                ${sessionTotal.toFixed(4)}
              </span>
            </div>
          </div>
        )}

        <div className="telao-divider" />

        {/* Agent utilization */}
        <div className="telao-section-title">UTILIZAÇÃO POR AGENTE</div>
        <div className="telao-agents">
          {agents.map(({ id, label, data }) => (
            <div key={id} className="telao-agent-row">
              <span className="telao-agent-label">{label}</span>
              <div className="telao-agent-bars">
                <div className="telao-bar-group">
                  <span className="telao-bar-label">IN</span>
                  <Bar value={data.input_tokens}  max={50000} color="#00d4ff" />
                  <span className="telao-bar-num">{data.input_tokens > 0 ? (data.input_tokens/1000).toFixed(1)+'k' : '—'}</span>
                </div>
                <div className="telao-bar-group">
                  <span className="telao-bar-label">OUT</span>
                  <Bar value={data.output_tokens} max={10000} color="#00ff88" />
                  <span className="telao-bar-num">{data.output_tokens > 0 ? (data.output_tokens/1000).toFixed(1)+'k' : '—'}</span>
                </div>
              </div>
              <span className="telao-agent-cost" style={{ color: data.cost_usd > 0 ? '#ffaa00' : '#2a3a2a' }}>
                {data.cost_usd > 0 ? `$${data.cost_usd.toFixed(4)}` : '--'}
              </span>
            </div>
          ))}
        </div>

        <div className="telao-divider" />

        {/* API health */}
        <div className="telao-section-title">STATUS APIs</div>
        <div className="telao-apis">
          {Object.entries(SERVICE_LABELS).map(([key, label]) => {
            const svc    = services[key];
            const online = svc?.status === 'ONLINE';
            return (
              <div key={key} className={`telao-api-pill ${online ? '' : 'telao-blink'}`}
                style={{ borderColor: online ? '#00ff8844' : '#ff335544',
                         color:       online ? '#00ff88'   : '#ff3355' }}>
                <span>{online ? '●' : '✕'}</span>
                <span>{label}</span>
              </div>
            );
          })}
        </div>

      </div>{/* /bezel */}
    </div>
  );
}
