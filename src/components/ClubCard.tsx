'use client';

import { Club } from '@/types/club';
import { Star, MapPin, Phone, Instagram, Globe, MessageCircle, Check, X, CalendarDays } from 'lucide-react';

function toSlug(name: string) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

interface ClubCardProps {
  club: Club;
}

export function ClubCard({ club }: ClubCardProps) {
  const availableCourts = club.courts?.filter(c => c.available).length ?? 0;
  const totalCourts = club.courts?.length ?? 0;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="p-5">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">{club.name}</h3>
          <div className="flex items-center gap-1 bg-primary-50 px-2 py-1 rounded-full shrink-0 ml-2">
            <Star className="w-4 h-4 text-primary-600 fill-primary-600" />
            <span className="text-sm font-medium text-primary-700">{club.rating.toFixed(1)}</span>
          </div>
        </div>
        
        {/* Location */}
        <div className="flex items-center gap-1 text-gray-600 text-sm mb-3">
          <MapPin className="w-4 h-4 shrink-0" />
          <span className="line-clamp-1">{club.city}, {club.province}</span>
        </div>

        {/* Address */}
        {club.address && (
          <p className="text-sm text-gray-500 mb-3 line-clamp-1">{club.address}</p>
        )}

        {/* Courts availability */}
        <div className="flex items-center gap-2 mb-3">
          <div className={`flex items-center gap-1.5 text-sm ${availableCourts > 0 ? 'text-green-600' : 'text-red-500'}`}>
            {availableCourts > 0 ? (
              <>
                <Check className="w-4 h-4" />
                <span>{availableCourts} de {totalCourts} canchas disponibles</span>
              </>
            ) : (
              <>
                <X className="w-4 h-4" />
                <span>Sin disponibilidad</span>
              </>
            )}
          </div>
        </div>

        {/* Amenities */}
        {club.amenities && club.amenities.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {club.amenities.slice(0, 4).map(amenity => (
              <span
                key={amenity.id}
                className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded-full"
              >
                {amenity.name}
              </span>
            ))}
            {club.amenities.length > 4 && (
              <span className="text-xs px-2 py-1 bg-gray-100 text-gray-500 rounded-full">
                +{club.amenities.length - 4}
              </span>
            )}
          </div>
        )}

        {/* Reservar CTA */}
        <div className="mb-3">
          <a
            href={`/reservas?club=${toSlug(club.name)}`}
            className="flex items-center justify-center gap-2 w-full py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
          >
            <CalendarDays className="w-4 h-4" />
            Reservar cancha
          </a>
        </div>

        {/* Contact Links */}
        <div className="flex gap-2 pt-3 border-t border-gray-100">
          {club.phone && (
            <a
              href={`tel:${club.phone}`}
              className="flex items-center justify-center w-9 h-9 rounded-full bg-gray-100 text-gray-600 hover:bg-primary-100 hover:text-primary-600 transition-colors"
              title="Llamar"
            >
              <Phone className="w-4 h-4" />
            </a>
          )}
          {club.wa && (
            <a
              href={club.wa}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center w-9 h-9 rounded-full bg-gray-100 text-gray-600 hover:bg-green-100 hover:text-green-600 transition-colors"
              title="WhatsApp"
            >
              <MessageCircle className="w-4 h-4" />
            </a>
          )}
          {club.ig && (
            <a
              href={`https://instagram.com/${club.ig}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center w-9 h-9 rounded-full bg-gray-100 text-gray-600 hover:bg-pink-100 hover:text-pink-600 transition-colors"
              title="Instagram"
            >
              <Instagram className="w-4 h-4" />
            </a>
          )}
          {club.website && (
            <a
              href={club.website}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center w-9 h-9 rounded-full bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-600 transition-colors"
              title="Sitio web"
            >
              <Globe className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
