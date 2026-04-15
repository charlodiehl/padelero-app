'use client';

import { Star, Award, Clock, BookOpen } from 'lucide-react';
import { Instructor } from '@/types/clases';

interface InstructorProfileProps {
  instructor: Instructor & { nombre?: string };
  compact?: boolean;
}

export function InstructorProfile({ instructor, compact = false }: InstructorProfileProps) {
  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center overflow-hidden shrink-0">
          {instructor.foto_url ? (
            <img src={instructor.foto_url} alt={instructor.nombre ?? 'Instructor'} className="w-full h-full object-cover" />
          ) : (
            <span className="text-primary-700 font-bold">
              {(instructor.nombre ?? 'I').charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <div>
          <p className="font-medium text-gray-900 text-sm">{instructor.nombre ?? 'Instructor'}</p>
          <p className="text-xs text-gray-500">{instructor.especialidad}</p>
        </div>
        <div className="ml-auto flex items-center gap-1">
          <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
          <span className="text-sm font-medium text-gray-700">{instructor.rating_promedio.toFixed(1)}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-start gap-4 mb-4">
        <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center overflow-hidden shrink-0">
          {instructor.foto_url ? (
            <img src={instructor.foto_url} alt={instructor.nombre ?? 'Instructor'} className="w-full h-full object-cover" />
          ) : (
            <span className="text-primary-700 font-bold text-2xl">
              {(instructor.nombre ?? 'I').charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900">{instructor.nombre ?? 'Instructor'}</h3>
          <p className="text-gray-500 text-sm">{instructor.especialidad}</p>
          <div className="flex items-center gap-4 mt-2">
            <div className="flex items-center gap-1">
              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
              <span className="text-sm font-medium">{instructor.rating_promedio.toFixed(1)}</span>
            </div>
            <div className="flex items-center gap-1 text-gray-500 text-sm">
              <Clock className="w-4 h-4" />
              <span>{instructor.años_experiencia} años de experiencia</span>
            </div>
            <div className="flex items-center gap-1 text-gray-500 text-sm">
              <BookOpen className="w-4 h-4" />
              <span>{instructor.total_clases} clases dadas</span>
            </div>
          </div>
        </div>
      </div>

      {instructor.bio && (
        <p className="text-gray-600 text-sm mb-4">{instructor.bio}</p>
      )}

      {instructor.certificaciones && instructor.certificaciones.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
            <Award className="w-4 h-4 text-primary-600" />
            Certificaciones
          </h4>
          <div className="flex flex-wrap gap-2">
            {instructor.certificaciones.map((cert, i) => (
              <span key={i} className="text-xs px-2 py-1 bg-primary-50 text-primary-700 rounded-full">
                {cert}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
