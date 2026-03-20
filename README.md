# Padelero.app

Aplicación para buscar y reservar canchas de pádel en Argentina.

## Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: Supabase
- **Icons**: Lucide React

## Features

- 🔍 Búsqueda de clubes por nombre, ciudad o dirección
- 🗺️ Filtros por provincia y ciudad
- ⭐ Filtro por rating mínimo
- 🎾 Filtro por disponibilidad de canchas
- 🅿️ Filtro por amenities (estacionamiento, vestuarios, duchas, etc.)
- 📱 UI responsive (mobile & desktop)

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Estructura

```
src/
├── app/
│   ├── buscar/          # Página de búsqueda de clubes
│   ├── layout.tsx       # Layout principal
│   ├── page.tsx         # Redirect a /buscar
│   └── globals.css      # Estilos globales
├── components/
│   ├── ClubCard.tsx     # Tarjeta de club
│   ├── FilterSidebar.tsx # Panel de filtros
│   └── SearchBar.tsx    # Barra de búsqueda
├── data/
│   ├── clubs.ts         # Datos de clubes con amenities/courts
│   └── padelero-clubes-merged.json  # Datos originales
├── types/
│   └── club.ts          # Tipos TypeScript
```

## Datos

Los datos de clubes se encuentran en `src/data/padelero-clubes-merged.json` y se transforman en `src/data/clubs.ts` con campos adicionales:

- `amenities`: Lista de amenities (generados aleatoriamente para el seed)
- `courts`: Lista de canchas con tipo, superficie y disponibilidad

## License

Private
