'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { PricingRule, PricingRuleTipo, TIPO_LABELS, DIAS_LABELS } from '@/types/pricing';

interface Props {
  canchaId: string;
  clubId: string;
  rule?: PricingRule;         // si viene → edición, sino → creación
  onClose: () => void;
  onSave: (rule: PricingRule) => void;
}

const TIPOS: PricingRuleTipo[] = ['base', 'peak', 'valley', 'weekend', 'holiday', 'advance', 'surge'];

const TIPO_DESCRIPTIONS: Record<PricingRuleTipo, string> = {
  base:     'Precio por defecto cuando no aplica ninguna otra regla.',
  peak:     'Precio más alto en horarios de alta demanda (ej: 20-22h viernes).',
  valley:   'Precio más bajo en horarios de baja demanda (ej: 10-12h martes).',
  weekend:  'Precio diferenciado los sábados y domingos.',
  holiday:  'Precio especial en feriados nacionales argentinos.',
  advance:  'Descuento o recargo según con cuántos días de anticipación se reserva.',
  surge:    'Ajuste automático cuando la ocupación supera un umbral.',
};

export default function PricingRuleWizard({ canchaId, clubId, rule, onClose, onSave }: Props) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Campos del formulario
  const [tipo, setTipo] = useState<PricingRuleTipo>(rule?.tipo ?? 'peak');
  const [nombre, setNombre] = useState(rule?.nombre ?? '');
  const [precioArs, setPrecioArs] = useState(String(rule?.precio_ars ?? ''));
  const [diasSemana, setDiasSemana] = useState<number[]>(rule?.dias_semana ?? []);
  const [horaInicio, setHoraInicio] = useState(rule?.hora_inicio?.slice(0, 5) ?? '');
  const [horaFin, setHoraFin] = useState(rule?.hora_fin?.slice(0, 5) ?? '');
  const [anticipacionMin, setAnticipacionMin] = useState(String(rule?.anticipacion_dias_min ?? ''));
  const [anticipacionMax, setAnticipacionMax] = useState(String(rule?.anticipacion_dias_max ?? ''));
  const [ocupacionThreshold, setOcupacionThreshold] = useState(String(rule?.ocupacion_threshold ?? '80'));
  const [porcentajeAjuste, setPorcentajeAjuste] = useState(String(rule?.porcentaje_ajuste ?? ''));
  const [prioridad, setPrioridad] = useState(String(rule?.prioridad ?? '5'));

  const toggleDia = (d: number) => {
    setDiasSemana((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  };

  const usaPorcentaje = tipo === 'advance' || tipo === 'surge';

  async function handleSave() {
    setError(null);
    if (!nombre.trim()) { setError('Ingresá un nombre para la regla.'); return; }
    if (!usaPorcentaje && !precioArs) { setError('Ingresá el precio en ARS.'); return; }
    if (usaPorcentaje && !porcentajeAjuste) { setError('Ingresá el porcentaje de ajuste.'); return; }

    setSaving(true);

    const payload = {
      club_id: clubId,
      nombre: nombre.trim(),
      tipo,
      precio_ars: usaPorcentaje ? 0 : Number(precioArs),
      dias_semana: diasSemana.length > 0 ? diasSemana : null,
      hora_inicio: horaInicio || null,
      hora_fin: horaFin || null,
      anticipacion_dias_min: anticipacionMin ? Number(anticipacionMin) : null,
      anticipacion_dias_max: anticipacionMax ? Number(anticipacionMax) : null,
      ocupacion_threshold: ocupacionThreshold ? Number(ocupacionThreshold) : null,
      porcentaje_ajuste: porcentajeAjuste ? Number(porcentajeAjuste) : null,
      activa: true,
      prioridad: Number(prioridad) || 0,
    };

    try {
      const url = rule
        ? `/api/pricing-rules/${rule.id}`
        : `/api/canchas/${canchaId}/pricing-rules`;
      const method = rule ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Error al guardar');

      onSave(json.rule);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {rule ? 'Editar regla' : 'Nueva regla de precio'}
            </h2>
            <p className="text-sm text-gray-500">Paso {step} de 3</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido por paso */}
        <div className="p-5 space-y-4">

          {/* Paso 1: Tipo de regla */}
          {step === 1 && (
            <>
              <p className="text-sm font-medium text-gray-700">¿Qué tipo de regla querés crear?</p>
              <div className="grid grid-cols-2 gap-2">
                {TIPOS.map((t) => (
                  <button
                    key={t}
                    onClick={() => setTipo(t)}
                    className={`text-left p-3 rounded-xl border-2 transition-all ${
                      tipo === t
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <p className="font-medium text-sm text-gray-900">{TIPO_LABELS[t]}</p>
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                      {TIPO_DESCRIPTIONS[t]}
                    </p>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* Paso 2: Condiciones */}
          {step === 2 && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre de la regla *
                </label>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder={`Ej: ${TIPO_LABELS[tipo]} viernes noche`}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              {/* Días de semana (para peak, valley, base, weekend) */}
              {['peak', 'valley', 'base', 'weekend'].includes(tipo) && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Días de la semana
                    <span className="text-gray-400 font-normal"> (vacío = todos)</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(DIAS_LABELS).map(([d, label]) => (
                      <button
                        key={d}
                        onClick={() => toggleDia(Number(d))}
                        className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${
                          diasSemana.includes(Number(d))
                            ? 'bg-green-500 text-white border-green-500'
                            : 'border-gray-300 text-gray-700 hover:border-gray-400'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Franja horaria (para peak, valley) */}
              {['peak', 'valley', 'base'].includes(tipo) && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Hora inicio</label>
                    <input
                      type="time"
                      value={horaInicio}
                      onChange={(e) => setHoraInicio(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Hora fin</label>
                    <input
                      type="time"
                      value={horaFin}
                      onChange={(e) => setHoraFin(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                </div>
              )}

              {/* Anticipación (solo para 'advance') */}
              {tipo === 'advance' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Días min de anticipación
                    </label>
                    <input
                      type="number"
                      value={anticipacionMin}
                      onChange={(e) => setAnticipacionMin(e.target.value)}
                      min={0}
                      placeholder="Ej: 7"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Días max de anticipación
                    </label>
                    <input
                      type="number"
                      value={anticipacionMax}
                      onChange={(e) => setAnticipacionMax(e.target.value)}
                      min={0}
                      placeholder="Ej: 30"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                </div>
              )}

              {/* Surge threshold */}
              {tipo === 'surge' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    % de ocupación que activa el surge
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={ocupacionThreshold}
                      onChange={(e) => setOcupacionThreshold(e.target.value)}
                      min={0}
                      max={100}
                      className="w-24 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                    <span className="text-sm text-gray-500">%</span>
                  </div>
                </div>
              )}

              {/* Prioridad */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Prioridad
                  <span className="text-gray-400 font-normal"> (mayor número = más prioridad)</span>
                </label>
                <input
                  type="number"
                  value={prioridad}
                  onChange={(e) => setPrioridad(e.target.value)}
                  min={0}
                  className="w-24 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </>
          )}

          {/* Paso 3: Precio */}
          {step === 3 && (
            <>
              {usaPorcentaje ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Porcentaje de ajuste
                    <span className="text-gray-400 font-normal"> (negativo = descuento)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={porcentajeAjuste}
                      onChange={(e) => setPorcentajeAjuste(e.target.value)}
                      placeholder={tipo === 'advance' ? '-10' : '+10'}
                      className="w-32 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                    <span className="text-sm text-gray-500">%</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    Se aplica sobre el precio base de la cancha.
                    {porcentajeAjuste && (
                      <> Ej: precio base $28.000 → precio final $
                        {(28000 * (1 + Number(porcentajeAjuste) / 100)).toLocaleString('es-AR')}
                      </>
                    )}
                  </p>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Precio en ARS *
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-500">$</span>
                    <input
                      type="number"
                      value={precioArs}
                      onChange={(e) => setPrecioArs(e.target.value)}
                      min={0}
                      placeholder="Ej: 35000"
                      className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                    <span className="text-sm text-gray-400">ARS</span>
                  </div>
                </div>
              )}

              {/* Resumen */}
              <div className="bg-gray-50 rounded-xl p-4 space-y-1 text-sm">
                <p className="font-medium text-gray-700">Resumen de la regla</p>
                <p className="text-gray-600">
                  <span className="text-gray-400">Tipo:</span> {TIPO_LABELS[tipo]}
                </p>
                <p className="text-gray-600">
                  <span className="text-gray-400">Nombre:</span> {nombre || '—'}
                </p>
                {diasSemana.length > 0 && (
                  <p className="text-gray-600">
                    <span className="text-gray-400">Días:</span>{' '}
                    {diasSemana.map((d) => DIAS_LABELS[d]).join(', ')}
                  </p>
                )}
                {(horaInicio || horaFin) && (
                  <p className="text-gray-600">
                    <span className="text-gray-400">Horario:</span> {horaInicio} – {horaFin}
                  </p>
                )}
              </div>
            </>
          )}

          {error && (
            <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-5 border-t gap-3">
          <button
            onClick={() => step > 1 ? setStep(step - 1) : onClose()}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
          >
            {step > 1 ? 'Atrás' : 'Cancelar'}
          </button>

          {step < 3 ? (
            <button
              onClick={() => setStep(step + 1)}
              className="px-5 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-sm font-medium transition-colors"
            >
              Siguiente
            </button>
          ) : (
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
            >
              {saving ? 'Guardando…' : rule ? 'Guardar cambios' : 'Crear regla'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
