'use client';

import { useState } from 'react';
import { clubs } from '@/data/clubs';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const BASE_URL =
  typeof window !== 'undefined' ? window.location.origin : 'https://padelero.app';

interface WidgetConfig {
  modo: 'flotante' | 'inline';
  color_primario: string;
  texto_boton: string;
  posicion: 'bottom-right' | 'bottom-left';
}

export default function WidgetDashboard() {
  const [selectedClubId, setSelectedClubId] = useState('');
  const [config, setConfig] = useState<WidgetConfig>({
    modo: 'flotante',
    color_primario: '#FFD700',
    texto_boton: 'Reservar cancha',
    posicion: 'bottom-right',
  });
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  const selectedClub = clubs.find((c) => c.id === selectedClubId);
  const slug = selectedClub ? slugify(selectedClub.name) : '';

  const snippet = selectedClub
    ? `<script src="${BASE_URL}/widget.js"\n  data-club="${slug}"\n  data-modo="${config.modo}"\n  data-color="${config.color_primario}"\n  data-posicion="${config.posicion}"\n  async\n></script>`
    : '';

  function handleCopy() {
    if (!snippet) return;
    navigator.clipboard.writeText(snippet).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  async function handleSave() {
    if (!selectedClub) return;
    setSaving(true);
    setSaveMsg('');
    try {
      const res = await fetch(`/api/widget/config/${slug}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          club_id: selectedClub.id,
          widget_enabled: true,
          widget_config: config,
        }),
      });
      setSaveMsg(res.ok ? '✅ Configuración guardada' : '❌ Error al guardar');
    } catch {
      setSaveMsg('❌ Error de conexión');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f9fafb', fontFamily: 'system-ui, sans-serif' }}>
      {/* Header */}
      <header style={{ background: '#1a1a2e', color: '#fff', padding: '16px 24px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: 22 }}>🎾</span>
        <span style={{ fontWeight: 700, fontSize: 18 }}>Widget Dashboard</span>
        <span style={{ background: '#FFD700', color: '#1a1a1a', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20, marginLeft: 4 }}>
          Beta
        </span>
      </header>

      <main style={{ maxWidth: 800, margin: '0 auto', padding: '32px 16px' }}>
        {/* Intro */}
        <div style={{ background: '#fff', borderRadius: 16, padding: 24, marginBottom: 24, border: '1px solid #e5e7eb' }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Widget de Reservas para tu sitio web</h2>
          <p style={{ color: '#6b7280', fontSize: 14, lineHeight: 1.6 }}>
            Pegá el snippet en el HTML de tu sitio y tus jugadores podrán reservar canchas directamente desde tu web,
            sin salir de ella. El widget trackea sesiones y conversiones automáticamente.
          </p>
        </div>

        {/* Club selector */}
        <div style={{ background: '#fff', borderRadius: 16, padding: 24, marginBottom: 24, border: '1px solid #e5e7eb' }}>
          <label style={{ display: 'block', fontWeight: 600, fontSize: 14, marginBottom: 8 }}>
            Seleccioná tu club
          </label>
          <select
            value={selectedClubId}
            onChange={(e) => setSelectedClubId(e.target.value)}
            style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1.5px solid #e5e7eb', fontSize: 14, outline: 'none' }}
          >
            <option value="">— Elegir club —</option>
            {clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.city})
              </option>
            ))}
          </select>
        </div>

        {selectedClub && (
          <>
            {/* Configurador */}
            <div style={{ background: '#fff', borderRadius: 16, padding: 24, marginBottom: 24, border: '1px solid #e5e7eb' }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>Configuración del widget</h3>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                {/* Modo */}
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Modo</label>
                  <select
                    value={config.modo}
                    onChange={(e) => setConfig({ ...config, modo: e.target.value as 'flotante' | 'inline' })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 13 }}
                  >
                    <option value="flotante">Flotante (botón esquina)</option>
                    <option value="inline">Inline (embebido en página)</option>
                  </select>
                </div>

                {/* Posición */}
                {config.modo === 'flotante' && (
                  <div>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Posición</label>
                    <select
                      value={config.posicion}
                      onChange={(e) => setConfig({ ...config, posicion: e.target.value as 'bottom-right' | 'bottom-left' })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 13 }}
                    >
                      <option value="bottom-right">Abajo derecha</option>
                      <option value="bottom-left">Abajo izquierda</option>
                    </select>
                  </div>
                )}

                {/* Color */}
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Color primario</label>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                      type="color"
                      value={config.color_primario}
                      onChange={(e) => setConfig({ ...config, color_primario: e.target.value })}
                      style={{ width: 44, height: 36, border: '1.5px solid #e5e7eb', borderRadius: 8, cursor: 'pointer' }}
                    />
                    <input
                      type="text"
                      value={config.color_primario}
                      onChange={(e) => setConfig({ ...config, color_primario: e.target.value })}
                      style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 13, fontFamily: 'monospace' }}
                    />
                  </div>
                </div>

                {/* Texto botón */}
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Texto del botón</label>
                  <input
                    type="text"
                    value={config.texto_boton}
                    onChange={(e) => setConfig({ ...config, texto_boton: e.target.value })}
                    maxLength={40}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1.5px solid #e5e7eb', fontSize: 13 }}
                  />
                </div>
              </div>

              {/* Preview botón */}
              <div style={{ marginTop: 20, padding: 16, background: '#f9fafb', borderRadius: 12, border: '1px dashed #d1d5db' }}>
                <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10 }}>Preview del botón:</p>
                <button
                  style={{
                    background: config.color_primario,
                    color: '#1a1a1a',
                    border: 'none',
                    borderRadius: 50,
                    padding: '12px 20px',
                    fontSize: 14,
                    fontWeight: 700,
                    cursor: 'default',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
                  }}
                >
                  🎾 {config.texto_boton}
                </button>
              </div>

              {/* Save */}
              <div style={{ marginTop: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  style={{
                    background: '#1a1a2e',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    padding: '10px 20px',
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: saving ? 'wait' : 'pointer',
                  }}
                >
                  {saving ? 'Guardando…' : 'Guardar configuración'}
                </button>
                {saveMsg && <span style={{ fontSize: 13, color: '#374151' }}>{saveMsg}</span>}
              </div>
            </div>

            {/* Snippet */}
            <div style={{ background: '#fff', borderRadius: 16, padding: 24, marginBottom: 24, border: '1px solid #e5e7eb' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700 }}>Tu snippet de código</h3>
                <button
                  onClick={handleCopy}
                  style={{
                    background: copied ? '#16a34a' : '#FFD700',
                    color: '#1a1a1a',
                    border: 'none',
                    borderRadius: 8,
                    padding: '8px 16px',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {copied ? '✅ Copiado!' : '📋 Copiar código'}
                </button>
              </div>
              <pre style={{
                background: '#1e1e2e',
                color: '#cdd6f4',
                borderRadius: 10,
                padding: 16,
                fontSize: 13,
                overflowX: 'auto',
                lineHeight: 1.6,
                fontFamily: '"Fira Code", "Cascadia Code", monospace',
              }}>
                {snippet}
              </pre>
              <p style={{ fontSize: 12, color: '#6b7280', marginTop: 10 }}>
                Pegá este código antes del cierre de <code>&lt;/body&gt;</code> en tu sitio web.
              </p>
            </div>

            {/* Embed preview link */}
            <div style={{ background: '#f0fdf4', borderRadius: 16, padding: 20, border: '1px solid #bbf7d0' }}>
              <p style={{ fontSize: 14, fontWeight: 600, color: '#166534', marginBottom: 8 }}>
                ✅ Vista previa del widget
              </p>
              <a
                href={`/widget/${slug}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#16a34a', fontSize: 14, textDecoration: 'underline' }}
              >
                Abrir /widget/{slug} →
              </a>
              <p style={{ fontSize: 12, color: '#4ade80', marginTop: 6 }}>
                Esta es la página que se renderiza dentro del iframe en el sitio del club.
              </p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
