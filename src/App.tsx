import { useState } from 'react';
import { useSquadSocket } from '@/hooks/useSquadSocket';
import { PhaserGame } from '@/office/PhaserGame';
import { MartaTelao } from '@/components/MartaTelao';
import { EmailWidget } from '@/components/EmailWidget';

// ─── STOP BUTTON ─────────────────────────────────────────────────────────────

function StopButton() {
  const [phase, setPhase] = useState<'idle' | 'confirm' | 'done'>('idle');
  const [busy, setBusy] = useState(false);

  async function doShutdown() {
    setBusy(true);
    try {
      await fetch('/api/shutdown', { method: 'POST' });
      setPhase('done');
    } catch {
      alert('Erro ao enviar shutdown.');
    } finally {
      setBusy(false);
    }
  }

  const base: React.CSSProperties = {
    fontFamily  : 'inherit',
    fontSize    : 10,
    letterSpacing: 1.5,
    borderRadius: 4,
    padding     : '4px 12px',
    cursor      : 'pointer',
    border      : 'none',
    transition  : 'all 0.2s',
  };

  if (phase === 'done') return (
    <span style={{ fontSize: 10, color: '#ff3355', letterSpacing: 2, fontWeight: 700 }}>
      🔴 SHUTDOWN ENVIADO
    </span>
  );

  if (phase === 'confirm') return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span style={{ fontSize: 10, color: '#ffaa00', letterSpacing: 1 }}>Confirmar?</span>
      <button onClick={doShutdown} disabled={busy}
        style={{ ...base, background: '#3a0010', color: '#ff3355', border: '1px solid #ff3355' }}>
        {busy ? '...' : '⛔ SIM'}
      </button>
      <button onClick={() => setPhase('idle')}
        style={{ ...base, background: 'transparent', color: '#3a5a6a', border: '1px solid #1a3a4a' }}>
        NÃO
      </button>
    </div>
  );

  return (
    <button onClick={() => setPhase('confirm')}
      style={{ ...base, background: 'transparent', color: '#3a4a5a', border: '1px solid #1a2a3a' }}
      onMouseEnter={e => { (e.target as HTMLElement).style.color = '#ff3355'; (e.target as HTMLElement).style.borderColor = '#ff335566'; }}
      onMouseLeave={e => { (e.target as HTMLElement).style.color = '#3a4a5a'; (e.target as HTMLElement).style.borderColor = '#1a2a3a'; }}>
      ⛔ PARAR TUDO
    </button>
  );
}

// ─── APP ─────────────────────────────────────────────────────────────────────

export function App() {
  useSquadSocket();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%' }}>

      {/* Header mínimo */}
      <header style={{
        display       : 'flex',
        alignItems    : 'center',
        justifyContent: 'space-between',
        padding       : '0 20px',
        height        : 38,
        minHeight     : 38,
        flexShrink    : 0,
        borderBottom  : '1px solid #1a2a3a',
        background    : '#0b0f1a',
      }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 4, color: '#00d4ff',
          textShadow: '0 0 12px #00d4ff66' }}>
          R FABRIC
        </span>

        {/* Stop button — canto oposto ao telão, não tão próximo */}
        <StopButton />
      </header>

      {/* Office — full screen com telão sobreposto */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', background: '#080c14' }}>
        <PhaserGame />
        <MartaTelao />
        <EmailWidget />
      </div>

    </div>
  );
}
