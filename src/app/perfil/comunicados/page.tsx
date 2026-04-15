'use client'

/**
 * PAD-197 — Vista del jugador: historial de comunicados + gestión de preferencias
 * /perfil/comunicados
 *
 * Muestra los comunicados recibidos de cada club.
 * Permite desactivar/activar los comunicados por club.
 */

import { useState, useEffect } from 'react'
import { Bell, BellOff, MessageSquare, CheckCircle, AlertTriangle } from 'lucide-react'

interface ClubPref {
  club_id: string
  club_nombre: string
  recibe_comunicados: boolean
}

interface BroadcastRecibido {
  titulo: string
  mensaje: string
  canal: string
  sent_at: string
  club_nombre: string
}

export default function ComunicadosJugadorPage() {
  const [prefs, setPrefs] = useState<ClubPref[]>([])
  const [historial, setHistorial] = useState<BroadcastRecibido[]>([])
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const [toggling, setToggling] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ clubId: string; msg: string } | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const token = localStorage.getItem('sb-access-token') ?? ''
        // Obtener user_id actual
        const meRes = await fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
        if (!meRes.ok) return
        const meData = await meRes.json()
        const uid = meData.userId
        setUserId(uid)

        // Cargar preferencias por club
        const prefsRes = await fetch(`/api/users/${uid}/notification-preferences`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (prefsRes.ok) {
          const prefsData = await prefsRes.json()
          setPrefs(prefsData.preferences ?? [])
        }

        // Cargar historial de comunicados recibidos
        const histRes = await fetch(`/api/users/${uid}/broadcasts-received`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (histRes.ok) {
          const histData = await histRes.json()
          setHistorial(histData.broadcasts ?? [])
        }
      } catch {} finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  async function togglePref(clubId: string, clubNombre: string, actual: boolean) {
    if (!userId) return
    setToggling(clubId)
    try {
      const token = localStorage.getItem('sb-access-token') ?? ''
      const nuevoPref = !actual
      const method = nuevoPref ? 'PUT' : 'DELETE'
      const res = await fetch(`/api/clubs/${clubId}/notification-preferences/${userId}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: method === 'PUT' ? JSON.stringify({ recibe_comunicados: true }) : undefined,
      })
      if (res.ok) {
        setPrefs(prev =>
          prev.map(p => p.club_id === clubId ? { ...p, recibe_comunicados: nuevoPref } : p)
        )
        setFeedback({
          clubId,
          msg: nuevoPref
            ? `Activaste comunicados de ${clubNombre}`
            : `Desactivaste comunicados de ${clubNombre}`,
        })
        setTimeout(() => setFeedback(null), 3000)
      }
    } catch {} finally {
      setToggling(null)
    }
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto space-y-8">

        {/* Header */}
        <div className="flex items-center gap-3">
          <Bell className="w-7 h-7 text-blue-600" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Mis comunicados</h1>
            <p className="text-sm text-gray-500">Mensajes de tus clubes</p>
          </div>
        </div>

        {/* Feedback toast */}
        {feedback && (
          <div className="fixed top-4 right-4 bg-gray-900 text-white text-sm px-4 py-3 rounded-xl flex items-center gap-2 z-50 shadow-lg">
            <CheckCircle className="w-4 h-4 text-green-400" />
            {feedback.msg}
          </div>
        )}

        {/* Preferencias por club */}
        {prefs.length > 0 && (
          <div>
            <h2 className="text-base font-semibold text-gray-700 mb-3">Comunicados por club</h2>
            <div className="space-y-2">
              {prefs.map(pref => (
                <div
                  key={pref.club_id}
                  className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between"
                >
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{pref.club_nombre}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {pref.recibe_comunicados ? 'Recibiendo comunicados' : 'Comunicados desactivados'}
                    </p>
                  </div>
                  <button
                    onClick={() => togglePref(pref.club_id, pref.club_nombre, pref.recibe_comunicados)}
                    disabled={toggling === pref.club_id}
                    className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50 ${
                      pref.recibe_comunicados
                        ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                    }`}
                  >
                    {pref.recibe_comunicados ? (
                      <><BellOff className="w-3.5 h-3.5" /> Desactivar</>
                    ) : (
                      <><Bell className="w-3.5 h-3.5" /> Activar</>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Historial */}
        <div>
          <h2 className="text-base font-semibold text-gray-700 mb-3">Historial recibido</h2>

          {historial.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
              <MessageSquare className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">Todavía no recibiste ningún comunicado de tus clubes.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {historial.map((b, i) => (
                <div key={i} className="bg-white rounded-xl border border-gray-200 p-4">
                  <div className="flex items-start justify-between gap-3 mb-1">
                    <p className="font-semibold text-gray-900 text-sm">{b.titulo}</p>
                    <span className="text-xs text-gray-400 flex-shrink-0">{formatDate(b.sent_at)}</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{b.mensaje}</p>
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <span className="bg-gray-100 px-2 py-0.5 rounded">{b.club_nombre}</span>
                    <span>{b.canal === 'whatsapp' ? '📱 WhatsApp' : '🔔 Push'}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Nota sobre privacidad */}
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-blue-700">
            Desactivar comunicados de un club no afecta otras notificaciones como confirmaciones de reservas o recordatorios.
          </p>
        </div>

      </div>
    </div>
  )
}
