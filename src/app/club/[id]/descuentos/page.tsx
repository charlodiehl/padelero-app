'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { Plus, Tag, ToggleLeft, ToggleRight, Trash2, Users, Eye } from 'lucide-react';
import { DiscountCodeWithStats, CreateDiscountCodeDto, DiscountType, DiscountCodeUse } from '@/types/discount-codes';

const TIPOS: { value: DiscountType; label: string }[] = [
  { value: 'percent', label: 'Porcentaje (%)' },
  { value: 'fixed', label: 'Monto fijo (ARS)' },
  { value: 'free', label: 'Turno gratis (100%)' },
];

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export default function DescuentosPage() {
  const { id: clubId } = useParams<{ id: string }>();
  const [codes, setCodes] = useState<DiscountCodeWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedCodeUses, setSelectedCodeUses] = useState<{ code: DiscountCodeWithStats; uses: DiscountCodeUse[] } | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [form, setForm] = useState<CreateDiscountCodeDto>({
    codigo: '',
    tipo: 'percent',
    valor: 10,
    descripcion: '',
    min_reserva_ars: 0,
    max_usos_total: null,
    max_usos_por_usuario: 1,
    cancha_id: null,
    horario_inicio: null,
    horario_fin: null,
    dias_semana: null,
    vence_at: null,
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchCodes = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/clubs/${clubId}/discount-codes`);
    if (res.ok) {
      setCodes(await res.json());
    }
    setLoading(false);
  }, [clubId]);

  useEffect(() => { fetchCodes(); }, [fetchCodes]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    const res = await fetch(`/api/clubs/${clubId}/discount-codes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    setSubmitting(false);
    if (res.ok) {
      setShowModal(false);
      resetForm();
      fetchCodes();
    } else {
      const err = await res.json();
      setFormError(err.error ?? 'Error al crear el código.');
    }
  }

  async function handleToggle(code: DiscountCodeWithStats) {
    setSavingId(code.id);
    await fetch(`/api/clubs/${clubId}/discount-codes/${code.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activo: !code.activo }),
    });
    setSavingId(null);
    fetchCodes();
  }

  async function handleDelete(code: DiscountCodeWithStats) {
    if (!confirm(`¿Eliminar el código "${code.codigo}"? Esta acción no se puede deshacer.`)) return;
    await fetch(`/api/clubs/${clubId}/discount-codes/${code.id}`, { method: 'DELETE' });
    fetchCodes();
  }

  async function handleViewUses(code: DiscountCodeWithStats) {
    const res = await fetch(`/api/clubs/${clubId}/discount-codes/${code.id}/uses`);
    if (res.ok) {
      setSelectedCodeUses({ code, uses: await res.json() });
    }
  }

  function resetForm() {
    setForm({
      codigo: '',
      tipo: 'percent',
      valor: 10,
      descripcion: '',
      min_reserva_ars: 0,
      max_usos_total: null,
      max_usos_por_usuario: 1,
      cancha_id: null,
      horario_inicio: null,
      horario_fin: null,
      dias_semana: null,
      vence_at: null,
    });
    setFormError('');
  }

  function toggleDia(dia: number) {
    const current = form.dias_semana ?? [];
    const next = current.includes(dia) ? current.filter(d => d !== dia) : [...current, dia];
    setForm(f => ({ ...f, dias_semana: next.length > 0 ? next : null }));
  }

  function labelTipo(tipo: DiscountType, valor: number) {
    if (tipo === 'percent') return `${valor}% off`;
    if (tipo === 'fixed') return `$${valor} ARS off`;
    return 'Turno gratis';
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Códigos de Descuento</h1>
            <p className="text-sm text-gray-500">Gestioná los cupones de tu club</p>
          </div>
          <button
            onClick={() => { resetForm(); setShowModal(true); }}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Crear código
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        {loading ? (
          <div className="text-center py-16 text-gray-400">Cargando...</div>
        ) : codes.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
            <Tag className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">No hay códigos de descuento todavía</p>
            <p className="text-sm text-gray-400 mt-1">Creá tu primer código para atraer jugadores.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {codes.map(code => (
              <div key={code.id} className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-lg text-gray-900">{code.codigo}</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${code.activo ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {code.activo ? 'Activo' : 'Inactivo'}
                      </span>
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">
                        {labelTipo(code.tipo, code.valor)}
                      </span>
                    </div>
                    {code.descripcion && (
                      <p className="text-sm text-gray-500 mt-1">{code.descripcion}</p>
                    )}
                    <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-600">
                      <span>
                        <strong>{code.usos_actuales}</strong> usos
                        {code.usos_restantes !== null && (
                          <> · <strong>{code.usos_restantes}</strong> restantes</>
                        )}
                      </span>
                      <span>Total descontado: <strong>${code.total_descontado_ars.toLocaleString('es-AR')}</strong></span>
                      {code.vence_at && (
                        <span>Vence: <strong>{new Date(code.vence_at).toLocaleDateString('es-AR')}</strong></span>
                      )}
                      {code.dias_semana && (
                        <span>Días: {code.dias_semana.map(d => DIAS[d]).join(', ')}</span>
                      )}
                      {code.horario_inicio && code.horario_fin && (
                        <span>Horario: {code.horario_inicio.slice(0, 5)}–{code.horario_fin.slice(0, 5)}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleViewUses(code)}
                      title="Ver historial de usos"
                      className="p-2 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleToggle(code)}
                      disabled={savingId === code.id}
                      title={code.activo ? 'Desactivar' : 'Activar'}
                      className="p-2 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 disabled:opacity-50"
                    >
                      {code.activo ? <ToggleRight className="w-5 h-5 text-green-600" /> : <ToggleLeft className="w-5 h-5" />}
                    </button>
                    <button
                      onClick={() => handleDelete(code)}
                      title="Eliminar"
                      className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modal crear código */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-bold text-gray-900">Nuevo código de descuento</h2>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-2">{formError}</div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Código *</label>
                <input
                  type="text"
                  required
                  value={form.codigo}
                  onChange={e => setForm(f => ({ ...f, codigo: e.target.value.toUpperCase() }))}
                  placeholder="ej: NUEVO50"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo *</label>
                  <select
                    value={form.tipo}
                    onChange={e => setForm(f => ({ ...f, tipo: e.target.value as DiscountType }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    {TIPOS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                {form.tipo !== 'free' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Valor {form.tipo === 'percent' ? '(%)' : '(ARS)'} *
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={form.tipo === 'percent' ? 100 : undefined}
                      value={form.valor}
                      onChange={e => setForm(f => ({ ...f, valor: Number(e.target.value) }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                <input
                  type="text"
                  value={form.descripcion ?? ''}
                  onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))}
                  placeholder="ej: Descuento para nuevos jugadores"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Máx. usos totales</label>
                  <input
                    type="number"
                    min={1}
                    value={form.max_usos_total ?? ''}
                    onChange={e => setForm(f => ({ ...f, max_usos_total: e.target.value ? Number(e.target.value) : null }))}
                    placeholder="Sin límite"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Máx. usos por jugador</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.max_usos_por_usuario}
                    onChange={e => setForm(f => ({ ...f, max_usos_por_usuario: Number(e.target.value) }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Monto mínimo de reserva (ARS)</label>
                <input
                  type="number"
                  min={0}
                  value={form.min_reserva_ars}
                  onChange={e => setForm(f => ({ ...f, min_reserva_ars: Number(e.target.value) }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Días de la semana (vacío = todos)</label>
                <div className="flex gap-1 flex-wrap">
                  {DIAS.map((dia, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => toggleDia(i)}
                      className={`px-2 py-1 rounded text-xs font-medium border transition-colors ${
                        (form.dias_semana ?? []).includes(i)
                          ? 'bg-green-600 text-white border-green-600'
                          : 'bg-white text-gray-600 border-gray-300 hover:border-green-400'
                      }`}
                    >
                      {dia}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Horario desde</label>
                  <input
                    type="time"
                    value={form.horario_inicio ?? ''}
                    onChange={e => setForm(f => ({ ...f, horario_inicio: e.target.value || null }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Horario hasta</label>
                  <input
                    type="time"
                    value={form.horario_fin ?? ''}
                    onChange={e => setForm(f => ({ ...f, horario_fin: e.target.value || null }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fecha de vencimiento</label>
                <input
                  type="datetime-local"
                  value={form.vence_at ? form.vence_at.slice(0, 16) : ''}
                  onChange={e => setForm(f => ({ ...f, vence_at: e.target.value ? new Date(e.target.value).toISOString() : null }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); resetForm(); }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-60"
                >
                  {submitting ? 'Creando...' : 'Crear código'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal historial de usos */}
      {selectedCodeUses && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Historial: {selectedCodeUses.code.codigo}</h2>
                <p className="text-sm text-gray-500">{selectedCodeUses.uses.length} uso(s)</p>
              </div>
              <button onClick={() => setSelectedCodeUses(null)} className="text-gray-400 hover:text-gray-700 text-2xl leading-none">&times;</button>
            </div>
            <div className="p-6">
              {selectedCodeUses.uses.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>Todavía nadie usó este código.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedCodeUses.uses.map(use => (
                    <div key={use.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                      <div className="text-sm">
                        <p className="font-mono text-gray-600 text-xs">{use.usuario_id.slice(0, 8)}…</p>
                        <p className="text-gray-400 text-xs">{new Date(use.used_at).toLocaleString('es-AR')}</p>
                      </div>
                      <span className="text-green-700 font-medium text-sm">-${use.descuento_aplicado_ars.toLocaleString('es-AR')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
