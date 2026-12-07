-- ============================================================
-- 1) Uzm. Dr. Bilal Kaya (doctors.id = 226, Silivri / Radyoloji)
--    Kaynak: https://drbilalkaya.com/hakkimizda
-- 2) Dr. İbrahim Barış Parlak (doctors.id = 77, Silivri / Ağız ve Diş Sağlığı)
--    Ortodontist; bölümün varsayılan tedavi listesi (dolgu, kanal vb.)
--    yerine kendi yaptığı ortodonti işlemleri gösterilir.
--
-- translations alanına dokunulmuyor; EN/AR için site runtime çeviriye düşüyor.
-- Idempotent. Çalıştırma: npx supabase db query --remote -f <bu dosya>
-- ============================================================

UPDATE public.doctors
SET
  specialties = ARRAY[
    'Radyoloji',
    'Girişimsel Radyoloji'
  ],
  treatments  = ARRAY[
    'Girişimsel Radyoloji İşlemleri',
    'MR ve BT Görüntüleme',
    'Ultrason ve Doppler',
    'Organ İğne Biyopsisi',
    'Damar Balon ve Stent Uygulamaları',
    'Varis ve Varikosel Tedavisi',
    'Tümör Ablasyonu ve Embolizasyonu',
    'Port Yerleştirme ve Kateter İşlemleri',
    'Apse Boşaltma (Drenaj) İşlemleri'
  ],
  education = $edu$• Tıp Eğitimi: Hacettepe Üniversitesi Tıp Fakültesi
• Tıpta Uzmanlık: Başkent Üniversitesi Tıp Fakültesi Radyoloji Anabilim Dalı$edu$,
  experience = $exp$• Günümüz: Radyoloji ve Girişimsel Radyoloji - Özel Silivri Anadolu Hastanesi
• Girişimsel Radyoloji - Mersin Ortadoğu Hastanesi
• 2025: Girişimsel Radyoloji - Özel Altın Koza Hastanesi
• 2019 - 2024: Radyoloji ve Girişimsel Radyoloji - Adana Acıbadem Hastanesi
• 2013 - 2019: Radyoloji - Özel Medline Adana Hastanesi
• 2012 - 2013: Radyoloji - Memorial Diyarbakır Hastanesi
• 2011 - 2012: Radyoloji - Siirt Devlet Hastanesi$exp$,
  about = $cv$Uzm. Dr. Bilal Kaya, tıp eğitimini Hacettepe Üniversitesi Tıp Fakültesi'nde, Radyoloji uzmanlık eğitimini Başkent Üniversitesi Tıp Fakültesi Radyoloji Anabilim Dalı'nda tamamlamıştır. 2011 yılından bu yana radyoloji alanında çalışmakta olup görüntüleme eşliğinde uygulanan ameliyatsız girişimsel tedavilere odaklanmaktadır. Hâlen Özel Silivri Anadolu Hastanesi'nde hasta kabul etmektedir.

Girişimsel radyoloji; ultrason, BT ve anjiyografi gibi görüntüleme yöntemlerinin rehberliğinde, ciltte açılan birkaç milimetrelik bir girişten iğne ve kateter yardımıyla uygulanan tedavileri kapsar. İşlemlerin çoğu lokal anestezi altında yapılır. Dr. Kaya; damar tıkanıklıklarından tümör tedavilerine, biyopsiden apse boşaltmaya kadar geniş bir alanda hastaya en uygun ve en az invaziv yöntemin seçilmesini temel ilke olarak benimsemektedir. Tedavi kararı, muayene ve görüntüleme incelemelerinin ardından verilmektedir.

İLGİ ALANLARI
• Girişimsel radyoloji işlemleri
• MR ve BT görüntüleme
• Ultrason ve Doppler
• Organ iğne biyopsisi
• Damar balon ve stent uygulamaları
• Varis ve varikosel tedavisi
• Tümör ablasyonu ve embolizasyonu
• Port yerleştirme ve kateter işlemleri$cv$,
  updated_at = now()
WHERE id = 226
  AND slug = 'uzm-dr-bilal-kaya';

UPDATE public.doctors
SET
  specialties = ARRAY['Ortodonti'],
  treatments  = ARRAY[
    'Ortodontik Muayene ve Kayıt Alma',
    'Sabit Diş Teli (Braket) Uygulamaları (Metal, Şeffaf/Porselen, Lingual)',
    'Şeffaf Plak Tedavisi',
    'Hareketli ve Fonksiyonel Apareyler',
    'Mini Vida ve Ağız Dışı Aparey Uygulamaları',
    'Ortognatik Cerrahi Öncesi ve Sonrası Ortodontik Tedavi',
    'Pekiştirme (Retansiyon) Tedavisi'
  ],
  about = $cv$Dr. İbrahim Barış Parlak, Özel Silivri Anadolu Hastanesi Ağız ve Diş Sağlığı biriminde ortodonti uzmanı (ortodontist) olarak görev yapmaktadır. Dişlerdeki çapraşıklık, boşluk ve çene kapanış bozukluklarını muayene, aparey, tel veya plak uygulamalarıyla düzeltmektedir.

BAŞLICA YAPILAN İŞLEMLER
• Muayene ve Kayıt Alma: Diş dizilimi, çene ilişkisi ve yüz profili incelenir; röntgen, ağız içi/dışı fotoğraflar ve dijital veya klasik ölçüler alınır. Çürük veya diş eti sorunu varsa öncelikli olarak tedavi edilmesi sağlanır.
• Sabit Diş Teli (Braket) Uygulamaları: Dişlere metal, şeffaf/porselen veya dişlerin iç yüzeyine takılan lingual braketler ve ark telleri uygulanır; genellikle ayda bir düzenli kontrollerle ayarlanır.
• Şeffaf Plak Tedavisi: Kişiye özel üretilen, çıkarılabilen şeffaf plaklarla diş hareketleri planlanır ve dişler adım adım hizalanır.
• Hareketli ve Fonksiyonel Apareyler: Özellikle büyüme-gelişim çağındaki çocuklarda çene gelişimini yönlendirmek veya darlıkları genişletmek için takıp çıkarılabilen ya da çene uyumunu destekleyen apareyler kullanılır.
• Yardımcı Uygulamalar ve Ortognatik Cerrahi Hazırlığı: Gerekli vakalarda mini vidalar veya ağız dışı apareylerden destek alınır. Büyüme gelişimini tamamlamış kişilerdeki ileri iskeletsel çene uyumsuzluklarında çene cerrahisi (ortognatik cerrahi) öncesi ve sonrası ortodontik düzenlemeler yapılır.
• Pekiştirme (Retansiyon) Tedavisi: Aktif tedavi bittikten sonra dişlerin eski yerine dönmesini önlemek için sabit pekiştirme teli veya şeffaf pekiştirme plakları uygulanır.$cv$,
  updated_at = now()
WHERE id = 77
  AND slug = 'dr-i-brahim-baris-parlak';
