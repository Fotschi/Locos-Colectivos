import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CloudRain, Compass, Search, Thermometer, Wind } from 'lucide-react';
import PitchMap from './PitchMap';
import { fetchSoccerPitches, searchLocation } from '../services/pitchApi';
import { fetchPitchWeather } from '../services/weatherApi';
import { enrichAndFilterPitches, evaluatePlayability, SURFACE_LABELS } from '../utils/pitchLogic';

const PRESET_TOWNS = [
  { label: 'Korneuburg', lat: 48.3447, lon: 16.3331 },
  { label: 'Hollabrunn', lat: 48.562, lon: 16.0785 },
  { label: 'Langenzersdorf', lat: 48.3069, lon: 16.3564 },
  { label: 'Mistelbach', lat: 48.57, lon: 16.5766 }
];

const LEVEL_STYLES = {
  optimal: 'bg-[#dcfce7] text-[#14532d] border-[#86efac] dark:bg-[#14532d]/40 dark:text-[#bbf7d0] dark:border-[#22c55e]/40',
  mittel: 'bg-[#fef3c7] text-[#78350f] border-[#fcd34d] dark:bg-[#78350f]/40 dark:text-[#fde68a] dark:border-[#f59e0b]/40',
  eingeschraenkt: 'bg-[#ffedd5] text-[#7c2d12] border-[#fdba74] dark:bg-[#7c2d12]/40 dark:text-[#fed7aa] dark:border-[#f97316]/40',
  kritisch: 'bg-[#fee2e2] text-[#7f1d1d] border-[#fca5a5] dark:bg-[#7f1d1d]/40 dark:text-[#fecaca] dark:border-[#ef4444]/40'
};

const PlatzfinderSection = ({ navigate }) => {
  const [query, setQuery] = useState('Korneuburg');
  const [radiusKm, setRadiusKm] = useState(8);
  const [surfaceFilter, setSurfaceFilter] = useState('alle');

  const [origin, setOrigin] = useState(PRESET_TOWNS[0]);
  const [rawPitches, setRawPitches] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

  const [status, setStatus] = useState('idle'); // idle | loading | ready | error
  const [errorMsg, setErrorMsg] = useState('');

  const [weather, setWeather] = useState(null);
  const [weatherState, setWeatherState] = useState('idle'); // idle | loading | ready | error
  const [weatherError, setWeatherError] = useState('');

  const loadForCoords = async (targetOrigin, km) => {
    setStatus('loading');
    setErrorMsg('');
    try {
      const data = await fetchSoccerPitches(targetOrigin.lat, targetOrigin.lon, km * 1000);
      setOrigin(targetOrigin);
      setRawPitches(data);
      setSelectedId(data[0]?.id || null);
      setStatus('ready');
    } catch (err) {
      setErrorMsg(err.message || 'Plätze konnten nicht geladen werden.');
      setStatus('error');
    }
  };

  useEffect(() => {
    loadForCoords(PRESET_TOWNS[0], radiusKm);
  }, []);

  const filteredPitches = useMemo(
    () => enrichAndFilterPitches(rawPitches, origin, surfaceFilter),
    [rawPitches, origin, surfaceFilter]
  );

  useEffect(() => {
    if (filteredPitches.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!filteredPitches.some((p) => p.id === selectedId)) {
      setSelectedId(filteredPitches[0].id);
    }
  }, [filteredPitches, selectedId]);

  const selectedPitch = useMemo(
    () => filteredPitches.find((p) => p.id === selectedId) || null,
    [filteredPitches, selectedId]
  );

  useEffect(() => {
    if (!selectedPitch) {
      setWeather(null);
      setWeatherState('idle');
      return;
    }

    let cancelled = false;
    setWeatherState('loading');
    setWeatherError('');

    fetchPitchWeather(selectedPitch.lat, selectedPitch.lon)
      .then((data) => {
        if (cancelled) return;
        setWeather(data);
        setWeatherState('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setWeatherError(err.message || 'Wetterdaten nicht verfügbar.');
        setWeatherState('error');
      });

    return () => {
      cancelled = true;
    };
  }, [selectedPitch?.id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMsg('');
    try {
      const found = await searchLocation(query);
      await loadForCoords({ label: found.name, lat: found.lat, lon: found.lon }, radiusKm);
    } catch (err) {
      setErrorMsg(err.message || 'Ungültige Eingabe.');
      setStatus('error');
    }
  };

  const handlePreset = (town) => {
    setQuery(town.label);
    loadForCoords(town, radiusKm);
  };

  const playability = useMemo(
    () => evaluatePlayability(weather, selectedPitch?.surface),
    [weather, selectedPitch?.surface]
  );

  return (
    <section id="platzfinder" className="py-10 bg-white dark:bg-[#090b10]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="inline-flex items-center gap-1.5 min-h-[36px] font-sans font-semibold text-[15px] text-[#8a6b10] dark:text-[#d4af37] hover:underline mb-4"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Zurück zur Startseite</span>
        </button>

        <div className="mb-6 pb-4 border-b border-black/10 dark:border-white/10">
          <h1 className="como-title text-[30px] sm:text-[38px] leading-[1.15] text-[#090b10] dark:text-white">
            Platzfinder &amp; Wettercheck
          </h1>
          <p className="mt-1 font-sans text-[16px] text-black/70 dark:text-white/70">
            Fußballplätze im Umkreis finden, Rasenbelag filtern und die aktuelle Bespielbarkeit prüfen.
          </p>
        </div>

        {/* Such- und Filterleiste */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 mb-4 rounded-[2px] border border-black/15 dark:border-white/15 bg-[#faf8f4] dark:bg-[#11141c]"
        >
          <div className="sm:col-span-5">
            <label
              htmlFor="pitch-town-input"
              className="block font-sans font-semibold text-[13px] text-[#090b10] dark:text-white mb-1"
            >
              Ort oder Gemeinde
            </label>
            <input
              id="pitch-town-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="z. B. Korneuburg, Hollabrunn …"
              aria-invalid={status === 'error' ? 'true' : 'false'}
              aria-describedby={status === 'error' ? 'pitch-search-error' : undefined}
              className="w-full h-11 px-3 rounded-[2px] border border-black/25 dark:border-white/25 bg-white dark:bg-[#090b10] text-[#090b10] dark:text-white text-[15px]"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="pitch-radius-select"
              className="block font-sans font-semibold text-[13px] text-[#090b10] dark:text-white mb-1"
            >
              Umkreis
            </label>
            <select
              id="pitch-radius-select"
              value={radiusKm}
              onChange={(e) => {
                const nextKm = Number(e.target.value);
                setRadiusKm(nextKm);
                loadForCoords(origin, nextKm);
              }}
              className="w-full h-11 px-3 rounded-[2px] border border-black/25 dark:border-white/25 bg-white dark:bg-[#090b10] text-[#090b10] dark:text-white text-[15px] tabular-nums"
            >
              <option value={5}>5 km</option>
              <option value={8}>8 km</option>
              <option value={15}>15 km</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="pitch-surface-select"
              className="block font-sans font-semibold text-[13px] text-[#090b10] dark:text-white mb-1"
            >
              Platzbelag
            </label>
            <select
              id="pitch-surface-select"
              value={surfaceFilter}
              onChange={(e) => setSurfaceFilter(e.target.value)}
              className="w-full h-11 px-3 rounded-[2px] border border-black/25 dark:border-white/25 bg-white dark:bg-[#090b10] text-[#090b10] dark:text-white text-[15px]"
            >
              <option value="alle">Alle Beläge</option>
              <option value="naturrasen">Naturrasen</option>
              <option value="kunstrasen">Kunstrasen</option>
              <option value="hartplatz">Hartplatz</option>
            </select>
          </div>

          <div className="sm:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={status === 'loading'}
              className="w-full h-11 px-4 rounded-[2px] inline-flex items-center justify-center gap-2 bg-[#090b10] dark:bg-[#d4af37] text-white dark:text-[#090b10] font-sans font-bold text-[14px] hover:opacity-90 disabled:opacity-60"
            >
              <Search size={16} aria-hidden="true" />
              <span>{status === 'loading' ? 'Lädt…' : 'Suchen'}</span>
            </button>
          </div>
        </form>

        {/* Schnellwahl für Vereinsregion (erspart erneutes Tippen) */}
        <div className="flex flex-wrap items-center gap-2 mb-5">
          <span className="font-sans text-[13px] text-black/65 dark:text-white/65">Schnellwahl NÖ:</span>
          {PRESET_TOWNS.map((town) => (
            <button
              key={town.label}
              type="button"
              onClick={() => handlePreset(town)}
              className={`min-h-[32px] px-3 py-1 rounded-[2px] text-[13px] font-sans font-semibold border ${
                origin.label === town.label
                  ? 'bg-[#090b10] text-white border-[#090b10] dark:bg-[#d4af37] dark:text-[#090b10] dark:border-[#d4af37]'
                  : 'bg-transparent text-[#090b10] dark:text-white border-black/20 dark:border-white/20 hover:border-black/50'
              }`}
            >
              {town.label}
            </button>
          ))}
        </div>

        {/* Status- & Fehlermeldung (ARIA-Live vorbereitet) */}
        <div aria-live="polite" className="mb-4">
          {status === 'error' && (
            <p
              id="pitch-search-error"
              role="alert"
              className="p-3 rounded-[2px] border border-[#fca5a5] bg-[#fee2e2] text-[#7f1d1d] text-[14px] font-medium"
            >
              {errorMsg}
            </p>
          )}
          {status === 'loading' && (
            <p className="p-3 rounded-[2px] border border-black/15 dark:border-white/15 bg-[#faf8f4] dark:bg-[#11141c] text-[14px] text-black/80 dark:text-white/80">
              Suche Fußballplätze rund um {query || origin.label}…
            </p>
          )}
          {status === 'ready' && (
            <p className="text-[14px] text-black/70 dark:text-white/70 tabular-nums">
              {filteredPitches.length} {filteredPitches.length === 1 ? 'Platz' : 'Plätze'} rund um{' '}
              <strong className="text-[#090b10] dark:text-white">{origin.label}</strong> ({radiusKm} km Umkreis)
            </p>
          )}
        </div>

        {/* Hauptbereich: Karte + Liste & Wettercheck */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <PitchMap
              center={origin}
              pitches={filteredPitches}
              selectedId={selectedId}
              onSelectPitch={setSelectedId}
            />

            {/* Ausgewählter Platz + Live-Wetter & Bespielbarkeits-Logik */}
            {selectedPitch && (
              <div className="p-5 rounded-[2px] border border-black/15 dark:border-white/15 bg-[#faf8f4] dark:bg-[#11141c]">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 mb-4 border-b border-black/10 dark:border-white/10">
                  <div>
                    <h2 className="font-serif font-bold text-[21px] text-[#090b10] dark:text-white">
                      {selectedPitch.name}
                    </h2>
                    <p className="text-[14px] text-black/70 dark:text-white/70 tabular-nums">
                      {SURFACE_LABELS[selectedPitch.surface]} · {selectedPitch.distanceKm} km entfernt
                      {selectedPitch.lit ? ' · Flutlicht vorhanden' : ''}
                      {selectedPitch.address ? ` · ${selectedPitch.address}` : ''}
                    </p>
                  </div>

                  {playability && (
                    <span
                      className={`px-2.5 py-1 rounded-[2px] border text-[13px] font-semibold ${
                        LEVEL_STYLES[playability.level]
                      }`}
                    >
                      {playability.badge}
                    </span>
                  )}
                </div>

                {weatherState === 'loading' && (
                  <p className="text-[14px] text-black/70 dark:text-white/70">Lade aktuelles Platzwetter…</p>
                )}

                {weatherState === 'error' && (
                  <p className="text-[14px] text-[#b91c1c] dark:text-[#fca5a5]">{weatherError}</p>
                )}

                {weatherState === 'ready' && weather && playability && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                      <div className="p-3 rounded-[2px] bg-white dark:bg-[#090b10] border border-black/10 dark:border-white/10">
                        <div className="flex items-center gap-1.5 text-[12px] text-black/65 dark:text-white/65">
                          <Thermometer size={14} aria-hidden="true" />
                          <span>Temperatur</span>
                        </div>
                        <div className="mt-1 font-bold text-[18px] text-[#090b10] dark:text-white">
                          {weather.temperature} °C
                        </div>
                      </div>

                      <div className="p-3 rounded-[2px] bg-white dark:bg-[#090b10] border border-black/10 dark:border-white/10">
                        <div className="flex items-center gap-1.5 text-[12px] text-black/65 dark:text-white/65">
                          <CloudRain size={14} aria-hidden="true" />
                          <span>Niederschlag</span>
                        </div>
                        <div className="mt-1 font-bold text-[18px] text-[#090b10] dark:text-white">
                          {weather.precipitation} mm
                        </div>
                      </div>

                      <div className="p-3 rounded-[2px] bg-white dark:bg-[#090b10] border border-black/10 dark:border-white/10">
                        <div className="flex items-center gap-1.5 text-[12px] text-black/65 dark:text-white/65">
                          <Wind size={14} aria-hidden="true" />
                          <span>Wind</span>
                        </div>
                        <div className="mt-1 font-bold text-[18px] text-[#090b10] dark:text-white">
                          {weather.windSpeed} km/h
                        </div>
                      </div>

                      <div className="p-3 rounded-[2px] bg-white dark:bg-[#090b10] border border-black/10 dark:border-white/10">
                        <div className="flex items-center gap-1.5 text-[12px] text-black/65 dark:text-white/65">
                          <Compass size={14} aria-hidden="true" />
                          <span>Wetterlage</span>
                        </div>
                        <div className="mt-1 font-bold text-[15px] text-[#090b10] dark:text-white">
                          {weather.conditionLabel}
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded-[2px] bg-white dark:bg-[#090b10] border border-black/10 dark:border-white/10 text-[14px]">
                      <p className="font-semibold text-[#090b10] dark:text-white">
                        Schuhwerk-Empfehlung: {playability.footwear}
                      </p>
                      <p className="mt-0.5 text-black/75 dark:text-white/75">{playability.note}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Tastatur- & Klick-Liste als Alternative zur Karte */}
          <div className="lg:col-span-5">
            <div className="rounded-[2px] border border-black/15 dark:border-white/15 bg-white dark:bg-[#11141c]">
              <div className="px-4 py-3 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
                <h2 className="font-sans font-bold text-[15px] text-[#090b10] dark:text-white">
                  Gefundene Plätze
                </h2>
                <span className="text-[12px] text-black/60 dark:text-white/60">Nach Distanz sortiert</span>
              </div>

              {status === 'ready' && filteredPitches.length === 0 ? (
                <div className="p-6 text-[14px] text-black/75 dark:text-white/75">
                  Keine Plätze für diesen Filter im Umkreis von {radiusKm} km gefunden. Erhöhe den Umkreis oder wähle „Alle Beläge“.
                </div>
              ) : (
                <ul className="divide-y divide-black/10 dark:divide-white/10 max-h-[540px] overflow-y-auto">
                  {filteredPitches.map((pitch) => {
                    const active = pitch.id === selectedId;
                    return (
                      <li key={pitch.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(pitch.id)}
                          aria-pressed={active}
                          className={`w-full text-left px-4 py-3 min-h-[52px] transition-colors flex items-center justify-between gap-3 ${
                            active
                              ? 'bg-[#faf8f4] dark:bg-[#090b10] border-l-4 border-[#d4af37]'
                              : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.03]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-sans font-semibold text-[15px] text-[#090b10] dark:text-white truncate">
                              {pitch.name}
                            </div>
                            <div className="text-[13px] text-black/65 dark:text-white/65">
                              {SURFACE_LABELS[pitch.surface]}
                              {pitch.club && pitch.club !== pitch.name ? ` · ${pitch.club}` : ''}
                            </div>
                          </div>
                          <span className="shrink-0 font-sans font-semibold text-[13px] text-[#8a6b10] dark:text-[#d4af37] tabular-nums">
                            {pitch.distanceKm} km
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PlatzfinderSection;
