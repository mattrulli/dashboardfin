import { useState, useEffect, useCallback } from 'react';
import { useMissionData } from '@/hooks/useMissionData';
import '@/styles/email-widget.css';

interface EmailEntry {
  uid    : number;
  from   : string;
  subject: string;
  status : 'processing' | 'replied';
  ts     : string;
}

function timeAgo(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60)  return `${diff}s atrás`;
  if (diff < 3600) return `${Math.floor(diff / 60)}min atrás`;
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function EmailWidget() {
  const [emails,      setEmails]      = useState<EmailEntry[]>([]);
  const [open,        setOpen]        = useState(false);
  const [toggling,    setToggling]    = useState(false);
  const { systemFlags } = useMissionData();

  const gutoActive = systemFlags?.guto_active !== false;

  const fetchEmails = useCallback(async () => {
    try {
      const res  = await fetch('/api/emails', { cache: 'no-store' });
      const data = await res.json();
      setEmails(data.emails ?? []);
    } catch { /* silently ignore */ }
  }, []);

  useEffect(() => {
    fetchEmails();
    const t = setInterval(fetchEmails, 4000);
    return () => clearInterval(t);
  }, [fetchEmails]);

  async function toggleGuto(e: React.MouseEvent) {
    e.stopPropagation();
    setToggling(true);
    try {
      await fetch('/api/guto-toggle', { method: 'POST' });
    } finally {
      setToggling(false);
    }
  }

  const unread = emails.filter(e => e.status === 'processing').length;

  return (
    <div className="ew-root">
      {/* Collapsed pill */}
      {!open && (
        <button className="ew-pill" onClick={() => setOpen(true)}>
          <span className={`ew-dot ${gutoActive ? 'ew-dot-on' : 'ew-dot-off'}`} />
          <span className="ew-pill-icon">✉️</span>
          <span className="ew-pill-label">GUTO</span>
          {unread > 0 && <span className="ew-badge">{unread}</span>}
        </button>
      )}

      {/* Expanded card */}
      {open && (
        <div className="ew-card">
          {/* Header */}
          <div className="ew-header">
            <div className="ew-header-left">
              <span className="ew-title">✉️ GUTO GESTOR</span>
            </div>
            <div className="ew-header-right">
              {/* Toggle switch */}
              <button
                className={`ew-toggle ${gutoActive ? 'ew-toggle-on' : 'ew-toggle-off'}`}
                onClick={toggleGuto}
                disabled={toggling}
                title={gutoActive ? 'Clique para pausar e-mails' : 'Clique para retomar e-mails'}
              >
                <span className="ew-toggle-knob" />
                <span className="ew-toggle-label">{gutoActive ? 'ON' : 'OFF'}</span>
              </button>
              {/* Close */}
              <button className="ew-close" onClick={() => setOpen(false)}>✕</button>
            </div>
          </div>

          {/* Status bar */}
          <div className={`ew-status-bar ${gutoActive ? 'ew-status-on' : 'ew-status-off'}`}>
            <span className={`ew-status-dot ${gutoActive ? 'ew-dot-on' : 'ew-dot-off'}`} />
            <span>{gutoActive ? 'Escutando e-mails em IDLE' : 'Pausado — e-mails ignorados'}</span>
          </div>

          {/* Email list */}
          <div className="ew-list">
            {emails.length === 0 ? (
              <div className="ew-empty">Nenhum e-mail processado ainda</div>
            ) : (
              emails.slice(0, 8).map((e, i) => (
                <div key={i} className={`ew-item ${e.status === 'replied' ? 'ew-replied' : 'ew-processing'}`}>
                  <div className="ew-item-top">
                    <span className="ew-item-subject">{e.subject || '(sem assunto)'}</span>
                    <span className="ew-item-time">{timeAgo(e.ts)}</span>
                  </div>
                  <div className="ew-item-bottom">
                    <span className={`ew-item-status ${e.status === 'replied' ? 'ew-ok' : 'ew-pending'}`}>
                      {e.status === 'replied' ? '✓ respondido' : '⋯ processando'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
