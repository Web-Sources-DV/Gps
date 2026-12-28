export interface PanamaZone {
  id: string;
  name: string;
  sector: 'Centro' | 'Este' | 'Norte' | 'Oeste / Área Revertida';
  lat: number;
  lng: number;
  reference: string;
}

export const CENTRAL_HUB: { name: string; lat: number; lng: number } = {
  name: 'Zona Centro (Obarrio / Calle 50)',
  lat: 8.9834,
  lng: -79.5208,
};

export const PANAMA_ZONES: PanamaZone[] = [
  // Centro
  { id: 'obarrio', name: 'Obarrio / Calle 50', sector: 'Centro', lat: 8.9834, lng: -79.5208, reference: 'Centro financiero y bancario' },
  { id: 'bella-vista', name: 'Bella Vista', sector: 'Centro', lat: 8.9781, lng: -79.5269, reference: 'Cinta Costera y Vía España' },
  { id: 'el-cangrejo', name: 'El Cangrejo', sector: 'Centro', lat: 8.9873, lng: -79.5276, reference: 'Vía Argentina y Univ. de Panamá' },
  { id: 'marbella', name: 'Marbella', sector: 'Centro', lat: 8.9769, lng: -79.5142, reference: 'Av. Balboa / Calle Aquilino' },
  { id: 'paitilla', name: 'Paitilla', sector: 'Centro', lat: 8.9746, lng: -79.5082, reference: 'Punta Paitilla' },
  { id: 'punta-pacifica', name: 'Punta Pacífica', sector: 'Centro', lat: 8.9794, lng: -79.5049, reference: 'Torre de las Américas / Multiplaza' },
  { id: 'san-francisco', name: 'San Francisco', sector: 'Centro', lat: 8.9904, lng: -79.5044, reference: 'Calle 50 / Parque Omar' },
  { id: 'via-espana', name: 'Vía España / El Carmen', sector: 'Centro', lat: 8.9901, lng: -79.5245, reference: 'Estación Vía Argentina / Iglesia del Carmen' },
  { id: 'calidonia', name: 'Calidonia / La Exposición', sector: 'Centro', lat: 8.9692, lng: -79.5356, reference: 'Av. Central / Plaza 5 de Mayo' },
  { id: 'casco-antiguo', name: 'Casco Antiguo', sector: 'Centro', lat: 8.9522, lng: -79.5350, reference: 'San Felipe / Plaza Catedral' },
  { id: 'betania', name: 'Betania', sector: 'Centro', lat: 9.0053, lng: -79.5316, reference: 'Camino Real / Vía Ricardo J. Alfaro' },
  { id: 'el-dorado', name: 'El Dorado', sector: 'Centro', lat: 9.0124, lng: -79.5364, reference: 'Centro Comercial El Dorado' },

  // Este
  { id: 'parque-lefevre', name: 'Parque Lefevre', sector: 'Este', lat: 9.0085, lng: -79.4932, reference: 'Vía España / Santa Elena' },
  { id: 'chanis', name: 'Chanis', sector: 'Este', lat: 9.0055, lng: -79.4767, reference: 'Vía Cincuentenario / Campo Lindbergh' },
  { id: 'rio-abajo', name: 'Río Abajo', sector: 'Este', lat: 9.0145, lng: -79.4998, reference: 'Vía España / Calle 12' },
  { id: 'costa-del-este', name: 'Costa del Este', sector: 'Este', lat: 9.0122, lng: -79.4658, reference: 'Town Center / Business Park' },
  { id: 'santa-maria', name: 'Santa María', sector: 'Este', lat: 9.0285, lng: -79.4648, reference: 'Corredor Sur / Santa María Business' },
  { id: 'juan-diaz', name: 'Juan Díaz', sector: 'Este', lat: 9.0365, lng: -79.4488, reference: 'Av. José Agustín Arango' },
  { id: 'villa-lucre', name: 'Villa Lucre', sector: 'Este', lat: 9.0488, lng: -79.4731, reference: 'Vía Tocumen / Plaza Villa Lucre' },
  { id: 'brisas-del-golf', name: 'Brisas del Golf', sector: 'Este', lat: 9.0645, lng: -79.4545, reference: 'Corredor Norte / Brisas' },
  { id: 'don-bosco', name: 'Don Bosco / Versalles', sector: 'Este', lat: 9.0548, lng: -79.4235, reference: 'Corredor Sur / Metro Don Bosco' },
  { id: 'tocumen', name: 'Tocumen / Mañanitas', sector: 'Este', lat: 9.0772, lng: -79.3834, reference: 'Sector Aeropuerto' },

  // Norte
  { id: 'condado-del-rey', name: 'Condado del Rey', sector: 'Norte', lat: 9.0315, lng: -79.5218, reference: 'Tumba Muerto / AltaPlaza' },
  { id: 'pueblo-nuevo', name: 'Pueblo Nuevo', sector: 'Norte', lat: 9.0168, lng: -79.5122, reference: 'Av. Fernández de Córdoba / 12 de Octubre' },
  { id: 'san-miguelito', name: 'San Miguelito', sector: 'Norte', lat: 9.0402, lng: -79.4969, reference: 'Estación Metro / Los Andes' },
  { id: 'los-andes', name: 'Los Andes / Villa Zaita', sector: 'Norte', lat: 9.0725, lng: -79.5142, reference: 'Vía Transístmica Norte' },
  { id: 'las-cumbres', name: 'Las Cumbres', sector: 'Norte', lat: 9.0922, lng: -79.5326, reference: 'Transístmica / Alcalde Díaz' },

  // Oeste / Área Revertida
  { id: 'albrook', name: 'Albrook', sector: 'Oeste / Área Revertida', lat: 8.9737, lng: -79.5528, reference: 'Albrook Mall / Terminal' },
  { id: 'balboa', name: 'Balboa / Ancón', sector: 'Oeste / Área Revertida', lat: 8.9581, lng: -79.5594, reference: 'Autoridad del Canal / Área Canalera' },
  { id: 'clayton', name: 'Clayton / Ciudad del Saber', sector: 'Oeste / Área Revertida', lat: 8.9996, lng: -79.5831, reference: 'Ciudad del Saber' },
  { id: 'howard', name: 'Panamá Pacífico', sector: 'Oeste / Área Revertida', lat: 8.9182, lng: -79.5936, reference: 'Cruzando Puente de las Américas' },
  { id: 'arraijan', name: 'Arraiján Centro', sector: 'Oeste / Área Revertida', lat: 8.9502, lng: -79.6552, reference: 'Panamá Oeste' },
  { id: 'la-chorrera', name: 'La Chorrera', sector: 'Oeste / Área Revertida', lat: 8.8803, lng: -79.7834, reference: 'Parque Feuillet / Panamá Oeste' },
];

export const ZONE_SECTORS: Array<PanamaZone['sector']> = [
  'Centro',
  'Este',
  'Norte',
  'Oeste / Área Revertida',
];

export const DOCUMENT_TYPES = [
  { id: 'sobre', label: 'Sobre o carta' },
  { id: 'contrato', label: 'Contratos / legales' },
  { id: 'factura', label: 'Facturas / cheques' },
  { id: 'tramite', label: 'Trámites / notaría' },
  { id: 'identidad', label: 'Cédulas / pasaportes' },
  { id: 'otro', label: 'Otro documento' },
] as const;

export const PAYMENT_METHODS = [
  { id: 'yappy', label: 'Yappy' },
  { id: 'efectivo-retiro', label: 'Efectivo al retirar' },
  { id: 'efectivo-entrega', label: 'Efectivo al entregar' },
  { id: 'transferencia', label: 'Transferencia / ACH' },
] as const;
