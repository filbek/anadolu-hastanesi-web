-- ============================================================
-- Yönetim Kadrosu — Organizasyon şeması hiyerarşisi
-- ------------------------------------------------------------
-- Her üyeye "bağlı olduğu yönetici" (parent_id) alanı ekler.
-- "Yönetim Kadromuz" sayfası, bir sekmede en az bir üyenin
-- parent_id'si doluysa o sekmeyi organizasyon şemasındaki
-- hiyerarşiye göre (üst yönetici -> bağlı yöneticiler) çizer;
-- hiç dolu değilse eski görünüm (Tıbbi / İdari) korunur.
--
-- Bağlantılar Admin > Yönetim Ekibi > "Bağlı Olduğu Yönetici"
-- alanından değiştirilebilir.
--
-- Kaynak: Organizasyon Şeması KU.YD.03, Rev. 12 (26.11.2026)
--   Genel Müdür
--     ├─ Hastane Başhekimi
--     │    ├─ Başhekim Yardımcıları
--     │    ├─ Hasta Bakım Hizmetleri Müdürü
--     │    └─ Kalite Yönetim Müdürü
--     ├─ Mesul Müdür
--     ├─ Genel Müdür Yrd.
--     │    ├─ Misafir (Otelcilik) Hizmetleri Müdürü
--     │    ├─ Destek Hizmetleri Müdürü
--     │    └─ Muhasebe / Finans (Mali İşler)
--     ├─ Bilgi Teknolojileri ve Dijital İş Geliştirme Grup Md.
--     └─ İSG
-- ============================================================

ALTER TABLE public.management_team
  ADD COLUMN IF NOT EXISTS parent_id INTEGER
  REFERENCES public.management_team(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_management_team_parent
  ON public.management_team(parent_id);

-- ── Şimdilik yalnızca Silivri (hospital_id = 4) ──────────────
-- Başhekime (id 2) bağlı: başhekim yardımcıları, hasta bakım
-- hizmetleri (başhemşire) ve kalite yönetim müdürü.
UPDATE public.management_team
SET parent_id = 2
WHERE hospital_id = 4
  AND id <> 2
  AND role IN ('assistant_chief', 'health_care_manager', 'quality_management_manager')
  AND EXISTS (SELECT 1 FROM public.management_team p
              WHERE p.id = 2 AND p.hospital_id = 4 AND p.role = 'chief_physician');

-- Genel Müdür Yardımcısına (id 7) bağlı: mali işler, otelcilik
-- (misafir) hizmetleri ve destek hizmetleri müdürleri.
UPDATE public.management_team
SET parent_id = 7
WHERE hospital_id = 4
  AND id IN (10, 11, 12)
  AND EXISTS (SELECT 1 FROM public.management_team p
              WHERE p.id = 7 AND p.hospital_id = 4 AND p.role = 'general_manager_deputy');

-- Başhekim (2), Genel Müdür Yrd. (7), BT Grup Md. (9) ve İSG (13)
-- şemada aynı (en üst) seviyededir; parent_id NULL kalır.

-- Doğrulama
SELECT m.id, m.name, m.title, m.is_active, p.title AS bagli_oldugu
FROM public.management_team m
LEFT JOIN public.management_team p ON p.id = m.parent_id
WHERE m.hospital_id = 4
ORDER BY m.parent_id NULLS FIRST, m.display_order;
