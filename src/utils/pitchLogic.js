const EARTH_RADIUS_KM = 6371;

/**
 * Berechnet die Luftlinie in Kilometern zwischen zwei Koordinaten (Haversine-Formel).
 */
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

/**
 * Ergänzt jeden Platz um die Distanz zum Zentrum, filtert nach Rasenart & Suchtext und sortiert aufsteigend.
 */
export function enrichAndFilterPitches(pitches, origin, surfaceFilter = 'alle', nameFilter = '') {
  const term = nameFilter.trim().toLowerCase();

  return pitches
    .map((pitch) => ({
      ...pitch,
      distanceKm: calculateDistanceKm(origin.lat, origin.lon, pitch.lat, pitch.lon)
    }))
    .filter((pitch) => (surfaceFilter === 'alle' ? true : pitch.surface === surfaceFilter))
    .filter((pitch) => {
      if (!term) return true;
      const hay = `${pitch.name} ${pitch.club || ''} ${pitch.address || ''}`.toLowerCase();
      return hay.includes(term);
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export const SURFACE_LABELS = {
  alle: 'Alle Beläge',
  naturrasen: 'Naturrasen',
  kunstrasen: 'Kunstrasen',
  hartplatz: 'Hartplatz',
  unbekannt: 'Belag offen'
};
