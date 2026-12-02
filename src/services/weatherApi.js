const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';

const WMO_LABELS = {
  0: 'Klar',
  1: 'Überwiegend klar',
  2: 'Teilweise bewölkt',
  3: 'Bedeckt',
  45: 'Nebel',
  48: 'Reifnebel',
  51: 'Leichter Nieselregen',
  53: 'Nieselregen',
  55: 'Starker Nieselregen',
  61: 'Leichter Regen',
  63: 'Mäßiger Regen',
  65: 'Starker Regen',
  71: 'Leichter Schneefall',
  73: 'Schneefall',
  75: 'Starker Schneefall',
  80: 'Regenschauer',
  81: 'Kräftige Regenschauer',
  82: 'Heftige Schauer',
  95: 'Gewitter',
  96: 'Gewitter mit Hagel',
  99: 'Starkes Gewitter mit Hagel'
};

/**
 * Ruft aktuelles Platzwetter über die öffentliche Open-Meteo-API ab (ohne API-Key).
 */
export async function fetchPitchWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: 'temperature_2m,precipitation,wind_speed_10m,weather_code',
    timezone: 'Europe/Vienna'
  });

  const res = await fetch(`${OPEN_METEO_URL}?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Wetterdaten konnten nicht geladen werden (Status ${res.status}).`);
  }

  const data = await res.json();
  const current = data.current;
  if (!current) {
    throw new Error('Keine aktuellen Wetterdaten für diesen Standort verfügbar.');
  }

  const code = Number(current.weather_code ?? 0);
  return {
    temperature: Math.round(Number(current.temperature_2m ?? 0) * 10) / 10,
    precipitation: Math.round(Number(current.precipitation ?? 0) * 10) / 10,
    windSpeed: Math.round(Number(current.wind_speed_10m ?? 0)),
    weatherCode: code,
    conditionLabel: WMO_LABELS[code] || 'Wechselhaft',
    updatedAt: current.time || null
  };
}
