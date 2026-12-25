// Çalışan Geri Bildirim Anketi değerlendirmesi — soru bazında yanıt sayıları.
// Kaynak: "2026 Çalışan Geri Bildirim Anketi değerlendirmesi.xlsx" (kategori bazında sayfası).
// Yalnızca toplu sayılar tutulur; çalışanların serbest metin önerileri siteye alınmaz.
// Memnuniyet oranı = (Tamamen katılıyorum + Katılıyorum) / toplam yanıt.

/** [Tamamen katılıyorum, Katılıyorum, Kararsızım, Katılmıyorum, Kesinlikle katılmıyorum] */
export type LikertCounts = [number, number, number, number, number]

export type EmployeeSatisfactionData = {
  /** Anketin uygulandığı dönem */
  year: number
  /** 0 = Ocak */
  month: number
  participants: number
  /** Anketin gönderildiği çalışan sayısı */
  sent: number
  /** Bir önceki anketin özet sonuçları (karşılaştırma için) */
  previous?: { year: number; participants: number; sent: number; overallRate: number }
  questions: { text: string; counts: LikertCounts }[]
}

export const employeeSatisfactionBySlug: Record<string, EmployeeSatisfactionData> = {
  'ozel-silivri-anadolu-hastanesi': {
    year: 2026,
    month: 5,
    participants: 281,
    sent: 448,
    previous: { year: 2025, participants: 337, sent: 516, overallRate: 78.37 },
    questions: [
      { text: 'Aldığım eğitime uygun bir bölümde çalışıyorum.', counts: [173, 56, 30, 18, 4] },
      { text: 'Çalışma ortamı ve koşulları ile ilgili yapılacak düzenlemelerde görüşüme başvurulur.', counts: [117, 88, 38, 25, 13] },
      { text: 'Çalışma ortamım rahat çalışabileceğim biçimde düzenlenmiştir.', counts: [125, 79, 32, 32, 13] },
      { text: 'Çalıştığım bölümde çalışan güvenliği ile ilgili tedbirler alınmıştır.', counts: [142, 81, 25, 24, 9] },
      { text: 'Çalıştığım ortamda kendimi güvende hissederim.', counts: [149, 77, 27, 18, 10] },
      { text: 'Yönetim, çalışan güvenliği konusunda iyileştirme faaliyetleri yapmaktadır.', counts: [138, 83, 31, 15, 14] },
      { text: 'Yönetim, çalışan güvenliği ile ilgili uygunsuzlukların giderilmesi için çalışanlar ile iş birliği yapmaktadır.', counts: [131, 80, 27, 27, 16] },
      { text: 'Yöneticilere sorun, görüş ve önerilerimi iletme imkânı bulurum.', counts: [153, 73, 27, 19, 9] },
      { text: 'Görev alanım ile ilgili görüş ve önerilerim dikkate alınır.', counts: [130, 84, 31, 25, 11] },
      { text: 'İhtiyacım olduğunda izin alabilirim.', counts: [163, 102, 8, 5, 3] },
      { text: 'Performansım hakkında geri bildirim alırım.', counts: [138, 76, 34, 18, 15] },
      { text: 'İşimi en iyi şekilde yapabilmem için gerekli malzeme ve cihaz temin edilir.', counts: [179, 60, 21, 17, 4] },
      { text: 'İşimde kendimi geliştirebilmem için eğitim fırsatları sunulur.', counts: [183, 39, 14, 29, 16] },
      { text: 'Çalıştığım ortamda kendimi değerli hissederim.', counts: [112, 92, 31, 34, 12] },
      { text: 'Yönetim, çalışanların motivasyonu konusunda duyarlıdır.', counts: [170, 38, 18, 27, 28] },
      { text: 'Son bir yıl içinde fiziksel şiddete maruz kalmadım.', counts: [223, 17, 16, 10, 15] },
      { text: 'Son bir yıl içinde sözel şiddete maruz kalmadım.', counts: [159, 73, 20, 22, 7] },
      { text: 'Son bir yıl içinde yönetici kaynaklı psikolojik şiddete (mobbing) maruz kalmadım.', counts: [166, 65, 31, 15, 4] },
      { text: 'Son bir yıl içinde personel kaynaklı psikolojik şiddete (mobbing) maruz kalmadım.', counts: [174, 54, 38, 7, 8] },
      { text: 'Çalıştığım sağlık kuruluşunu arkadaşlarıma çalışma ortamı olarak tavsiye ederim.', counts: [165, 78, 15, 5, 18] },
      { text: 'Tedavi olabilmeleri için aileme ve arkadaşlarıma tavsiye ederim.', counts: [200, 51, 12, 10, 8] },
    ],
  },
}
