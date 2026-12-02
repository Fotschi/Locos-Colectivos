const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

/**
 * Sucht einen Ort in Österreich / DACH über die öffentliche Nominatim-API.
 */
export async function searchLocation(query) {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    throw new Error('Bitte mindestens 2 Zeichen für den Ort eingeben.');
  }

  const params = new URLSearchParams({
    q: trimmed,
    format: 'jsonv2',
    limit: '5',
    countrycodes: 'at,de,ch',
    addressdetails: '1'
  });

  const res = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
    headers: { 'Accept-Language': 'de' }
  });

  if (!res.ok) {
    throw new Error(`Ortssuche fehlgeschlagen (Status ${res.status}).`);
  }

  const results = await res.json();
  if (!Array.isArray(results) || results.length === 0) {
    throw new Error(`Kein Ort für „${trimmed}“ gefunden.`);
  }

  const top = results[0];
  return {
    name: top.name || top.display_name.split(',')[0],
    displayName: top.display_name,
    lat: Number(top.lat),
    lon: Number(top.lon)
  };
}

/**
 * Lädt echte Fußballplätze im Umkreis (Meter) über die öffentliche Overpass-API.
 */
export async function fetchSoccerPitches(lat, lon, radiusMeters = 8000) {
  const query = `
    [out:json][timeout:18];
    (
      nwr["leisure"="pitch"]["sport"~"soccer"](around:${radiusMeters},${lat},${lon});
      nwr["leisure"="sports_centre"]["sport"~"soccer"](around:${radiusMeters},${lat},${lon});
    );
    out center 60;
  `;

  const res = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: `data=${encodeURIComponent(query)}`
  });

  if (!res.ok) {
    throw new Error(`Sportplatz-Abfrage fehlgeschlagen (Status ${res.status}).`);
  }

  const data = await res.json();
  const elements = Array.isArray(data.elements) ? data.elements : [];

  return elements
    .map((el, idx) => {
      const pLat = el.lat ?? el.center?.lat;
      const pLon = el.lon ?? el.center?.lon;
      if (typeof pLat !== 'number' || typeof pLon !== 'number') return null;

      const tags = el.tags || {};
      const city = tags['addr:city'] || tags['addr:suburb'] || '';
      const street = tags['addr:street']
        ? `${tags['addr:street']} ${tags['addr:housenumber'] || ''}`.trim()
        : '';

      return {
        id: `${el.type}-${el.id}`,
        name:
          tags.name ||
          tags.club ||
          tags.operator ||
          (city ? `Fußballplatz ${city}` : `Fußballplatz #${idx + 1}`),
        lat: pLat,
        lon: pLon,
        surface: normalizeSurface(tags.surface),
        lit: tags.lit === 'yes',
        club: tags.club || tags.operator || null,
        address: [street, city].filter(Boolean).join(', ') || null
      };
    })
    .filter(Boolean);
}

function normalizeSurface(raw) {
  if (!raw) return 'unbekannt';
  const val = raw.toLowerCase();
  if (val.includes('artificial') || val.includes('astroturf') || val.includes('synthetic')) {
    return 'kunstrasen';
  }
  if (val.includes('grass') || val.includes('turf')) {
    return 'naturrasen';
  }
  if (val.includes('asphalt') || val.includes('concrete') || val.includes('tartan') || val.includes('paved')) {
    return 'hartplatz';
  }
  return 'unbekannt';
}
