import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Building2,
  CheckCircle2,
  Dumbbell,
  KeyRound,
  MessageSquareText,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  User,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/contexts/AuthContext';
import {
  adminProfileSchema,
  disciplineFormSchema,
  organizationSettingsSchema,
  whatsappTemplatesSchema,
  type AdminProfileValues,
  type DisciplineFormValues,
  type OrganizationSettingsValues,
  type WhatsAppTemplatesValues,
} from '@/schemas/settings';
import {
  createDiscipline,
  fetchOrganizationDisciplines,
  updateAdminProfile,
  updateDiscipline,
  updateOrganizationSettings,
  updateWhatsAppTemplates,
} from '@/services/settingsService';
import type { Discipline } from '@/types/domain';
import {
  DEFAULT_WHATSAPP_TEMPLATE_EXPIRED,
  DEFAULT_WHATSAPP_TEMPLATE_EXPIRING,
} from '@/utils/expirationAlerts';
import { COMMON_COUNTRY_CODES, interpolateWhatsAppTemplate } from '@/utils/phone';

type SettingsTab = 'academy' | 'disciplines' | 'whatsapp' | 'profile';

export function SettingsPage() {
  const { organization, profile, user, role, refreshSessionContext } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTab>('academy');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [loadingDisciplines, setLoadingDisciplines] = useState(false);
  const [disciplineModalOpen, setDisciplineModalOpen] = useState(false);
  const [editingDiscipline, setEditingDiscipline] = useState<Discipline | null>(null);

  const loadDisciplines = useCallback(async () => {
    if (!organization?.id) return;
    setLoadingDisciplines(true);
    try {
      const list = await fetchOrganizationDisciplines(organization.id);
      setDisciplines(list);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'No se pudieron cargar las disciplinas.',
      );
    } finally {
      setLoadingDisciplines(false);
    }
  }, [organization?.id]);

  useEffect(() => {
    void loadDisciplines();
  }, [loadDisciplines]);

  // 1. Formulario Academia
  const academyForm = useForm<OrganizationSettingsValues>({
    resolver: zodResolver(organizationSettingsSchema),
    defaultValues: {
      name: organization?.name ?? 'NAK MUAY',
      logoUrl: organization?.logo_url ?? '/logo-nak-muay.jpg',
      address: organization?.address ?? 'Av. Nicolás Ayllón 232, Chaclacayo 15472',
      ruc: organization?.ruc ?? '20000000001',
      contactPhone: organization?.contact_phone ?? '',
      instagramUrl: organization?.instagram_url ?? '',
      facebookUrl: organization?.facebook_url ?? '',
      currency: organization?.currency ?? 'PEN',
      currencySymbol: organization?.currency_symbol ?? 'S/',
      timezone: organization?.timezone ?? 'America/Lima',
      defaultCountryCode: organization?.default_country_code ?? '+51',
    },
  });

  useEffect(() => {
    if (!organization) return;
    academyForm.reset({
      name: organization.name,
      logoUrl: organization.logo_url ?? '',
      address: organization.address ?? 'Av. Nicolás Ayllón 232, Chaclacayo 15472',
      ruc: organization.ruc ?? '20000000001',
      contactPhone: organization.contact_phone ?? '',
      instagramUrl: organization.instagram_url ?? '',
      facebookUrl: organization.facebook_url ?? '',
      currency: organization.currency,
      currencySymbol: organization.currency_symbol,
      timezone: organization.timezone,
      defaultCountryCode: organization.default_country_code,
    });
  }, [academyForm, organization]);

  // 2. Formulario WhatsApp
  const whatsappForm = useForm<WhatsAppTemplatesValues>({
    resolver: zodResolver(whatsappTemplatesSchema),
    defaultValues: {
      whatsappTemplateExpired:
        organization?.whatsapp_template_expired ?? DEFAULT_WHATSAPP_TEMPLATE_EXPIRED,
      whatsappTemplateExpiring:
        organization?.whatsapp_template_expiring ?? DEFAULT_WHATSAPP_TEMPLATE_EXPIRING,
    },
  });

  useEffect(() => {
    if (!organization) return;
    whatsappForm.reset({
      whatsappTemplateExpired: organization.whatsapp_template_expired,
      whatsappTemplateExpiring: organization.whatsapp_template_expiring,
    });
  }, [organization, whatsappForm]);

  // 3. Formulario Perfil
  const profileForm = useForm<AdminProfileValues>({
    resolver: zodResolver(adminProfileSchema),
    defaultValues: {
      fullName: profile?.full_name ?? '',
      phone: profile?.phone ?? '',
    },
  });

  useEffect(() => {
    if (!profile) return;
    profileForm.reset({
      fullName: profile.full_name,
      phone: profile.phone ?? '',
    });
  }, [profile, profileForm]);

  // 4. Formulario Disciplina (modal)
  const disciplineForm = useForm<DisciplineFormValues>({
    resolver: zodResolver(disciplineFormSchema),
    defaultValues: {
      name: '',
      description: '',
      colorHex: '#E53935',
      isActive: true,
    },
  });

  useEffect(() => {
    if (!disciplineModalOpen) return;
    if (editingDiscipline) {
      disciplineForm.reset({
        name: editingDiscipline.name,
        description: editingDiscipline.description ?? '',
        colorHex: editingDiscipline.color_hex,
        isActive: editingDiscipline.is_active,
      });
    } else {
      disciplineForm.reset({
        name: '',
        description: '',
        colorHex: '#E53935',
        isActive: true,
      });
    }
  }, [disciplineForm, disciplineModalOpen, editingDiscipline]);

  const handleSaveAcademy = async (values: OrganizationSettingsValues) => {
    if (!organization?.id) return;
    setServerError(null);
    setFeedback(null);
    try {
      await updateOrganizationSettings(organization.id, values);
      await refreshSessionContext();
      setFeedback('Datos de la academia actualizados correctamente.');
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'No se pudo actualizar la academia.',
      );
    }
  };

  const handleSaveWhatsApp = async (values: WhatsAppTemplatesValues) => {
    if (!organization?.id) return;
    setServerError(null);
    setFeedback(null);
    try {
      await updateWhatsAppTemplates(organization.id, values);
      await refreshSessionContext();
      setFeedback('Plantillas de WhatsApp guardadas correctamente.');
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'No se pudieron guardar las plantillas.',
      );
    }
  };

  const handleSaveProfile = async (values: AdminProfileValues) => {
    if (!user?.id) return;
    setServerError(null);
    setFeedback(null);
    try {
      await updateAdminProfile(user.id, values);
      await refreshSessionContext();
      setFeedback('Perfil del administrador actualizado.');
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'No se pudo actualizar el perfil.',
      );
    }
  };

  const handleSaveDiscipline = async (values: DisciplineFormValues) => {
    if (!organization?.id) return;
    setServerError(null);
    setFeedback(null);
    try {
      if (editingDiscipline) {
        await updateDiscipline(organization.id, editingDiscipline.id, values);
        setFeedback(`Disciplina "${values.name}" actualizada.`);
      } else {
        await createDiscipline(organization.id, values, disciplines.length + 1);
        setFeedback(`Disciplina "${values.name}" creada.`);
      }
      setDisciplineModalOpen(false);
      setEditingDiscipline(null);
      await loadDisciplines();
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'No se pudo guardar la disciplina.',
      );
    }
  };

  const watchedExpiredTemplate = whatsappForm.watch('whatsappTemplateExpired');
  const watchedExpiringTemplate = whatsappForm.watch('whatsappTemplateExpiring');
  const watchedLogoUrl = academyForm.watch('logoUrl');

  const tabs: Array<{ id: SettingsTab; label: string; icon: typeof Building2 }> = [
    { id: 'academy', label: 'Academia', icon: Building2 },
    { id: 'disciplines', label: 'Disciplinas', icon: Dumbbell },
    { id: 'whatsapp', label: 'Plantillas WhatsApp', icon: MessageSquareText },
    { id: 'profile', label: 'Administrador', icon: User },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-text-primary">
          Ajustes Generales
        </h2>
        <p className="mt-0.5 text-sm text-text-secondary">
          Configura tu academia, disciplinas, plantillas de WhatsApp y perfil de acceso
        </p>
      </div>

      {feedback && (
        <div
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-xs text-tone-success"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-success/80 hover:text-success cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {serverError && <ErrorAlert message={serverError} />}

      {/* Pestañas */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setFeedback(null);
                setServerError(null);
              }}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                selected
                  ? 'border-primary-red/50 bg-primary-red/15 text-text-primary'
                  : 'border-border bg-surface text-text-secondary hover:text-text-primary'
              }`}
            >
              <Icon className={`h-4 w-4 ${selected ? 'text-primary-red' : ''}`} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Academia */}
      {activeTab === 'academy' && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Datos de la Academia</CardTitle>
              <CardDescription>
                Identidad visual, moneda, zona horaria y redes sociales
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={academyForm.handleSubmit(handleSaveAcademy)}
              className="space-y-4 max-w-3xl"
            >
              <div className="flex items-center gap-4 rounded-xl border border-border bg-surface-secondary/40 p-4">
                <img
                  src={watchedLogoUrl || '/logo-nak-muay.jpg'}
                  alt="Logo academia"
                  className="h-16 w-16 rounded-full object-cover border border-primary-red/50 bg-bg shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1">
                    Ruta o URL del logo
                  </label>
                  <input
                    type="text"
                    placeholder="/logo-nak-muay.jpg"
                    {...academyForm.register('logoUrl')}
                    className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                  />
                  {academyForm.formState.errors.logoUrl && (
                    <p className="mt-1 text-xs text-danger">
                      {academyForm.formState.errors.logoUrl.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
                    Nombre de la academia *
                  </label>
                  <input
                    type="text"
                    {...academyForm.register('name')}
                    className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                  />
                  {academyForm.formState.errors.name && (
                    <p className="mt-1 text-xs text-danger">
                      {academyForm.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
                    Teléfono de contacto
                  </label>
                  <input
                    type="text"
                    placeholder="+51 987 654 321"
                    {...academyForm.register('contactPhone')}
                    className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
                    Dirección de la sede (aparece en Nota de Venta PDF)
                  </label>
                  <input
                    type="text"
                    placeholder="Av. Nicolás Ayllón 232, Chaclacayo 15472"
                    {...academyForm.register('address')}
                    className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                  />
                  {academyForm.formState.errors.address && (
                    <p className="mt-1 text-xs text-danger">
                      {academyForm.formState.errors.address.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
                    RUC (opcional · 11 dígitos)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="20000000001"
                    {...academyForm.register('ruc')}
                    className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                  />
                  {academyForm.formState.errors.ruc && (
                    <p className="mt-1 text-xs text-danger">
                      {academyForm.formState.errors.ruc.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
                    Instagram
                  </label>
                  <input
                    type="url"
                    placeholder="https://www.instagram.com/nakmuayperuu/"
                    {...academyForm.register('instagramUrl')}
                    className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                  />
                  {academyForm.formState.errors.instagramUrl && (
                    <p className="mt-1 text-xs text-danger">
                      {academyForm.formState.errors.instagramUrl.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
                    Facebook
                  </label>
                  <input
                    type="url"
                    placeholder="https://www.facebook.com/NAKMUAYPERU.EH/"
                    {...academyForm.register('facebookUrl')}
                    className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                  />
                  {academyForm.formState.errors.facebookUrl && (
                    <p className="mt-1 text-xs text-danger">
                      {academyForm.formState.errors.facebookUrl.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
                    Moneda
                  </label>
                  <input
                    type="text"
                    {...academyForm.register('currency')}
                    className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
                    Símbolo
                  </label>
                  <input
                    type="text"
                    {...academyForm.register('currencySymbol')}
                    className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
                    Prefijo país
                  </label>
                  <select
                    {...academyForm.register('defaultCountryCode')}
                    className="w-full rounded-xl border border-border bg-surface-secondary px-3 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                  >
                    {COMMON_COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
                    Zona horaria
                  </label>
                  <input
                    type="text"
                    {...academyForm.register('timezone')}
                    className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2">
                <Button type="submit" disabled={academyForm.formState.isSubmitting}>
                  <Save className="h-4 w-4" />
                  {academyForm.formState.isSubmitting
                    ? 'Guardando...'
                    : 'Guardar configuración'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Tab 2: Disciplinas */}
      {activeTab === 'disciplines' && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Disciplinas de la Academia</CardTitle>
              <CardDescription>
                Personaliza los nombres, colores y estado de cada disciplina independiente
              </CardDescription>
            </div>
            <Button
              size="sm"
              onClick={() => {
                setEditingDiscipline(null);
                setDisciplineModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Nueva disciplina
            </Button>
          </CardHeader>
          <CardContent>
            {loadingDisciplines ? (
              <p className="text-xs text-text-secondary">Cargando disciplinas...</p>
            ) : (
              <div className="divide-y divide-border/70">
                {disciplines.map((d) => (
                  <div
                    key={d.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="h-4 w-4 rounded-full shrink-0 border border-border"
                        style={{ backgroundColor: d.color_hex }}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-text-primary">{d.name}</p>
                        <p className="text-xs text-text-secondary">
                          {d.description || d.slug}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Badge tone={d.is_active ? 'success' : 'neutral'}>
                        {d.is_active ? 'Activa' : 'Inactiva'}
                      </Badge>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setEditingDiscipline(d);
                          setDisciplineModalOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Tab 3: Plantillas de WhatsApp */}
      {activeTab === 'whatsapp' && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Plantillas de WhatsApp</CardTitle>
              <CardDescription>
                Variables disponibles: <code className="text-text-primary">[NOMBRE]</code>,{' '}
                <code className="text-text-primary">[DISCIPLINA]</code> y{' '}
                <code className="text-text-primary">[FECHA]</code>
              </CardDescription>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                whatsappForm.setValue(
                  'whatsappTemplateExpired',
                  DEFAULT_WHATSAPP_TEMPLATE_EXPIRED,
                );
                whatsappForm.setValue(
                  'whatsappTemplateExpiring',
                  DEFAULT_WHATSAPP_TEMPLATE_EXPIRING,
                );
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar originales
            </Button>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={whatsappForm.handleSubmit(handleSaveWhatsApp)}
              className="space-y-6"
            >
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-2">
                  <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary">
                    Mensaje: Membresía vencida / vence hoy
                  </label>
                  <textarea
                    rows={9}
                    {...whatsappForm.register('whatsappTemplateExpired')}
                    className="w-full rounded-xl border border-border bg-surface-secondary p-3.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                  />
                  {whatsappForm.formState.errors.whatsappTemplateExpired && (
                    <p className="text-xs text-danger">
                      {whatsappForm.formState.errors.whatsappTemplateExpired.message}
                    </p>
                  )}
                  <div className="rounded-xl border border-border/70 bg-bg/60 p-3 text-xs text-text-secondary whitespace-pre-line">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-primary-red mb-1">
                      Vista previa
                    </p>
                    {interpolateWhatsAppTemplate(watchedExpiredTemplate, {
                      nombre: 'Carlos',
                      disciplina: 'Muay Thai',
                      fecha: '17/12/2026',
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary">
                    Mensaje: Próximo vencimiento (≤ 7 días)
                  </label>
                  <textarea
                    rows={9}
                    {...whatsappForm.register('whatsappTemplateExpiring')}
                    className="w-full rounded-xl border border-border bg-surface-secondary p-3.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                  />
                  {whatsappForm.formState.errors.whatsappTemplateExpiring && (
                    <p className="text-xs text-danger">
                      {whatsappForm.formState.errors.whatsappTemplateExpiring.message}
                    </p>
                  )}
                  <div className="rounded-xl border border-border/70 bg-bg/60 p-3 text-xs text-text-secondary whitespace-pre-line">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-primary-red mb-1">
                      Vista previa
                    </p>
                    {interpolateWhatsAppTemplate(watchedExpiringTemplate, {
                      nombre: 'Carlos',
                      disciplina: 'Brazilian Jiu-Jitsu',
                      fecha: '22/12/2026',
                    })}
                  </div>
                </div>
              </div>

              <Button type="submit" disabled={whatsappForm.formState.isSubmitting}>
                <Save className="h-4 w-4" />
                {whatsappForm.formState.isSubmitting
                  ? 'Guardando...'
                  : 'Guardar plantillas'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Tab 4: Perfil del Administrador */}
      {activeTab === 'profile' && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Datos del Administrador</CardTitle>
              <CardDescription>
                Cuenta autenticada: {profile?.email} · Rol: {role ?? 'owner'}
              </CardDescription>
            </div>
            <Link
              to="/restablecer-contrasena"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface-secondary px-3.5 py-2 text-xs font-semibold text-text-primary hover:border-primary-red/50 transition-colors"
            >
              <KeyRound className="h-3.5 w-3.5 text-primary-red" />
              Cambiar contraseña
            </Link>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={profileForm.handleSubmit(handleSaveProfile)}
              className="space-y-4 max-w-xl"
            >
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
                  Nombre completo *
                </label>
                <input
                  type="text"
                  {...profileForm.register('fullName')}
                  className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                />
                {profileForm.formState.errors.fullName && (
                  <p className="mt-1 text-xs text-danger">
                    {profileForm.formState.errors.fullName.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
                  Teléfono personal (opcional)
                </label>
                <input
                  type="text"
                  placeholder="+51 987 654 321"
                  {...profileForm.register('phone')}
                  className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
                />
              </div>

              <Button type="submit" disabled={profileForm.formState.isSubmitting}>
                <Save className="h-4 w-4" />
                {profileForm.formState.isSubmitting
                  ? 'Guardando...'
                  : 'Guardar perfil'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Modal crear / editar disciplina */}
      <Modal
        open={disciplineModalOpen}
        onClose={() => {
          setDisciplineModalOpen(false);
          setEditingDiscipline(null);
        }}
        title={editingDiscipline ? 'Editar Disciplina' : 'Nueva Disciplina'}
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={disciplineForm.handleSubmit(handleSaveDiscipline)}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Nombre *
            </label>
            <input
              type="text"
              placeholder="Ej. Boxeo / Grappling"
              {...disciplineForm.register('name')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            />
            {disciplineForm.formState.errors.name && (
              <p className="mt-1 text-xs text-danger">
                {disciplineForm.formState.errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Descripción (opcional)
            </label>
            <input
              type="text"
              {...disciplineForm.register('description')}
              className="w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary focus:border-primary-red focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-text-secondary mb-1.5">
                Color identificativo
              </label>
              <input
                type="color"
                {...disciplineForm.register('colorHex')}
                className="h-10 w-full rounded-xl border border-border bg-surface-secondary p-1 cursor-pointer"
              />
            </div>

            <label className="flex items-center gap-2.5 pt-5 text-sm text-text-primary cursor-pointer">
              <input
                type="checkbox"
                {...disciplineForm.register('isActive')}
                className="h-4 w-4 accent-primary-red cursor-pointer"
              />
              Disciplina activa
            </label>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2 border-t border-border">
            <Button
              variant="secondary"
              onClick={() => setDisciplineModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={disciplineForm.formState.isSubmitting}>
              {disciplineForm.formState.isSubmitting ? 'Guardando...' : 'Guardar'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
