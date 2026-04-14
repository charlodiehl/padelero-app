/**
 * Widget Embed Page — /widget/[slug]
 * Esta página se renderiza dentro del iframe del widget en el sitio del club.
 * Diseñada para ser liviana, sin navegación global, mobile-first.
 */

import { clubs } from '@/data/clubs';
import { Club } from '@/types/club';

interface WidgetPageProps {
  params: { slug: string };
  searchParams: { sid?: string };
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function findClubBySlug(slug: string): Club | undefined {
  return clubs.find((c) => slugify(c.name) === slug);
}

export default function WidgetEmbedPage({ params, searchParams }: WidgetPageProps) {
  const club = findClubBySlug(decodeURIComponent(params.slug));

  if (!club) {
    return (
      <html lang="es">
        <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#fff' }}>
          <div style={{ padding: 24, textAlign: 'center', color: '#666' }}>
            <p>Club no encontrado.</p>
            <a href="https://padelero.app" style={{ color: '#d4a017' }}>Ir a Padelero</a>
          </div>
        </body>
      </html>
    );
  }

  const availableCourts = club.courts?.filter((c) => c.available) ?? [];
  const sessionId = searchParams.sid ?? '';
  const bookingUrl = `https://padelero.app/buscar?q=${encodeURIComponent(club.name)}`;

  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{club.name} — Reservar cancha</title>
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            background: #f9fafb;
            color: #111827;
            font-size: 14px;
          }
          .header {
            background: #1a1a2e;
            color: #fff;
            padding: 14px 16px;
            display: flex;
            align-items: center;
            gap: 12px;
          }
          .header-badge {
            background: #FFD700;
            color: #1a1a1a;
            font-size: 11px;
            font-weight: 700;
            padding: 2px 8px;
            border-radius: 20px;
            letter-spacing: .5px;
          }
          .club-name {
            font-weight: 700;
            font-size: 15px;
            flex: 1;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .body { padding: 16px; }
          .section-title {
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 1px;
            color: #6b7280;
            margin-bottom: 10px;
          }
          .courts-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
            gap: 10px;
            margin-bottom: 20px;
          }
          .court-card {
            background: #fff;
            border: 1.5px solid #e5e7eb;
            border-radius: 12px;
            padding: 12px;
            cursor: pointer;
            transition: border-color .15s, box-shadow .15s;
          }
          .court-card:hover { border-color: #FFD700; box-shadow: 0 2px 10px rgba(255,215,0,.2); }
          .court-type {
            font-size: 10px;
            font-weight: 600;
            text-transform: uppercase;
            color: #9ca3af;
            margin-bottom: 4px;
          }
          .court-surface { font-size: 13px; font-weight: 600; color: #1f2937; }
          .court-tag {
            display: inline-block;
            margin-top: 6px;
            font-size: 10px;
            background: #f0fdf4;
            color: #16a34a;
            padding: 2px 7px;
            border-radius: 20px;
            font-weight: 600;
          }
          .no-courts {
            text-align: center;
            color: #9ca3af;
            padding: 20px;
            background: #fff;
            border-radius: 12px;
            border: 1px dashed #e5e7eb;
            margin-bottom: 20px;
          }
          .cta-block { margin-top: 8px; }
          .cta-btn {
            display: block;
            width: 100%;
            background: #FFD700;
            color: #1a1a1a;
            border: none;
            border-radius: 50px;
            padding: 14px;
            font-size: 15px;
            font-weight: 700;
            cursor: pointer;
            text-align: center;
            text-decoration: none;
            transition: background .15s, transform .1s;
          }
          .cta-btn:hover { background: #f0c800; transform: translateY(-1px); }
          .info-row {
            display: flex;
            gap: 8px;
            flex-wrap: wrap;
            margin-bottom: 16px;
          }
          .info-chip {
            background: #fff;
            border: 1px solid #e5e7eb;
            border-radius: 20px;
            padding: 5px 12px;
            font-size: 12px;
            color: #374151;
          }
          .footer {
            text-align: center;
            padding: 14px;
            font-size: 11px;
            color: #9ca3af;
            border-top: 1px solid #f3f4f6;
            margin-top: 16px;
          }
          .footer a { color: #d4a017; text-decoration: none; }
        `}</style>
        {/* Track session on load */}
        {sessionId && (
          <script
            dangerouslySetInnerHTML={{
              __html: `
                fetch('/api/widget-sessions', {
                  method: 'POST',
                  headers: {'Content-Type':'application/json'},
                  body: JSON.stringify({
                    club_slug: ${JSON.stringify(params.slug)},
                    session_id: ${JSON.stringify(sessionId)},
                    referrer_url: document.referrer || window.location.href
                  })
                }).catch(function(){});
              `,
            }}
          />
        )}
      </head>
      <body>
        <div className="header">
          <span className="club-name">🎾 {club.name}</span>
          <span className="header-badge">Padelero</span>
        </div>

        <div className="body">
          {/* Info chips */}
          <div className="info-row">
            <span className="info-chip">📍 {club.city}, {club.province}</span>
            {club.rating && <span className="info-chip">⭐ {club.rating}</span>}
            {availableCourts.length > 0 && (
              <span className="info-chip">✅ {availableCourts.length} canchas disponibles</span>
            )}
          </div>

          {/* Courts */}
          <p className="section-title">Canchas</p>

          {availableCourts.length > 0 ? (
            <div className="courts-grid">
              {availableCourts.map((court) => (
                <a
                  key={court.id}
                  href={bookingUrl}
                  target="_top"
                  className="court-card"
                  style={{ textDecoration: 'none' }}
                >
                  <p className="court-type">{court.type === 'indoor' ? 'Cubierta' : 'Descubierta'}</p>
                  <p className="court-surface">{court.surface}</p>
                  <span className="court-tag">Disponible</span>
                </a>
              ))}
            </div>
          ) : (
            <div className="no-courts">
              <p>Sin canchas disponibles ahora</p>
            </div>
          )}

          {/* CTA */}
          <div className="cta-block">
            <a href={bookingUrl} target="_top" className="cta-btn">
              Ver disponibilidad completa →
            </a>
          </div>
        </div>

        <div className="footer">
          Powered by <a href="https://padelero.app" target="_blank">padelero.app</a>
        </div>
      </body>
    </html>
  );
}

export function generateMetadata({ params }: WidgetPageProps) {
  return {
    title: 'Reservar cancha — Padelero',
    robots: 'noindex',
  };
}
