'use client'

/**
 * PAD-194 — Pantalla de aceptación de invitación al club
 *
 * URL: /invitacion/:token
 * - Muestra el club y el rol al que se invita al usuario
 * - Si no tiene cuenta → redirige a registro con el token como callback
 * - Si tiene cuenta → acepta la invitación directamente
 */
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'

const LABEL_ROL: Record<string, string> = {
  owner: 'Dueño',
  admin: 'Administrador',
  staff: 'Recepcionista',
  coach: 'Profesor / Coach',
  viewer: 'Solo lectura',
}

interface InvitationInfo {
  id: string
  club_id: string
  email_invitado: string
  rol: string
  clubes: { nombre: string }
}

export default function AceptarInvitacionPage() {
  const params = useParams()
  const router = useRouter()
  const token = params.token as string

  const [invitation, setInvitation] = useState<InvitationInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [accepting, setAccepting] = useState(false)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    fetch(`/api/invitations/${token}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) setError(data.error)
        else setInvitation(data.invitation)
      })
      .catch(() => setError('Error cargando la invitación'))
      .finally(() => setLoading(false))
  }, [token])

  async function handleAceptar() {
    setAccepting(true)
    setError(null)

    // Obtener sesión del usuario
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      router.push(`/login?redirect=/invitacion/${token}`)
      return
    }

    const res = await fetch(`/api/invitations/${token}/accept`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
    const data = await res.json()

    if (!res.ok) {
      setError(data.error ?? 'Error aceptando la invitación')
    } else {
      setSuccess(true)
      setTimeout(() => router.push(`/panel/${invitation?.club_id}`), 2000)
    }
    setAccepting(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Cargando invitación...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white rounded-2xl shadow p-8 max-w-md w-full text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">Invitación inválida</h1>
          <p className="text-gray-500">{error}</p>
        </div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white rounded-2xl shadow p-8 max-w-md w-full text-center">
          <div className="text-5xl mb-4">🎉</div>
          <h1 className="text-xl font-bold text-green-700 mb-2">¡Ya sos parte del equipo!</h1>
          <p className="text-gray-500">Redirigiendo al panel del club...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white rounded-2xl shadow p-8 max-w-md w-full">
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">🏟️</div>
          <h1 className="text-2xl font-bold text-gray-800">Te invitaron a unirte</h1>
          <p className="text-gray-500 mt-1">
            al club <strong>{invitation?.clubes?.nombre}</strong>
          </p>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6 text-center">
          <p className="text-sm text-green-600 mb-1">Tu rol será</p>
          <p className="text-xl font-bold text-green-800">
            {LABEL_ROL[invitation?.rol ?? ''] ?? invitation?.rol}
          </p>
        </div>

        <p className="text-sm text-gray-500 text-center mb-6">
          Esta invitación es para <strong>{invitation?.email_invitado}</strong>.<br />
          Asegurate de estar logueado con esa cuenta.
        </p>

        {error && (
          <div className="bg-red-50 text-red-600 text-sm rounded-lg p-3 mb-4">
            {error}
          </div>
        )}

        <button
          onClick={handleAceptar}
          disabled={accepting}
          className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white font-semibold py-3 rounded-xl transition-colors"
        >
          {accepting ? 'Aceptando...' : 'Aceptar invitación'}
        </button>
      </div>
    </div>
  )
}
