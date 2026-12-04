export type DocStatus = 'pendiente' | 'aprobada' | 'rechazada';

export type SedeStatus = 'pendiente' | 'aprobada' | 'rechazada';

export interface SedeDocs {
  acta: DocStatus;
  cedula: DocStatus;
}

export interface Sede {
  id: number;
  fechaIngreso: string;
  entidad: string;
  tipo: string;
  contacto: string;
  telefono: string;
  email: string;
  municipio: string;
  direccion: string;
  cedula: string;
  responsable: string;
  status: SedeStatus;
  docs: SedeDocs;
  motivoRechazo?: string;
}

export interface SedeFilter {
  status?: 'todas' | SedeStatus;
  municipio?: string;
  search?: string;
}

export interface SedeRegistrationDto {
  orgName: string;
  type: string;
  address: string;
  municipio: string;
  phone: string;
  email: string;
  cedula: string;
  services: string[];
  contactName: string;
  password: string;
  confirmPassword: string;
  aceptaPolitica: boolean;
}
