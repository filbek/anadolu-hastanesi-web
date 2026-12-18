-- ============================================================
-- Uzm. Dr. Faik Üçüncü (doctors.id = 110, Silivri / Fiziksel Tıp ve Rehabilitasyon)
-- Profil içeriği: hekimin ilettiği özgeçmiş (faik-üçüncü-cv.docx)
--
-- Kişisel veriler (adres, telefon, kişisel e-posta, doğum tarihi/yeri,
-- medeni hal) bilinçli olarak alınmadı. translations alanına dokunulmuyor;
-- EN/AR için site runtime çeviriye düşüyor (useLocalizedList).
-- Idempotent. Çalıştırma: npx supabase db query --remote -f <bu dosya>
-- ============================================================

UPDATE public.doctors
SET
  languages   = ARRAY['İngilizce', 'Almanca'],
  specialties = ARRAY[
    'Kas İskelet Ultrasonografisi',
    'Enjeksiyon Uygulamaları',
    'Manuel Terapi',
    'Ozon Tedavisi ve PRP',
    'Romatizmal Hastalıklar',
    'Lipödem ve Lenfödem',
    'Skolyoz',
    'Ortopedik ve Nörolojik Rehabilitasyon'
  ],
  treatments  = ARRAY[
    'Ultrason Eşliğinde Enjeksiyon Uygulamaları',
    'Manuel Terapi',
    'Ozon Tedavisi',
    'PRP Uygulamaları',
    'Lipödem ve Lenfödem Tedavisi',
    'Skolyoz Rehabilitasyonu',
    'Ortopedik Rehabilitasyon',
    'Nörolojik Rehabilitasyon'
  ],
  education = $edu$• Lise: Araklı Lisesi, Trabzon
• Tıp Eğitimi: İstanbul Üniversitesi Cerrahpaşa Tıp Fakültesi (1995 - 2001)
• Tıpta Uzmanlık: Karadeniz Teknik Üniversitesi Tıp Fakültesi Fiziksel Tıp ve Rehabilitasyon Anabilim Dalı (2002 - 2007)
• Yabancı Dil: İngilizce (İyi), Almanca (Orta)$edu$,
  experience = $exp$• Hâlen: Özel Silivri Anadolu Hastanesi
• 2017 - 2018: Özel Doğu Anadolu Hastanesi, Elazığ
• 2011 - 2017: Özel Melid Park Hastanesi, Malatya
• 2008 - 2011: Yozgat Devlet Hastanesi$exp$,
  about = $cv$Uzm. Dr. Faik Üçüncü, 2001 yılında İstanbul Üniversitesi Cerrahpaşa Tıp Fakültesi'nden mezun olmuş, uzmanlık eğitimini 2002 - 2007 yılları arasında Karadeniz Teknik Üniversitesi Tıp Fakültesi Fiziksel Tıp ve Rehabilitasyon Anabilim Dalı'nda tamamlamıştır. Yozgat Devlet Hastanesi, Özel Melid Park Hastanesi (Malatya) ve Özel Doğu Anadolu Hastanesi'nde (Elazığ) görev yapmış olup hâlen Özel Silivri Anadolu Hastanesi'nde Fiziksel Tıp ve Rehabilitasyon Uzmanı olarak hasta kabul etmektedir.

UZMANLIK ALANLARI
• Kas İskelet Ultrasonografisi
• Enjeksiyon Uygulamaları
• Manuel Terapi
• Ozon Tedavisi ve PRP
• Romatizmal Hastalıklar
• Lipödem ve Lenfödem
• Skolyoz
• Ortopedik ve Nörolojik Rehabilitasyon

MAKALELER
• Ucuncu F, Capkin E, Karkucak M, Ozden G, Cakirbay H, Tosun M, Guler M. A comparison of the effectiveness of landmark-guided injections and ultrasonography guided injections for shoulder pain. Clin J Pain. 2009 Nov-Dec;25(9):786-9.
• Serdaroğlu M, Capkin E, Üçüncü F, Tosun M. Case report of a patient with osteopoikilosis. Rheumatol Int. 2007 May;27(7):683-6.
• Tosun M, Ucuncu F. Pulmonary Rehabilitation. Clinical Actual Medicine Physical Therapy and Rehabilitation Special Issue/4, August-September 2004, s. 66-77.

KONGRE, SEMİNER VE EĞİTİMLER
• 2. Ulusal Romatizmal Hastalıklar Kongresi, 26-30 Nisan 2006
• Kas-İskelet Ultrasonografi Kursu, Antalya, 2006
• İş Hayatında ve Sosyal Yaşamda İmajın Önemi, 5 Nisan 2008
• 3. Ulusal Romatizmal Hastalıklar Kongresi, 14-18 Mayıs 2008
• Servikal Bölge Sorunlarında Manuel Tanı ve Tedavi Kursu, 23 Mart 2013
• Özel Enjeksiyon Yöntemleri ve Ultrasonografi Kursu, 26-28 Nisan 2013
• Temel Ozon Tedavisi ve PRP Uygulamaları, 8-9 Haziran 2013
• Sağlık Bakanlığı GETAT Ozon Tedavisi, 2026
• Lipödem Temel Klinik Eğitimi, 2026
• "Lipödem: Tanıdan Tedaviye Güncel Yaklaşımlar" Kursu, Ankara, 2026
• Skolyoz Kampı, 2026$cv$,
  updated_at = now()
WHERE id = 110
  AND slug = 'uzm-dr-faik-ucuncu';
