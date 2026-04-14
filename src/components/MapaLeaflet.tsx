'use client';

import { useEffect, useRef } from 'react';
import type { ClubMapItem } from '@/app/api/clubs/map/route';

interface MapaLeafletProps {
  clubs: ClubMapItem[];
  center?: [number, number];
  zoom?: number;
  onClubClick?: (club: ClubMapItem) => void;
  selectedClubId?: string | null;
}

export default function MapaLeaflet({
  clubs,
  center = [-34.6037, -58.3816], // Buenos Aires por defecto
  zoom = 11,
  onClubClick,
  selectedClubId,
}: MapaLeafletProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !mapRef.current) return;
    if (mapInstanceRef.current) return; // Ya inicializado

    // Cargar CSS de Leaflet dinámicamente
    if (!document.querySelector('link[data-leaflet-css]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      link.setAttribute('data-leaflet-css', '1');
      document.head.appendChild(link);
    }

    // Importar Leaflet dinámicamente (solo cliente)
    import('leaflet').then(L => {
      // Fix para el ícono de marcador en Next.js
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      const map = L.map(mapRef.current!).setView(center, zoom);
      mapInstanceRef.current = map;

      // Tiles de OpenStreetMap
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      // Agregar marcadores
      addMarkers(L, map, clubs, onClubClick, selectedClubId);
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Actualizar marcadores cuando cambian los clubs
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    import('leaflet').then(L => {
      // Limpiar marcadores anteriores
      markersRef.current.forEach(m => m.remove());
      markersRef.current = [];
      addMarkers(L, mapInstanceRef.current, clubs, onClubClick, selectedClubId);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clubs, selectedClubId]);

  function addMarkers(L: any, map: any, clubs: ClubMapItem[], onClubClick?: (c: ClubMapItem) => void, selectedId?: string | null) {
    clubs.forEach(club => {
      if (!club.lat || !club.lng) return;

      const isSelected = club.id === selectedId;

      const icon = L.divIcon({
        className: '',
        html: `
          <div style="
            background: ${isSelected ? '#059669' : '#2563EB'};
            color: white;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            width: ${isSelected ? '36px' : '28px'};
            height: ${isSelected ? '36px' : '28px'};
            border: 2px solid white;
            box-shadow: 0 2px 6px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <span style="transform: rotate(45deg); font-size: ${isSelected ? '14px' : '11px'}; font-weight: bold;">
              P
            </span>
          </div>
        `,
        iconSize: [isSelected ? 36 : 28, isSelected ? 36 : 28],
        iconAnchor: [isSelected ? 18 : 14, isSelected ? 36 : 28],
        popupAnchor: [0, -30],
      });

      const marker = L.marker([club.lat, club.lng], { icon });

      const disponibilidadBadge = club.canchas_disponibles_hoy > 0
        ? `<span style="color:#059669; font-weight:600">✓ ${club.canchas_disponibles_hoy} cancha${club.canchas_disponibles_hoy > 1 ? 's' : ''} disponible${club.canchas_disponibles_hoy > 1 ? 's' : ''}</span>`
        : `<span style="color:#DC2626">Sin disponibilidad hoy</span>`;

      const precio = club.precio_base
        ? `$${club.precio_base.toLocaleString('es-AR')}/hora`
        : '';

      marker.bindPopup(`
        <div style="min-width: 200px; font-family: sans-serif;">
          <strong style="font-size: 14px; color: #111827;">${club.nombre}</strong>
          <p style="margin: 4px 0; font-size: 12px; color: #6B7280;">${club.direccion}</p>
          ${precio ? `<p style="margin: 4px 0; font-size: 13px; color: #374151;">${precio}</p>` : ''}
          <p style="margin: 4px 0; font-size: 12px;">${disponibilidadBadge}</p>
          <a href="/club/${club.slug}"
             style="display:block; margin-top: 8px; background: #2563EB; color: white;
                    text-align: center; padding: 6px 12px; border-radius: 6px;
                    text-decoration: none; font-size: 13px; font-weight: 500;">
            Ver club
          </a>
        </div>
      `);

      if (onClubClick) {
        marker.on('click', () => onClubClick(club));
      }

      marker.addTo(map);
      markersRef.current.push(marker);
    });
  }

  return (
    <div
      ref={mapRef}
      className="w-full h-full rounded-xl"
      style={{ minHeight: '400px' }}
    />
  );
}
