'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Clock, Users, Star, Calendar, MapPin,
  CheckCircle, AlertCircle, ChevronRight
} from 'lucide-react';
import { InstructorProfile } from '@/components/InstructorProfile';
import { NivelClase, CategoriaClase } from '@/types/clases';
import Link from 'next/link';

const NIVEL_LABELS: Record<NivelClase, string> = {
  principiante: 'Principiante',
  intermedio: 'Intermedio',
  avanzado: 'Avanzado',
  todos: 'Todos los niveles',
};

const NIVEL_COLORS: Record<NivelClase, string> = {
  principiante: 'bg-green-100 text-green-700',
  intermedio: 'bg-yellow-100 text-yellow-700',
  avanzado: 'bg-red-100 text-red-700',
  todos: 'bg-blue-100 text-blue-700',
};

const CATEGORIA_LABELS: Record<CategoriaClase, string> = {
  tecnica: 'Técnica',
  tactica: 'Táctica',
  fisica: 'Física',
  open: 'Open',
};

// Mock data for a single class (replace with real fetch)
const MOCK_CLASE = {
  id: '1',
  fecha_inicio: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString(),
  fecha_fin: new Date(Date.now() + 2 * 24 * 3600 * 1000 + 90 * 60000).toISOString(),
  estado: 'programada' as const,
  cancha_id: null,
  class_types: {
    id: 'ct1',
    nombre: 'Iniciación al Pádel',
    descripcion:
      'Clase para jugadores que quieren comenzar desde cero. Aprenderás los golpes básicos, posicionamiento en cancha y reglas del juego en un ambiente divertido y sin presión. Ideal para quienes nunca jugaron o llevan menos de 6 meses en el deporte.',
    nivel: 'principiante' as NivelClase,
    categoria: 'tecnica' as CategoriaClase,
    duracion_min: 90,
    capacidad_max: 8,
    precio_ars: 8000,
    club_id: 'c1',
    instructors: {
      id: 'i1',
      user_id: null,
      club_id: 'c1',
      bio: 'Ex jugador profesional con 10 años de experiencia formando jugadores de todos los niveles. Especializado en técnica básica y corrección de vicios.',
      especialidad: 'Técnica básica',
      años_experiencia: 10,
      certificaciones: ['FEP Nivel 1', 'APF Instructor Certificado'],
      foto_url: null,
      rating_promedio: 4.8,
      total_clases: 240,
      nombre: 'Martín García',
    },
  },
  class_enrollments: [
    { id: 'e1', estado: 'inscripto' },
    { id: 'e2', estado: 'inscripto' },
    { id: 'e3', estado: 'inscripto' },
    { id: 'e4', estado: 'inscripto' },
    { id: 'e5', estado: 'inscripto' },
  ],
};

function formatFullDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatPrice(precio: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(precio);
}

export default function ClaseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [clase, setClase] = useState(MOCK_CLASE);
  const [loading, setLoading] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [enrolled, setEnrolled] = useState(false);

  useEffect(() => {
    async function fetchClase() {
      setLoading(true);
      try {
        const res = await fetch(`/api/classes/${params.id}`);
        if (res.ok) {
          const json = await res.json();
          if (json.data) setClase(json.data);
        }
      } catch {
        // Keep mock data
      } finally {
        setLoading(false);
      }
    }
    fetchClase();
  }, [params.id]);

  const inscriptosCount = clase.class_enrollments.filter(e => e.estado === 'inscripto').length;
  const capacidadMax = clase.class_types.capacidad_max;
  const vacantes = capacidadMax - inscriptosCount;
  const isFull = vacantes <= 0;

  async function handleEnroll() {
    setEnrolling(true);
    try {
      // TODO: Get real jugador_id from auth session
      const res = await fetch(`/api/classes/${params.id}/enroll`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jugador_id: 'mock-user-id' }),
      });
      if (res.ok) {
        setEnrolled(true);
      }
    } catch {
      // Handle error
    } finally {
      setEnrolling(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="flex items-center h-16 gap-3">
            <button
              onClick={() => router.back()}
              className="p-2 -ml-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-700" />
            </button>
            <span className="font-semibold text-gray-900 line-clamp-1">
              {clase.class_types.nombre}
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-4">
        {/* Main info card */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex flex-wrap gap-2 mb-3">
            <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${NIVEL_COLORS[clase.class_types.nivel]}`}>
              {NIVEL_LABELS[clase.class_types.nivel]}
            </span>
            <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 text-gray-600">
              {CATEGORIA_LABELS[clase.class_types.categoria]}
            </span>
          </div>

          <h1 className="text-xl font-bold text-gray-900 mb-2">{clase.class_types.nombre}</h1>
          <p className="text-gray-600 text-sm mb-5">{clase.class_types.descripcion}</p>

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-4 mb-5">
            <div className="flex items-start gap-2">
              <Calendar className="w-5 h-5 text-primary-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">Fecha</p>
                <p className="text-sm font-medium text-gray-900 capitalize">
                  {formatFullDate(clase.fecha_inicio)}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Clock className="w-5 h-5 text-primary-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">Horario</p>
                <p className="text-sm font-medium text-gray-900">
                  {formatTime(clase.fecha_inicio)} – {formatTime(clase.fecha_fin)}
                </p>
                <p className="text-xs text-gray-400">{clase.class_types.duracion_min} minutos</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Users className="w-5 h-5 text-primary-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">Vacantes</p>
                <p className={`text-sm font-medium ${isFull ? 'text-orange-600' : 'text-gray-900'}`}>
                  {isFull ? 'Lista de espera' : `${vacantes} de ${capacidadMax} disponibles`}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="w-5 h-5 text-primary-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">Club</p>
                <p className="text-sm font-medium text-gray-900">Pádel Club Palermo</p>
              </div>
            </div>
          </div>

          {/* What to bring */}
          <div className="bg-gray-50 rounded-lg p-3 mb-5">
            <p className="text-sm font-medium text-gray-700 mb-1">¿Qué llevar?</p>
            <ul className="text-sm text-gray-600 space-y-0.5">
              <li>• Ropa deportiva cómoda</li>
              <li>• Zapatillas de deporte</li>
              <li>• Botella de agua</li>
              <li>• La pala la prestamos si no tenés</li>
            </ul>
          </div>

          {/* Price and CTA */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-100">
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {formatPrice(clase.class_types.precio_ars)}
              </p>
              <p className="text-sm text-gray-400">por persona</p>
            </div>
            {enrolled ? (
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle className="w-5 h-5" />
                <span className="font-medium">¡Inscripto!</span>
              </div>
            ) : (
              <button
                onClick={handleEnroll}
                disabled={enrolling}
                className="flex items-center gap-2 bg-primary-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-primary-700 transition-colors disabled:opacity-50"
              >
                {enrolling ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <ChevronRight className="w-5 h-5" />
                )}
                {isFull ? 'Lista de espera' : 'Inscribirme'}
              </button>
            )}
          </div>

          {isFull && !enrolled && (
            <div className="flex items-start gap-2 mt-3 text-orange-600 bg-orange-50 rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="text-sm">
                La clase está llena. Al inscribirte entrás a la lista de espera y te avisamos si se libera un lugar.
              </p>
            </div>
          )}
        </div>

        {/* Instructor */}
        <div>
          <h2 className="text-base font-semibold text-gray-900 mb-3">Tu instructor</h2>
          <InstructorProfile instructor={clase.class_types.instructors} />
        </div>

        {/* Reviews link */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
            <div>
              <p className="text-sm font-medium text-gray-900">
                {clase.class_types.instructors.rating_promedio.toFixed(1)} estrellas
              </p>
              <p className="text-xs text-gray-500">
                {clase.class_types.instructors.total_clases} clases dadas
              </p>
            </div>
          </div>
          <Link
            href={`/instructores/${clase.class_types.instructors.id}`}
            className="text-sm text-primary-600 font-medium flex items-center gap-1"
          >
            Ver perfil completo
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
