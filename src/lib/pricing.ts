export interface LatLng {
  lat: number;
  lng: number;
}

export interface RouteResult {
  distanceKm: number;
  durationMin: number | null;
  geometry: Array<[number, number]>; // [lat, lng]
  source: 'osrm' | 'estimate';
}

export interface FareBreakdown {
  distanceKm: number;
  includedKm: number;
  extraKm: number;
  baseFare: number;
  extraCharge: number;
  totalUsd: number;
}

export interface AddressSuggestion {
  displayName: string;
  shortLabel: string;
  lat: number;
  lng: number;
}

export const PRICING_RULES = {
  baseFare: 3.0,
  includedKm: 5.0,
  extraPerKm: 0.5,
  currency: 'USD',
  roadFactorFallback: 1.32,
} as const;

export function formatUsd(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      sinLng *
      sinLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function calculateFare(distanceKm: number): FareBreakdown {
  const roundedKm = Math.max(0, Math.round(distanceKm * 10) / 10);
  const extraKm = Math.max(0, Math.round((roundedKm - PRICING_RULES.includedKm) * 10) / 10);
  const extraCharge = Math.round(extraKm * PRICING_RULES.extraPerKm * 100) / 100;
  const totalUsd = Math.round((PRICING_RULES.baseFare + extraCharge) * 100) / 100;

  return {
    distanceKm: roundedKm,
    includedKm: PRICING_RULES.includedKm,
    extraKm,
    baseFare: PRICING_RULES.baseFare,
    extraCharge,
    totalUsd,
  };
}

export async function fetchRoute(
  pickup: LatLng,
  dropoff: LatLng,
  signal?: AbortSignal
): Promise<RouteResult> {
  const straightKm = haversineKm(pickup, dropoff);

  if (straightKm < 0.05) {
    return {
      distanceKm: 0,
      durationMin: 0,
      geometry: [
        [pickup.lat, pickup.lng],
        [dropoff.lat, dropoff.lng],
      ],
      source: 'estimate',
    };
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5500);
    const onExternalAbort = () => controller.abort();
    signal?.addEventListener('abort', onExternalAbort, { once: true });

    const url = `https://router.project-osrm.org/route/v1/driving/${pickup.lng},${pickup.lat};${dropoff.lng},${dropoff.lat}?overview=full&geometries=geojson`;
    const response = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onExternalAbort);

    if (!response.ok) {
      throw new Error(`OSRM status ${response.status}`);
    }

    const data = (await response.json()) as {
      code?: string;
      routes?: Array<{
        distance: number;
        duration: number;
        geometry?: { coordinates?: Array<[number, number]> };
      }>;
    };

    const route = data.routes?.[0];
    if (data.code !== 'Ok' || !route) {
      throw new Error('No route found');
    }

    const geometry: Array<[number, number]> =
      route.geometry?.coordinates?.map(([lng, lat]) => [lat, lng]) ?? [
        [pickup.lat, pickup.lng],
        [dropoff.lat, dropoff.lng],
      ];

    return {
      distanceKm: route.distance / 1000,
      durationMin: Math.max(1, Math.round(route.duration / 60)),
      geometry,
      source: 'osrm',
    };
  } catch {
    const estimatedKm = straightKm * PRICING_RULES.roadFactorFallback;
    return {
      distanceKm: estimatedKm,
      durationMin: Math.max(5, Math.round((estimatedKm / 22) * 60)),
      geometry: [
        [pickup.lat, pickup.lng],
        [dropoff.lat, dropoff.lng],
      ],
      source: 'estimate',
    };
  }
}

export async function searchPanamaAddress(
  query: string,
  signal?: AbortSignal
): Promise<AddressSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const params = new URLSearchParams({
    q: trimmed,
    format: 'jsonv2',
    countrycodes: 'pa',
    limit: '5',
    addressdetails: '1',
    'accept-language': 'es',
    viewbox: '-79.95,9.20,-79.25,8.75',
  });

  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?${params.toString()}`,
    {
      signal,
      headers: {
        Accept: 'application/json',
      },
    }
  );

  if (!response.ok) return [];

  const data = (await response.json()) as Array<{
    display_name: string;
    lat: string;
    lon: string;
    name?: string;
    address?: {
      road?: string;
      neighbourhood?: string;
      suburb?: string;
      city_district?: string;
      city?: string;
      town?: string;
    };
  }>;

  return data.map((item) => {
    const parts = [
      item.name || item.address?.road,
      item.address?.neighbourhood || item.address?.suburb,
      item.address?.city || item.address?.town || item.address?.city_district,
    ].filter(Boolean);

    return {
      displayName: item.display_name,
      shortLabel: parts.length > 0 ? parts.slice(0, 3).join(', ') : item.display_name.split(',').slice(0, 2).join(','),
      lat: Number(item.lat),
      lng: Number(item.lon),
    };
  });
}

export async function reverseGeocodePanama(
  point: LatLng,
  signal?: AbortSignal
): Promise<string | null> {
  try {
    const params = new URLSearchParams({
      lat: String(point.lat),
      lon: String(point.lng),
      format: 'jsonv2',
      'accept-language': 'es',
      zoom: '17',
    });
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?${params.toString()}`,
      { signal }
    );
    if (!response.ok) return null;
    const data = (await response.json()) as {
      display_name?: string;
      name?: string;
      address?: {
        road?: string;
        neighbourhood?: string;
        suburb?: string;
      };
    };
    const compact = [
      data.name || data.address?.road,
      data.address?.neighbourhood || data.address?.suburb,
    ]
      .filter(Boolean)
      .join(', ');
    if (compact) return compact;
    return data.display_name ? data.display_name.split(',').slice(0, 2).join(',').trim() : null;
  } catch {
    return null;
  }
}

export interface OrderSummaryPayload {
  pickupZone: string;
  pickupAddress: string;
  pickupReference: string;
  pickupCoords: LatLng;
  dropoffZone: string;
  dropoffAddress: string;
  dropoffReference: string;
  dropoffCoords: LatLng;
  documentTypeLabel: string;
  documentDetails: string;
  clientName: string;
  clientPhone: string;
  recipientName: string;
  paymentMethodLabel: string;
  notes: string;
  fare: FareBreakdown;
  routeSource: 'osrm' | 'estimate';
}

function mapsLink(coords: LatLng): string {
  return `https://maps.google.com/?q=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`;
}

export function buildWhatsAppMessage(order: OrderSummaryPayload): string {
  const lines: string[] = [
    '*SVS — CUSTODIA LEGAL & LOGÍSTICA*',
    'Solicitud de envío de documentos',
    '',
    `*Valor aproximado:* ${formatUsd(order.fare.totalUsd)} USD`,
    `*Distancia:* ${order.fare.distanceKm.toFixed(1)} km (${order.routeSource === 'osrm' ? 'ruta vial' : 'estimado vial'})`,
    order.fare.extraKm > 0
      ? `*Detalle tarifa:* ${formatUsd(order.fare.baseFare)} base (5 km) + ${order.fare.extraKm.toFixed(1)} km × $0.50 = ${formatUsd(order.fare.extraCharge)}`
      : `*Detalle tarifa:* ${formatUsd(order.fare.baseFare)} tarifa base (dentro de 5 km)`,
    '',
    '*RETIRO (Punto A)*',
    `Zona: ${order.pickupZone}`,
  ];

  if (order.pickupAddress.trim()) {
    lines.push(`Dirección: ${order.pickupAddress.trim()}`);
  }
  if (order.pickupReference.trim()) {
    lines.push(`Referencia: ${order.pickupReference.trim()}`);
  }
  lines.push(`Mapa: ${mapsLink(order.pickupCoords)}`);

  lines.push('', '*ENTREGA (Punto B)*', `Zona: ${order.dropoffZone}`);
  if (order.dropoffAddress.trim()) {
    lines.push(`Dirección: ${order.dropoffAddress.trim()}`);
  }
  if (order.dropoffReference.trim()) {
    lines.push(`Referencia: ${order.dropoffReference.trim()}`);
  }
  lines.push(`Mapa: ${mapsLink(order.dropoffCoords)}`);

  lines.push('', '*DETALLE DEL ENVÍO*', `Tipo: ${order.documentTypeLabel}`);
  if (order.documentDetails.trim()) {
    lines.push(`Descripción: ${order.documentDetails.trim()}`);
  }
  lines.push(`Pago: ${order.paymentMethodLabel}`);

  if (order.clientName.trim() || order.clientPhone.trim() || order.recipientName.trim()) {
    lines.push('', '*CONTACTO*');
    if (order.clientName.trim()) lines.push(`Cliente: ${order.clientName.trim()}`);
    if (order.clientPhone.trim()) lines.push(`Teléfono: ${order.clientPhone.trim()}`);
    if (order.recipientName.trim()) lines.push(`Recibe: ${order.recipientName.trim()}`);
  }

  if (order.notes.trim()) {
    lines.push('', `*Notas:* ${order.notes.trim()}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
