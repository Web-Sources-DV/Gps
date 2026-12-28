import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  Copy,
  FileText,
  Loader2,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { AddressField } from './components/AddressField';
import { BrandLogo } from './components/BrandLogo';
import { DeliveryMap } from './components/DeliveryMap';
import { WhatsAppSheet } from './components/WhatsAppSheet';
import {
  DOCUMENT_TYPES,
  PANAMA_ZONES,
  PAYMENT_METHODS,
  ZONE_SECTORS,
} from './data/panamaZones';
import {
  buildWhatsAppMessage,
  calculateFare,
  fetchRoute,
  formatUsd,
  PRICING_RULES,
  reverseGeocodePanama,
  type AddressSuggestion,
  type LatLng,
  type RouteResult,
} from './lib/pricing';

const DEFAULT_PICKUP_ZONE = PANAMA_ZONES.find((z) => z.id === 'obarrio') ?? PANAMA_ZONES[0];
const DEFAULT_DROPOFF_ZONE =
  PANAMA_ZONES.find((z) => z.id === 'costa-del-este') ?? PANAMA_ZONES[1];

const REFERENCE_EXAMPLES = [
  { km: 2.5, note: 'Dentro de zona centro' },
  { km: 5.0, note: 'Límite del rango base' },
  { km: 7.0, note: 'Ej. Obarrio a Pueblo Nuevo' },
  { km: 10.0, note: 'Ej. Bella Vista a Costa del Este' },
  { km: 12.0, note: 'Ej. Calle 50 a Brisas del Golf' },
  { km: 15.0, note: 'Ej. Centro a Don Bosco / Clayton' },
  { km: 20.0, note: 'Recorrido largo metropolitano' },
];

export default function App() {
  const [pickupZoneId, setPickupZoneId] = useState<string>(DEFAULT_PICKUP_ZONE.id);
  const [pickupCoords, setPickupCoords] = useState<LatLng>({
    lat: DEFAULT_PICKUP_ZONE.lat,
    lng: DEFAULT_PICKUP_ZONE.lng,
  });
  const [pickupAddress, setPickupAddress] = useState<string>(DEFAULT_PICKUP_ZONE.name);
  const [pickupReference, setPickupReference] = useState<string>('');

  const [dropoffZoneId, setDropoffZoneId] = useState<string>(DEFAULT_DROPOFF_ZONE.id);
  const [dropoffCoords, setDropoffCoords] = useState<LatLng>({
    lat: DEFAULT_DROPOFF_ZONE.lat,
    lng: DEFAULT_DROPOFF_ZONE.lng,
  });
  const [dropoffAddress, setDropoffAddress] = useState<string>(DEFAULT_DROPOFF_ZONE.name);
  const [dropoffReference, setDropoffReference] = useState<string>('');

  const [activePin, setActivePin] = useState<'pickup' | 'dropoff'>('pickup');
  const [showBaseRadius, setShowBaseRadius] = useState<boolean>(true);
  const [showCentralHub, setShowCentralHub] = useState<boolean>(true);

  const [route, setRoute] = useState<RouteResult | null>(null);
  const [routeLoading, setRouteLoading] = useState<boolean>(true);
  const [gpsLoading, setGpsLoading] = useState<'pickup' | 'dropoff' | null>(null);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);

  const [documentTypeId, setDocumentTypeId] = useState<string>(DOCUMENT_TYPES[1].id);
  const [documentDetails, setDocumentDetails] = useState<string>('');
  const [clientName, setClientName] = useState<string>('');
  const [clientPhone, setClientPhone] = useState<string>('');
  const [recipientName, setRecipientName] = useState<string>('');
  const [paymentMethodId, setPaymentMethodId] = useState<string>(PAYMENT_METHODS[0].id);
  const [notes, setNotes] = useState<string>('');

  const [sheetOpen, setSheetOpen] = useState<boolean>(false);
  const [inlineCopied, setInlineCopied] = useState<boolean>(false);

  // Recalculate route whenever coordinates change
  useEffect(() => {
    const controller = new AbortController();
    setRouteLoading(true);
    const timer = window.setTimeout(async () => {
      const nextRoute = await fetchRoute(pickupCoords, dropoffCoords, controller.signal);
      if (!controller.signal.aborted) {
        setRoute(nextRoute);
        setRouteLoading(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [pickupCoords.lat, pickupCoords.lng, dropoffCoords.lat, dropoffCoords.lng]);

  const fare = useMemo(() => calculateFare(route?.distanceKm ?? 0), [route?.distanceKm]);

  const pickupZoneLabel = useMemo(() => {
    if (pickupZoneId === 'custom') return 'Ubicación en el mapa';
    return PANAMA_ZONES.find((z) => z.id === pickupZoneId)?.name ?? 'Ciudad de Panamá';
  }, [pickupZoneId]);

  const dropoffZoneLabel = useMemo(() => {
    if (dropoffZoneId === 'custom') return 'Ubicación en el mapa';
    return PANAMA_ZONES.find((z) => z.id === dropoffZoneId)?.name ?? 'Ciudad de Panamá';
  }, [dropoffZoneId]);

  const documentTypeLabel = useMemo(
    () => DOCUMENT_TYPES.find((d) => d.id === documentTypeId)?.label ?? 'Documento',
    [documentTypeId]
  );

  const paymentMethodLabel = useMemo(
    () => PAYMENT_METHODS.find((p) => p.id === paymentMethodId)?.label ?? 'Yappy',
    [paymentMethodId]
  );

  const whatsappMessage = useMemo(
    () =>
      buildWhatsAppMessage({
        pickupZone: pickupZoneLabel,
        pickupAddress,
        pickupReference,
        pickupCoords,
        dropoffZone: dropoffZoneLabel,
        dropoffAddress,
        dropoffReference,
        dropoffCoords,
        documentTypeLabel,
        documentDetails,
        clientName,
        clientPhone,
        recipientName,
        paymentMethodLabel,
        notes,
        fare,
        routeSource: route?.source ?? 'estimate',
      }),
    [
      pickupZoneLabel,
      pickupAddress,
      pickupReference,
      pickupCoords,
      dropoffZoneLabel,
      dropoffAddress,
      dropoffReference,
      dropoffCoords,
      documentTypeLabel,
      documentDetails,
      clientName,
      clientPhone,
      recipientName,
      paymentMethodLabel,
      notes,
      fare,
      route?.source,
    ]
  );

  const applyMapPick = useCallback(async (target: 'pickup' | 'dropoff', coords: LatLng) => {
    if (target === 'pickup') {
      setPickupCoords(coords);
      setPickupZoneId('custom');
    } else {
      setDropoffCoords(coords);
      setDropoffZoneId('custom');
    }
    const label = await reverseGeocodePanama(coords);
    if (label) {
      if (target === 'pickup') {
        setPickupAddress(label);
      } else {
        setDropoffAddress(label);
      }
    }
  }, []);

  const handlePickupZoneSelect = (zoneId: string) => {
    setPickupZoneId(zoneId);
    const zone = PANAMA_ZONES.find((z) => z.id === zoneId);
    if (zone) {
      setPickupCoords({ lat: zone.lat, lng: zone.lng });
      setPickupAddress(zone.name);
      setActivePin('pickup');
    }
  };

  const handleDropoffZoneSelect = (zoneId: string) => {
    setDropoffZoneId(zoneId);
    const zone = PANAMA_ZONES.find((z) => z.id === zoneId);
    if (zone) {
      setDropoffCoords({ lat: zone.lat, lng: zone.lng });
      setDropoffAddress(zone.name);
      setActivePin('dropoff');
    }
  };

  const handleSearchPick = (target: 'pickup' | 'dropoff', suggestion: AddressSuggestion) => {
    const coords = { lat: suggestion.lat, lng: suggestion.lng };
    if (target === 'pickup') {
      setPickupCoords(coords);
      setPickupAddress(suggestion.shortLabel);
      setPickupZoneId('custom');
    } else {
      setDropoffCoords(coords);
      setDropoffAddress(suggestion.shortLabel);
      setDropoffZoneId('custom');
    }
  };

  const handleSwapPoints = () => {
    const prevPickupZone = pickupZoneId;
    const prevPickupCoords = pickupCoords;
    const prevPickupAddress = pickupAddress;
    const prevPickupRef = pickupReference;

    setPickupZoneId(dropoffZoneId);
    setPickupCoords(dropoffCoords);
    setPickupAddress(dropoffAddress);
    setPickupReference(dropoffReference);

    setDropoffZoneId(prevPickupZone);
    setDropoffCoords(prevPickupCoords);
    setDropoffAddress(prevPickupAddress);
    setDropoffReference(prevPickupRef);
  };

  const handleUseGps = (target: 'pickup' | 'dropoff') => {
    setGpsNotice(null);
    if (!navigator.geolocation) {
      setGpsNotice('Tu navegador no permite obtener la ubicación GPS.');
      return;
    }

    setGpsLoading(target);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        await applyMapPick(target, coords);
        setActivePin(target);
        setGpsLoading(null);
      },
      () => {
        setGpsLoading(null);
        setGpsNotice('No pudimos acceder a tu ubicación. Puedes marcar el punto directamente en el mapa.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleInlineCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(whatsappMessage);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = whatsappMessage;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setInlineCopied(true);
    window.setTimeout(() => setInlineCopied(false), 2600);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#111111] pb-24 lg:pb-0">
      {/* Top Bar Contract: 3 zonas en una sola fila */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#E2E6EA]">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zona 1: Marca */}
          <a
            href="#cotizar"
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] rounded-md"
          >
            <BrandLogo variant="crest" className="w-7 h-9 shrink-0" />
            <span className="font-serif-brand text-2xl font-semibold tracking-[0.08em] text-[#111111]">
              SVS
            </span>
          </a>

          {/* Zona 2: Enlaces de navegación */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5A5E62]">
            <a href="#cotizar" className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0">
              Cotizar
            </a>
            <a href="#tarifas" className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0">
              Tarifas
            </a>
            <a href="#cobertura" className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0">
              Cobertura
            </a>
          </nav>

          {/* Zona 3: Acción primaria */}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#111111] hover:bg-[#27272A] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Enviar carrera
          </button>
        </div>
      </header>

      <main>
        {/* Área principal: Cotizador + Mapa interactivo de Panamá */}
        <section id="cotizar" className="mx-auto max-w-[1380px] px-4 sm:px-6 py-5 sm:py-6">
          <div className="mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] text-balance">
                Cotiza tu envío de documentos
              </h1>
              <p className="text-sm text-[#5A5E62] mt-1">
                Panamá · Tarifa base {formatUsd(PRICING_RULES.baseFare)} hasta {PRICING_RULES.includedKm} km · +{formatUsd(PRICING_RULES.extraPerKm)} por km adicional
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#5A5E62]">
              <ShieldCheck className="w-4 h-4 text-[#111111] shrink-0" aria-hidden="true" />
              <span>Custodia legal &amp; logística · Envío directo por WhatsApp</span>
            </div>
          </div>

          {gpsNotice && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-[#D8DCE0] bg-white px-4 py-2.5 text-xs text-[#111111] flex items-center justify-between gap-4"
            >
              <span>{gpsNotice}</span>
              <button
                type="button"
                onClick={() => setGpsNotice(null)}
                className="text-xs font-semibold text-[#5A5E62] hover:text-[#111111] cursor-pointer whitespace-nowrap"
              >
                Entendido
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
            {/* Mapa: arriba en móvil, columna derecha fija en escritorio */}
            <div className="order-1 lg:order-2 lg:col-span-7 lg:sticky lg:top-[84px]">
              <DeliveryMap
                pickup={pickupCoords}
                dropoff={dropoffCoords}
                activePin={activePin}
                onActivePinChange={setActivePin}
                onPickupChange={(coords) => applyMapPick('pickup', coords)}
                onDropoffChange={(coords) => applyMapPick('dropoff', coords)}
                route={route}
                routeLoading={routeLoading}
                fare={fare}
                showBaseRadius={showBaseRadius}
                showCentralHub={showCentralHub}
                onToggleBaseRadius={() => setShowBaseRadius((v) => !v)}
                onToggleCentralHub={() => setShowCentralHub((v) => !v)}
              />
            </div>

            {/* Panel del formulario: izquierda en escritorio */}
            <div className="order-2 lg:order-1 lg:col-span-5 rounded-2xl border border-[#D8DCE0] bg-white px-5 py-5 sm:px-6 sm:py-6">
              <AddressField
                idPrefix="pickup"
                badgeLetter="A"
                title="Retiro de documentos"
                accentHex="#111111"
                zoneId={pickupZoneId}
                onZoneSelect={handlePickupZoneSelect}
                address={pickupAddress}
                onAddressChange={setPickupAddress}
                reference={pickupReference}
                onReferenceChange={setPickupReference}
                onPickCoordsFromSearch={(s) => handleSearchPick('pickup', s)}
                isActiveOnMap={activePin === 'pickup'}
                onActivateOnMap={() => setActivePin('pickup')}
                onUseGps={() => handleUseGps('pickup')}
                gpsLoading={gpsLoading === 'pickup'}
                coords={pickupCoords}
              />

              {/* Botón para intercambiar A y B */}
              <div className="flex justify-center -my-4 relative z-10">
                <button
                  type="button"
                  onClick={handleSwapPoints}
                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#5A5E62] hover:text-[#111111] hover:border-[#111111] shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Intercambiar puntos</span>
                </button>
              </div>

              <AddressField
                idPrefix="dropoff"
                badgeLetter="B"
                title="Entrega de documentos"
                accentHex="#9A3412"
                zoneId={dropoffZoneId}
                onZoneSelect={handleDropoffZoneSelect}
                address={dropoffAddress}
                onAddressChange={setDropoffAddress}
                reference={dropoffReference}
                onReferenceChange={setDropoffReference}
                onPickCoordsFromSearch={(s) => handleSearchPick('dropoff', s)}
                isActiveOnMap={activePin === 'dropoff'}
                onActivateOnMap={() => setActivePin('dropoff')}
                onUseGps={() => handleUseGps('dropoff')}
                gpsLoading={gpsLoading === 'dropoff'}
                coords={dropoffCoords}
              />

              {/* Tipo de documento */}
              <section className="py-4 border-b border-[#E2E6EA] space-y-3" aria-labelledby="doc-heading">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#111111]" aria-hidden="true" />
                  <h2 id="doc-heading" className="text-sm font-bold text-[#111111]">
                    Tipo de documento
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {DOCUMENT_TYPES.map((item) => {
                    const active = documentTypeId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setDocumentTypeId(item.id)}
                        aria-pressed={active}
                        className={`min-h-[42px] rounded-xl border px-3 text-xs font-medium text-left transition-colors cursor-pointer truncate ${
                          active
                            ? 'border-[#111111] bg-[#111111] text-white'
                            : 'border-[#D8DCE0] bg-white text-[#111111] hover:bg-[#F8F9FA]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label htmlFor="doc-details" className="block text-xs font-medium text-[#5A5E62] mb-1">
                    Descripción breve (opcional)
                  </label>
                  <input
                    id="doc-details"
                    type="text"
                    value={documentDetails}
                    onChange={(e) => setDocumentDetails(e.target.value)}
                    placeholder="Ej. Sobre manila sellado, escritura original..."
                    className="w-full min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#111111] placeholder:text-[#8C9298] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10 transition-colors"
                  />
                </div>
              </section>

              {/* Datos de contacto y pago */}
              <section className="py-4 border-b border-[#E2E6EA] space-y-3" aria-labelledby="contact-heading">
                <h2 id="contact-heading" className="text-sm font-bold text-[#111111]">
                  Contacto y pago
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="client-name" className="block text-xs font-medium text-[#5A5E62] mb-1">
                      Tu nombre
                    </label>
                    <input
                      id="client-name"
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Nombre o empresa"
                      className="w-full min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#111111] placeholder:text-[#8C9298] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10 transition-colors"
                    />
                  </div>
                  <div>
                    <label htmlFor="client-phone" className="block text-xs font-medium text-[#5A5E62] mb-1">
                      Teléfono / WhatsApp
                    </label>
                    <input
                      id="client-phone"
                      type="tel"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="6000-0000"
                      className="w-full min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#111111] placeholder:text-[#8C9298] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10 transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="recipient-name" className="block text-xs font-medium text-[#5A5E62] mb-1">
                      Quién recibe (opcional)
                    </label>
                    <input
                      id="recipient-name"
                      type="text"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="Nombre de contacto"
                      className="w-full min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#111111] placeholder:text-[#8C9298] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10 transition-colors"
                    />
                  </div>
                  <div>
                    <label htmlFor="payment-method" className="block text-xs font-medium text-[#5A5E62] mb-1">
                      Forma de pago
                    </label>
                    <select
                      id="payment-method"
                      value={paymentMethodId}
                      onChange={(e) => setPaymentMethodId(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10 transition-colors"
                    >
                      {PAYMENT_METHODS.map((pm) => (
                        <option key={pm.id} value={pm.id}>
                          {pm.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="order-notes" className="block text-xs font-medium text-[#5A5E62] mb-1">
                    Notas para el motorizado (opcional)
                  </label>
                  <textarea
                    id="order-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ej. Entregar antes de las 4:00 p. m., llamar al llegar"
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm text-[#111111] placeholder:text-[#8C9298] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10 transition-colors resize-none"
                  />
                </div>
              </section>

              {/* Desglose transparente de tarifa */}
              <section className="pt-4 space-y-3" aria-labelledby="quote-heading">
                <div className="flex items-center justify-between">
                  <h2 id="quote-heading" className="text-sm font-bold text-[#111111]">
                    Resumen de cotización
                  </h2>
                  <span className="text-xs text-[#5A5E62]">
                    {routeLoading ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Calculando ruta
                      </span>
                    ) : route?.source === 'osrm' ? (
                      'Ruta vial estimada'
                    ) : (
                      'Estimado vial aproximado'
                    )}
                  </span>
                </div>

                <dl className="space-y-2 text-sm">
                  <div className="flex items-center justify-between text-[#5A5E62]">
                    <dt>Distancia del recorrido</dt>
                    <dd className="font-mono font-medium text-[#111111] tabular-nums">
                      {fare.distanceKm.toFixed(1)} km
                    </dd>
                  </div>
                  <div className="flex items-center justify-between text-[#5A5E62]">
                    <dt>Tarifa base (hasta 5.0 km)</dt>
                    <dd className="font-mono font-medium text-[#111111] tabular-nums">
                      {formatUsd(fare.baseFare)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between text-[#5A5E62]">
                    <dt>
                      Km adicionales ({fare.extraKm.toFixed(1)} km × {formatUsd(PRICING_RULES.extraPerKm)})
                    </dt>
                    <dd className="font-mono font-medium text-[#111111] tabular-nums">
                      {formatUsd(fare.extraCharge)}
                    </dd>
                  </div>
                  <div className="pt-3 mt-1 border-t border-[#E2E6EA] flex items-baseline justify-between">
                    <dt className="text-base font-bold text-[#111111]">Total aproximado</dt>
                    <dd className="font-mono text-2xl sm:text-3xl font-bold text-[#111111] tabular-nums">
                      {formatUsd(fare.totalUsd)}{' '}
                      <span className="text-xs font-sans font-medium text-[#5A5E62]">USD</span>
                    </dd>
                  </div>
                </dl>

                <p className="text-[11px] text-[#5A5E62] leading-relaxed">
                  El cálculo corresponde al trayecto entre el punto de retiro (A) y entrega (B). El motorizado sale desde la zona centro de Ciudad de Panamá. Valor referencial sujeto a confirmación en el grupo de WhatsApp.
                </p>

                <div className="pt-1 space-y-2">
                  <button
                    type="button"
                    onClick={() => setSheetOpen(true)}
                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Enviar carrera por WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleInlineCopy}
                    className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      inlineCopied
                        ? 'border-[#111111] bg-[#111111] text-white'
                        : 'border-[#CBD5E1] bg-white text-[#111111] hover:bg-[#F8F9FA]'
                    }`}
                  >
                    {inlineCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{inlineCopied ? 'Texto copiado para el grupo' : 'Copiar mensaje para el grupo'}</span>
                  </button>
                </div>
              </section>
            </div>
          </div>
        </section>

        {/* Tabla transparente de tarifas */}
        <section id="tarifas" className="border-t border-[#E2E6EA] bg-white mt-10">
          <div className="mx-auto max-w-[1380px] px-4 sm:px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-3">
              <h2 className="text-2xl font-bold text-[#111111] text-balance">
                Tarifas claras sin cargos ocultos
              </h2>
              <p className="text-sm text-[#5A5E62] leading-relaxed">
                Cada carrera dentro de Ciudad de Panamá parte de una base fija de <strong className="text-[#111111] font-semibold">$3.00 USD</strong> que cubre hasta <strong className="text-[#111111] font-semibold">5 kilómetros</strong>. A partir del kilómetro 5, se suma únicamente <strong className="text-[#111111] font-semibold">$0.50 USD por kilómetro</strong> recorrido.
              </p>
              <p className="text-xs text-[#5A5E62] leading-relaxed pt-1">
                Ejemplo de cálculo: un envío de 10 km se cotiza en $3.00 base (5 km) + $2.50 adicionales (5 km × $0.50) = $5.50 USD.
              </p>
            </div>

            <div className="lg:col-span-7 overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#111111]/15 text-xs font-semibold text-[#5A5E62]">
                    <th className="py-3 pr-4">Distancia</th>
                    <th className="py-3 px-4">Base (5 km)</th>
                    <th className="py-3 px-4">Adicional</th>
                    <th className="py-3 px-4 hidden sm:table-cell">Referencia</th>
                    <th className="py-3 pl-4 text-right">Total aprox.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EA]">
                  {REFERENCE_EXAMPLES.map((row) => {
                    const example = calculateFare(row.km);
                    return (
                      <tr key={row.km} className="hover:bg-[#F8F9FA] transition-colors">
                        <td className="py-3 pr-4 font-mono font-medium text-[#111111] tabular-nums">
                          {row.km.toFixed(1)} km
                        </td>
                        <td className="py-3 px-4 font-mono text-[#5A5E62] tabular-nums">
                          {formatUsd(example.baseFare)}
                        </td>
                        <td className="py-3 px-4 font-mono text-[#5A5E62] tabular-nums">
                          {formatUsd(example.extraCharge)}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#5A5E62] hidden sm:table-cell">
                          {row.note}
                        </td>
                        <td className="py-3 pl-4 text-right font-mono font-bold text-[#111111] tabular-nums">
                          {formatUsd(example.totalUsd)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Cobertura por sectores */}
        <section id="cobertura" className="border-t border-[#E2E6EA] bg-[#F8F9FA]">
          <div className="mx-auto max-w-[1380px] px-4 sm:px-6 py-12 sm:py-16">
            <div className="max-w-2xl mb-8">
              <h2 className="text-2xl font-bold text-[#111111]">
                Zonas de cobertura en Panamá
              </h2>
              <p className="text-sm text-[#5A5E62] mt-2 leading-relaxed">
                Nuestro punto de partida operativo es la zona centro (Obarrio, Calle 50 y Bella Vista). Selecciona cualquier sector en el cotizador o ajusta directamente el pin en el mapa para una ubicación exacta.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {ZONE_SECTORS.map((sector) => (
                <div key={sector} className="border-t border-[#111111]/20 pt-4">
                  <h3 className="text-sm font-bold text-[#111111] mb-3">{sector}</h3>
                  <ul className="space-y-1.5 text-sm text-[#5A5E62]">
                    {PANAMA_ZONES.filter((z) => z.sector === sector).map((zone) => (
                      <li key={zone.id}>{zone.name}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Pie institucional con el sello SVG completo de SVS */}
      <footer className="border-t border-[#E2E6EA] bg-white">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <BrandLogo variant="full" className="w-24 h-24 sm:w-28 sm:h-28 shrink-0" />
            <div className="text-sm">
              <p className="font-serif-brand text-xl font-semibold tracking-[0.06em] text-[#111111]">
                SVS
              </p>
              <p className="text-xs text-[#5A5E62] mt-0.5 tracking-wide">
                Custodia Legal &amp; Logística
              </p>
              <p className="text-xs text-[#5A5E62] mt-2 max-w-xs leading-relaxed">
                Mensajería y entrega de todo tipo de documentos en Ciudad de Panamá.
              </p>
            </div>
          </div>

          <div className="text-xs text-[#5A5E62] text-center sm:text-right space-y-1">
            <p>Tarifas expresadas en dólares estadounidenses (USD).</p>
            <p>© {new Date().getFullYear()} SVS Custodia Legal &amp; Logística</p>
          </div>
        </div>
      </footer>

      {/* Barra inferior compacta solo en móvil (<= 68px) */}
      <div className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-white/95 backdrop-blur-md border-t border-[#D8DCE0] px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] text-[#5A5E62] tabular-nums truncate">
            {routeLoading ? 'Calculando ruta...' : `${fare.distanceKm.toFixed(1)} km · Total aprox.`}
          </p>
          <p className="font-mono text-lg font-bold text-[#111111] leading-tight tabular-nums">
            {formatUsd(fare.totalUsd)} USD
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white px-4 text-sm font-semibold transition-colors shrink-0 whitespace-nowrap cursor-pointer"
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          <span>WhatsApp</span>
        </button>
      </div>

      <WhatsAppSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        message={whatsappMessage}
        totalUsd={fare.totalUsd}
        distanceKm={fare.distanceKm}
      />
    </div>
  );
}
