import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { SURFACE_LABELS } from '../utils/pitchLogic';

function createLocosPin(isSelected) {
  const size = isSelected ? 38 : 30;
  const height = isSelected ? 45 : 36;
  const stateClass = isSelected ? 'locos-marker is-active' : 'locos-marker';

  return L.divIcon({
    className: 'locos-marker-wrapper',
    html: `
      <div class="${stateClass}">
        <span class="locos-marker-badge">LC</span>
        <span class="locos-marker-tip"></span>
      </div>
    `,
    iconSize: [size, height],
    iconAnchor: [size / 2, height],
    tooltipAnchor: [0, -(height - 4)]
  });
}

const PitchMap = ({ center, pitches, selectedId, onSelectPitch }) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [center.lat, center.lon],
      zoom: 12,
      scrollWheelZoom: true,
      preferCanvas: true,
      fadeAnimation: false
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      keepBuffer: 4,
      updateWhenIdle: false,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const refreshSize = () => map.invalidateSize({ animate: false });
    const timer = setTimeout(refreshSize, 80);
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(refreshSize) : null;
    if (observer) observer.observe(el);

    return () => {
      clearTimeout(timer);
      if (observer) observer.disconnect();
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !center) return;
    map.invalidateSize({ animate: false });
    map.setView([center.lat, center.lon], 12, { animate: false });
  }, [center]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    pitches.forEach((pitch) => {
      const isSelected = pitch.id === selectedId;
      const marker = L.marker([pitch.lat, pitch.lon], {
        icon: createLocosPin(isSelected),
        zIndexOffset: isSelected ? 1000 : 0
      });

      const surfaceLabel = SURFACE_LABELS[pitch.surface] || 'Belag offen';
      marker.bindTooltip(
        `<strong>${pitch.name}</strong><br/><span style="color:#d4af37">${surfaceLabel} · ${pitch.distanceKm} km</span>`,
        { direction: 'top', className: 'locos-tooltip' }
      );
      marker.on('click', () => onSelectPitch(pitch.id));
      marker.addTo(layer);

      if (isSelected) {
        map.panTo([pitch.lat, pitch.lon], { animate: true, duration: 0.25 });
      }
    });
  }, [pitches, selectedId, onSelectPitch]);

  return (
    <div className="relative rounded-[2px] overflow-hidden border border-black/15 dark:border-[#d4af37]/30 bg-[#faf8f4] dark:bg-[#11141c]">
      <div
        ref={containerRef}
        className="w-full h-[380px] sm:h-[460px] z-0"
        role="region"
        aria-label="Interaktive Karte der gefundenen Fußballplätze"
      />
    </div>
  );
};

export default PitchMap;
