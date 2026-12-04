-- ============================================================
-- Silivri Yönetim Kadrosu — Genel Müdür ve Mesul Müdür
-- ------------------------------------------------------------
-- management_team_hierarchy_migration.sql sonrasında çalıştırılır.
-- Organizasyon şemasının (KU.YD.03) en üst iki seviyesini tamamlar:
--   Genel Müdür / Başkan Vekili  (Mustafa ARKAZ)
--     ├─ Başhekim
--     ├─ Mesul Müdür             (Op. Dr. Ercan YALÇIN, doktor #86)
--     ├─ Genel Müdür Yrd.
--     ├─ BT ve Dijital İş Geliştirme Grup Md.
--     └─ İSG
-- Tekrar çalıştırılabilir (idempotent).
-- ============================================================

-- 1) Genel Müdür / Başkan Vekili — fotoğraf Grup Yönetimi kaydından (id 1) alınır
INSERT INTO public.management_team (name, title, role, hospital_id, image, display_order, is_active)
SELECT 'Mustafa ARKAZ', 'Genel Müdür / Başkan Vekili', 'board', 4,
       (SELECT image FROM public.management_team WHERE id = 1), 0, true
WHERE NOT EXISTS (
  SELECT 1 FROM public.management_team
  WHERE hospital_id = 4 AND role = 'board' AND name = 'Mustafa ARKAZ'
);

-- 2) Mesul Müdür — doktor kaydına bağlı (fotoğraf doktor profilinden gelir)
INSERT INTO public.management_team (name, title, role, hospital_id, doctor_id, display_order, is_active)
SELECT 'Op. Dr. Ercan YALÇIN', 'Mesul Müdür', 'administrative', 4, 86, 5, true
WHERE EXISTS (SELECT 1 FROM public.doctors WHERE id = 86)
  AND NOT EXISTS (
    SELECT 1 FROM public.management_team
    WHERE hospital_id = 4 AND title = 'Mesul Müdür'
  );

-- 3) Şemanın ikinci seviyesi Genel Müdüre bağlanır
UPDATE public.management_team m
SET parent_id = gm.id
FROM (
  SELECT id FROM public.management_team
  WHERE hospital_id = 4 AND role = 'board' AND name = 'Mustafa ARKAZ'
  ORDER BY id LIMIT 1
) gm
WHERE m.hospital_id = 4
  AND m.id <> gm.id
  AND m.parent_id IS NULL
  AND (m.id IN (2, 7, 9, 13) OR m.title = 'Mesul Müdür');

-- Doğrulama
SELECT m.id, m.name, m.title, m.is_active, m.display_order, p.title AS bagli_oldugu
FROM public.management_team m
LEFT JOIN public.management_team p ON p.id = m.parent_id
WHERE m.hospital_id = 4
ORDER BY m.parent_id NULLS FIRST, m.display_order;
