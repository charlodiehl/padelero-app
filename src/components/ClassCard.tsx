'use client';

import { Star, Clock, Users, MapPin, ChevronRight } from 'lucide-react';
import { ClaseCard, NivelClase, CategoriaClase } from '@/types/clases';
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

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-AR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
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

interface ClassCardProps {
  clase: ClaseCard;
}

export function ClassCard({ clase }: ClassCardProps) {
  const vacantes = clase.capacidad_max - clase.inscriptos_count;
  const isFull = vacantes <= 0;
  const isAlmostFull = !isFull && vacantes <= 2;

  return (
    <Link href={`/clases/${clase.id}`} className="block">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow cursor-pointer">
        {/* Instructor header */}
        <div className="p-5">
          <div className="flex items-start gap-3 mb-3">
            {/* Instructor avatar */}
            <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center overflow-hidden shrink-0">
              {clase.instructor.foto_url ? (
                <img
                  src={clase.instructor.foto_url}
                  alt={clase.instructor.nombre}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-primary-700 font-bold text-lg">
                  {clase.instructor.nombre.charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h3 className="text-base font-semibold text-gray-900 line-clamp-1">
                {clase.nombre}
              </h3>
              <p className="text-sm text-gray-500 line-clamp-1">
                {clase.instructor.nombre} · {clase.instructor.especialidad}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                <span className="text-xs text-gray-600 font-medium">
                  {clase.instructor.rating_promedio.toFixed(1)}
                </span>
              </div>
            </div>

            <div className="text-right shrink-0">
              <p className="text-lg font-bold text-primary-600">
                {formatPrice(clase.precio_ars)}
              </p>
              <p className="text-xs text-gray-400">por clase</p>
            </div>
          </div>

          {/* Badges */}
          <div className="flex flex-wrap gap-1.5 mb-3">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${NIVEL_COLORS[clase.nivel]}`}>
              {NIVEL_LABELS[clase.nivel]}
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
              {CATEGORIA_LABELS[clase.categoria]}
            </span>
          </div>

          {/* Date and duration */}
          <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
            <div className="flex items-center gap-1">
              <MapPin className="w-4 h-4 shrink-0 text-gray-400" />
              <span className="line-clamp-1">{formatDate(clase.fecha_inicio)}</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Clock className="w-4 h-4 text-gray-400" />
              <span>{clase.duracion_min}min</span>
            </div>
          </div>

          {/* Capacity */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-gray-400" />
              {isFull ? (
                <span className="text-sm text-orange-600 font-medium">Lista de espera</span>
              ) : isAlmostFull ? (
                <span className="text-sm text-orange-500 font-medium">
                  ¡Solo {vacantes} {vacantes === 1 ? 'lugar' : 'lugares'}!
                </span>
              ) : (
                <span className="text-sm text-gray-600">
                  {clase.inscriptos_count}/{clase.capacidad_max} inscriptos
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 text-primary-600">
              <span className="text-sm font-medium">Ver clase</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1 bg-gray-100">
          <div
            className={`h-full transition-all ${isFull ? 'bg-orange-400' : isAlmostFull ? 'bg-yellow-400' : 'bg-primary-500'}`}
            style={{ width: `${Math.min((clase.inscriptos_count / clase.capacidad_max) * 100, 100)}%` }}
          />
        </div>
      </div>
    </Link>
  );
}
