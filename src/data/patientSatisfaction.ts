// Hasta Deneyimi Anketleri Analizi (GKG10) — aylık hasta memnuniyet oranları.
// Kaynak: kalite yönetim sistemi göstergesi. Henüz girilmemiş aylar `null` bırakılır.
// Aylık oranlar toplanamaz/ortalaması alınamaz; bu yüzden yıl geneli tek bir değer tutulmaz.

export type PatientSatisfactionData = {
  year: number
  /** Hedef alt sınırı (%) — oran bu değerin üzerindeyse "hedef içi" */
  target: number
  /** Ocak → Aralık, 12 eleman; veri girilmemiş ay için null */
  monthly: (number | null)[]
}

export const patientSatisfactionBySlug: Record<string, PatientSatisfactionData> = {
  'ozel-silivri-anadolu-hastanesi': {
    year: 2026,
    target: 85,
    monthly: [98.69, 91.5, 92.35, 94.24, 95.49, 96.07, 91.04, 97.32, 95.49, 100, 99.86, null],
  },
}
