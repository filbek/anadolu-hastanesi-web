import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, useReducedMotion } from 'framer-motion'

type Props = {
  year: number
  /** Ocak → Aralık, 12 eleman; veri girilmemiş ay için null */
  monthly: (number | null)[]
  /** Y ekseni aralığı ve adımı */
  yMin: number
  yMax: number
  yStep: number
  formatValue: (value: number) => string
  /** Hedef çizgisi (opsiyonel) ve etiketi, örn. "Hedef ≥ %85" */
  target?: number
  targetLabel?: string
  /** Erişilebilirlik: grafik açıklaması ve ekran okuyucu tablosu başlıkları */
  ariaLabel: string
  caption: string
  monthColumn: string
  valueColumn: string
}

const CHART_HEIGHT = 300
const MARGIN = { top: 34, right: 16, bottom: 34, left: 52 }
const LINE_COLOR = '#1A4B87'

/** Şube sayfasındaki kalite göstergeleri için ortak aylık çizgi grafik. */
const MonthlyTrendChart = ({
  year,
  monthly,
  yMin,
  yMax,
  yStep,
  formatValue,
  target,
  targetLabel,
  ariaLabel,
  caption,
  monthColumn,
  valueColumn,
}: Props) => {
  const { i18n } = useTranslation()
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
  const months = useMemo(() => {
    const short = new Intl.DateTimeFormat(lang, { month: 'short' })
    const long = new Intl.DateTimeFormat(lang, { month: 'long' })
    return {
      short: (m: number) => short.format(new Date(year, m, 15)),
      long: (m: number) => long.format(new Date(year, m, 15)),
    }
  }, [lang, year])

  const points = useMemo(
    () =>
      monthly
        .map((value, month) => ({ value, month }))
        .filter((p): p is { value: number; month: number } => p.value !== null),
    [monthly]
  )

  if (points.length === 0) return null

  const yTicks: number[] = []
  for (let v = yMin; v <= yMax; v += yStep) yTicks.push(v)

  // Geometri (gerçek piksel genişliğinde çizilir; yazılar ölçeklenip küçülmez)
  const plotW = Math.max(0, width - MARGIN.left - MARGIN.right)
  const plotH = CHART_HEIGHT - MARGIN.top - MARGIN.bottom
  const slotW = plotW / 12
  const x = (month: number) => MARGIN.left + (month + 0.5) * slotW
  const y = (value: number) => MARGIN.top + ((yMax - value) / (yMax - yMin)) * plotH
  const baseY = MARGIN.top + plotH
  const last = points[points.length - 1]

  const wide = width >= 640
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.month)},${y(p.value)}`).join(' ')
  const areaPath = `${linePath} L${x(last.month)},${baseY} L${x(points[0].month)},${baseY} Z`
  // Dar ekranda tüm etiketler sığmaz: yalnızca seçili (varsayılan: son) ay etiketlenir
  const labelled = active ?? (wide ? null : points.length - 1)

  return (
    <>
      <div ref={wrapRef} style={{ height: CHART_HEIGHT }}>
        {width > 0 && (
          <svg
            width={width}
            height={CHART_HEIGHT}
            role="img"
            aria-label={ariaLabel}
            onMouseLeave={() => setActive(null)}
            className="block select-none"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={LINE_COLOR} stopOpacity="0.22" />
                <stop offset="100%" stopColor={LINE_COLOR} stopOpacity="0" />
              </linearGradient>
            </defs>

            <g aria-hidden="true">
              {/* Yatay ızgara + Y ekseni */}
              {yTicks.map(v => (
                <g key={v}>
                  <line x1={MARGIN.left} x2={MARGIN.left + plotW} y1={y(v)} y2={y(v)} stroke="#E5E7EB" strokeWidth={1} />
                  <text x={MARGIN.left - 8} y={y(v)} dy="0.35em" textAnchor="end" fontSize={12} fill="#6B7280">
                    {formatValue(v)}
                  </text>
                </g>
              ))}

              {/* Hedef çizgisi */}
              {target !== undefined && (
                <>
                  <line
                    x1={MARGIN.left}
                    x2={MARGIN.left + plotW}
                    y1={y(target)}
                    y2={y(target)}
                    stroke="#6B7280"
                    strokeWidth={1.5}
                    strokeDasharray="6 5"
                  />
                  {targetLabel && (
                    <text
                      x={MARGIN.left + plotW - 4}
                      y={y(target) - 7}
                      textAnchor="end"
                      fontSize={12}
                      fontWeight={700}
                      fill="#4B5563"
                    >
                      {targetLabel}
                    </text>
                  )}
                </>
              )}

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
                stroke={LINE_COLOR}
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
                  stroke={LINE_COLOR}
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
                      fill={LINE_COLOR}
                      stroke="#fff"
                      strokeWidth={2}
                    />
                    {(wide || isActive) && (
                      <text
                        x={Math.min(Math.max(x(p.month), MARGIN.left + 26), MARGIN.left + plotW - 26)}
                        y={y(p.value) + (below ? 20 : -11)}
                        textAnchor="middle"
                        fontSize={12}
                        fontWeight={700}
                        fill="#1F2937"
                        stroke="#fff"
                        strokeWidth={4}
                        paintOrder="stroke"
                      >
                        {formatValue(p.value)}
                      </text>
                    )}
                  </g>
                )
              })}

              {/* X ekseni: aylar */}
              {monthly.map((value, month) =>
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
                    {months.short(month)}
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
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{monthColumn}</th>
            <th scope="col">{valueColumn}</th>
          </tr>
        </thead>
        <tbody>
          {points.map(p => (
            <tr key={p.month}>
              <th scope="row">{months.long(p.month)}</th>
              <td>{formatValue(p.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

export default MonthlyTrendChart
