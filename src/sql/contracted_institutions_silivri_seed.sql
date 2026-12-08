-- ============================================================
-- Özel Silivri Anadolu Hastanesi (hospitals.id = 4) anlaşmalı kurumları
-- Kaynak: hastaneden iletilen "Anlaşmalı Kurumlar" listesi (Aralık 2026).
--
-- Idempotent: aynı hastane + kategori varsa kurum listesi güncellenir.
-- Çalıştırma: npx supabase db query --remote -f <bu dosya>
-- ============================================================

WITH seed(category, display_order, items) AS (
  VALUES
    ('Sigorta Şirketleri', 1, ARRAY[
      'Allianz Sigorta A.Ş.',
      'Axa Sigorta A.Ş.',
      'Anadolu Anonim Türk Sigorta Şirketi',
      'CGM Türkiye Sigorta A.Ş.',
      'Demir Sağlık ve Hayat Sigorta A.Ş.',
      'ANA Sigorta A.Ş.',
      'Ankara Sigorta A.Ş.',
      'Arex Sigorta A.Ş.',
      'Doğa Sigorta A.Ş.',
      'Emaa Sigorta A.Ş.',
      'Ethica Sigorta A.Ş.',
      'Katılım Emeklilik ve Hayat A.Ş.',
      'Magdeburger Sigorta A.Ş.',
      'Neova Katılım Sigorta A.Ş.',
      'Prive Sigorta A.Ş.',
      'Quick Sigorta A.Ş.',
      'Referans Sigorta A.Ş.',
      'Sompo Sigorta A.Ş.',
      'Türk Nippon Sigorta A.Ş.',
      'Unico Sigorta A.Ş.',
      'Zurich Sigorta A.Ş.',
      'Mapfre Sigorta A.Ş.',
      'Medisa Sigorta A.Ş.',
      'Bupa Acıbadem Sigorta A.Ş.',
      'Türkiye Sigorta A.Ş.'
    ]),
    ('Banka, Sandık ve Vakıflar', 2, ARRAY[
      'Akbank T.A.Ş. Mensupları Tekaüt Sandığı Vakfı',
      'Anadolu Anonim Türk Sigorta Şirketi Memurları Emekli Sandığı Vakfı',
      'Türkiye Barolar Birliği Sosyal Yardım ve Dayanışma Fonu',
      'T. Garanti Bankası A.Ş. Emekli ve Yardım Sandığı Vakfı Gen. Müd.',
      'Türkiye Halk Bankası A.Ş. Emekli Sandığı Vakfı',
      'Türkiye Halk Bankası A.Ş. Genel Müdürlüğü',
      'Türkiye İş Bankası A.Ş.',
      'Şekerbank T.A.Ş. Per. Sos. Sig. San. Vakfı',
      'Türk Telekom Sağlık ve Sosyal Yardım Vakfı',
      'TZH Emekli ve Yardım Sandığı Vakfı',
      'T. Vakıflar Bankası Emekli ve Sağlık Yard. Sand. Vakfı',
      'Yapı ve Kredi Bankası A.Ş. Emekli Sandığı Vakfı'
    ]),
    ('Kamu Kurumları ve Resmî Kuruluşlar', 3, ARRAY[
      'Türkiye Büyük Millet Meclisi Milletvekili Hizmetleri Başkanlığı',
      'T.C. Sayıştay Başkanlığı'
    ]),
    ('Asistans Şirketleri', 4, ARRAY[
      'Eurocross A.Ş.',
      'Marm Assistance Destek Hizmetleri A.Ş.',
      'Remed Uluslararası Destek ve Danışmanlık Hizmet Tic. Ltd. Şti.'
    ])
),
updated AS (
  UPDATE public.contracted_institutions c
  SET items = s.items,
      display_order = s.display_order,
      is_active = true,
      updated_at = now()
  FROM seed s
  WHERE c.hospital_id = 4 AND c.category = s.category
  RETURNING c.category
)
INSERT INTO public.contracted_institutions (hospital_id, category, items, display_order, is_active)
SELECT 4, s.category, s.items, s.display_order, true
FROM seed s
WHERE NOT EXISTS (
  SELECT 1 FROM public.contracted_institutions c
  WHERE c.hospital_id = 4 AND c.category = s.category
);
