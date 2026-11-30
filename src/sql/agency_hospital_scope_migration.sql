-- ============================================================
-- Ajans rolü — şube (hastane) bazında düzenleme yetkisi
--
-- agency_role_migration.sql ajansa MODÜL izni verir. Bu dosya üstüne
-- ŞUBE kısıtı ekler: profiles.allowed_hospital_ids doluysa ajans,
-- şubeye bağlı modüllerde yalnızca o şubelerin kayıtlarına yazabilir.
--
--   allowed_hospital_ids = '{}'  → tüm şubeler (kısıt yok)
--   allowed_hospital_ids = {4,6} → yalnızca bu şubeler
--
-- Şubeye bağlı tablolar (hospital_id sütunu olanlar): hospitals,
-- doctors, hospital_department_hbys, management_team,
-- gebe_okulu_seminars, social_responsibility_activities, testimonials.
-- Kısıtlı ajans bu tablolarda şubesi boş (grup geneli) kayıtlara da
-- dokunamaz; hastane ekleyemez / silemez, yalnızca kendi şubesinin
-- kaydını günceller.
--
-- Şube ayrımı OLMAYAN modüller (haberler, bölümler, sağlık rehberi,
-- hero slider, sayfalar, iletişim) bu kısıttan etkilenmez; onlara
-- erişim yalnızca modül izniyle belirlenir.
--
-- SIRA: agency_role_migration.sql'den SONRA. O dosya yeniden
-- çalıştırılırsa "Agency write" politikalarını şubesiz haliyle geri
-- kurar; ardından bu dosya da MUTLAKA yeniden çalıştırılmalıdır.
-- Idempotent. Çalıştırma: Supabase SQL Editor'a yapıştırıp Run.
-- ============================================================


-- ============================================================
-- 1) İzinli şubeler sütunu
-- ============================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS allowed_hospital_ids INTEGER[] NOT NULL DEFAULT '{}';

-- Kullanıcı kendi izin listelerini değiştiremesin (modül + şube).
-- agency_role_migration.sql'deki fonksiyonun şube sütununu da koruyan hali.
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
    NEW.allowed_hospital_ids := '{}';
  ELSE
    NEW.allowed_admin_paths := OLD.allowed_admin_paths;
    NEW.allowed_hospital_ids := OLD.allowed_hospital_ids;
  END IF;

  RETURN NEW;
END $fn$;


-- ============================================================
-- 2) Yetki fonksiyonları
-- ============================================================

-- Ajans bu şubenin kaydına yazabilir mi? Şube kısıtı yoksa her zaman
-- evet; kısıt varsa şube listede olmalı (NULL şube → hayır).
CREATE OR REPLACE FUNCTION public.agency_hospital_ok(p_hospital_id BIGINT)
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
      AND (
        cardinality(p.allowed_hospital_ids) = 0
        OR p_hospital_id = ANY (p.allowed_hospital_ids::BIGINT[])
      )
  );
$$;

-- Ajansın şube kısıtı yok mu? (hastane ekleme / silme için)
CREATE OR REPLACE FUNCTION public.agency_all_hospitals()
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
      AND cardinality(p.allowed_hospital_ids) = 0
  );
$$;

REVOKE ALL ON FUNCTION public.agency_hospital_ok(BIGINT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.agency_all_hospitals() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.agency_hospital_ok(BIGINT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.agency_all_hospitals() TO authenticated;


-- ============================================================
-- 3) Şubeye bağlı tablolarda "Agency write" → modül + şube
-- ============================================================
DO $$
DECLARE
  m RECORD;
BEGIN
  FOR m IN
    SELECT * FROM (VALUES
      ('doctors',                          '/admin/doctors'),
      ('hospital_department_hbys',         '/admin/departments'),
      ('management_team',                  '/admin/management-team'),
      ('gebe_okulu_seminars',              '/admin/gebe-okulu'),
      ('social_responsibility_activities', '/admin/social-responsibility'),
      ('testimonials',                     '/admin/testimonials')
    ) AS v(tbl, path)
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = m.tbl AND column_name = 'hospital_id'
    ) THEN
      RAISE NOTICE 'Tablo ya da hospital_id sütunu yok, atlandı: %', m.tbl;
      CONTINUE;
    END IF;

    EXECUTE format('DROP POLICY IF EXISTS "Agency write" ON public.%I', m.tbl);
    EXECUTE format($f$
      CREATE POLICY "Agency write" ON public.%I
        FOR ALL TO authenticated
        USING (public.agency_can(%L) AND public.agency_hospital_ok(hospital_id))
        WITH CHECK (public.agency_can(%L) AND public.agency_hospital_ok(hospital_id))
    $f$, m.tbl, m.path, m.path);
  END LOOP;
END $$;

-- Hastaneler: şube kısıtı olmayan ajans tam yetkili; kısıtlı ajans
-- yalnızca kendi şubesinin kaydını GÜNCELLER (ekleme / silme yok).
DROP POLICY IF EXISTS "Agency write" ON public.hospitals;
CREATE POLICY "Agency write" ON public.hospitals
  FOR ALL TO authenticated
  USING (public.agency_can('/admin/hospitals') AND public.agency_all_hospitals())
  WITH CHECK (public.agency_can('/admin/hospitals') AND public.agency_all_hospitals());

DROP POLICY IF EXISTS "Agency update own branch" ON public.hospitals;
CREATE POLICY "Agency update own branch" ON public.hospitals
  FOR UPDATE TO authenticated
  USING (public.agency_can('/admin/hospitals') AND public.agency_hospital_ok(id))
  WITH CHECK (public.agency_can('/admin/hospitals') AND public.agency_hospital_ok(id));

NOTIFY pgrst, 'reload schema';


-- ============================================================
-- KONTROL
-- ============================================================
SELECT tablename, policyname, cmd, qual
FROM pg_policies
WHERE schemaname = 'public' AND policyname LIKE 'Agency%'
ORDER BY tablename, policyname;

SELECT email, allowed_admin_paths, allowed_hospital_ids
FROM public.profiles
WHERE role = 'agency';
