-- ============================================================
-- Sosyal Sorumluluk - Emekliler Haftası Sağlıklı Yaşam Buluşması
-- (Silivri / Prof. Dr. Hakan Koyuncu - idrar yolları ve prostat
-- sağlığı söyleşisi, T.C. Çatalca Belediyesi Emekli Lokali)
--
-- Metin mevzuata uygun, bilgilendirme amaçlı yazıldı: randevu/telefon
-- çağrısı, fiyat, kampanya, slogan, tedavi vaadi yok.
-- Görseller ve rapor sitenin /uploads/sosyal-sorumluluk/ klasöründedir.
-- Yalnızca konuşmacı ve plaket/çiçek takdimi kareleri kullanıldı;
-- dinleyicilerin yakın plan fotoğrafları (KVKK) siteye alınmadı.
--
-- event_date bilinmediği için NULL bırakıldı. Tarih netleşince:
--   UPDATE public.social_responsibility_activities
--   SET event_date = DATE 'YYYY-AA-GG', updated_at = now()
--   WHERE title = 'Emekliler Haftası Sağlıklı Yaşam Buluşması';
--
-- gallery_images ve report_url sütunları kendi migration'larıyla da
-- eklenir; burada IF NOT EXISTS ile eklenir ki sıra fark etmesin.
-- Idempotent. Supabase SQL Editor'a yapıştırıp Run.
-- ============================================================

ALTER TABLE public.social_responsibility_activities
  ADD COLUMN IF NOT EXISTS gallery_images TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE public.social_responsibility_activities
  ADD COLUMN IF NOT EXISTS report_url TEXT;

NOTIFY pgrst, 'reload schema';

INSERT INTO public.social_responsibility_activities
  (title, description, image, gallery_images, report_url, event_date, hospital_id, is_active, display_order)
SELECT
  'Emekliler Haftası Sağlıklı Yaşam Buluşması',
  E'Emekliler Haftası kapsamında T.C. Çatalca Belediyesi tarafından düzenlenen Sağlıklı Yaşam Buluşması''na Silivri Anadolu Hastanesi olarak katkı sunduk.\n\nÇatalca Belediyesi Emekli Lokali''nde gerçekleştirilen söyleşide, hastanemiz Üroloji Uzmanı Prof. Dr. Hakan Koyuncu şu konularda katılımcıları bilgilendirdi:\n• İleri yaşta idrar yolları sağlığı\n• İleri yaşta prostat sağlığı\n\nPrograma Çatalca Belediye Başkan Yardımcıları Ayhan Tutun ve Burak Tan da katıldı. Söyleşinin ardından Prof. Dr. Hakan Koyuncu''ya teşekkür plaketi takdim edildi.\n\nSosyal sorumluluk anlayışımız doğrultusunda, toplum sağlığını önceleyen farkındalık ve bilgilendirme çalışmalarımızı sürdürmeyi amaçlıyoruz. İş birliği için T.C. Çatalca Belediyesi''ne teşekkür ederiz.\n\nGörseller: T.C. Çatalca Belediyesi',
  '/uploads/sosyal-sorumluluk/emekliler-haftasi-saglikli-yasam-bulusmasi-1.jpg',
  ARRAY[
    '/uploads/sosyal-sorumluluk/emekliler-haftasi-saglikli-yasam-bulusmasi-2.jpg',
    '/uploads/sosyal-sorumluluk/emekliler-haftasi-saglikli-yasam-bulusmasi-3.jpg',
    '/uploads/sosyal-sorumluluk/emekliler-haftasi-saglikli-yasam-bulusmasi-4.jpg'
  ],
  '/uploads/sosyal-sorumluluk/emekliler-haftasi-saglikli-yasam-bulusmasi-faaliyet-raporu.pdf',
  NULL,
  (SELECT id FROM public.hospitals WHERE slug = 'ozel-silivri-anadolu-hastanesi'),
  true,
  (SELECT COALESCE(MAX(display_order), 0) + 1 FROM public.social_responsibility_activities)
WHERE NOT EXISTS (
  SELECT 1 FROM public.social_responsibility_activities
  WHERE title = 'Emekliler Haftası Sağlıklı Yaşam Buluşması'
);

-- KONTROL: 1 satır, hospital_id ve report_url dolu olmalı
SELECT id, title, event_date, hospital_id, report_url, array_length(gallery_images, 1) AS gallery_count
FROM public.social_responsibility_activities
WHERE title = 'Emekliler Haftası Sağlıklı Yaşam Buluşması';
