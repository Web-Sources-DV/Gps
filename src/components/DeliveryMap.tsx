import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Crosshair, Maximize2, Navigation } from 'lucide-react';
import { CENTRAL_HUB } from '../data/panamaZones';
import type { FareBreakdown, LatLng, RouteResult } from '../lib/pricing';
import { formatUsd, PRICING_RULES } from '../lib/pricing';

interface DeliveryMapProps {
  pickup: LatLng;
  dropoff: LatLng;
  activePin: 'pickup' | 'dropoff';
  onActivePinChange: (pin: 'pickup' | 'dropoff') => void;
  onPickupChange: (coords: LatLng) => void;
  onDropoffChange: (coords: LatLng) => void;
  route: RouteResult | null;
  routeLoading: boolean;
  fare: FareBreakdown;
  showBaseRadius: boolean;
  showCentralHub: boolean;
  onToggleBaseRadius: () => void;
  onToggleCentralHub: () => void;
}

function createPinIcon(letter: 'A' | 'B', bgColor: string, label: string) {
  return L.divIcon({
    className: 'pty-marker-pin',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);pointer-events:auto;cursor:grab;">
        <div style="background:${bgColor};color:#ffffff;font-family:'DM Sans',sans-serif;font-weight:700;font-size:12px;line-height:1;padding:5px 9px;border-radius:8px;box-shadow:0 6px 16px rgba(17,17,17,0.24);white-space:nowrap;border:1.5px solid #D8DCE0;display:flex;align-items:center;gap:6px;">
          <span style="display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:4px;background:rgba(255,255,255,0.18);font-size:11px;font-family:'JetBrains Mono',monospace;">${letter}</span>
          <span>${label}</span>
        </div>
        <div style="width:2px;height:10px;background:${bgColor};box-shadow:0 2px 4px rgba(17,17,17,0.22);"></div>
        <div style="width:9px;height:9px;border-radius:9999px;background:${bgColor};border:2px solid #ffffff;margin-top:-3px;box-shadow:0 1px 4px rgba(17,17,17,0.35);"></div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function createHubIcon() {
  return L.divIcon({
    className: 'pty-marker-pin',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
        <div style="width:11px;height:11px;border-radius:9999px;background:#5A5E62;border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(17,17,17,0.32);"></div>
        <div style="margin-top:4px;background:rgba(17,17,17,0.9);color:#FFFFFF;font-family:'DM Sans',sans-serif;font-size:10px;font-weight:600;padding:2px 6px;border-radius:5px;white-space:nowrap;border:1px solid rgba(216,220,224,0.35);">Zona centro</div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export function DeliveryMap({
  pickup,
  dropoff,
  activePin,
  onActivePinChange,
  onPickupChange,
  onDropoffChange,
  route,
  routeLoading,
  fare,
  showBaseRadius,
  showCentralHub,
  onToggleBaseRadius,
  onToggleCentralHub,
}: DeliveryMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const pickupMarkerRef = useRef<L.Marker | null>(null);
  const dropoffMarkerRef = useRef<L.Marker | null>(null);
  const hubMarkerRef = useRef<L.Marker | null>(null);
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);

  const activePinRef = useRef(activePin);
  const onPickupChangeRef = useRef(onPickupChange);
  const onDropoffChangeRef = useRef(onDropoffChange);

  useEffect(() => {
    activePinRef.current = activePin;
  }, [activePin]);

  useEffect(() => {
    onPickupChangeRef.current = onPickupChange;
  }, [onPickupChange]);

  useEffect(() => {
    onDropoffChangeRef.current = onDropoffChange;
  }, [onDropoffChange]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [CENTRAL_HUB.lat, CENTRAL_HUB.lng],
      zoom: 13,
      zoomControl: false,
      minZoom: 10,
      maxZoom: 19,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const lightTiles = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 20,
      }
    );

    let switchedToFallback = false;
    lightTiles.on('tileerror', () => {
      if (switchedToFallback) return;
      switchedToFallback = true;
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);
    });
    lightTiles.addTo(map);

    const pickupMarker = L.marker([pickup.lat, pickup.lng], {
      draggable: true,
      icon: createPinIcon('A', '#111111', 'Retiro'),
      zIndexOffset: 200,
    }).addTo(map);

    const dropoffMarker = L.marker([dropoff.lat, dropoff.lng], {
      draggable: true,
      icon: createPinIcon('B', '#9A3412', 'Entrega'),
      zIndexOffset: 210,
    }).addTo(map);

    pickupMarker.on('dragend', () => {
      const pos = pickupMarker.getLatLng();
      onPickupChangeRef.current({ lat: pos.lat, lng: pos.lng });
    });

    dropoffMarker.on('dragend', () => {
      const pos = dropoffMarker.getLatLng();
      onDropoffChangeRef.current({ lat: pos.lat, lng: pos.lng });
    });

    const radiusCircle = L.circle([pickup.lat, pickup.lng], {
      radius: PRICING_RULES.includedKm * 1000,
      color: '#5A5E62',
      weight: 1.25,
      dashArray: '5 6',
      fillColor: '#111111',
      fillOpacity: 0.04,
      interactive: false,
    }).addTo(map);

    const hubMarker = L.marker([CENTRAL_HUB.lat, CENTRAL_HUB.lng], {
      icon: createHubIcon(),
      interactive: false,
      zIndexOffset: 50,
    }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      const next = { lat: e.latlng.lat, lng: e.latlng.lng };
      if (activePinRef.current === 'pickup') {
        onPickupChangeRef.current(next);
      } else {
        onDropoffChangeRef.current(next);
      }
    });

    mapRef.current = map;
    pickupMarkerRef.current = pickupMarker;
    dropoffMarkerRef.current = dropoffMarker;
    radiusCircleRef.current = radiusCircle;
    hubMarkerRef.current = hubMarker;

    const timer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickupMarkerRef.current || !radiusCircleRef.current) return;
    pickupMarkerRef.current.setLatLng([pickup.lat, pickup.lng]);
    radiusCircleRef.current.setLatLng([pickup.lat, pickup.lng]);
  }, [pickup.lat, pickup.lng]);

  useEffect(() => {
    if (!dropoffMarkerRef.current) return;
    dropoffMarkerRef.current.setLatLng([dropoff.lat, dropoff.lng]);
  }, [dropoff.lat, dropoff.lng]);

  useEffect(() => {
    const map = mapRef.current;
    const circle = radiusCircleRef.current;
    if (!map || !circle) return;
    if (showBaseRadius && !map.hasLayer(circle)) {
      circle.addTo(map);
    } else if (!showBaseRadius && map.hasLayer(circle)) {
      map.removeLayer(circle);
    }
  }, [showBaseRadius]);

  useEffect(() => {
    const map = mapRef.current;
    const hub = hubMarkerRef.current;
    if (!map || !hub) return;
    if (showCentralHub && !map.hasLayer(hub)) {
      hub.addTo(map);
    } else if (!showCentralHub && map.hasLayer(hub)) {
      map.removeLayer(hub);
    }
  }, [showCentralHub]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (routeLineRef.current) {
      map.removeLayer(routeLineRef.current);
      routeLineRef.current = null;
    }

    const latLngs: L.LatLngExpression[] =
      route && route.geometry.length >= 2
        ? route.geometry
        : [
            [pickup.lat, pickup.lng],
            [dropoff.lat, dropoff.lng],
          ];

    const isEstimate = !route || route.source === 'estimate';
    const polyline = L.polyline(latLngs, {
      color: isEstimate ? '#5A5E62' : '#111111',
      weight: isEstimate ? 3 : 4,
      opacity: isEstimate ? 0.78 : 0.92,
      dashArray: isEstimate ? '7 8' : undefined,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(map);

    routeLineRef.current = polyline;

    const bounds = L.latLngBounds([
      [pickup.lat, pickup.lng],
      [dropoff.lat, dropoff.lng],
    ]);
    if (bounds.isValid()) {
      map.fitBounds(bounds.pad(0.28), { maxZoom: 15, animate: true, duration: 0.4 });
    }
  }, [route, pickup.lat, pickup.lng, dropoff.lat, dropoff.lng]);

  const handleFitRoute = () => {
    const map = mapRef.current;
    if (!map) return;
    const bounds = L.latLngBounds([
      [pickup.lat, pickup.lng],
      [dropoff.lat, dropoff.lng],
    ]);
    if (bounds.isValid()) {
      map.fitBounds(bounds.pad(0.28), { maxZoom: 15, animate: true, duration: 0.35 });
    }
  };

  const handleCenterPanama = () => {
    const map = mapRef.current;
    if (!map) return;
    map.setView([CENTRAL_HUB.lat, CENTRAL_HUB.lng], 13, { animate: true, duration: 0.35 });
  };

  return (
    <div className="relative h-[400px] sm:h-[460px] lg:h-[calc(100vh-116px)] lg:min-h-[600px] w-full overflow-hidden rounded-2xl border border-[#D8DCE0] bg-[#EDF1F4]">
      <div ref={containerRef} className="h-full w-full" aria-label="Mapa interactivo de Ciudad de Panamá" />

      {/* Selector superior de pin activo + resumen de ruta */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-[400] flex flex-wrap items-center justify-between gap-2">
        <div
          className="pointer-events-auto flex items-center gap-1 rounded-xl border border-[#D8DCE0] bg-white/95 p-1 shadow-sm backdrop-blur-sm"
          role="group"
          aria-label="Seleccionar qué punto marcar en el mapa"
        >
          <button
            type="button"
            onClick={() => onActivePinChange('pickup')}
            className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePin === 'pickup'
                ? 'bg-[#111111] text-white'
                : 'text-[#5A5E62] hover:bg-slate-100 hover:text-[#111111]'
            }`}
          >
            Marcar retiro (A)
          </button>
          <button
            type="button"
            onClick={() => onActivePinChange('dropoff')}
            className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePin === 'dropoff'
                ? 'bg-[#9A3412] text-white'
                : 'text-[#5A5E62] hover:bg-slate-100 hover:text-[#111111]'
            }`}
          >
            Marcar entrega (B)
          </button>
        </div>

        <div className="pointer-events-auto hidden sm:flex items-center gap-2.5 rounded-xl border border-[#D8DCE0] bg-white/95 px-3.5 py-2 text-xs text-[#5A5E62] shadow-sm backdrop-blur-sm">
          <span className="font-mono font-semibold text-[#111111] tabular-nums">
            {routeLoading ? '...' : `${fare.distanceKm.toFixed(1)} km`}
          </span>
          <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
          <span>{route?.source === 'osrm' ? 'Ruta vial' : 'Estimado vial'}</span>
          <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
          <span className="font-mono font-bold text-[#111111] tabular-nums">
            {formatUsd(fare.totalUsd)}
          </span>
        </div>
      </div>

      {/* Controles inferiores del mapa */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-col gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleFitRoute}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[#D8DCE0] bg-white/95 px-3 text-xs font-medium text-[#111111] shadow-sm hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ver ruta</span>
          </button>
          <button
            type="button"
            onClick={handleCenterPanama}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[#D8DCE0] bg-white/95 px-3 text-xs font-medium text-[#111111] shadow-sm hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Centro</span>
          </button>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleBaseRadius}
            aria-pressed={showBaseRadius}
            className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              showBaseRadius
                ? 'border-[#111111] bg-[#111111] text-white'
                : 'border-[#D8DCE0] bg-white/95 text-[#5A5E62] hover:bg-slate-50 hover:text-[#111111]'
            }`}
          >
            <span className="font-mono">5 km</span>
            <span>Rango base</span>
          </button>
          <button
            type="button"
            onClick={onToggleCentralHub}
            aria-pressed={showCentralHub}
            className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              showCentralHub
                ? 'border-[#5A5E62] bg-[#5A5E62] text-white'
                : 'border-[#D8DCE0] bg-white/95 text-[#5A5E62] hover:bg-slate-50 hover:text-[#111111]'
            }`}
          >
            <Navigation className="w-3 h-3" aria-hidden="true" />
            <span>Zona centro</span>
          </button>
        </div>
      </div>

      <p className="pointer-events-none absolute bottom-14 right-3 z-[400] hidden md:block rounded-lg bg-white/92 px-2.5 py-1 text-[11px] text-[#5A5E62] border border-[#D8DCE0] shadow-sm">
        Toca el mapa o arrastra los pines A y B
      </p>
    </div>
  );
}
