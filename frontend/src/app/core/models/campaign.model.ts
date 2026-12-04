export type AvailabilityStatus = 'green' | 'yellow' | 'open';

export type PriceBadgeColor = 'green' | 'amber';

export type CampaignButtonStyle = 'primary' | 'outline';

export interface CampaignAvailability {
  status: AvailabilityStatus;
  label: string;
}

export interface PublicCampaign {
  id: number;
  img: string;
  imgAlt: string;
  title: string;
  organizer: string;
  verified: boolean;
  location: string;
  address: string;
  municipio: string;
  date: string;
  hours: string;
  tipo: string;
  modalidad: 'Cita previa' | 'Turno libre' | string;
  costo: 'Gratuito' | 'Cuota' | string;
  priceLabel: string;
  priceColor: PriceBadgeColor;
  availability: CampaignAvailability;
  btnLabel: string;
  btnStyle: CampaignButtonStyle;
  requirements: string[];
  services: string[];
  phone: string;
  capacity: string;
  notes: string;
}

export interface PublicCampaignFilter {
  municipio?: string;
  servicio?: string;
  modalidad?: string;
  search?: string;
}

export interface BookingPetInfo {
  name: string;
  species: string;
  age: string;
  weight: string;
}

export interface BookingChecklist {
  fasting: boolean;
  healthy: boolean;
}

export interface BookingRequest {
  campaignId: number;
  slot: string;
  pet: BookingPetInfo;
  checks: BookingChecklist;
}

export interface BookingConfirmation {
  folio: string;
  campaignId: number;
  campaignTitle: string;
  location: string;
  date: string;
  slot: string;
  pet: BookingPetInfo;
  createdAt: string;
}

export type SedeCampaignCostType = 'gratuito' | 'cuota';

export type SedeCampaignStatus = 'activa' | 'borrador' | 'finalizada';

export interface SedeCampaign {
  id: number;
  idSede?: number;
  title: string;
  tipo: string;
  municipio: string;
  direccion: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  costo: SedeCampaignCostType;
  cuota: string;
  cupoLleno: boolean;
  status: SedeCampaignStatus;
  inscritos: number;
  total: number;
  requisitos: string[];
}

export interface CreateSedeCampaignDto {
  idSede?: number;
  title: string;
  tipo: string;
  municipio: string;
  direccion: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  costo: SedeCampaignCostType;
  cuota: string;
  requisitos: string[];
  total?: number;
  asDraft?: boolean;
}

export interface UpdateSedeCampaignScheduleDto {
  fecha: string;
  horaInicio: string;
  horaFin: string;
}

export interface MyAppointment {
  folio: string;
  estado: 'CONFIRMADA' | 'CANCELADA' | 'ATENDIDA' | 'NO_ASISTIO' | string;
  fechaReserva: string;
  horario?: string | null;
  aceptaCompromisoAyuno: boolean;
  campanaId: number;
  campana: string;
  fechaCampana: string;
  horaCampana: string;
  sede: string;
  direccion: string;
  mascota: {
    nombre: string;
    especie: string;
    edadMeses: number;
    pesoKg: number;
  };
}
