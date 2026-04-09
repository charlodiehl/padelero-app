'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Calendar, Clock, MapPin, CheckCircle, ArrowLeft, User, Phone } from 'lucide-react';

type Cancha = {
  id: string;
  nombre: string;
  tipo: string;
  superficie: string;
  precio_custom: number | null;
};

type Slot = {
  hora_inicio: string;
  hora_fin: string;
  disponible: boolean;
  precio: number;
};

type Step = 'club' | 'cancha' | 'fecha' | 'horario' | 'contacto' | 'confirmado';

function ReservasContent() {
  const searchParams = useSearchParams();
  const clubSlugParam = searchParams.get('club');

  const [step, setStep] = useState<Step>(clubSlugParam ? 'cancha' : 'club');
  const [clubSlug, setClubSlug] = useState(clubSlugParam ?? '');
  const [clubNombre, setClubNombre] = useState('');
  const [canchas, setCanchas] = useState<Cancha[]>([]);
  const [canchaSeleccionada, setCanchaSeleccionada] = useState<Cancha | null>(null);
  const [fechaSeleccionada, setFechaSeleccionada] = useState('');
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotSeleccionado, setSlotSeleccionado] = useState<Slot | null>(null);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reservaId, setReservaId] = useState('');

  const clubes = [
    { slug: 'babson-padel', nombre: 'Babson Padel' },
    { slug: 'pilla-padel', nombre: 'Pilla Padel' },
    { slug: 'tercer-tiempo-padel-club', nombre: 'Tercer Tiempo Padel Club' },
    { slug: 'roby-gattiker-padel-center', nombre: 'Roby Gattiker Padel Center' },
    { slug: 'colegiales-padel-e-e', nombre: 'Colegiales Padel E&E' },
  ];

  // Load canchas when club is selected
  useEffect(() => {
    if (!clubSlug) return;
    setLoading(true);
    setError('');
    fetch(`/api/canchas?slug=${clubSlug}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) { setError(data.error); return; }
        setCanchas(data.canchas);
        const found = clubes.find((c) => c.slug === clubSlug);
        if (found) setClubNombre(found.nombre);
      })
      .catch(() => setError('Error cargando canchas'))
      .finally(() => setLoading(false));
  }, [clubSlug]);

  // Load slots when cancha + fecha selected
  useEffect(() => {
    if (!canchaSeleccionada || !fechaSeleccionada) return;
    setLoading(true);
    setError('');
    setSlotSeleccionado(null);
    fetch(`/api/canchas/${canchaSeleccionada.id}/disponibilidad?fecha=${fechaSeleccionada}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) { setError(data.error); return; }
        setSlots(data.slots);
      })
      .catch(() => setError('Error cargando disponibilidad'))
      .finally(() => setLoading(false));
  }, [canchaSeleccionada, fechaSeleccionada]);

  async function confirmarReserva() {
    if (!canchaSeleccionada || !slotSeleccionado || !nombre || !telefono) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/reservas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cancha_id: canchaSeleccionada.id,
          fecha: fechaSeleccionada,
          hora_inicio: slotSeleccionado.hora_inicio,
          hora_fin: slotSeleccionado.hora_fin,
          nombre,
          telefono,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? 'Error al reservar'); return; }
      setReservaId(data.reserva.id);
      setStep('confirmado');
    } catch {
      setError('Error al confirmar la reserva');
    } finally {
      setLoading(false);
    }
  }

  const today = new Date().toISOString().split('T')[0];
  const maxDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  function formatHora(hora: string) {
    return hora.substring(0, 5);
  }

  function formatFecha(fecha: string) {
    const d = new Date(fecha + 'T12:00:00');
    return d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center gap-3">
          {step !== 'club' && step !== 'confirmado' && (
            <button
              onClick={() => {
                const prev: Record<Step, Step> = {
                  club: 'club', cancha: 'club', fecha: 'cancha', horario: 'fecha',
                  contacto: 'horario', confirmado: 'confirmado',
                };
                setStep(prev[step]);
              }}
              className="p-2 rounded-lg hover:bg-gray-100"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
          )}
          <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">P</span>
          </div>
          <span className="text-xl font-bold text-gray-900">Reservar cancha</span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        {/* Progress */}
        {step !== 'confirmado' && (
          <div className="flex gap-1 mb-8">
            {(['club', 'cancha', 'fecha', 'horario', 'contacto'] as Step[]).map((s, i) => (
              <div
                key={s}
                className={`h-1.5 flex-1 rounded-full ${
                  ['club', 'cancha', 'fecha', 'horario', 'contacto'].indexOf(step) >= i
                    ? 'bg-primary-600'
                    : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        {/* STEP: Elegir club */}
        {step === 'club' && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Elegí el club</h2>
            <p className="text-gray-500 text-sm mb-6">Seleccioná dónde querés jugar</p>
            <div className="space-y-3">
              {clubes.map((club) => (
                <button
                  key={club.slug}
                  onClick={() => { setClubSlug(club.slug); setStep('cancha'); }}
                  className="w-full flex items-center gap-3 p-4 bg-white rounded-xl border border-gray-200 hover:border-primary-400 hover:shadow-sm transition-all text-left"
                >
                  <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-primary-600" />
                  </div>
                  <span className="font-medium text-gray-900">{club.nombre}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP: Elegir cancha */}
        {step === 'cancha' && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">Elegí la cancha</h2>
            <p className="text-gray-500 text-sm mb-6">{clubNombre || clubSlug}</p>
            {loading ? (
              <div className="text-center py-12 text-gray-400">Cargando canchas...</div>
            ) : (
              <div className="space-y-3">
                {canchas.map((cancha) => (
                  <button
                    key={cancha.id}
                    onClick={() => { setCanchaSeleccionada(cancha); setStep('fecha'); }}
                    className="w-full flex items-center justify-between p-4 bg-white rounded-xl border border-gray-200 hover:border-primary-400 hover:shadow-sm transition-all text-left"
                  >
                    <div>
                      <p className="font-medium text-gray-900">{cancha.nombre}</p>
                      <p className="text-sm text-gray-500 capitalize">
                        {cancha.tipo} · {cancha.superficie.replace(/_/g, ' ')}
                      </p>
                    </div>
                    {cancha.precio_custom && (
                      <span className="text-primary-700 font-semibold text-sm">
                        ${cancha.precio_custom.toLocaleString('es-AR')}
                      </span>
                    )}
                  </button>
                ))}
                {canchas.length === 0 && !loading && (
                  <p className="text-gray-400 text-center py-8">No hay canchas disponibles</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* STEP: Elegir fecha */}
        {step === 'fecha' && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">Elegí la fecha</h2>
            <p className="text-gray-500 text-sm mb-6">
              {canchaSeleccionada?.nombre} — {clubNombre}
            </p>
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4 text-gray-600">
                <Calendar className="w-5 h-5" />
                <span className="text-sm">Seleccioná una fecha (hasta 30 días)</span>
              </div>
              <input
                type="date"
                min={today}
                max={maxDate}
                value={fechaSeleccionada}
                onChange={(e) => setFechaSeleccionada(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              <button
                disabled={!fechaSeleccionada}
                onClick={() => setStep('horario')}
                className="mt-4 w-full py-3 bg-primary-600 text-white rounded-lg font-medium disabled:opacity-40 hover:bg-primary-700 transition-colors"
              >
                Ver horarios disponibles
              </button>
            </div>
          </div>
        )}

        {/* STEP: Elegir horario */}
        {step === 'horario' && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">Elegí el horario</h2>
            <p className="text-gray-500 text-sm mb-6 capitalize">
              {canchaSeleccionada?.nombre} · {fechaSeleccionada ? formatFecha(fechaSeleccionada) : ''}
            </p>
            {loading ? (
              <div className="text-center py-12 text-gray-400">Cargando disponibilidad...</div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                  {slots.map((slot) => (
                    <button
                      key={slot.hora_inicio}
                      disabled={!slot.disponible}
                      onClick={() => setSlotSeleccionado(slot)}
                      className={`p-3 rounded-xl border text-sm font-medium transition-all ${
                        !slot.disponible
                          ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
                          : slotSeleccionado?.hora_inicio === slot.hora_inicio
                          ? 'bg-primary-600 border-primary-600 text-white'
                          : 'bg-white border-gray-200 text-gray-900 hover:border-primary-400'
                      }`}
                    >
                      <div>{formatHora(slot.hora_inicio)}</div>
                      <div className="text-xs mt-0.5 opacity-70">
                        {slot.disponible ? `$${slot.precio.toLocaleString('es-AR')}` : 'Ocupado'}
                      </div>
                    </button>
                  ))}
                </div>
                {slots.length === 0 && (
                  <p className="text-gray-400 text-center py-8">No hay horarios configurados para este día</p>
                )}
                <button
                  disabled={!slotSeleccionado}
                  onClick={() => setStep('contacto')}
                  className="w-full py-3 bg-primary-600 text-white rounded-lg font-medium disabled:opacity-40 hover:bg-primary-700 transition-colors"
                >
                  Continuar
                </button>
              </>
            )}
          </div>
        )}

        {/* STEP: Datos de contacto */}
        {step === 'contacto' && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">Tus datos</h2>
            <p className="text-gray-500 text-sm mb-6">El club te contactará por WhatsApp para confirmar</p>

            {/* Resumen */}
            <div className="bg-primary-50 rounded-xl p-4 mb-6 border border-primary-100">
              <p className="text-sm font-medium text-primary-900">{clubNombre}</p>
              <p className="text-sm text-primary-700">{canchaSeleccionada?.nombre}</p>
              <p className="text-sm text-primary-700 capitalize">{fechaSeleccionada ? formatFecha(fechaSeleccionada) : ''}</p>
              <p className="text-sm text-primary-700">
                {slotSeleccionado ? `${formatHora(slotSeleccionado.hora_inicio)} — ${formatHora(slotSeleccionado.hora_fin)}` : ''}
              </p>
              <p className="text-base font-bold text-primary-900 mt-2">
                ${slotSeleccionado?.precio.toLocaleString('es-AR')} · Pago en el club
              </p>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  <span className="flex items-center gap-1.5"><User className="w-4 h-4" /> Nombre completo</span>
                </label>
                <input
                  type="text"
                  placeholder="Juan García"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  <span className="flex items-center gap-1.5"><Phone className="w-4 h-4" /> WhatsApp</span>
                </label>
                <input
                  type="tel"
                  placeholder="+54 11 1234-5678"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            <button
              disabled={!nombre.trim() || !telefono.trim() || loading}
              onClick={confirmarReserva}
              className="w-full py-3 bg-primary-600 text-white rounded-lg font-medium disabled:opacity-40 hover:bg-primary-700 transition-colors"
            >
              {loading ? 'Confirmando...' : 'Confirmar reserva'}
            </button>
          </div>
        )}

        {/* STEP: Confirmado */}
        {step === 'confirmado' && (
          <div className="text-center py-8">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">¡Reserva confirmada!</h2>
            <p className="text-gray-600 mb-6">
              Tu reserva en <strong>{clubNombre}</strong> fue registrada exitosamente.
            </p>

            <div className="bg-gray-50 rounded-xl p-5 text-left mb-8 border border-gray-200">
              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex justify-between">
                  <span className="text-gray-500">Club</span>
                  <span className="font-medium">{clubNombre}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Cancha</span>
                  <span className="font-medium">{canchaSeleccionada?.nombre}</span>
                </div>
                <div className="flex justify-between capitalize">
                  <span className="text-gray-500">Fecha</span>
                  <span className="font-medium">{fechaSeleccionada ? formatFecha(fechaSeleccionada) : ''}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Horario</span>
                  <span className="font-medium">
                    {slotSeleccionado
                      ? `${formatHora(slotSeleccionado.hora_inicio)} — ${formatHora(slotSeleccionado.hora_fin)}`
                      : ''}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Total</span>
                  <span className="font-bold text-primary-700">
                    ${slotSeleccionado?.precio.toLocaleString('es-AR')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Pago</span>
                  <span className="font-medium">En el club</span>
                </div>
              </div>
            </div>

            <p className="text-sm text-gray-500 mb-6">
              Código: <code className="bg-gray-100 px-2 py-0.5 rounded text-xs">{reservaId.split('-')[0]}</code>
            </p>

            <a
              href="/buscar"
              className="inline-block px-6 py-3 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700"
            >
              Volver al inicio
            </a>
          </div>
        )}
      </main>
    </div>
  );
}

export default function ReservasPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-400">Cargando...</div>}>
      <ReservasContent />
    </Suspense>
  );
}
