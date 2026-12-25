import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import MonthlyTrendChart from './MonthlyTrendChart'
import type { ConsultantResponseTimeData } from '../../data/consultantResponseTime'

type Props = {
  data: ConsultantResponseTimeData
}

const ConsultantResponseTimeSection = ({ data }: Props) => {
  const { t, i18n } = useTranslation()
  const lang = i18n.language || 'tr'

  const fmt = useMemo(() => {
    const minutes = new Intl.NumberFormat(lang, {
      style: 'unit',
      unit: 'minute',
      unitDisplay: 'short',
      maximumFractionDigits: 2,
    })
    const num = new Intl.NumberFormat(lang)
    const long = new Intl.DateTimeFormat(lang, { month: 'long' })
    return {
      minutes: (v: number) => minutes.format(v),
      number: (n: number) => num.format(n),
      monthLong: (m: number) => long.format(new Date(data.year, m, 15)),
    }
  }, [lang, data.year])

  const stats = useMemo(() => {
    let totalMinutes = 0
    let consultations = 0
    let latest: { value: number; month: number } | null = null
    const monthly = data.monthly.map((m, month) => {
      if (!m || m.consultations === 0) return null
      totalMinutes += m.totalMinutes
      consultations += m.consultations
      const value = m.totalMinutes / m.consultations
      latest = { value, month }
      return value
    })
    return {
      monthly,
      consultations,
      latest: latest as { value: number; month: number } | null,
      yearToDate: consultations > 0 ? totalMinutes / consultations : 0,
    }
  }, [data.monthly])

  if (!stats.latest) return null

  const values = stats.monthly.filter((v): v is number => v !== null)
  const yStep = 8
  const yMax = Math.ceil((Math.max(data.target, ...values) + 1) / yStep) * yStep
  const diff = data.target - stats.yearToDate

  const chartTitle = t('hospital.consultantResponse.chartTitle', {
    year: data.year,
    defaultValue: 'Aylık ortalama ulaşma süresi ({{year}})',
  })

  const tiles = [
    {
      label: t('hospital.consultantResponse.ytd', 'Yıl içi ortalama'),
      value: fmt.minutes(stats.yearToDate),
      note:
        diff >= 0
          ? t('hospital.consultantResponse.ytdBelow', {
              diff: fmt.minutes(diff),
              defaultValue: 'Hedefin {{diff}} altında',
            })
          : t('hospital.consultantResponse.ytdAbove', {
              diff: fmt.minutes(-diff),
              defaultValue: 'Hedefin {{diff}} üzerinde',
            }),
    },
    {
      label: t('hospital.consultantResponse.latest', 'Son ölçüm'),
      value: fmt.minutes(stats.latest.value),
      note: `${fmt.monthLong(stats.latest.month)} ${data.year}`,
    },
    {
      label: t('hospital.consultantResponse.consultations', 'Konsültasyon'),
      value: fmt.number(stats.consultations),
      note: t('hospital.consultantResponse.consultationsNote', 'Acil servisten istenen toplam konsültasyon'),
    },
    {
      label: t('hospital.consultantResponse.target', 'Kalite hedefi'),
      value: `≤ ${fmt.minutes(data.target)}`,
      note: t('hospital.consultantResponse.targetNote', 'Ortalama ulaşma süresi'),
    },
  ]

  return (
    <section className="py-20 bg-white" aria-labelledby="consultant-response-title">
      <div className="container-custom">
        <div className="max-w-3xl mb-10">
          <h2 id="consultant-response-title" className="text-3xl font-bold text-primary mb-4">
            {t('hospital.consultantResponse.title', 'Acil Serviste Konsültan Hekim Ulaşma Süresi')}
          </h2>
          <p className="text-lg text-slate-700 leading-relaxed">
            {t('hospital.consultantResponse.subtitle', {
              year: data.year,
              defaultValue:
                '{{year}} yılında acil servise çağrılan konsültan hekimlerin hastaya ortalama ulaşma süresi.',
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
            monthly={stats.monthly}
            yMin={0}
            yMax={yMax}
            yStep={yStep}
            formatValue={fmt.minutes}
            target={data.target}
            targetLabel={`${t('hospital.consultantResponse.targetLine', 'Hedef')} ≤ ${fmt.minutes(data.target)}`}
            ariaLabel={t('hospital.consultantResponse.chartAria', {
              year: data.year,
              defaultValue:
                '{{year}} yılı aylık ortalama konsültan hekim ulaşma süresi grafiği. Veriler aşağıdaki tabloda yer alır.',
            })}
            caption={chartTitle}
            monthColumn={t('hospital.consultantResponse.monthCol', 'Ay')}
            valueColumn={t('hospital.consultantResponse.valueCol', 'Ortalama süre')}
          />

          <p className="text-sm text-gray-600 mt-4 px-2">
            {t(
              'hospital.consultantResponse.source',
              'Kaynak: Acil Servis kalite göstergeleri. Sonuçları henüz açıklanmayan aylar grafikte yer almaz.'
            )}
          </p>
        </div>
      </div>
    </section>
  )
}

export default ConsultantResponseTimeSection
