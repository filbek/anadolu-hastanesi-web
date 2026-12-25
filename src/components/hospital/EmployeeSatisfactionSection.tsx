import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import AutoTranslate from '../common/AutoTranslate'
import type { EmployeeSatisfactionData } from '../../data/employeeSatisfaction'

type Props = {
  data: EmployeeSatisfactionData
}

// Olumlu → olumsuz: iki mavi ton, nötr gri, iki sıcak ton
const OPTION_COLORS = ['#1A4B87', '#7593B7', '#CBD5E1', '#F2B8A0', '#D9684F']

const EmployeeSatisfactionSection = ({ data }: Props) => {
  const { t, i18n } = useTranslation()
  const lang = i18n.language || 'tr'

  const fmt = useMemo(() => {
    const p1 = new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 1 })
    const p2 = new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 2 })
    const num = new Intl.NumberFormat(lang)
    const period = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' })
    return {
      percent: (ratio: number) => p1.format(ratio),
      percentExact: (ratio: number) => p2.format(ratio),
      number: (n: number) => num.format(n),
      period: period.format(new Date(data.year, data.month, 15)),
    }
  }, [lang, data.year, data.month])

  const stats = useMemo(() => {
    const totals = [0, 0, 0, 0, 0]
    const questions = data.questions.map(q => {
      const sum = q.counts.reduce((a, b) => a + b, 0)
      q.counts.forEach((c, i) => (totals[i] += c))
      return { text: q.text, rate: sum > 0 ? (q.counts[0] + q.counts[1]) / sum : 0 }
    })
    const answers = totals.reduce((a, b) => a + b, 0)
    return {
      answers,
      shares: totals.map(c => (answers > 0 ? c / answers : 0)),
      overall: answers > 0 ? (totals[0] + totals[1]) / answers : 0,
      ranked: questions.sort((a, b) => b.rate - a.rate),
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

  const tiles = [
    {
      label: t('hospital.employeeSatisfaction.overall', 'Genel memnuniyet'),
      value: fmt.percentExact(stats.overall),
      note: t('hospital.employeeSatisfaction.overallNote', '“Katılıyorum” ve “Tamamen katılıyorum” yanıtlarının payı'),
    },
    {
      label: t('hospital.employeeSatisfaction.participants', 'Katılımcı'),
      value: fmt.number(data.participants),
      note: t('hospital.employeeSatisfaction.participantsNote', 'Ankete katılan çalışan'),
    },
    {
      label: t('hospital.employeeSatisfaction.questions', 'İfade'),
      value: fmt.number(data.questions.length),
      note: t('hospital.employeeSatisfaction.questionsNote', 'Çalışanların değerlendirdiği ifade'),
    },
  ]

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

        {/* Tüm yanıtların dağılımı */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl shadow-primary/5 p-6 md:p-8 mb-8">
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

          <div className="flex h-10 w-full gap-0.5 rounded-xl overflow-hidden" aria-hidden="true">
            {stats.shares.map((share, i) => (
              <div key={i} style={{ width: `${share * 100}%`, backgroundColor: OPTION_COLORS[i] }} />
            ))}
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-x-6 gap-y-3 mt-5">
            {stats.shares.map((share, i) => (
              <div key={i} className="flex items-start gap-2">
                <span
                  className="w-3 h-3 rounded-sm mt-1.5 flex-shrink-0"
                  style={{ backgroundColor: OPTION_COLORS[i] }}
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-sm text-gray-600">{options[i]}</dt>
                  <dd className="text-lg font-bold text-gray-800">{fmt.percent(share)}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>

        {/* İfade bazında memnuniyet */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl shadow-primary/5 p-6 md:p-8">
          <h3 className="text-lg font-bold text-gray-800 mb-1">
            {t('hospital.employeeSatisfaction.byQuestionTitle', 'İfadelere göre memnuniyet oranı')}
          </h3>
          <p className="text-sm text-gray-600 mb-6">
            {t(
              'hospital.employeeSatisfaction.byQuestionNote',
              'Her ifade için “Katılıyorum” ve “Tamamen katılıyorum” yanıtlarının payı; yüksekten düşüğe sıralıdır.'
            )}
          </p>

          <ul className="divide-y divide-gray-100">
            {stats.ranked.map(q => (
              <li key={q.text} className="py-3 grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-2 lg:items-center">
                <AutoTranslate text={q.text} className="text-sm md:text-base text-gray-700 leading-snug" />
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-3 rounded-full bg-primary/10 overflow-hidden" aria-hidden="true">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${q.rate * 100}%` }} />
                  </div>
                  <span className="w-16 text-right text-sm md:text-base font-bold text-gray-800 tabular-nums">
                    {fmt.percent(q.rate)}
                  </span>
                </div>
              </li>
            ))}
          </ul>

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
