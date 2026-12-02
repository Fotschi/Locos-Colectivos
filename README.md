# Locos Colectivos – Web-App & Platzfinder

Eigenständige Frontend-Web-App des Kleinfeld- und Hobbyfußballvereins **Locos Colectivos** (Bezirk Korneuburg, Niederösterreich) mit interaktivem **Fußballplatz-Finder**.

## Funktionen & Kernlogik
- **Interaktive Sportplatz-Karte:** Anzeige aller Fußballplätze, Stadien und Vereinsanlagen im gewählten Umkreis (`5 / 8 / 15 km` rund um den Bezirk Korneuburg) auf einer Leaflet-Karte sowie als Liste.
- **Eigene Frontend-Logik (`src/utils/pitchLogic.js`):**
  - Distanzberechnung per Haversine-Formel und Sortierung nach Entfernung.
  - Filterung nach Platzbelag (`Naturrasen`, `Kunstrasen`, `Hartplatz`) und Vereins-/Platznamen.
- **Zustandsbehandlung:** Saubere Darstellung von Normalfall, Ladezustand, Leerzustand und Fehlermeldungen.

## Tech-Stack & Verwendete Bibliotheken / APIs
- **Frontend:** React 18, Vite 5, Tailwind CSS 3
- **Kartenbibliothek:** [Leaflet](https://leafletjs.com/) (`leaflet` ^1.9.4) mit Kartendaten von © [OpenStreetMap](https://www.openstreetmap.org/copyright)
- **Icons:** [Lucide React](https://lucide.dev/) (`lucide-react`)
- **Öffentliche APIs (ohne API-Key):**
  - **Photon OpenStreetMap API** (`https://photon.komoot.io/api/`) – Schnelle Sportanlagen-Abfrage
  - **Overpass API** (`https://overpass-api.de/api/interpreter` & Mirrors) – Abfrage aller Fußballplätze (`sport=soccer|futsal`)

## Projekt lokal starten
```bash
npm install
npm run dev
```
