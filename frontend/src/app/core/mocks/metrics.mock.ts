import { ClinicalRequirement, FaqItem, ImpactStat, PlatformMetrics } from '../models';

export const MOCK_IMPACT_STATS: ImpactStat[] = [
  { val: '14', label: 'Campañas activas este mes', color: '#D97736' },
  { val: '8', label: 'Sedes oficiales y clínicas certificadas', color: '#2E5A44' },
  { val: '6', label: 'Municipios con cobertura ZMG', color: '#D97736' },
  { val: '💚', label: 'Gratis & Bajo Costo — Cuotas claras y transparentes', color: '#2E5A44' },
];

export const MOCK_CLINICAL_REQUIREMENTS: ClinicalRequirement[] = [
  {
    icon: '🕐',
    title: 'Ayuno estricto (8 a 12 horas)',
    desc: 'Obligatorio para esterilización. Ni sólidos ni líquidos antes del procedimiento para garantizar seguridad con anestesia.',
  },
  {
    icon: '📏',
    title: 'Edad mínima (4 a 6 meses)',
    desc: 'Tu mascota debe tener al menos 4-6 meses y un peso mínimo de 2 kg para ser candidata a esterilización.',
  },
  {
    icon: '🛁',
    title: 'Higiene y estado general sano',
    desc: 'La mascota debe llegar bañada, sin pulgas y sin señales de enfermedad, fiebre, heridas abiertas o lactancia activa.',
  },
  {
    icon: '🧳',
    title: 'Transporte seguro',
    desc: 'Gatos: transportadora cerrada obligatoria. Perros: correa resistente y bien ajustada. Por seguridad de todos.',
  },
];

export const MOCK_FAQS: FaqItem[] = [
  {
    q: '¿Necesito cita previa para todas las campañas?',
    a: 'No. Algunas campañas como las de vacunación masiva operan por orden de llegada (turno libre). Las de esterilización generalmente requieren cita previa por la complejidad del procedimiento. Revisa la modalidad de cada campaña.',
  },
  {
    q: '¿Qué pasa si mi mascota no cumple el ayuno?',
    a: 'El personal veterinario no podrá realizar el procedimiento de esterilización sin el ayuno adecuado, por seguridad anestésica. Tendrás que reagendar tu cita. Para vacunación no se requiere ayuno.',
  },
  {
    q: '¿Cómo sé que la clínica o sede está verificada?',
    a: "Todas las sedes en Alak' pasan por un proceso de verificación documental que incluye cédula profesional del responsable, registro ante autoridades municipales y protocolo sanitario activo. El ícono \"✓\" en la tarjeta indica verificación completa.",
  },
  {
    q: '¿El servicio de esterilización cubre a machos y hembras?',
    a: 'Sí. La mayoría de las campañas atienden tanto hembras (ovariohisterectomía) como machos (orquiectomía), tanto perros como gatos. Verifica los servicios específicos de cada campaña en su tarjeta de detalle.',
  },
];

export const MOCK_MUNICIPAL_BADGES: string[] = ['GDL', 'ZPN', 'TLQ', 'TNL', 'TLJ', 'ELS'];

export const MOCK_PLATFORM_METRICS: PlatformMetrics = {
  campanasPublicasActivas: 14,
  sedesVerificadas: 8,
  sedesPendientes: 3,
  campanasEnRevision: 1,
  municipiosCobertura: 6,
  inscripcionesTotales: 107,
};
