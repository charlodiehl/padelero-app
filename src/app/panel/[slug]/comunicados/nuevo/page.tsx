'use client'

/**
 * PAD-197 — Crear nuevo comunicado
 * /panel/:slug/comunicados/nuevo
 *
 * Editor de comunicado con:
 * - Título (max 50)
 * - Mensaje (max 300 con contador)
 * - Selector de segmento + preview de destinatarios
 * - Selector de canal: WhatsApp / Push / Ambos
 * - Vista previa del mensaje
 * - Botones: Guardar borrador / Enviar ahora
 * - Advertencia si ya se enviaron 2 comunicados hoy
 */

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Send, Save, Eye, AlertTriangle, Users, CheckCircle } from 'lucide-react'
import Link from 'next/link'

const SEGMENTOS = [
  { value: 'all', label: 'Todos los jugadores', desc: 'Jugadores que alguna vez reservaron en el club' },
  { value: 'members', label: 'Solo miembros activos', desc: 'Jugadores con membresía activa del club' },
  { value: 'active_last_30d', label: 'Jugadores activos (30 días)', desc: 'Reservaron al menos una vez en los últimos 30 días' },
] as const

const CANALES = [
  { value: 'push', label: '🔔 Push Notification', desc: 'Notificación en la app' },
  { value: 'whatsapp', label: '📱 WhatsApp', desc: 'Mensaje directo al número del jugador' },
  { value: 'ambos', label: '📱🔔 WhatsApp + Push', desc: 'Ambos canales simultáneamente' },
] as const

type Segmento = 'all' | 'members' | 'active_last_30d'
type Canal = 'whatsapp' | 'push' | 'ambos'

export default function NuevoComunicadoPage() {
  const params = useParams()
  const router = useRouter()
  const slug = params.slug as string

  const [clubId, setClubId] = useState<string | null>(null)
  const [titulo, setTitulo] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [segmento, setSegmento] = useState<Segmento>('all')
  const [canal, setCanal] = useState<Canal>('push')
  const [preview, setPreview] = useState(false)
  const [limitReached, setLimitReached] = useState(false)
  const [sending, setSending] = useState(false)
  const [savingDraft, setSavingDraft] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [sendResult, setSendResult] = useState<{ total_destinatarios: number; total_entregados: number } | null>(null)

  // Resolver slug → club_id y verificar límite diario
  useEffect(() => {
    async function resolveClub() {
      try {
        const res = await fetch(`/api/clubs?slug=${slug}`)
        if (!res.ok) return
        const data = await res.json()
        const id = data.club?.id
        if (!id) return
        setClubId(id)

        // Verificar límite diario
        const token = localStorage.getItem('sb-access-token') ?? ''
        const bRes = await fetch(`/api/clubs/${id}/broadcasts`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (bRes.ok) {
          const bData = await bRes.json()
          const hoy = new Date()
          hoy.setHours(0, 0, 0, 0)
          const hoyCount = (bData.broadcasts ?? []).filter((b: { estado: string; enviado_at: string | null }) =>
            b.estado === 'sent' && b.enviado_at && new Date(b.enviado_at) >= hoy
          ).length
          if (hoyCount >= 2) setLimitReached(true)
        }
      } catch {}
    }
    resolveClub()
  }, [slug])

  async function handleSend() {
    if (!clubId) return
    if (!titulo.trim()) { setError('El título es obligatorio'); return }
    if (!mensaje.trim()) { setError('El mensaje es obligatorio'); return }
    setError(null)
    setSending(true)
    try {
      const token = localStorage.getItem('sb-access-token') ?? ''
      const res = await fetch(`/api/clubs/${clubId}/broadcasts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ titulo, mensaje, segmento, canal }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Error al enviar')
      setSendResult({ total_destinatarios: data.total_destinatarios, total_entregados: data.total_entregados })
      setSuccess(true)
    } catch (e) {
      setError(String(e))
    } finally {
      setSending(false)
    }
  }

  async function handleDraft() {
    if (!clubId) return
    setSavingDraft(true)
    setError(null)
    try {
      const token = localStorage.getItem('sb-access-token') ?? ''
      const res = await fetch(`/api/clubs/${clubId}/broadcasts/draft`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ titulo, mensaje, segmento, canal }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Error al guardar')
      router.push(`/panel/${slug}/comunicados`)
    } catch (e) {
      setError(String(e))
    } finally {
      setSavingDraft(false)
    }
  }

  // Pantalla de éxito
  if (success && sendResult) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center max-w-md w-full">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">¡Comunicado enviado!</h2>
          <p className="text-gray-500 mb-6">
            Se entregó a <span className="font-semibold text-gray-800">{sendResult.total_entregados}</span> de{' '}
            <span className="font-semibold text-gray-800">{sendResult.total_destinatarios}</span> jugadores.
          </p>
          <Link
            href={`/panel/${slug}/comunicados`}
            className="inline-block bg-blue-600 text-white px-6 py-2.5 rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Ver historial
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto">

        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <Link
            href={`/panel/${slug}/comunicados`}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Nuevo comunicado</h1>
            <p className="text-sm text-gray-500">Mensaje masivo a tus jugadores</p>
          </div>
        </div>

        {/* Advertencia límite diario */}
        {limitReached && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 mb-6">
            <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-amber-800">Límite diario alcanzado</p>
              <p className="text-sm text-amber-700 mt-1">
                Ya enviaste 2 comunicados hoy. Podés guardar este como borrador y enviarlo mañana.
              </p>
            </div>
          </div>
        )}

        {/* Formulario */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">

          {/* Título */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Título <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={titulo}
                onChange={e => setTitulo(e.target.value.slice(0, 50))}
                placeholder="Ej: Torneo este sábado 🎾"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 pr-14 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs ${titulo.length >= 45 ? 'text-red-500' : 'text-gray-400'}`}>
                {titulo.length}/50
              </span>
            </div>
          </div>

          {/* Mensaje */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Mensaje <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <textarea
                value={mensaje}
                onChange={e => setMensaje(e.target.value.slice(0, 300))}
                placeholder="Ej: ¡Arrancan las inscripciones! Anotate antes del viernes para asegurar tu lugar..."
                rows={4}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              />
              <span className={`absolute right-3 bottom-3 text-xs ${mensaje.length >= 280 ? 'text-red-500' : 'text-gray-400'}`}>
                {mensaje.length}/300
              </span>
            </div>
          </div>

          {/* Segmento */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <span className="flex items-center gap-1.5"><Users className="w-4 h-4" /> ¿A quién va dirigido?</span>
            </label>
            <div className="space-y-2">
              {SEGMENTOS.map(s => (
                <label
                  key={s.value}
                  className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    segmento === s.value
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="segmento"
                    value={s.value}
                    checked={segmento === s.value}
                    onChange={() => setSegmento(s.value)}
                    className="mt-0.5 accent-blue-600"
                  />
                  <div>
                    <div className="text-sm font-medium text-gray-800">{s.label}</div>
                    <div className="text-xs text-gray-500">{s.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Canal */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Canal de envío</label>
            <div className="space-y-2">
              {CANALES.map(c => (
                <label
                  key={c.value}
                  className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    canal === c.value
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="canal"
                    value={c.value}
                    checked={canal === c.value}
                    onChange={() => setCanal(c.value)}
                    className="mt-0.5 accent-blue-600"
                  />
                  <div>
                    <div className="text-sm font-medium text-gray-800">{c.label}</div>
                    <div className="text-xs text-gray-500">{c.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Vista previa */}
          <div>
            <button
              type="button"
              onClick={() => setPreview(v => !v)}
              className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              <Eye className="w-4 h-4" />
              {preview ? 'Ocultar vista previa' : 'Ver vista previa'}
            </button>
            {preview && (
              <div className="mt-3 bg-gray-50 border border-gray-200 rounded-xl p-4">
                <p className="text-xs text-gray-400 mb-2 uppercase tracking-wide font-medium">Vista previa</p>
                <div className="bg-white rounded-lg border border-gray-100 p-4 shadow-sm">
                  {canal !== 'push' && (
                    <div className="mb-3">
                      <p className="text-xs text-gray-400 mb-1">📱 WhatsApp</p>
                      <p className="text-sm text-gray-800 whitespace-pre-wrap bg-green-50 rounded p-2">
                        📢 <strong>{titulo || '(sin título)'}</strong>{'\n\n'}{mensaje || '(sin mensaje)'}
                      </p>
                    </div>
                  )}
                  {canal !== 'whatsapp' && (
                    <div>
                      <p className="text-xs text-gray-400 mb-1">🔔 Push Notification</p>
                      <div className="bg-gray-100 rounded-lg p-3 text-sm">
                        <p className="font-semibold text-gray-900">{titulo || '(sin título)'}</p>
                        <p className="text-gray-600 text-xs mt-0.5 line-clamp-2">{mensaje || '(sin mensaje)'}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2 text-red-700 text-sm">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

        </div>

        {/* Acciones */}
        <div className="flex items-center gap-3 mt-6">
          <button
            type="button"
            onClick={handleDraft}
            disabled={savingDraft || sending}
            className="flex-1 flex items-center justify-center gap-2 border border-gray-300 text-gray-700 px-4 py-2.5 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {savingDraft ? 'Guardando...' : 'Guardar borrador'}
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={sending || savingDraft || limitReached}
            className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
            {sending ? 'Enviando...' : 'Enviar ahora'}
          </button>
        </div>

      </div>
    </div>
  )
}
