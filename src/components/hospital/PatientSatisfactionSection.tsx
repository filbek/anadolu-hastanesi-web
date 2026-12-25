import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import MonthlyTrendChart from './MonthlyTrendChart'
import type { PatientSatisfactionData } from '../../data/patientSatisfaction'

type Props = {
  data: PatientSatisfactionData
}

const PatientSatisfactionSection = ({ data }: Props) => {
  const { t, i18n } = useTranslation()
  const lang = i18n.language || 'tr'

  const fmt = useMemo(() => {
    const percent = new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 2 })
    const long = new Intl.DateTimeFormat(lang, { month: 'long' })
    return {
      percent: (v: number) => percent.format(v / 100),
      monthLong: (m: number) => long.format(new Date(data.year, m, 15)),
    }
  }, [lang, data.year])

  const points = useMemo(
    () =>
      data.monthly
        .map((value, month) => ({ value, month }))
        .filter((p): p is { value: number; month: number } => p.value !== null),
    [data.monthly]
  )

  if (points.length === 0) return null

  const latest = points[points.length - 1]
  const highest = points.reduce((a, b) => (b.value > a.value ? b : a))
  const onTarget = points.filter(p => p.value >= data.target).length
  const minValue = Math.min(data.target, ...points.map(p => p.value))
  const yMin = Math.max(0, Math.floor((minValue - 5) / 5) * 5)

  const chartTitle = t('hospital.satisfaction.chartTitle', {
    year: data.year,
    defaultValue: 'Aylık hasta memnuniyet oranı ({{year}})',
  })

  const tiles = [
    {
      label: t('hospital.satisfaction.latest', 'Son ölçüm'),
      value: fmt.percent(latest.value),
      note: `${fmt.monthLong(latest.month)} ${data.year}`,
    },
    {
      label: t('hospital.satisfaction.highest', 'En yüksek ay'),
      value: fmt.percent(highest.value),
      note: `${fmt.monthLong(highest.month)} ${data.year}`,
    },
    {
      label: t('hospital.satisfaction.onTarget', 'Hedefin üzerindeki ay'),
      value: `${onTarget} / ${points.length}`,
      note: t('hospital.satisfaction.onTargetNote', 'Ölçüm yapılan aylar içinde'),
    },
    {
      label: t('hospital.satisfaction.target', 'Kalite hedefi'),
      value: `≥ ${fmt.percent(data.target)}`,
      note: t('hospital.satisfaction.targetNote', 'Aylık memnuniyet oranı'),
    },
  ]

  return (
    <section className="py-20 bg-white" aria-labelledby="patient-satisfaction-title">
      <div className="container-custom">
        <div className="max-w-3xl mb-10">
          <h2 id="patient-satisfaction-title" className="text-3xl font-bold text-primary mb-4">
            {t('hospital.satisfaction.title', 'Hasta Memnuniyeti')}
          </h2>
          <p className="text-lg text-slate-700 leading-relaxed">
            {t('hospital.satisfaction.subtitle', {
              year: data.year,
              defaultValue: '{{year}} yılı hasta deneyimi anketlerinin aylık sonuçları.',
            })}
          </p>
        </div>

        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
          {tiles.map(tile => (
            <div key={tile.label} className="bg-primary/5 border border-primary/10 rounded-3xl p-5 md:p-6">
              <dt className="text-xs md:text-sm font-bold text-gray-600 mb-2">{tile.label}</dt>
              <dd>
                <span className="block text-2xl md:text-4xl font-bold text-primary leading-tight">{tile.value}</span>
                <span className="block text-xs md:text-sm text-gray-600 mt-1">{tile.note}</span>
              </dd>
            </div>
          ))}
        </dl>

        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl shadow-primary/5 p-4 md:p-8">
          <h3 className="text-lg font-bold text-gray-800 mb-4 px-2">{chartTitle}</h3>

          <MonthlyTrendChart
            year={data.year}
            monthly={data.monthly}
            yMin={yMin}
            yMax={100}
            yStep={5}
            formatValue={fmt.percent}
            target={data.target}
            targetLabel={`${t('hospital.satisfaction.targetLine', 'Hedef')} ≥ ${fmt.percent(data.target)}`}
            ariaLabel={t('hospital.satisfaction.chartAria', {
              year: data.year,
              defaultValue: '{{year}} yılı aylık hasta memnuniyet oranı grafiği. Veriler aşağıdaki tabloda yer alır.',
            })}
            caption={chartTitle}
            monthColumn={t('hospital.satisfaction.monthCol', 'Ay')}
            valueColumn={t('hospital.satisfaction.rateCol', 'Memnuniyet oranı')}
          />

          <p className="text-sm text-gray-600 mt-4 px-2">
            {t(
              'hospital.satisfaction.source',
              'Kaynak: Hasta Deneyimi Anketleri Analizi. Sonuçları henüz açıklanmayan aylar grafikte yer almaz.'
            )}
          </p>
        </div>
      </div>
    </section>
  )
}

export default PatientSatisfactionSection
