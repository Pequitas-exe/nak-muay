import {
  AlertTriangle,
  BarChart3,
  CreditCard,
  IdCard,
  LayoutDashboard,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  shortLabel: string;
  to: string;
  icon: LucideIcon;
  keywords: string[];
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Inicio',
    to: '/',
    icon: LayoutDashboard,
    keywords: ['panel', 'inicio', 'resumen', 'estadisticas'],
  },
  {
    id: 'students',
    label: 'Alumnos',
    shortLabel: 'Alumnos',
    to: '/alumnos',
    icon: Users,
    keywords: ['estudiantes', 'peleadores', 'socios', 'fichas'],
  },
  {
    id: 'memberships',
    label: 'Membresías',
    shortLabel: 'Membresías',
    to: '/membresias',
    icon: IdCard,
    keywords: ['matriculas', 'inscripciones', 'disciplinas', 'planes'],
  },
  {
    id: 'expirations',
    label: 'Vencimientos',
    shortLabel: 'Alertas',
    to: '/vencimientos',
    icon: AlertTriangle,
    keywords: ['alertas', 'por vencer', 'vencidos', 'whatsapp'],
  },
  {
    id: 'payments',
    label: 'Pagos',
    shortLabel: 'Pagos',
    to: '/pagos',
    icon: CreditCard,
    keywords: ['cobros', 'yape', 'plin', 'renovaciones', 'caja'],
  },
  {
    id: 'reports',
    label: 'Reportes',
    shortLabel: 'Reportes',
    to: '/reportes',
    icon: BarChart3,
    keywords: ['csv', 'excel', 'ingresos', 'exportar'],
  },
  {
    id: 'settings',
    label: 'Configuración',
    shortLabel: 'Ajustes',
    to: '/configuracion',
    icon: Settings,
    keywords: ['academia', 'plantillas', 'perfil', 'disciplinas'],
  },
];

export const MOBILE_PRIMARY_NAV_IDS = ['dashboard', 'students', 'expirations', 'payments'] as const;

export function getPageTitleByPath(pathname: string): string {
  const match = NAV_ITEMS.find((item) =>
    item.to === '/' ? pathname === '/' : pathname.startsWith(item.to),
  );
  return match?.label ?? 'NAK MUAY';
}
