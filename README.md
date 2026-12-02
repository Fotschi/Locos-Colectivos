# Locos Colectivos – Web-App & Platzfinder

Eigenständige Frontend-Web-App des Kleinfeld- und Hobbyfußballvereins **Locos Colectivos** (Bezirk Korneuburg, Niederösterreich) mit interaktivem **Fußballplatz-Finder & Live-Wettercheck**.

## Funktionen & Kernlogik
- **Ortssuche & Umkreissuche:** Suche nach Gemeinden/Städten in Österreich (plus Schnellwahl für Vereinsorte in NÖ) und Laden von Fußballplätzen im gewählten Radius (`5 / 8 / 15 km`).
- **Interaktive Karte & Listen-Alternative:** Darstellung aller Plätze auf einer Leaflet-Karte sowie als tastaturbedienbare Liste.
- **Eigene Frontend-Logik (`src/utils/pitchLogic.js`):**
  - Distanzberechnung (Haversine-Formel) und Sortierung nach Entfernung.
  - Filterung nach Platzbelag (`Naturrasen`, `Kunstrasen`, `Hartplatz`).
  - Automatische Bespielbarkeits- und Schuhwerk-Bewertung anhand von Temperatur, Niederschlag, Windgeschwindigkeit und Rasenbelag.
- **Zustandsbehandlung:** Saubere Darstellung von Normalfall, Ladezustand, Leerzustand und Fehlermeldungen.

## Tech-Stack & Verwendete Bibliotheken / APIs
- **Frontend:** React 18, Vite 5, Tailwind CSS 3
- **Kartenbibliothek:** [Leaflet](https://leafletjs.com/) (`leaflet` ^1.9.4) mit Kartendaten von © [OpenStreetMap](https://www.openstreetmap.org/copyright)
- **Icons:** [Lucide React](https://lucide.dev/) (`lucide-react`)
- **Öffentliche APIs (ohne API-Key):**
  - **Nominatim OpenStreetMap API** (`https://nominatim.openstreetmap.org/search`) – Geocoding / Ortssuche
  - **Overpass API** (`https://overpass-api.de/api/interpreter`) – Abfrage von Fußballplätzen (`sport=soccer`)
  - **Open-Meteo Weather API** (`https://api.open-meteo.com/v1/forecast`) – Live-Wetterdaten am gewählten Sportplatz

## Projekt lokal starten
```bash
npm install
npm run dev
```
