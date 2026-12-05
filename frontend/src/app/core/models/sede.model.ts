export type DocStatus = 'pendiente' | 'aprobada' | 'rechazada';

export type SedeStatus = 'pendiente' | 'aprobada' | 'rechazada';

export type TipoDocumentoSede =
  | 'CEDULA_PROFESIONAL'
  | 'ACTA_CONSTITUTIVA'
  | 'AVISO_FUNCIONAMIENTO'
  | 'NOMBRAMIENTO_OFICIAL'
  | 'OTRO';

export interface DocumentoSedeUpload {
  tipo: TipoDocumentoSede;
  nombreArchivo: string;
  contenidoBase64: string;
  formato?: string;
}

export interface DocumentoSedeItem {
  idDocumento: number;
  idSede: number;
  tipo: string;
  nombreArchivo: string;
  formato: string;
  tamanoBytes: number;
  rutaAlmacenamiento: string;
  fechaCarga: string;
}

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
  documentos?: DocumentoSedeItem[];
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
  documentos?: DocumentoSedeUpload[];
}
