'use client'

/**
 * PAD-194 — Sección "Mi equipo" del panel del club
 *
 * URL: /panel/:slug/equipo
 * Solo accesible para miembros activos con rol owner o admin.
 * - Lista de staff con roles y estado
 * - Botón "Invitar persona" → modal
 * - Cambiar rol con dropdown
 * - Remover staff con confirmación
 */
import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'

const LABEL_ROL: Record<string, string> = {
  owner: 'Dueño',
  admin: 'Administrador',
  staff: 'Recepcionista',
  coach: 'Profesor / Coach',
  viewer: 'Solo lectura',
}

const ROL_COLOR: Record<string, string> = {
  owner: 'bg-purple-100 text-purple-800',
  admin: 'bg-blue-100 text-blue-800',
  staff: 'bg-green-100 text-green-800',
  coach: 'bg-orange-100 text-orange-800',
  viewer: 'bg-gray-100 text-gray-600',
}

interface Member {
  id: string
  user_id: string
  rol: string
  estado: string
  joined_at: string
}

interface Invitation {
  id: string
  email_invitado: string
  rol: string
  estado: string
  expira_at: string
}

export default function EquipoPage() {
  const { slug } = useParams() as { slug: string }

  const [members, setMembers] = useState<Member[]>([])
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [myRole, setMyRole] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [token, setToken] = useState<string | null>(null)

  // Modal de invitar
  const [showModal, setShowModal] = useState(false)
  const [emailInvitar, setEmailInvitar] = useState('')
  const [rolInvitar, setRolInvitar] = useState('staff')
  const [invitando, setInvitando] = useState(false)
  const [inviteError, setInviteError] = useState<string | null>(null)
  const [inviteSuccess, setInviteSuccess] = useState<string | null>(null)

  const getToken = useCallback(async () => {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
    const { data: { session } } = await supabase.auth.getSession()
    return session?.access_token ?? null
  }, [])

  const loadData = useCallback(async (authToken: string) => {
    const [membersRes, invitesRes] = await Promise.all([
      fetch(`/api/clubs/${slug}/members`, {
        headers: { Authorization: `Bearer ${authToken}` },
      }),
      fetch(`/api/clubs/${slug}/invitations`, {
        headers: { Authorization: `Bearer ${authToken}` },
      }),
    ])

    if (!membersRes.ok) {
      const d = await membersRes.json()
      setError(d.error ?? 'No tenés acceso a este panel')
      return
    }

    const membersData = await membersRes.json()
    setMembers(membersData.members ?? [])
    setMyRole(membersData.myRole ?? null)

    if (invitesRes.ok) {
      const invData = await invitesRes.json()
      setInvitations(invData.invitations ?? [])
    }
  }, [slug])

  useEffect(() => {
    (async () => {
      const t = await getToken()
      setToken(t)
      if (t) await loadData(t)
      else setError('Necesitás iniciar sesión')
      setLoading(false)
    })()
  }, [getToken, loadData])

  async function handleChangeRol(userId: string, nuevoRol: string) {
    if (!token) return
    const res = await fetch(`/api/clubs/${slug}/members/${userId}/role`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ rol: nuevoRol }),
    })
    if (res.ok) await loadData(token)
    else {
      const d = await res.json()
      alert(d.error ?? 'Error cambiando rol')
    }
  }

  async function handleRemover(userId: string, nombre: string) {
    if (!confirm(`¿Removés a ${nombre} del club?`)) return
    if (!token) return

    const res = await fetch(`/api/clubs/${slug}/members/${userId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.ok) await loadData(token)
    else {
      const d = await res.json()
      alert(d.error ?? 'Error removiendo miembro')
    }
  }

  async function handleInvitar(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return
    setInvitando(true)
    setInviteError(null)
    setInviteSuccess(null)

    const res = await fetch(`/api/clubs/${slug}/invitations`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email_invitado: emailInvitar, rol: rolInvitar }),
    })
    const data = await res.json()

    if (!res.ok) {
      setInviteError(data.error ?? 'Error enviando invitación')
    } else {
      setInviteSuccess(`Invitación enviada a ${emailInvitar}`)
      setEmailInvitar('')
      setRolInvitar('staff')
      await loadData(token)
    }
    setInvitando(false)
  }

  const canManage = myRole === 'owner' || myRole === 'admin'

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <p className="text-gray-400">Cargando equipo...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 text-red-600 rounded-xl p-4">{error}</div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Mi equipo</h1>
          {myRole && (
            <span className={`text-xs font-medium px-2 py-1 rounded-full mt-1 inline-block ${ROL_COLOR[myRole]}`}>
              Estás como {LABEL_ROL[myRole]}
            </span>
          )}
        </div>
        {canManage && (
          <button
            onClick={() => setShowModal(true)}
            className="bg-green-600 hover:bg-green-700 text-white font-semibold px-4 py-2 rounded-xl text-sm transition-colors"
          >
            + Invitar persona
          </button>
        )}
      </div>

      {/* Lista de miembros */}
      <div className="bg-white rounded-2xl shadow divide-y">
        {members.map((m) => (
          <div key={m.id} className="flex items-center justify-between p-4">
            <div>
              <p className="font-medium text-gray-800 text-sm font-mono">{m.user_id.slice(0, 8)}…</p>
              <span className={`text-xs px-2 py-0.5 rounded-full ${ROL_COLOR[m.rol]}`}>
                {LABEL_ROL[m.rol] ?? m.rol}
              </span>
            </div>

            {canManage && m.rol !== 'owner' && (
              <div className="flex items-center gap-2">
                <select
                  value={m.rol}
                  onChange={(e) => handleChangeRol(m.user_id, e.target.value)}
                  className="text-sm border border-gray-200 rounded-lg px-2 py-1 text-gray-700"
                >
                  {myRole === 'owner' && <option value="admin">Administrador</option>}
                  <option value="staff">Recepcionista</option>
                  <option value="coach">Coach</option>
                  <option value="viewer">Solo lectura</option>
                </select>
                <button
                  onClick={() => handleRemover(m.user_id, m.user_id.slice(0, 8))}
                  className="text-red-500 hover:text-red-700 text-sm px-2 py-1 rounded-lg hover:bg-red-50 transition-colors"
                >
                  Remover
                </button>
              </div>
            )}
          </div>
        ))}

        {members.length === 0 && (
          <div className="p-8 text-center text-gray-400">
            No hay miembros activos todavía.
          </div>
        )}
      </div>

      {/* Invitaciones pendientes */}
      {canManage && invitations.filter(i => i.estado === 'pending').length > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-gray-700 mb-3">Invitaciones pendientes</h2>
          <div className="bg-white rounded-2xl shadow divide-y">
            {invitations
              .filter(i => i.estado === 'pending')
              .map((inv) => (
                <div key={inv.id} className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-sm font-medium text-gray-800">{inv.email_invitado}</p>
                    <p className="text-xs text-gray-400">
                      Rol: {LABEL_ROL[inv.rol] ?? inv.rol} · Expira: {new Date(inv.expira_at).toLocaleDateString('es-AR')}
                    </p>
                  </div>
                  <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full">
                    Pendiente
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Modal de invitar */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Invitar al equipo</h2>

            <form onSubmit={handleInvitar} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={emailInvitar}
                  onChange={(e) => setEmailInvitar(e.target.value)}
                  placeholder="correo@ejemplo.com"
                  required
                  className="w-full border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Rol</label>
                <select
                  value={rolInvitar}
                  onChange={(e) => setRolInvitar(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                >
                  {myRole === 'owner' && <option value="admin">Administrador</option>}
                  <option value="staff">Recepcionista</option>
                  <option value="coach">Profesor / Coach</option>
                  <option value="viewer">Solo lectura</option>
                </select>
              </div>

              {inviteError && (
                <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{inviteError}</p>
              )}
              {inviteSuccess && (
                <p className="text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2">{inviteSuccess}</p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setInviteError(null); setInviteSuccess(null) }}
                  className="flex-1 border border-gray-200 text-gray-600 font-medium py-2 rounded-xl hover:bg-gray-50 transition-colors text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={invitando}
                  className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white font-semibold py-2 rounded-xl transition-colors text-sm"
                >
                  {invitando ? 'Enviando...' : 'Enviar invitación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
