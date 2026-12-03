export interface ImpactStat {
  val: string;
  label: string;
  color: string;
}

export interface ClinicalRequirement {
  icon: string;
  title: string;
  desc: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface AdminSedeMetrics {
  pendiente: number;
  aprobada: number;
  rechazada: number;
  total: number;
}

export interface ModerationMetrics {
  todos: number;
  activa: number;
  reportada: number;
  suspendida: number;
  archivada: number;
  totalReportes: number;
}

export interface SedeCampaignMetrics {
  activas: number;
  borradores: number;
  finalizadas: number;
  total: number;
  totalInscritos: number;
  capacidadTotal: number;
  ocupacionPorcentaje: number;
}

export interface PlatformMetrics {
  campanasPublicasActivas: number;
  sedesVerificadas: number;
  sedesPendientes: number;
  campanasEnRevision: number;
  municipiosCobertura: number;
  inscripcionesTotales: number;
}

export interface NewsletterSubscription {
  email: string;
  municipio: string;
  subscribedAt: string;
}
