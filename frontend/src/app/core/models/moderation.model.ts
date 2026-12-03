export type ModerationCampaignStatus = 'activa' | 'reportada' | 'suspendida' | 'archivada';

export interface CampaignReport {
  id: number;
  autor: string;
  fecha: string;
  tipo: string;
  descripcion: string;
}

export interface AuditHistoryEntry {
  fecha: string;
  accion: string;
  admin: string;
}

export interface AuditCampaign {
  id: number;
  titulo: string;
  sede: string;
  sedeVerificada: boolean;
  tipo: string;
  municipio: string;
  fechaPublicacion: string;
  fechaCampana: string;
  horario: string;
  ubicacion: string;
  costo: string;
  status: ModerationCampaignStatus;
  visiblePublico: boolean;
  reportes: CampaignReport[];
  historial: AuditHistoryEntry[];
  descripcion: string;
}

export interface ModerationFilter {
  search?: string;
  tipo?: string;
  municipio?: string;
  status?: 'todos' | ModerationCampaignStatus;
}

export interface CreateReportDto {
  autor: string;
  tipo: string;
  descripcion: string;
}
