import { ClinicalRequirement, FaqItem } from '../models';

export const LANDING_IMAGES = {
  hero: 'https://images.unsplash.com/photo-1563460716037-460a3ad24ba9?w=900&h=1000&fit=crop&auto=format',
  defaultCampaign:
    'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=800&q=80',
} as const;

export const CLINICAL_REQUIREMENTS: ClinicalRequirement[] = [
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

export const FAQS: FaqItem[] = [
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

export const SERVICIOS_FILTER: string[] = [
  'Todos los servicios',
  'Esterilización Felina',
  'Esterilización Canina',
  'Vacuna Antirrábica',
  'Desparasitación',
];

export const MODALIDADES_FILTER: string[] = [
  'Todas las modalidades',
  'Con Cita Previa',
  'Atención Libre por Turno',
];

export const BOOKING_TIME_SLOTS: string[] = [
  '08:30 AM',
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '12:00 PM',
];

export const TIPOS_SERVICIO_SEDE: string[] = [
  'Esterilización',
  'Vacunación antirrábica',
  'Vacunación múltiple',
  'Desparasitación',
  'Consulta preventiva',
];

export const REQUISITOS_OPCIONES_SEDE: string[] = [
  'Ayuno 8 hrs',
  'Ayuno 12 hrs',
  'Edad mínima 4 meses',
  'Edad mínima 6 meses',
  'Cartilla de vacunación',
  'Con correa',
  'En transportadora',
  'No lactantes',
  'No en celo',
  'Mascotas sanas',
  'Peso mínimo 2 kg',
];

export const TIPOS_SEDE_OPCIONES: string[] = [
  'Dependencia municipal',
  'Clínica veterinaria acreditada',
  'Organización civil (OSC)',
  'Rescatista verificado',
];

export const SERVICIOS_SEDE_OPCIONES: string[] = [
  'Vacunación antirrábica',
  'Esterilización',
  'Desparasitación',
  'Consulta preventiva',
];
