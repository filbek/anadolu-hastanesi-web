import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, useReducedMotion } from 'framer-motion'
import type { EmployeeSatisfactionData } from '../../data/employeeSatisfaction'

type Props = {
  data: EmployeeSatisfactionData
}

const CHART_HEIGHT = 280
const MARGIN = { top: 34, right: 16, bottom: 12, left: 46 }

const EmployeeSatisfactionSection = ({ data }: Props) => {
  const { t, i18n } = useTranslation()
  const lang = i18n.language || 'tr'
  const reduceMotion = useReducedMotion()
  const gradientId = useId()
  const wrapRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const update = () => setWidth(Math.floor(el.getBoundingClientRect().width))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const fmt = useMemo(() => {
    const p0 = new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 0 })
    const p1 = new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 1 })
    const p2 = new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 2 })
    const num = new Intl.NumberFormat(lang)
    const period = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' })
    return {
      percent: (ratio: number) => p1.format(ratio),
      percentRound: (ratio: number) => p0.format(ratio),
      percentExact: (ratio: number) => p2.format(ratio),
      number: (n: number) => num.format(n),
      period: period.format(new Date(data.year, data.month, 15)),
    }
  }, [lang, data.year, data.month])

  const stats = useMemo(() => {
    const totals = [0, 0, 0, 0, 0]
    data.questions.forEach(q => q.counts.forEach((c, i) => (totals[i] += c)))
    const answers = totals.reduce((a, b) => a + b, 0)
    return {
      answers,
      shares: totals.map(c => (answers > 0 ? c / answers : 0)),
      overall: answers > 0 ? (totals[0] + totals[1]) / answers : 0,
    }
  }, [data.questions])

  if (data.questions.length === 0 || stats.answers === 0) return null

  const options = [
    t('hospital.employeeSatisfaction.stronglyAgree', 'Tamamen katılıyorum'),
    t('hospital.employeeSatisfaction.agree', 'Katılıyorum'),
    t('hospital.employeeSatisfaction.neutral', 'Kararsızım'),
    t('hospital.employeeSatisfaction.disagree', 'Katılmıyorum'),
    t('hospital.employeeSatisfaction.stronglyDisagree', 'Kesinlikle katılmıyorum'),
  ]

  // Geometri — hasta memnuniyeti grafiğiyle aynı görsel dil (gerçek piksel genişliğinde çizilir)
  const yMax = Math.max(20, Math.ceil((Math.max(...stats.shares) * 100) / 20) * 20)
  const yTicks: number[] = []
  for (let v = 0; v <= yMax; v += 20) yTicks.push(v)
  const plotW = Math.max(0, width - MARGIN.left - MARGIN.right)
  const plotH = CHART_HEIGHT - MARGIN.top - MARGIN.bottom
  const slotW = plotW / stats.shares.length
  const x = (i: number) => MARGIN.left + (i + 0.5) * slotW
  const y = (share: number) => MARGIN.top + ((yMax - share * 100) / yMax) * plotH
  const baseY = MARGIN.top + plotH
  const linePath = stats.shares.map((sh, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(sh)}`).join(' ')
  const areaPath = `${linePath} L${x(stats.shares.length - 1)},${baseY} L${x(0)},${baseY} Z`

  const tiles = [
    {
      label: t('hospital.employeeSatisfaction.overall', 'Genel memnuniyet'),
      value: fmt.percentExact(stats.overall),
      note: t('hospital.employeeSatisfaction.overallNote', '“Katılıyorum” ve “Tamamen katılıyorum” yanıtlarının payı'),
    },
    {
      label: t('hospital.employeeSatisfaction.participants', 'Katılımcı'),
      value: fmt.number(data.participants),
      note: t('hospital.employeeSatisfaction.sentNote', {
        formatted: fmt.number(data.sent),
        defaultValue: 'Anket {{formatted}} çalışana gönderildi',
      }),
    },
    {
      label: t('hospital.employeeSatisfaction.participationRate', 'Katılım oranı'),
      value: fmt.percentRound(data.participants / data.sent),
      note: t('hospital.employeeSatisfaction.participationNote', 'Anket gönderilen çalışanlar içinde katılanların payı'),
    },
  ]

  const prev = data.previous
  const compareRows = prev
    ? [
        {
          label: t('hospital.employeeSatisfaction.participantCount', 'Anket katılım sayısı'),
          previous: fmt.number(prev.participants),
          current: fmt.number(data.participants),
        },
        {
          label: t('hospital.employeeSatisfaction.sentCount', 'Anket gönderim sayısı'),
          previous: fmt.number(prev.sent),
          current: fmt.number(data.sent),
        },
        {
          label: t('hospital.employeeSatisfaction.participationRate', 'Katılım oranı'),
          previous: fmt.percentRound(prev.participants / prev.sent),
          current: fmt.percentRound(data.participants / data.sent),
        },
        {
          label: t('hospital.employeeSatisfaction.overall', 'Genel memnuniyet'),
          previous: fmt.percentExact(prev.overallRate / 100),
          current: fmt.percentExact(stats.overall),
        },
      ]
    : []

  return (
    <section className="py-20 bg-neutral/30" aria-labelledby="employee-satisfaction-title">
      <div className="container-custom">
        <div className="max-w-3xl mb-10">
          <h2 id="employee-satisfaction-title" className="text-3xl font-bold text-primary mb-4">
            {t('hospital.employeeSatisfaction.title', 'Çalışan Memnuniyeti')}
          </h2>
          <p className="text-lg text-slate-700 leading-relaxed">
            {t('hospital.employeeSatisfaction.subtitle', {
              period: fmt.period,
              defaultValue: '{{period}} çalışan geri bildirim anketinin sonuçları.',
            })}
          </p>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6 mb-8">
          {tiles.map(tile => (
            <div key={tile.label} className="bg-white border border-gray-100 shadow-sm rounded-3xl p-5 md:p-6">
              <dt className="text-xs md:text-sm font-bold text-gray-600 mb-2">{tile.label}</dt>
              <dd>
                <span className="block text-3xl md:text-4xl font-bold text-primary leading-tight">{tile.value}</span>
                <span className="block text-xs md:text-sm text-gray-600 mt-1">{tile.note}</span>
              </dd>
            </div>
          ))}
        </dl>

        {/* Önceki anketle karşılaştırma */}
        {compareRows.length > 0 && (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-xl shadow-primary/5 p-6 md:p-8 mb-8">
            <h3 className="text-lg font-bold text-gray-800 mb-4">
              {t('hospital.employeeSatisfaction.compareTitle', {
                year: prev?.year,
                defaultValue: '{{year}} yılı ile karşılaştırma',
              })}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-gray-200 text-sm text-gray-600">
                    <th scope="col" className="py-3 pr-4 font-bold">
                      {t('hospital.employeeSatisfaction.metricCol', 'Gösterge')}
                    </th>
                    <th scope="col" className="py-3 px-4 font-bold text-right">
                      {t('hospital.employeeSatisfaction.previous', { year: prev?.year, defaultValue: '{{year}} yılı' })}
                    </th>
                    <th scope="col" className="py-3 pl-4 font-bold text-right text-primary">
                      {fmt.period}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {compareRows.map(row => (
                    <tr key={row.label}>
                      <th scope="row" className="py-3 pr-4 font-normal text-gray-700">{row.label}</th>
                      <td className="py-3 px-4 text-right text-gray-700 tabular-nums">{row.previous}</td>
                      <td className="py-3 pl-4 text-right font-bold text-primary tabular-nums">{row.current}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tüm yanıtların dağılımı */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl shadow-primary/5 p-6 md:p-8">
          <h3 className="text-lg font-bold text-gray-800 mb-1">
            {t('hospital.employeeSatisfaction.distTitle', 'Tüm yanıtların dağılımı')}
          </h3>
          <p className="text-sm text-gray-600 mb-5">
            {t('hospital.employeeSatisfaction.distNote', {
              count: stats.answers,
              formatted: fmt.number(stats.answers),
              defaultValue: 'Toplam {{formatted}} yanıt',
            })}
          </p>

          <div ref={wrapRef} style={{ height: CHART_HEIGHT }}>
            {width > 0 && (
              <svg
                width={width}
                height={CHART_HEIGHT}
                role="img"
                aria-label={t(
                  'hospital.employeeSatisfaction.chartAria',
                  'Tüm yanıtların seçeneklere göre dağılımı grafiği. Veriler aşağıdaki tabloda yer alır.'
                )}
                className="block select-none"
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1A4B87" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#1A4B87" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <g aria-hidden="true">
                  {yTicks.map(v => (
                    <g key={v}>
                      <line x1={MARGIN.left} x2={MARGIN.left + plotW} y1={y(v / 100)} y2={y(v / 100)} stroke="#E5E7EB" strokeWidth={1} />
                      <text x={MARGIN.left - 8} y={y(v / 100)} dy="0.35em" textAnchor="end" fontSize={12} fill="#6B7280">
                        {fmt.percent(v / 100)}
                      </text>
                    </g>
                  ))}
                  <motion.path
                    d={areaPath}
                    fill={`url(#${gradientId})`}
                    initial={reduceMotion ? false : { opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: 0.5 }}
                  />
                  <motion.path
                    d={linePath}
                    fill="none"
                    stroke="#1A4B87"
                    strokeWidth={2.5}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    initial={reduceMotion ? false : { pathLength: 0 }}
                    whileInView={{ pathLength: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                  />
                  {stats.shares.map((share, i) => (
                    <g key={i}>
                      <circle cx={x(i)} cy={y(share)} r={4} fill="#1A4B87" stroke="#fff" strokeWidth={2} />
                      <text
                        x={x(i)}
                        y={y(share) - 11}
                        textAnchor="middle"
                        fontSize={12}
                        fontWeight={700}
                        fill="#1F2937"
                        stroke="#fff"
                        strokeWidth={4}
                        paintOrder="stroke"
                      >
                        {fmt.percent(share)}
                      </text>
                    </g>
                  ))}
                </g>
              </svg>
            )}
          </div>

          {/* X ekseni etiketleri: uzun seçenek adları dar ekranda satır kırabilsin diye HTML */}
          <div
            className="grid text-center text-[10px] sm:text-xs text-gray-600 leading-tight"
            style={{
              gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
              paddingLeft: MARGIN.left,
              paddingRight: MARGIN.right,
            }}
            aria-hidden="true"
          >
            {options.map(option => (
              <span key={option} className="px-0.5" style={{ overflowWrap: 'anywhere' }}>
                {option}
              </span>
            ))}
          </div>

          {/* Ekran okuyucular için grafiğin tablo karşılığı */}
          <table className="sr-only">
            <caption>{t('hospital.employeeSatisfaction.distTitle', 'Tüm yanıtların dağılımı')}</caption>
            <tbody>
              {options.map((option, i) => (
                <tr key={option}>
                  <th scope="row">{option}</th>
                  <td>{fmt.percent(stats.shares[i])}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <p className="text-sm text-gray-600 mt-6">
            {t('hospital.employeeSatisfaction.source', {
              period: fmt.period,
              defaultValue: 'Kaynak: {{period}} Çalışan Geri Bildirim Anketi değerlendirmesi.',
            })}
          </p>
        </div>
      </div>
    </section>
  )
}

export default EmployeeSatisfactionSection
