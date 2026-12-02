import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, MapPin, Search } from 'lucide-react';
import PitchMap from './PitchMap';
import { fetchSoccerPitches } from '../services/pitchApi';
import { enrichAndFilterPitches, SURFACE_LABELS } from '../utils/pitchLogic';

const DEFAULT_ORIGIN = {
  label: 'Bezirk Korneuburg',
  lat: 48.3447,
  lon: 16.3331
};

const PlatzfinderSection = ({ navigate }) => {
  const [nameFilter, setNameFilter] = useState('');
  const [radiusKm, setRadiusKm] = useState(8);
  const [surfaceFilter, setSurfaceFilter] = useState('alle');

  const [origin] = useState(DEFAULT_ORIGIN);
  const [rawPitches, setRawPitches] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

  const [status, setStatus] = useState('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const loadForCoords = async (targetOrigin, km) => {
    setStatus('loading');
    setErrorMsg('');

    try {
      const data = await fetchSoccerPitches(targetOrigin.lat, targetOrigin.lon, km * 1000, (quickData) => {
        setRawPitches(quickData);
        setSelectedId((prev) => prev || quickData[0]?.id || null);
        setStatus('ready');
      });
      setRawPitches(data);
      setSelectedId((prev) => (data.some((p) => p.id === prev) ? prev : data[0]?.id || null));
      setStatus('ready');
    } catch (err) {
      setErrorMsg(err.message || 'Plätze konnten nicht geladen werden.');
      setStatus('error');
    }
  };

  useEffect(() => {
    loadForCoords(origin, radiusKm);
  }, []);

  const filteredPitches = useMemo(
    () => enrichAndFilterPitches(rawPitches, origin, surfaceFilter, nameFilter),
    [rawPitches, origin, surfaceFilter, nameFilter]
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
            Platzfinder
          </h1>
          <p className="mt-1 font-sans text-[16px] text-black/70 dark:text-white/70">
            Fußballplätze im Vereinsumkreis anzeigen und nach Platzbelag oder Namen filtern.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 mb-5 rounded-[2px] border border-black/15 dark:border-[#d4af37]/30 bg-[#faf8f4] dark:bg-[#11141c]">
          <div className="sm:col-span-6">
            <label
              htmlFor="pitch-filter-input"
              className="block font-sans font-semibold text-[13px] text-[#090b10] dark:text-white mb-1"
            >
              Platz oder Verein filtern
            </label>
            <div className="relative">
              <Search
                size={15}
                aria-hidden="true"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-black/45 dark:text-white/45"
              />
              <input
                id="pitch-filter-input"
                type="text"
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
                placeholder="z. B. Alpenstadion, Bisamberg, Stadion …"
                className="w-full h-11 pl-9 pr-3 rounded-[2px] border border-black/25 dark:border-white/25 bg-white dark:bg-[#090b10] text-[#090b10] dark:text-white text-[15px]"
              />
            </div>
          </div>

          <div className="sm:col-span-3">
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
        </div>

        <div className="mb-4">
          {status === 'error' && (
            <p className="p-3 rounded-[2px] border border-[#fca5a5] bg-[#fee2e2] text-[#7f1d1d] text-[14px] font-medium">
              {errorMsg}
            </p>
          )}
          {status === 'loading' && (
            <p className="p-3 rounded-[2px] border border-black/15 dark:border-white/15 bg-[#faf8f4] dark:bg-[#11141c] text-[14px] text-black/80 dark:text-white/80">
              Lade Fußballplätze im Umkreis…
            </p>
          )}
          {status === 'ready' && (
            <p className="text-[14px] text-black/70 dark:text-white/70 tabular-nums">
              {filteredPitches.length} {filteredPitches.length === 1 ? 'Platz' : 'Plätze'} im {radiusKm}-km-Umkreis ({origin.label})
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <PitchMap
              center={origin}
              pitches={filteredPitches}
              selectedId={selectedId}
              onSelectPitch={setSelectedId}
            />

            {selectedPitch && (
              <div className="p-5 rounded-[2px] border border-black/15 dark:border-[#d4af37]/30 border-t-2 border-t-[#d4af37] bg-[#faf8f4] dark:bg-[#11141c]">
                <h2 className="font-serif font-bold text-[21px] text-[#090b10] dark:text-white">
                  {selectedPitch.name}
                </h2>
                <p className="mt-1 text-[14px] text-black/70 dark:text-white/70 tabular-nums flex flex-wrap items-center gap-1.5">
                  <MapPin size={14} className="text-[#8a6b10] dark:text-[#d4af37]" aria-hidden="true" />
                  <span>
                    {SURFACE_LABELS[selectedPitch.surface]} · {selectedPitch.distanceKm} km entfernt
                    {selectedPitch.lit ? ' · Flutlicht vorhanden' : ''}
                    {selectedPitch.address ? ` · ${selectedPitch.address}` : ''}
                  </span>
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-[2px] border border-black/15 dark:border-[#d4af37]/30 bg-white dark:bg-[#11141c]">
              <div className="px-4 py-3 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
                <h2 className="font-sans font-bold text-[15px] text-[#090b10] dark:text-white">
                  Gefundene Plätze
                </h2>
                <span className="text-[12px] text-black/60 dark:text-white/60">Nach Distanz sortiert</span>
              </div>

              {status === 'ready' && filteredPitches.length === 0 ? (
                <div className="p-6 text-[14px] text-black/75 dark:text-white/75">
                  Keine Plätze für diesen Filter im Umkreis von {radiusKm} km gefunden.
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
