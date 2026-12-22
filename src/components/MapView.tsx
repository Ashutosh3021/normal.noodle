import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { MarkStatus, Place } from '../types';
import { tiltFor } from '../lib/format';

export interface MapMarker {
  id: string;
  place: Place;
  status: MarkStatus | 'search';
  selected?: boolean;
  /** friend overlay markers get a dashed outline */
  layer?: 'friend';
}

export interface MapRouteLine {
  coordinates: [number, number][];
  color: 'blue' | 'red';
  dashed?: boolean;
}

interface MapViewProps {
  markers: MapMarker[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  focus?: { lat: number; lng: number; zoom?: number; key: string | number } | null;
  routes?: MapRouteLine[];
  meetPin?: { lat: number; lng: number; label?: string } | null;
  fit?: [number, number][] | null;
  fitKey?: string;
  ariaLabel?: string;
}

const PIN_SVG: Record<MapMarker['status'], string> = {
  visited:
    '<svg viewBox="0 0 32 32" width="34" height="34"><circle cx="16" cy="16" r="13" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.4" stroke-dasharray="3 4"/><path d="M10.4 10.4 L21.6 21.6 M21.6 10.4 L10.4 21.6" stroke="var(--accent)" stroke-width="4" stroke-linecap="round"/></svg>',
  planned:
    '<svg viewBox="0 0 32 32" width="34" height="34"><circle cx="16" cy="16" r="12.6" fill="var(--planned-soft)" stroke="var(--planned)" stroke-width="2.4"/><path d="M16 9 L16 16.4 L21.2 19.4" fill="none" stroke="var(--planned)" stroke-width="3" stroke-linecap="round"/></svg>',
  search:
    '<svg viewBox="0 0 32 32" width="34" height="34"><path d="M16 3.6 C11.4 3.6 8 7.1 8 11.5 C8 17.4 16 28.4 16 28.4 C16 28.4 24 17.4 24 11.5 C24 7.1 20.6 3.6 16 3.6 Z" fill="var(--accent)" stroke="var(--text)" stroke-width="2"/><circle cx="16" cy="11.6" r="3.2" fill="var(--surface)"/></svg>',
};

const MEET_SVG =
  '<svg viewBox="0 0 40 40" width="42" height="42"><circle cx="20" cy="20" r="18" fill="var(--highlight)" stroke="var(--text)" stroke-width="2"/><path d="M20 10 C16 10 13 13 13 16.8 C13 22.4 20 30.4 20 30.4 C20 30.4 27 22.4 27 16.8 C27 13 24 10 20 10 Z" fill="var(--accent)" stroke="var(--text)" stroke-width="1.8"/><circle cx="20" cy="16.8" r="2.6" fill="var(--surface)"/></svg>';

function cssVar(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export default function MapView({
  markers,
  onSelect,
  focus,
  routes,
  meetPin,
  fit,
  fitKey,
  ariaLabel = 'Map of India',
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayer = useRef<L.LayerGroup | null>(null);
  const routesLayer = useRef<L.LayerGroup | null>(null);
  const extraLayer = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [22.6, 79.2],
      zoom: 5,
      minZoom: 4,
      maxZoom: 15,
      maxBounds: L.latLngBounds([2.5, 62], [38.5, 100]),
      maxBoundsViscosity: 0.7,
      zoomControl: true,
      attributionControl: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
      className: 'paper-tiles',
    }).addTo(map);
    markersLayer.current = L.layerGroup().addTo(map);
    routesLayer.current = L.layerGroup().addTo(map);
    extraLayer.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const t = window.setTimeout(() => map.invalidateSize(), 120);
    return () => {
      window.clearTimeout(t);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const layer = markersLayer.current;
    if (!layer) return;
    layer.clearLayers();
    for (const m of markers) {
      const icon = L.divIcon({
        className: 'map-marker',
        html: `<span class="map-pin map-pin--${m.status}${m.selected ? ' is-selected' : ''}${m.layer === 'friend' ? ' map-pin--friend' : ''}" style="--rot:${tiltFor(m.id, 5)}deg">${PIN_SVG[m.status]}</span>`,
        iconSize: [44, 44],
        iconAnchor: [22, 22],
      });
      const marker = L.marker([m.place.lat, m.place.lng], {
        icon,
        title: m.place.name,
        zIndexOffset: m.selected ? 1000 : 0,
        keyboard: true,
      });
      marker.on('click', () => onSelectRef.current?.(m.id));
      marker.bindTooltip(escapeHtml(m.place.name), {
        permanent: Boolean(m.selected),
        direction: 'top',
        offset: [0, -18],
        className: 'map-label',
      });
      marker.addTo(layer);
    }
  }, [markers]);

  useEffect(() => {
    const layer = routesLayer.current;
    if (!layer) return;
    layer.clearLayers();
    if (!routes?.length) return;
    const blue = cssVar('--planned', '#2B4C7E');
    const red = cssVar('--accent', '#C8402F');
    const highlight = cssVar('--highlight', '#F2CE5C');
    for (const route of routes) {
      if (route.coordinates.length < 2) continue;
      const color = route.color === 'red' ? red : blue;
      if (!route.dashed) {
        L.polyline(route.coordinates, {
          color: highlight,
          weight: 10,
          opacity: 0.55,
          lineCap: 'round',
          interactive: false,
        }).addTo(layer);
      }
      L.polyline(route.coordinates, {
        color,
        weight: route.dashed ? 4 : 4.5,
        opacity: 0.9,
        dashArray: route.dashed ? '2 10' : undefined,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(layer);
    }
  }, [routes]);

  useEffect(() => {
    const layer = extraLayer.current;
    if (!layer) return;
    layer.clearLayers();
    if (!meetPin) return;
    const icon = L.divIcon({
      className: 'map-marker',
      html: `<span class="map-pin map-pin--meet">${MEET_SVG}</span>`,
      iconSize: [44, 44],
      iconAnchor: [22, 22],
    });
    L.marker([meetPin.lat, meetPin.lng], { icon, title: meetPin.label ?? 'Meeting point', zIndexOffset: 1200 })
      .bindTooltip(escapeHtml(meetPin.label ?? 'Meeting point'), {
        permanent: true,
        direction: 'top',
        offset: [0, -22],
        className: 'map-label map-label--meet',
      })
      .addTo(layer);
  }, [meetPin]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    map.setView([focus.lat, focus.lng], focus.zoom ?? 7, { animate: true });
  }, [focus]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !fit || !fit.length) return;
    map.fitBounds(L.latLngBounds(fit), { padding: [42, 42], maxZoom: 11 });
    // fitKey is the real trigger; fit is read from the current render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  return <div ref={containerRef} className="map-canvas" role="application" aria-label={ariaLabel} />;
}
