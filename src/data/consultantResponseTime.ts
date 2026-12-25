// Konsültan Hekimin Acil Servise Ortalama Ulaşma Süresi (GKG34) — aylık veriler.
// Kaynak: kalite yönetim sistemi göstergesi. Henüz girilmemiş aylar `null` bırakılır.
// Aylık değer = ulaşma süreleri toplamı (dk) / konsültasyon sayısı.
// Yıl içi değer aynı oranın tüm aylar üzerinden hesaplanmasıdır (aylık değerlerin ortalaması değil).

export type ConsultantResponseTimeData = {
  year: number
  /** Hedef üst sınırı (dk) — süre bu değerin altındaysa "hedef içi" */
  target: number
  /** Ocak → Aralık, 12 eleman; veri girilmemiş ay için null */
  monthly: ({ totalMinutes: number; consultations: number } | null)[]
}

export const consultantResponseTimeBySlug: Record<string, ConsultantResponseTimeData> = {
  'ozel-silivri-anadolu-hastanesi': {
    year: 2026,
    target: 30,
    monthly: [
      { totalMinutes: 7069, consultations: 394 },
      { totalMinutes: 4944, consultations: 277 },
      { totalMinutes: 5435, consultations: 316 },
      { totalMinutes: 7686, consultations: 436 },
      { totalMinutes: 7701, consultations: 416 },
      { totalMinutes: 6930, consultations: 396 },
      { totalMinutes: 11806, consultations: 496 },
      { totalMinutes: 9348, consultations: 512 },
      { totalMinutes: 7826, consultations: 442 },
      { totalMinutes: 7720, consultations: 422 },
      { totalMinutes: 7025, consultations: 409 },
      null,
    ],
  },
}
