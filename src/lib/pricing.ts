export interface LatLng {
  lat: number;
  lng: number;
}

export interface RouteResult {
  distanceKm: number;
  durationMin: number | null;
  geometry: Array<[number, number]>; // [lat, lng]
  source: 'valhalla' | 'estimate';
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

function decodeShape(shape: string) {
  let i = 0, lat = 0, lng = 0;
  const geometry: [number, number][] = [];
  function delta() {
    let value = 0, shift = 0, next;
    do {
      if (i >= shape.length || shift > 30) throw Error('Invalid shape');
      next = shape.charCodeAt(i++) - 63;
      value |= (next & 31) << shift;
      shift += 5;
    } while (next >= 32);
    return value & 1 ? ~(value >> 1) : value >> 1;
  }
  while (i < shape.length) {
    lat += delta();
    lng += delta();
    geometry.push([lat / 1e6, lng / 1e6]);
  }
  return geometry;
}

export async function fetchRoute(points: LatLng[], signal: AbortSignal, mode: "quote" | "tracking" = "quote"): Promise<RouteResult> {
  const query = {
    locations: points.map(({lat, lng}) => ({lat, lon: lng, type: 'break'})),
    costing: 'motorcycle',
    costing_options: { motorcycle: {use_highways: 0, use_tolls: 0, exclude_highways: true, exclude_tolls: true} },
    units: 'kilometers',
    shape_format: 'polyline6',
  };
  try {
    const url = new URL('https://valhalla1.openstreetmap.de/route');
    url.searchParams.set('json', JSON.stringify(query));
    const response = await fetch(url, {signal: AbortSignal.any([signal, AbortSignal.timeout(9500)])});
    if (!response.ok) throw Error('Route unavailable');
    const {trip} = await response.json();
    const {summary, legs} = trip;
    if ((mode==="quote" && (summary.has_toll !== false || summary.has_highway !== false)) ||
        !Number.isFinite(summary.time) || summary.time < 0 ||
        !Number.isFinite(summary.length) || summary.length <= 0 ||
        legs.length !== points.length - 1 ||
        legs.some((leg: {summary: {has_toll:boolean; has_highway:boolean}; shape:string}) => (mode==="quote" && (leg.summary.has_toll || leg.summary.has_highway)) || !leg.shape)) {
      throw Error('Unverified route');
    }
    return {distanceKm: summary.length, durationMin: Math.round(summary.time / 60),
      geometry: legs.flatMap((leg: {shape: string}) => decodeShape(leg.shape)), source: 'valhalla'};
  } catch (error) {
    if (signal.aborted) throw error;
    const direct = points.slice(1).reduce((sum,p,i) => sum + haversineKm(points[i],p),0);
    return {distanceKm: direct * PRICING_RULES.roadFactorFallback, durationMin: null, geometry: [], source: 'estimate'};
  }
}

export async function searchPanamaAddress(
  query: string,
  signal?: AbortSignal
): Promise<AddressSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const params = new URLSearchParams({
    // OpenStreetMap indexes many Panamanian buildings under "P. H.".
    q: trimmed.replace(/^p\.?\s*h\.?\s+/i, 'P. H. '),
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

  if (!response.ok) throw Error('Address lookup failed');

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
