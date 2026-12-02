const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const PHOTON_URL = 'https://photon.komoot.io/api/';
const OVERPASS_MIRRORS = [
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.openstreetmap.fr/api/interpreter',
  'https://overpass-api.de/api/interpreter'
];

const EXCLUDED_SPORTS = /skater|skate|tennis|golf|beach|reit|hund|stock|eislauf/i;
const pitchCache = new Map();

/**
 * Sucht einen Ort in Österreich / DACH über die schnelle Open-Meteo Geocoding API (ohne API-Key).
 */
export async function searchLocation(query) {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    throw new Error('Bitte mindestens 2 Zeichen für den Ort eingeben.');
  }

  const params = new URLSearchParams({
    name: trimmed,
    count: '10',
    language: 'de',
    format: 'json'
  });

  const res = await fetch(`${GEOCODING_URL}?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Ortssuche fehlgeschlagen (Status ${res.status}).`);
  }

  const data = await res.json();
  const list = Array.isArray(data.results) ? data.results : [];

  const dach = list.filter((item) => ['AT', 'DE', 'CH'].includes(item.country_code));
  const best = dach[0] || list[0];

  if (!best) {
    throw new Error(`Kein Ort für „${trimmed}“ gefunden.`);
  }

  return {
    name: best.name,
    displayName: [best.name, best.admin1, best.country].filter(Boolean).join(', '),
    lat: Number(best.latitude),
    lon: Number(best.longitude)
  };
}

/**
 * Lädt alle Fußballplätze, Stadien & Vereinsanlagen im Umkreis (Meter):
 * 1) Sofortige Schnell-Treffer (< 250 ms) über Photon (inkl. SV/SC/FC/TSU/USC/Arena/Stadion)
 * 2) Komplette Detail-Liste aller Haupt-, Trainings- und Dorfplätze über parallele Overpass-Mirrors ohne Abschneide-Limit.
 */
export async function fetchSoccerPitches(lat, lon, radiusMeters = 8000, onQuickResult) {
  const cacheKey = `${lat.toFixed(3)}:${lon.toFixed(3)}:${radiusMeters}`;
  if (pitchCache.has(cacheKey)) {
    return pitchCache.get(cacheKey);
  }

  const dLat = radiusMeters / 111320;
  const dLon = radiusMeters / (111320 * Math.cos((lat * Math.PI) / 180));

  const quickPromise = fetchPhotonQuick(lat, lon, dLat, dLon).then((quick) => {
    if (quick.length > 0 && typeof onQuickResult === 'function') {
      onQuickResult(quick);
    }
    return quick;
  });

  const fullList = await fetchOverpassRace(lat, lon, dLat, dLon);
  const quickList = await quickPromise;

  const merged = mergePitchLists(fullList, quickList);
  if (merged.length > 0) {
    pitchCache.set(cacheKey, merged);
  }
  return merged;
}

async function fetchOverpassRace(lat, lon, dLat, dLon) {
  const south = (lat - dLat).toFixed(4);
  const west = (lon - dLon).toFixed(4);
  const north = (lat + dLat).toFixed(4);
  const east = (lon + dLon).toFixed(4);

  // Kein niedriges out-Limit mehr, damit nördliche Orte (z. B. Alpenstadion SV Stetten) nie abgeschnitten werden
  const query = `[out:json][timeout:20];(way["leisure"="pitch"]["sport"~"soccer|futsal"](${south},${west},${north},${east});node["leisure"="pitch"]["sport"~"soccer|futsal"](${south},${west},${north},${east});way["leisure"="sports_centre"]["sport"~"soccer"](${south},${west},${north},${east});way["leisure"="stadium"](${south},${west},${north},${east});node["leisure"="stadium"](${south},${west},${north},${east}););out center qt;`;

  try {
    return await Promise.any(
      OVERPASS_MIRRORS.map(async (endpoint) => {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            Accept: 'application/json, */*'
          },
          body: `data=${encodeURIComponent(query)}`
        });
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const json = await res.json();
        const mapped = mapOverpassElements(json.elements || []);
        if (mapped.length === 0) throw new Error('Leer');
        return mapped;
      })
    );
  } catch {
    return [];
  }
}

function mapOverpassElements(elements) {
  const seen = new Set();
  const result = [];

  elements.forEach((el) => {
    const pLat = el.lat ?? el.center?.lat;
    const pLon = el.lon ?? el.center?.lon;
    if (typeof pLat !== 'number' || typeof pLon !== 'number') return;

    const coordKey = `${pLat.toFixed(4)}-${pLon.toFixed(4)}`;
    if (seen.has(coordKey)) return;
    seen.add(coordKey);

    const tags = el.tags || {};
    const city = tags['addr:city'] || tags['addr:suburb'] || tags['addr:village'] || '';
    const street = tags['addr:street']
      ? `${tags['addr:street']} ${tags['addr:housenumber'] || ''}`.trim()
      : '';

    const rawName = tags.name || tags.club || tags.operator || '';
    if (EXCLUDED_SPORTS.test(rawName)) return;

    const fallbackLabel =
      tags.leisure === 'stadium'
        ? 'Stadion'
        : city
          ? `Fußballplatz ${city}`
          : `Fußballplatz #${result.length + 1}`;

    result.push({
      id: `${el.type}-${el.id}`,
      name: rawName || fallbackLabel,
      lat: pLat,
      lon: pLon,
      surface: normalizeSurface(tags.surface),
      lit: tags.lit === 'yes',
      club: tags.club || tags.operator || city || null,
      address: [street, city].filter(Boolean).join(', ') || null
    });
  });

  return result;
}

async function fetchPhotonQuick(lat, lon, dLat, dLon) {
  const bbox = `${(lon - dLon).toFixed(4)},${(lat - dLat).toFixed(4)},${(lon + dLon).toFixed(4)},${(lat + dLat).toFixed(4)}`;
  // Deckt benannte Stadien & Vereinsplätze wie "Alpenstadion SV Stetten", "TSU ...", "USC ...", "Arena" sofort ab
  const batches = [
    ['Sportplatz', 'Stadion', 'Arena'],
    ['SV', 'SC', 'FC'],
    ['Sportanlage', 'TSU', 'USC']
  ];

  const unique = new Map();

  for (const batch of batches) {
    const responses = await Promise.all(
      batch.map(async (term) => {
        try {
          const url =
            `${PHOTON_URL}?q=${encodeURIComponent(term)}&bbox=${bbox}` +
            `&osm_tag=leisure:pitch&osm_tag=leisure:sports_centre&osm_tag=leisure:stadium&limit=35&lang=de`;
          const res = await fetch(url);
          if (!res.ok) return [];
          const json = await res.json();
          return Array.isArray(json.features) ? json.features : [];
        } catch {
          return [];
        }
      })
    );

    for (const features of responses) {
      for (const f of features) {
        const props = f.properties || {};
        const coords = f.geometry?.coordinates;
        if (!Array.isArray(coords) || coords.length < 2) continue;

        const name = props.name || 'Sportplatz';
        if (EXCLUDED_SPORTS.test(name)) continue;

        const key = `${props.osm_type || 'N'}-${props.osm_id || unique.size}`;
        if (unique.has(key)) continue;

        const city = props.city || props.locality || props.county || '';
        const street = props.street ? `${props.street} ${props.housenumber || ''}`.trim() : '';

        unique.set(key, {
          id: key,
          name: city && name === 'Sportplatz' ? `Sportplatz ${city}` : name,
          lat: Number(coords[1]),
          lon: Number(coords[0]),
          surface: normalizeSurface(name),
          lit: props.osm_value === 'stadium' || /stadion|arena/i.test(name),
          club: city || null,
          address: [street, city].filter(Boolean).join(', ') || null
        });
      }
    }
  }

  return Array.from(unique.values());
}

function mergePitchLists(primary, secondary) {
  if (primary.length === 0) return secondary;
  const combined = [...primary];

  secondary.forEach((cand) => {
    const match = combined.find(
      (p) => Math.abs(p.lat - cand.lat) < 0.0012 && Math.abs(p.lon - cand.lon) < 0.0016
    );
    if (!match) {
      combined.push(cand);
    } else {
      if (match.name.startsWith('Fußballplatz #') && cand.name && !cand.name.startsWith('Fußballplatz #')) {
        match.name = cand.name;
      }
      if (!match.club && cand.club) {
        match.club = cand.club;
      }
      if (!match.address && cand.address) {
        match.address = cand.address;
      }
    }
  });

  return combined;
}

function normalizeSurface(raw) {
  if (!raw) return 'naturrasen';
  const val = raw.toLowerCase();
  if (val.includes('artificial') || val.includes('astroturf') || val.includes('synthetic') || val.includes('kunst')) {
    return 'kunstrasen';
  }
  if (val.includes('asphalt') || val.includes('concrete') || val.includes('tartan') || val.includes('paved') || val.includes('gravel')) {
    return 'hartplatz';
  }
  if (val.includes('grass') || val.includes('turf') || val.includes('rasen')) {
    return 'naturrasen';
  }
  return 'naturrasen';
}
