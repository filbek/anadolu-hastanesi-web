-- ============================================================
-- Sosyal Sorumluluk - Faaliyet raporu (PDF) bağlantılarının kaldırılması
--
-- Raporlar siteden kaldırıldı: etkinlik kartındaki "Faaliyet Raporu
-- (PDF)" butonu koddan çıkarıldı, PDF dosyaları
-- public/uploads/sosyal-sorumluluk/ altından silindi. Bu dosya
-- veritabanında kalan (artık hiçbir yerde gösterilmeyen) bağlantıları
-- temizler; çalıştırılması isteğe bağlıdır.
-- report_url sütunu ve admin'deki alan duruyor. Idempotent.
-- ============================================================

UPDATE public.social_responsibility_activities
SET report_url = NULL,
    updated_at = now()
WHERE report_url IS NOT NULL;

-- KONTROL: 0 olmalı
SELECT count(*) AS kalan_rapor_baglantisi
FROM public.social_responsibility_activities
WHERE report_url IS NOT NULL;
