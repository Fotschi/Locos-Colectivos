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
 * Ergänzt jeden Platz um die Distanz zum Suchzentrum, filtert nach Rasenart und sortiert aufsteigend.
 */
export function enrichAndFilterPitches(pitches, origin, surfaceFilter = 'alle') {
  return pitches
    .map((pitch) => ({
      ...pitch,
      distanceKm: calculateDistanceKm(origin.lat, origin.lon, pitch.lat, pitch.lon)
    }))
    .filter((pitch) => (surfaceFilter === 'alle' ? true : pitch.surface === surfaceFilter))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

/**
 * Bewertet die Bespielbarkeit & Schuhwerk-Empfehlung anhand von Wetterdaten und Platzbelag.
 */
export function evaluatePlayability(weather, surface = 'unbekannt') {
  if (!weather) return null;

  const { temperature, precipitation, windSpeed, weatherCode } = weather;
  const isStorm = weatherCode >= 95;
  const isSnow = weatherCode >= 71 && weatherCode <= 77;

  if (isStorm || windSpeed >= 55) {
    return {
      level: 'kritisch',
      badge: 'Spielabbruch-Risiko',
      footwear: 'Kein Spielbetrieb empfohlen',
      note: 'Gewitter- oder Sturmgefahr am Platz.'
    };
  }

  if (isSnow || temperature <= -2 || precipitation >= 4) {
    return {
      level: 'eingeschraenkt',
      badge: 'Schwierige Platzverhältnisse',
      footwear: surface === 'kunstrasen' ? 'Multinocken (AG)' : 'Tiefe Stollen / Nocken (SG/FG)',
      note:
        surface === 'naturrasen'
          ? 'Rutschiger oder gefrorener Naturrasen – erhöhte Verletzungsgefahr.'
          : 'Nasser bzw. glatter Untergrund – vorsichtiges Aufwärmen empfohlen.'
    };
  }

  if (precipitation > 0.3 || windSpeed >= 32) {
    return {
      level: 'mittel',
      badge: 'Bespielbar (nass / windig)',
      footwear: surface === 'kunstrasen' ? 'Kunstrasen-Nocken (AG/TF)' : 'Feste Nocken (FG)',
      note: 'Schneller Ball auf feuchtem Belag, flaches Kurzpassspiel im Vorteil.'
    };
  }

  return {
    level: 'optimal',
    badge: 'Optimal bespielbar',
    footwear:
      surface === 'kunstrasen'
        ? 'Kunstrasen-Nocken (AG/TF)'
        : surface === 'hartplatz'
          ? 'Tausendfüßler (TF)'
          : 'Normale Rasenschuhe (FG)',
    note: 'Trockene und ruhige Bedingungen für Training oder Match.'
  };
}

export const SURFACE_LABELS = {
  alle: 'Alle Beläge',
  naturrasen: 'Naturrasen',
  kunstrasen: 'Kunstrasen',
  hartplatz: 'Hartplatz',
  unbekannt: 'Belag offen'
};
