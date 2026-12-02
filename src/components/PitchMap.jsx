import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { SURFACE_LABELS } from '../utils/pitchLogic';

const PitchMap = ({ center, pitches, selectedId, onSelectPitch }) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lon],
      zoom: 12,
      scrollWheelZoom: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !center) return;
    map.setView([center.lat, center.lon], 12);
  }, [center]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    pitches.forEach((pitch) => {
      const isSelected = pitch.id === selectedId;
      const marker = L.circleMarker([pitch.lat, pitch.lon], {
        radius: isSelected ? 10 : 8,
        color: '#090b10',
        weight: isSelected ? 3 : 2,
        fillColor: isSelected ? '#d4af37' : '#15803d',
        fillOpacity: 0.95
      });

      const surfaceText = SURFACE_LABELS[pitch.surface] || 'Belag offen';
      marker.bindTooltip(`${pitch.name} (${surfaceText})`, { direction: 'top', offset: [0, -6] });
      marker.on('click', () => onSelectPitch(pitch.id));
      marker.addTo(layer);

      if (isSelected) {
        marker.bringToFront();
        map.panTo([pitch.lat, pitch.lon]);
      }
    });
  }, [pitches, selectedId, onSelectPitch]);

  return (
    <div className="relative rounded-[2px] overflow-hidden border border-black/15 dark:border-white/15 bg-[#f1f5f9] dark:bg-[#11141c]">
      <div
        ref={containerRef}
        className="w-full h-[360px] sm:h-[440px] z-0"
        role="region"
        aria-label="Interaktive Karte der gefundenen Fußballplätze"
      />
    </div>
  );
};

export default PitchMap;
