import { useEffect, useRef, useState } from 'react';
import { Loader2, LocateFixed, MapPin, Search } from 'lucide-react';
import { PANAMA_ZONES, ZONE_SECTORS } from '../data/panamaZones';
import type { AddressSuggestion, LatLng } from '../lib/pricing';
import { searchPanamaAddress } from '../lib/pricing';

interface AddressFieldProps {
  idPrefix: 'pickup' | 'dropoff';
  badgeLetter: 'A' | 'B';
  title: string;
  accentHex: string;
  zoneId: string;
  onZoneSelect: (zoneId: string) => void;
  address: string;
  onAddressChange: (value: string) => void;
  reference: string;
  onReferenceChange: (value: string) => void;
  onPickCoordsFromSearch: (suggestion: AddressSuggestion) => void;
  isActiveOnMap: boolean;
  onActivateOnMap: () => void;
  onUseGps: () => void;
  gpsLoading: boolean;
  coords: LatLng;
}

export function AddressField({
  idPrefix,
  badgeLetter,
  title,
  accentHex,
  zoneId,
  onZoneSelect,
  address,
  onAddressChange,
  reference,
  onReferenceChange,
  onPickCoordsFromSearch,
  isActiveOnMap,
  onActivateOnMap,
  onUseGps,
  gpsLoading,
  coords,
}: AddressFieldProps) {
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suppressSearch, setSuppressSearch] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (suppressSearch) {
      setSuppressSearch(false);
      return;
    }

    const q = address.trim();
    if (q.length < 3 || !showSuggestions) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const results = await searchPanamaAddress(q, controller.signal);
        setSuggestions(results);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 380);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [address, showSuggestions, suppressSearch]);

  const handleSelectSuggestion = (item: AddressSuggestion) => {
    setSuppressSearch(true);
    setShowSuggestions(false);
    setSuggestions([]);
    onPickCoordsFromSearch(item);
  };

  return (
    <section
      className="space-y-3 py-4 border-b border-[#E2E6EA] first:pt-1"
      aria-labelledby={`${idPrefix}-heading`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className="inline-flex h-6 w-6 items-center justify-center rounded-md font-mono text-xs font-bold text-white shrink-0"
            style={{ backgroundColor: accentHex }}
          >
            {badgeLetter}
          </span>
          <h2 id={`${idPrefix}-heading`} className="text-sm font-bold text-[#111111]">
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onUseGps}
            disabled={gpsLoading}
            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-[#D8DCE0] bg-white px-2.5 text-xs font-medium text-[#111111] hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            title="Usar ubicación actual del dispositivo"
          >
            {gpsLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>Mi GPS</span>
          </button>
          <button
            type="button"
            onClick={onActivateOnMap}
            aria-pressed={isActiveOnMap}
            className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              isActiveOnMap
                ? 'border-transparent text-white'
                : 'border-[#D8DCE0] bg-white text-[#111111] hover:bg-slate-50'
            }`}
            style={isActiveOnMap ? { backgroundColor: accentHex } : undefined}
          >
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isActiveOnMap ? 'Activo en mapa' : 'Elegir en mapa'}</span>
          </button>
        </div>
      </div>

      {/* Zona selector */}
      <div>
        <label htmlFor={`${idPrefix}-zone`} className="block text-xs font-medium text-[#5A5E62] mb-1">
          Zona de {idPrefix === 'pickup' ? 'retiro' : 'entrega'}
        </label>
        <select
          id={`${idPrefix}-zone`}
          value={zoneId}
          onChange={(e) => onZoneSelect(e.target.value)}
          className="w-full min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10 transition-colors"
        >
          <option value="custom">Ubicación personalizada en el mapa</option>
          {ZONE_SECTORS.map((sector) => (
            <optgroup key={sector} label={sector}>
              {PANAMA_ZONES.filter((z) => z.sector === sector).map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* Dirección con autocompletado gratuito OpenStreetMap */}
      <div ref={wrapperRef} className="relative">
        <label htmlFor={`${idPrefix}-address`} className="block text-xs font-medium text-[#5A5E62] mb-1">
          Buscar dirección en Panamá
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8C9298]"
            aria-hidden="true"
          />
          <input
            id={`${idPrefix}-address`}
            type="text"
            value={address}
            onFocus={() => setShowSuggestions(true)}
            onChange={(e) => {
              onAddressChange(e.target.value);
              setShowSuggestions(true);
            }}
            placeholder={
              idPrefix === 'pickup'
                ? 'Ej. Calle 50, Torre Global Bank...'
                : 'Ej. Costa del Este, Town Center...'
            }
            autoComplete="off"
            className="w-full min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white pl-9 pr-9 text-sm text-[#111111] placeholder:text-[#8C9298] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10 transition-colors"
          />
          {searching && (
            <Loader2
              className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-[#5A5E62]"
              aria-hidden="true"
            />
          )}
        </div>

        {showSuggestions && suggestions.length > 0 && (
          <ul
            className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 max-h-60 overflow-y-auto rounded-xl border border-[#CBD5E1] bg-white shadow-lg divide-y divide-[#F1F5F9]"
            role="listbox"
          >
            {suggestions.map((item, index) => (
              <li key={`${item.lat}-${item.lng}-${index}`}>
                <button
                  type="button"
                  onClick={() => handleSelectSuggestion(item)}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-[#F8F9FA] transition-colors cursor-pointer"
                >
                  <span className="block text-xs font-semibold text-[#111111]">
                    {item.shortLabel}
                  </span>
                  <span className="block text-[11px] text-[#5A5E62] truncate mt-0.5">
                    {item.displayName}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Referencia / dirección exacta */}
      <div>
        <label htmlFor={`${idPrefix}-ref`} className="block text-xs font-medium text-[#5A5E62] mb-1">
          Dirección exacta / referencia (edificio, piso, oficina)
        </label>
        <input
          id={`${idPrefix}-ref`}
          type="text"
          value={reference}
          onChange={(e) => onReferenceChange(e.target.value)}
          placeholder="Ej. Piso 8, Ofic. 802, recepción con cédula"
          className="w-full min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#111111] placeholder:text-[#8C9298] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10 transition-colors"
        />
      </div>

      <p className="text-[11px] text-[#5A5E62] font-mono tabular-nums">
        Coordenadas: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
      </p>
    </section>
  );
}
