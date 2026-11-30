-- ============================================================
-- İçerik tabloları — yazma yetkisini kilitle
--
-- SORUN: rls_hardening_migration.sql bu tabloları kapsamıyordu.
--   * hospitals, doctors, departments, pages, contact_info:
--     RLS hiç açık değildi ve anon'un UPDATE/DELETE yetkisi vardı.
--     Anon anahtarı site paketinin içinde herkese açık olduğundan,
--     giriş yapmamış biri bile bu tabloları değiştirip silebiliyordu.
--   * gebe_okulu_seminars, health_articles, hero_slides: giriş yapmış
--     HERKES (siteye üye olan ziyaretçi dahil) yazabiliyordu.
--   * hospital_department_hbys: rol kısıtı olmayan "true" politikası.
-- Bu yüzden editör / ajans modül ve şube kısıtları ("Editors write",
-- "Agency write") bu tablolarda fiilen işlemiyordu.
--
-- ÇÖZÜM: Okuma olduğu gibi açık kalır (site anonim çalışıyor). Yazma
-- yalnızca yönetici + mevcut "Editors write" / "Agency write"
-- politikalarıyla mümkün olur.
--
-- SIRA: editor_role_migration.sql, agency_role_migration.sql ve
-- agency_hospital_scope_migration.sql'den SONRA. Idempotent.
--
-- GERİ ALMA (acil durumda, tablo başına):
--   ALTER TABLE public.<tablo> DISABLE ROW LEVEL SECURITY;
-- ============================================================

DO $$
DECLARE
  t TEXT;
  pol RECORD;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'hospitals',
    'doctors',
    'departments',
    'pages',
    'contact_info',
    'gebe_okulu_seminars',
    'health_articles',
    'hero_slides',
    'hospital_department_hbys'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = t
    ) THEN
      RAISE NOTICE 'Tablo yok, atlandı: %', t;
      CONTINUE;
    END IF;

    -- Rol bazlı olmayan eski yazma politikalarını kaldır. Okuma (SELECT)
    -- politikalarına ve rol bazlı yazma politikalarına dokunulmaz.
    FOR pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = t
        AND cmd <> 'SELECT'
        AND policyname NOT IN ('Admins write', 'Editors write', 'Agency write', 'Agency update own branch')
    LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', pol.policyname, t);
    END LOOP;

    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);

    -- Okuma politikası hiç yoksa (RLS'i yeni açılan tablolar) eskisi
    -- gibi herkese açık bırak; varsa mevcut okuma kuralı korunur.
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = t AND cmd = 'SELECT'
    ) THEN
      EXECUTE format('CREATE POLICY "Public read" ON public.%I FOR SELECT USING (true)', t);
    END IF;

    EXECUTE format('DROP POLICY IF EXISTS "Admins write" ON public.%I', t);
    EXECUTE format($f$
      CREATE POLICY "Admins write" ON public.%I
        FOR ALL TO authenticated
        USING (public.is_admin()) WITH CHECK (public.is_admin())
    $f$, t);

    EXECUTE format('REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.%I FROM anon', t);
    EXECUTE format('GRANT SELECT ON public.%I TO anon', t);
  END LOOP;
END $$;

NOTIFY pgrst, 'reload schema';

-- KONTROL: RLS açık olmalı; yazma politikaları yalnızca rol bazlı olmalı
SELECT c.relname AS tablo, c.relrowsecurity AS rls,
       (SELECT string_agg(p.policyname || ' [' || p.cmd || ']', ', ' ORDER BY p.policyname)
          FROM pg_policies p
         WHERE p.schemaname = 'public' AND p.tablename = c.relname) AS politikalar
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN ('hospitals', 'doctors', 'departments', 'pages', 'contact_info',
                    'gebe_okulu_seminars', 'health_articles', 'hero_slides', 'hospital_department_hbys')
ORDER BY 1;
