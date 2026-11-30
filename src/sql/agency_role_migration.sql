-- ============================================================
-- Ajans (agency) rolü — kullanıcı bazında modül izni
--
-- Ajans kullanıcısı yönetim paneline girer ve YALNIZCA Kullanıcılar
-- sayfasında kendisine işaretlenen menüleri görür. İzinler
-- profiles.allowed_admin_paths sütununda (admin rota listesi) tutulur.
--
-- Menü filtresi istemcide kozmetiktir (src/lib/roles.ts); asıl kapı
-- buradaki "Agency write" politikalarıdır: ajans, bir tabloya ancak o
-- tablonun modülü kendisine işaretlenmişse yazabilir. Mevcut admin ve
-- editör politikalarına DOKUNULMAZ (izin veren politikalar OR'lanır).
--
-- Verilebilecek modüller editörünkilerle aynıdır (içerik modülleri).
-- Hasta verisi, iş başvuruları, canlı destek, kullanıcılar, site
-- ayarları, SEO ajansa VERİLEMEZ — listede yoktur, RLS de izin vermez.
-- Liste değişirse üç yer birlikte güncellenir: bu dosya,
-- src/lib/roles.ts (AGENCY_MODULES) ve
-- supabase/functions/admin-users/index.ts (AGENCY_PATHS).
--
-- SIRA: editor_role_migration.sql ve call_center_role_migration.sql'den
-- SONRA. Idempotent. Çalıştırma: Supabase SQL Editor'a yapıştırıp Run.
-- GERİ ALMA: "Agency write" politikalarını düşürmek yeterli.
--
-- DİKKAT: Bu dosya yeniden çalıştırılırsa "Agency write" politikaları
-- şube kısıtı OLMADAN yeniden kurulur. Ardından
-- agency_hospital_scope_migration.sql de mutlaka yeniden çalıştırılmalı.
-- ============================================================


-- ============================================================
-- 1) profiles.role'e 'agency' değerini tanıt
-- ============================================================
DO $do$
DECLARE
  con_name TEXT;
BEGIN
  FOR con_name IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%role%'
  LOOP
    EXECUTE format('ALTER TABLE public.profiles DROP CONSTRAINT %I', con_name);
  END LOOP;

  ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_role_check
    CHECK (role IN ('user', 'editor', 'agency', 'hr', 'call_center', 'admin', 'super_admin'));
EXCEPTION
  WHEN others THEN
    RAISE NOTICE 'Rol kisiti uygulanamadi (mevcut veride gecersiz rol olabilir): %', SQLERRM;
END $do$;


-- ============================================================
-- 2) Kullanıcı bazında izinli admin rotaları
-- ============================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS allowed_admin_paths TEXT[] NOT NULL DEFAULT '{}';

-- Kullanıcı kendi profil satırını güncelleyebildiği için bu sütun
-- trigger ile korunur: yönetici olmayan API kullanıcısı kendi izin
-- listesini değiştiremez. service_role (admin-users edge function) ve
-- SQL Editor etkilenmez. (Aynı desen: protect_profile_role.)
CREATE OR REPLACE FUNCTION public.protect_profile_admin_paths()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $fn$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.allowed_admin_paths := '{}';
  ELSE
    NEW.allowed_admin_paths := OLD.allowed_admin_paths;
  END IF;

  RETURN NEW;
END $fn$;

DROP TRIGGER IF EXISTS protect_profile_admin_paths ON public.profiles;
CREATE TRIGGER protect_profile_admin_paths
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_admin_paths();


-- ============================================================
-- 3) Yetki fonksiyonu: ajans bu modüle yazabilir mi?
-- ============================================================
CREATE OR REPLACE FUNCTION public.agency_can(p_path TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'agency'
      AND p_path = ANY (p.allowed_admin_paths)
  );
$$;

REVOKE ALL ON FUNCTION public.agency_can(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.agency_can(TEXT) TO authenticated;


-- ============================================================
-- 4) Tablo → modül eşlemesi ve "Agency write" politikaları
-- ============================================================
DO $$
DECLARE
  m RECORD;
BEGIN
  FOR m IN
    SELECT * FROM (VALUES
      ('page_sections',                    '/admin/home-settings'),
      ('pages',                            '/admin/pages'),
      ('hero_slides',                      '/admin/hero-slides'),
      ('hospitals',                        '/admin/hospitals'),
      ('hospital_galleries',               '/admin/hospitals'),
      ('departments',                      '/admin/departments'),
      ('hospital_department_hbys',         '/admin/departments'),
      ('doctors',                          '/admin/doctors'),
      ('health_articles',                  '/admin/articles'),
      ('testimonials',                     '/admin/testimonials'),
      ('news_items',                       '/admin/news'),
      ('contact_info',                     '/admin/contact-info'),
      ('management_team',                  '/admin/management-team'),
      ('gebe_okulu_seminars',              '/admin/gebe-okulu'),
      ('social_responsibility_activities', '/admin/social-responsibility')
    ) AS v(tbl, path)
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = m.tbl
    ) THEN
      RAISE NOTICE 'Tablo yok, atlandı: %', m.tbl;
      CONTINUE;
    END IF;

    EXECUTE format('DROP POLICY IF EXISTS "Agency write" ON public.%I', m.tbl);
    EXECUTE format($f$
      CREATE POLICY "Agency write" ON public.%I
        FOR ALL TO authenticated
        USING (public.agency_can(%L)) WITH CHECK (public.agency_can(%L))
    $f$, m.tbl, m.path, m.path);
  END LOOP;
END $$;


-- ============================================================
-- 5) Sağlık Turizmi belgeleri RPC'si: kapıyı izinli ajansa da aç
--    (gövde editor_role_migration.sql ile aynı; yalnızca yetki satırı)
-- ============================================================
CREATE OR REPLACE FUNCTION public.save_health_tourism_certificates(p_certificates JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
BEGIN
  IF NOT (public.is_editor() OR public.agency_can('/admin/health-tourism')) THEN
    RAISE EXCEPTION 'Bu işlem için editör veya yönetici yetkisi gerekiyor.' USING ERRCODE = '42501';
  END IF;

  IF p_certificates IS NULL OR jsonb_typeof(p_certificates) <> 'array' THEN
    RAISE EXCEPTION 'Belge listesi geçersiz.' USING ERRCODE = '22023';
  END IF;

  UPDATE public.site_settings
  SET health_tourism_certificates = p_certificates,
      updated_at = now()
  WHERE id = (SELECT id FROM public.site_settings ORDER BY id LIMIT 1)
  RETURNING health_tourism_certificates INTO v_result;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'site_settings kaydı bulunamadı.' USING ERRCODE = 'P0002';
  END IF;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.save_health_tourism_certificates(JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_health_tourism_certificates(JSONB) TO authenticated;

NOTIFY pgrst, 'reload schema';


-- ============================================================
-- KONTROL
-- ============================================================

-- Kısıt 'agency' içermeli
SELECT conname, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'public.profiles'::regclass AND contype = 'c';

-- Ajans kullanıcıları ve izinli modülleri
SELECT email, role, allowed_admin_paths
FROM public.profiles
WHERE role = 'agency';
