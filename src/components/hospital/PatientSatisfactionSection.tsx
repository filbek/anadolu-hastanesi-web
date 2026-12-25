import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, useReducedMotion } from 'framer-motion'
import { FaSmile } from 'react-icons/fa'
import type { PatientSatisfactionData } from '../../data/patientSatisfaction'

type Props = {
  data: PatientSatisfactionData
}

const CHART_HEIGHT = 300
const MARGIN = { top: 34, right: 16, bottom: 34, left: 46 }

const PatientSatisfactionSection = ({ data }: Props) => {
  const { t, i18n } = useTranslation()
  const reduceMotion = useReducedMotion()
  const gradientId = useId()
  const wrapRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [active, setActive] = useState<number | null>(null)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const update = () => setWidth(Math.floor(el.getBoundingClientRect().width))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const lang = i18n.language || 'tr'

  const fmt = useMemo(() => {
    const percent = new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 2 })
    const short = new Intl.DateTimeFormat(lang, { month: 'short' })
    const long = new Intl.DateTimeFormat(lang, { month: 'long' })
    return {
      percent: (v: number) => percent.format(v / 100),
      monthShort: (m: number) => short.format(new Date(data.year, m, 15)),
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
  const yMax = 100
  const yTicks: number[] = []
  for (let v = yMin; v <= yMax; v += 5) yTicks.push(v)

  // Geometri (gerçek piksel genişliğinde çizilir; yazılar ölçeklenip küçülmez)
  const plotW = Math.max(0, width - MARGIN.left - MARGIN.right)
  const plotH = CHART_HEIGHT - MARGIN.top - MARGIN.bottom
  const slotW = plotW / 12
  const x = (month: number) => MARGIN.left + (month + 0.5) * slotW
  const y = (value: number) => MARGIN.top + ((yMax - value) / (yMax - yMin)) * plotH
  const baseY = MARGIN.top + plotH

  const wide = width >= 640
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.month)},${y(p.value)}`).join(' ')
  const areaPath = `${linePath} L${x(latest.month)},${baseY} L${x(points[0].month)},${baseY} Z`
  // Dar ekranda tüm etiketler sığmaz: yalnızca seçili (varsayılan: son) ay etiketlenir
  const labelled = active ?? (wide ? null : points.length - 1)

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
          <h2 id="patient-satisfaction-title" className="text-3xl font-bold text-primary mb-4 flex items-center gap-3">
            <FaSmile className="text-accent flex-shrink-0" aria-hidden="true" />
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
          <h3 className="text-lg font-bold text-gray-800 mb-4 px-2">
            {t('hospital.satisfaction.chartTitle', {
              year: data.year,
              defaultValue: 'Aylık hasta memnuniyet oranı ({{year}})',
            })}
          </h3>

          <div ref={wrapRef} style={{ height: CHART_HEIGHT }}>
            {width > 0 && (
              <svg
                width={width}
                height={CHART_HEIGHT}
                role="img"
                aria-label={t('hospital.satisfaction.chartAria', {
                  year: data.year,
                  defaultValue: '{{year}} yılı aylık hasta memnuniyet oranı grafiği. Veriler aşağıdaki tabloda yer alır.',
                })}
                onMouseLeave={() => setActive(null)}
                className="block select-none"
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1A4B87" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#1A4B87" stopOpacity="0" />
                  </linearGradient>
                </defs>

                <g aria-hidden="true">
                  {/* Yatay ızgara + Y ekseni */}
                  {yTicks.map(v => (
                    <g key={v}>
                      <line x1={MARGIN.left} x2={MARGIN.left + plotW} y1={y(v)} y2={y(v)} stroke="#E5E7EB" strokeWidth={1} />
                      <text x={MARGIN.left - 8} y={y(v)} dy="0.35em" textAnchor="end" fontSize={12} fill="#6B7280">
                        {fmt.percent(v)}
                      </text>
                    </g>
                  ))}

                  {/* Hedef çizgisi */}
                  <line
                    x1={MARGIN.left}
                    x2={MARGIN.left + plotW}
                    y1={y(data.target)}
                    y2={y(data.target)}
                    stroke="#6B7280"
                    strokeWidth={1.5}
                    strokeDasharray="6 5"
                  />
                  <text
                    x={MARGIN.left + plotW - 4}
                    y={y(data.target) - 7}
                    textAnchor="end"
                    fontSize={12}
                    fontWeight={700}
                    fill="#4B5563"
                  >
                    {t('hospital.satisfaction.targetLine', 'Hedef')} ≥ {fmt.percent(data.target)}
                  </text>

                  {/* Alan + çizgi */}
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

                  {/* Seçili ayın kılavuz çizgisi */}
                  {active !== null && (
                    <line
                      x1={x(points[active].month)}
                      x2={x(points[active].month)}
                      y1={MARGIN.top}
                      y2={baseY}
                      stroke="#1A4B87"
                      strokeOpacity={0.25}
                      strokeWidth={1}
                    />
                  )}

                  {/* Noktalar + değer etiketleri */}
                  {points.map((p, i) => {
                    const prev = points[i - 1]?.value ?? Infinity
                    const next = points[i + 1]?.value ?? Infinity
                    // Çukur noktalarda etiket çizgiyle çakışmasın diye alta alınır
                    const below = points.length > 1 && p.value < prev && p.value < next
                    const isActive = labelled === i
                    return (
                      <g key={p.month}>
                        <circle
                          cx={x(p.month)}
                          cy={y(p.value)}
                          r={isActive ? 6 : 4}
                          fill="#1A4B87"
                          stroke="#fff"
                          strokeWidth={2}
                        />
                        {(wide || isActive) && (
                          <text
                            x={Math.min(Math.max(x(p.month), MARGIN.left + 22), MARGIN.left + plotW - 22)}
                            y={y(p.value) + (below ? 20 : -11)}
                            textAnchor="middle"
                            fontSize={12}
                            fontWeight={700}
                            fill="#1F2937"
                            stroke="#fff"
                            strokeWidth={4}
                            paintOrder="stroke"
                          >
                            {fmt.percent(p.value)}
                          </text>
                        )}
                      </g>
                    )
                  })}

                  {/* X ekseni: aylar */}
                  {data.monthly.map((value, month) =>
                    wide || month % 2 === 0 ? (
                      <text
                        key={month}
                        x={x(month)}
                        y={baseY + 22}
                        textAnchor="middle"
                        fontSize={12}
                        fontWeight={labelled !== null && points[labelled].month === month ? 700 : 400}
                        fill={value === null ? '#9CA3AF' : '#4B5563'}
                      >
                        {fmt.monthShort(month)}
                      </text>
                    ) : null
                  )}

                  {/* Dokunma / fareyle seçim alanları */}
                  {points.map((p, i) => (
                    <rect
                      key={p.month}
                      x={x(p.month) - slotW / 2}
                      y={0}
                      width={slotW}
                      height={CHART_HEIGHT}
                      fill="transparent"
                      onMouseEnter={() => setActive(i)}
                      onClick={() => setActive(i)}
                    />
                  ))}
                </g>
              </svg>
            )}
          </div>

          {/* Ekran okuyucular için grafiğin tablo karşılığı */}
          <table className="sr-only">
            <caption>
              {t('hospital.satisfaction.chartTitle', {
                year: data.year,
                defaultValue: 'Aylık hasta memnuniyet oranı ({{year}})',
              })}
            </caption>
            <thead>
              <tr>
                <th scope="col">{t('hospital.satisfaction.monthCol', 'Ay')}</th>
                <th scope="col">{t('hospital.satisfaction.rateCol', 'Memnuniyet oranı')}</th>
              </tr>
            </thead>
            <tbody>
              {points.map(p => (
                <tr key={p.month}>
                  <th scope="row">{fmt.monthLong(p.month)}</th>
                  <td>{fmt.percent(p.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>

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
