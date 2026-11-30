// ============================================================
// Rol tanımları — yönetim paneli erişiminin TEK kaynağı.
//
// Daha önce aynı kural iki ayrı yerde elle yazılıydı: giriş sayfası
// yalnızca admin/super_admin'i kabul ederken AdminLayout 'hr' rolünü de
// içeri alıyordu. Sonuç: İK kullanıcısı giriş ekranını hiç geçemiyor,
// "Bu hesabın yönetim paneline erişim yetkisi yok" hatası alıyordu.
// Kural buraya taşındı ki iki taraf ayrışamasın.
//
// NOT: Buradaki kontroller KOZMETİKTİR. Asıl yetkilendirme kapısı
// veritabanındaki RLS politikalarıdır (bkz. is_admin() ve
// hr_role_job_applications_migration.sql). Rol bilgisi hiçbir zaman
// istemciden gelen veriye değil, profiles tablosuna dayanır.
// ============================================================

// Yalnızca tip; `import type` olmazsa bundler bunu çalışma zamanı
// bağlantısı sanıp "does not provide an export named" hatası verebilir.
import type { UserProfile } from './supabase';

export type AppRole = 'user' | 'editor' | 'agency' | 'hr' | 'call_center' | 'admin' | 'super_admin';

/** Tüm yönetim modüllerine erişebilen roller */
export const ADMIN_ROLES: AppRole[] = ['admin', 'super_admin'];

/** Yönetim paneline (kendi izinli sayfalarıyla) girebilen roller */
export const PANEL_ROLES: AppRole[] = [...ADMIN_ROLES, 'editor', 'agency', 'hr', 'call_center'];

export const isAdminRole = (profile?: UserProfile | null): boolean =>
  !!profile?.role && ADMIN_ROLES.includes(profile.role as AppRole);

export const canAccessAdminPanel = (profile?: UserProfile | null): boolean =>
  !!profile?.role && PANEL_ROLES.includes(profile.role as AppRole);

/** İK rolü: panele girer ama yalnızca kendi modülünü görür */
export const isHrOnlyRole = (profile?: UserProfile | null): boolean =>
  profile?.role === 'hr';

/** İK rolünün girebildiği admin rotaları */
export const HR_ALLOWED_PATHS = ['/admin/job-applications'];

/** Çağrı merkezi rolü: panele girer ama yalnızca canlı desteği görür */
export const isCallCenterOnlyRole = (profile?: UserProfile | null): boolean =>
  profile?.role === 'call_center';

/** Çağrı merkezi rolünün girebildiği admin rotaları */
export const CALL_CENTER_ALLOWED_PATHS = ['/admin/live-chat'];

/** Editör rolü: site içeriğini yönetir; hasta verisi ve sistem ayarları kapalı */
export const isEditorRole = (profile?: UserProfile | null): boolean =>
  profile?.role === 'editor';

/**
 * Editörün girebildiği admin rotaları. Yazma yetkisi veritabanında
 * editor_role_migration.sql ile aynı modüllerin tablolarına verilir;
 * buraya modül eklenirse oradaki tablo listesi de güncellenmelidir.
 * İlk eleman girişten sonra açılan sayfadır.
 */
export const EDITOR_ALLOWED_PATHS = [
  '/admin/home-settings',
  '/admin/hero-slides',
  '/admin/hospitals',
  '/admin/departments',
  '/admin/doctors',
  '/admin/articles',
  '/admin/testimonials',
  '/admin/news',
  '/admin/health-tourism',
  '/admin/contact-info',
  '/admin/management-team',
  '/admin/gebe-okulu',
  '/admin/social-responsibility',
  '/admin/pages',
  '/admin/media',
  '/admin/video-content',
];

/**
 * Ajans rolü: panele girer, yalnızca Kullanıcılar sayfasında kendisine
 * işaretlenen modülleri görür (profiles.allowed_admin_paths).
 */
export const isAgencyRole = (profile?: UserProfile | null): boolean =>
  profile?.role === 'agency';

/**
 * Ajansa verilebilecek modüller — Kullanıcılar sayfasındaki onay
 * kutuları bu listeden çizilir. Editörünkilerle aynı içerik modülleri;
 * hasta verisi ve sistem ayarları bilerek yok. Liste değişirse
 * agency_role_migration.sql (tablo → modül eşlemesi) ve admin-users
 * edge function'ındaki AGENCY_PATHS de güncellenmelidir.
 */
export const AGENCY_MODULES: { path: string; label: string; group: string }[] = [
  { path: '/admin/home-settings', label: 'Ana Sayfa', group: 'Sayfa Yönetimi' },
  { path: '/admin/hero-slides', label: 'Hero Slider', group: 'Sayfa Yönetimi' },
  { path: '/admin/hospitals', label: 'Hastaneler', group: 'Sayfa Yönetimi' },
  { path: '/admin/departments', label: 'Bölümler', group: 'Sayfa Yönetimi' },
  { path: '/admin/doctors', label: 'Doktorlar', group: 'Sayfa Yönetimi' },
  { path: '/admin/articles', label: 'Sağlık Rehberi', group: 'Sayfa Yönetimi' },
  { path: '/admin/testimonials', label: 'Hasta Yorumları', group: 'Sayfa Yönetimi' },
  { path: '/admin/news', label: 'Haberler', group: 'Sayfa Yönetimi' },
  { path: '/admin/health-tourism', label: 'Sağlık Turizmi', group: 'Sayfa Yönetimi' },
  { path: '/admin/contact-info', label: 'İletişim', group: 'Sayfa Yönetimi' },
  { path: '/admin/management-team', label: 'Yönetim Ekibi', group: 'Sayfa Yönetimi' },
  { path: '/admin/gebe-okulu', label: 'Gebe Okulu', group: 'Sayfa Yönetimi' },
  { path: '/admin/social-responsibility', label: 'Sosyal Sorumluluk', group: 'Sayfa Yönetimi' },
  { path: '/admin/pages', label: 'Tüm Sayfalar', group: 'İçerik & Medya' },
  { path: '/admin/media', label: 'Medya Galerisi', group: 'İçerik & Medya' },
  { path: '/admin/video-content', label: 'Video İçerikler', group: 'İçerik & Medya' },
];

/** Ajansın izinli rotaları: atanmış ve hâlâ verilebilir olanlar, menü sırasıyla */
export const agencyPathsFor = (profile?: UserProfile | null): string[] => {
  const granted = profile?.allowed_admin_paths ?? [];
  return AGENCY_MODULES.map((m) => m.path).filter((p) => granted.includes(p));
};

/**
 * Ajansın düzenleyebildiği şubeler (profiles.allowed_hospital_ids).
 * null = şube kısıtı yok: ajans değil ya da ajansa "tüm şubeler"
 * verilmiş. Veritabanı karşılığı: agency_hospital_scope_migration.sql.
 */
export const agencyHospitalIdsFor = (profile?: UserProfile | null): number[] | null => {
  if (!isAgencyRole(profile)) return null;
  const ids = (profile?.allowed_hospital_ids ?? []).map(Number).filter(Number.isFinite);
  return ids.length ? ids : null;
};

/**
 * Kısıtlı rollerin izinli rotaları; tüm panele erişen roller
 * için null. Menü filtresi ve yönlendirme bunu kullanır.
 * Ajansa henüz modül atanmamışsa boş dizi döner.
 */
export const restrictedPathsFor = (profile?: UserProfile | null): string[] | null => {
  if (isEditorRole(profile)) return EDITOR_ALLOWED_PATHS;
  if (isAgencyRole(profile)) return agencyPathsFor(profile);
  if (isHrOnlyRole(profile)) return HR_ALLOWED_PATHS;
  if (isCallCenterOnlyRole(profile)) return CALL_CENTER_ALLOWED_PATHS;
  return null;
};

/** Girişten sonra açılacak sayfa: kısıtlı roller kendi modülüne düşer */
export const landingPathFor = (profile?: UserProfile | null): string =>
  restrictedPathsFor(profile)?.[0] ?? '/admin';

/** Canlı destek operatörü olarak panelde sohbet bildirimi alan roller */
export const canUseLiveChat = (profile?: UserProfile | null): boolean =>
  isAdminRole(profile) || isCallCenterOnlyRole(profile);

export const ROLE_LABELS: Record<AppRole, string> = {
  super_admin: 'Süper Yönetici',
  admin: 'Yönetici',
  editor: 'Editör',
  agency: 'Ajans',
  hr: 'İnsan Kaynakları',
  call_center: 'Çağrı Merkezi',
  user: 'Kullanıcı',
};
