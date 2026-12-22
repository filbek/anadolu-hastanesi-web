import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Helmet } from 'react-helmet-async'
import { useTranslation } from 'react-i18next'
import AutoTranslate from '../components/common/AutoTranslate'
import { useAutoTranslation } from '../hooks/useAutoTranslation'
import {
  FaCheck, FaGlobeAmericas, FaHotel, FaAmbulance, FaUserMd, FaMicrochip, FaUserFriends,
  FaHeartbeat, FaBone, FaEye, FaUserEdit, FaCut,
  FaStethoscope, FaHeadSideCough, FaBrain, FaNotesMedical,
  FaPhone, FaLanguage, FaChevronRight, FaFacebookF, FaTwitter, FaInstagram, FaYoutube, FaSearchPlus,
  FaCheckCircle
} from 'react-icons/fa'
import { Link } from 'react-router-dom'
import {
  DEFAULT_HEALTH_TOURISM_CERTIFICATES,
  fetchHealthTourismCertificates,
  type HealthTourismCertificate,
} from '../services/healthTourismCertificates'
import { supabase } from '../lib/supabase'
import { sendFormEmail } from '../services/emailService'
import TurnstileWidget from '../components/common/TurnstileWidget'
import { verifyTurnstile, turnstileEnabled } from '../services/turnstileService'

// Formdaki tedavi seçenekleri. Değer Türkçe tutulur ki bildirim e-postası
// ziyaretçinin dilinden bağımsız olarak ekipçe okunabilsin.
// key verilmeyen seçeneklerin dil dosyasında karşılığı yoktur; otomatik çevrilir.
const TREATMENT_OPTIONS: { key?: string; value: string }[] = [
  { key: 'healthTourismPage.treatment1', value: 'Kardiyoloji' },
  { key: 'healthTourismPage.treatment2', value: 'Ortopedi' },
  { key: 'healthTourismPage.treatment3', value: 'Göz Hastalıkları' },
  { value: 'Genel Cerrahi' },
  { value: 'Kulak Burun Boğaz' },
  { value: 'Plastik ve Rekonstrüktif Cerrahi' },
  { value: 'Beyin ve Sinir Cerrahisi' },
  { value: 'Üroloji' },
  { key: 'healthTourismPage.treatment6', value: 'Saç Ekimi' },
  { key: 'healthTourismPage.treatment7', value: 'Diğer' },
]

const TreatmentOption = ({ option }: { option: { key?: string; value: string } }) => {
  const { t } = useTranslation()
  // Boş metin verilince hook çeviri yapmaz
  const { text } = useAutoTranslation(option.key ? '' : option.value)
  return (
    <option value={option.value}>
      {option.key ? t(option.key, option.value) : text || option.value}
    </option>
  )
}

const HealthTourismPage = () => {
  const { t } = useTranslation()
  const [lightboxCert, setLightboxCert] = useState<HealthTourismCertificate | null>(null)
  const [certificates, setCertificates] = useState<HealthTourismCertificate[]>(DEFAULT_HEALTH_TOURISM_CERTIFICATES)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    const name = String(fd.get('name') || '').trim()
    const email = String(fd.get('email') || '').trim()
    const phone = String(fd.get('phone') || '').trim()
    const country = String(fd.get('country') || '').trim()
    const treatment = String(fd.get('treatment') || '').trim()
    const message = String(fd.get('message') || '').trim()

    if (turnstileEnabled) {
      if (!captchaToken) {
        alert(t('common.captchaRequired', 'Lütfen "robot değilim" doğrulamasını tamamlayın.'))
        return
      }
      setSubmitting(true)
      const captchaOk = await verifyTurnstile(captchaToken)
      if (!captchaOk) {
        setSubmitting(false)
        setCaptchaToken(null)
        alert(t('common.captchaFailed', 'Doğrulama başarısız oldu. Lütfen tekrar deneyin.'))
        return
      }
    }

    setSubmitting(true)
    try {
      // Önce kaydet: e-posta gitmese bile talep kaybolmasın
      const { error } = await supabase.from('health_tourism_submissions').insert([
        {
          name,
          email,
          phone: phone || null,
          country: country || null,
          treatment: treatment || null,
          message,
          consent: true,
        },
      ])
      if (error) throw error

      await sendFormEmail('health_tourism', { name, email, phone, country, treatment, message })

      setSubmitted(true)
      form.reset()
    } catch (err) {
      console.error('Health tourism form error:', err)
      alert(t('healthTourismPage.submitError', 'Mesajınız gönderilirken bir hata oluştu. Lütfen tekrar deneyin.'))
    } finally {
      setSubmitting(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    fetchHealthTourismCertificates()
      .then(({ certificates }) => { if (!cancelled) setCertificates(certificates) })
      // Okunamazsa (ör. migration henüz çalıştırılmadı) varsayılan belge kalır
      .catch((err) => console.error('Sağlık turizmi belgeleri alınamadı:', err))
    return () => { cancelled = true }
  }, [])

  const certSubtitle = (cert: HealthTourismCertificate) =>
    cert.subtitle || 'Uluslararası Sağlık Turizmi Yetki Belgesi'
  const whyUs = [
    { title: t('healthTourism.whyUsTitle1', 'Uluslararası Kalite Standartları'), desc: t('healthTourism.whyUsDesc1', 'Uluslararası standartlarda sağlık hizmeti sunduğumuzu belgeleyen kalite sertifikalarına sahibiz.') },
    { title: 'Uzman Doktor Kadrosu', desc: 'Alanında uzman ve uluslararası deneyime sahip doktorlarımızla hizmet veriyoruz.' },
    { title: 'Modern Teknoloji', desc: 'En son teknoloji tıbbi cihazlar ve tedavi yöntemleri kullanıyoruz.' },
    { title: 'Çok Dilli Hizmet', desc: 'İngilizce, Almanca, Arapça, Rusça ve daha birçok dilde hizmet sunuyoruz.' },
    { title: 'Uygun Fiyatlar', desc: 'Avrupa ve Amerika\'daki fiyatlara göre %40-70 daha ekonomik fiyatlarla hizmet veriyoruz.' },
  ];

  const services = [
    { icon: <FaGlobeAmericas />, title: 'Çok Dilli Hizmet', desc: 'İngilizce, Almanca, Arapça, Rusça ve daha birçok dilde hizmet sunuyoruz.' },
    { icon: <FaHotel />, title: 'Konaklama Desteği', desc: 'Tedavi süreciniz boyunca konaklama ihtiyaçlarınız için destek sağlıyoruz.' },
    { icon: <FaAmbulance />, title: 'Transfer Desteği', desc: 'Havalimanı-hastane-otel arasında özel Transfer Desteği sunuyoruz.' },
    { icon: <FaUserMd />, title: 'Uzman Doktorlar', desc: 'Alanında uzman ve uluslararası deneyime sahip doktorlarımızla hizmetinizdeyiz.' },
    { icon: <FaMicrochip />, title: 'Modern Teknoloji', desc: 'En son teknoloji tıbbi cihazlar ve tedavi yöntemleri kullanıyoruz.' },
    { icon: <FaUserFriends />, title: 'Hasta Refakatçi Desteği', desc: 'Tedavi sürecinizde size ve refakatçinize özel destek sağlıyoruz.' },
  ];

  const treatments = [
    { icon: <FaHeartbeat />, title: 'Kardiyoloji', items: ['Koroner Anjiografi', 'Stent Uygulaması', 'Kalp Pili Takımı', 'Kalp Kapağı Ameliyatları'] },
    { icon: <FaBone />, title: 'Ortopedi', items: ['Diz Protezi', 'Kalça Protezi', 'Omurga Cerrahisi', 'Spor Yaralanmaları'] },
    { icon: <FaEye />, title: 'Göz Hastalıkları', items: ['LASIK Ameliyatı', 'Katarakt Ameliyatı', 'Retina Tedavileri', 'Göz Kapağı Estetiği'] },
    { icon: <FaStethoscope />, title: 'Genel Cerrahi', items: ['Obezite Cerrahisi (Tüp Mide)', 'Fıtık Ameliyatları', 'Safra Kesesi Ameliyatı', 'Tiroid Cerrahisi'] },
    { icon: <FaHeadSideCough />, title: 'Kulak Burun Boğaz', items: ['Burun Eğriliği (Septum) Ameliyatı', 'Sinüzit Cerrahisi', 'Bademcik ve Geniz Eti Ameliyatı', 'Kulak Zarı Ameliyatı'] },
    { icon: <FaUserEdit />, title: 'Plastik ve Rekonstrüktif Cerrahi', items: ['Yüz Germe', 'Burun Estetiği', 'Meme Estetiği', 'Liposuction'] },
    { icon: <FaBrain />, title: 'Beyin ve Sinir Cerrahisi', items: ['Bel Fıtığı Cerrahisi', 'Boyun Fıtığı Cerrahisi', 'Beyin Tümörü Cerrahisi', 'Periferik Sinir Cerrahisi'] },
    { icon: <FaNotesMedical />, title: 'Üroloji', items: ['Prostat Büyümesi Tedavisi', 'Böbrek ve İdrar Yolu Taşı Tedavisi', 'Ürolojik Kanser Cerrahisi', 'Laparoskopik Ürolojik Cerrahi'] },
    { icon: <FaCut />, title: 'Saç Ekimi', items: ['FUE Tekniği', 'DHI Tekniği', 'Sakal Ekimi', 'Kaş Ekimi'] },
  ];

  const process = [
    { step: 1, title: 'İletişim', desc: 'Bizimle iletişime geçin ve sağlık durumunuz hakkında bilgi verin.' },
    { step: 2, title: 'Tedavi Planı', desc: 'Uzman doktorlarımız tarafından size özel tedavi planı oluşturulur.' },
    { step: 3, title: 'Seyahat ve Konaklama', desc: 'Seyahat ve konaklama planlamasında size yardımcı oluruz.' },
    { step: 4, title: 'Tedavi ve Takip', desc: 'Tedaviniz gerçekleştirilir ve sonrasında takip edilir.' },
  ];

  const testimonials = [
    { name: 'Tamzin Tihema', country: 'Yeni Zelanda', rating: 5, text: 'Jennifer made the process clear and calm. She went above and beyond to cater to my needs. The hospital itself was clean and the cleaning staff were very thorough. I had an overall enjoyable experience and would definitely recommend this hospital.' },
    { name: 'Fil JC', country: 'Kanada', rating: 5, text: 'I had my gastric surgery at Anadolu Hospital and from the moment I was picked up at the airport until I was dropped back off, everything was absolutely flawless. The entire process was organized perfectly — the hospital runs like a well-oiled machine.' },
    { name: 'Kelsyrina Sanele', country: 'Avustralya', rating: 5, text: 'Travelled abroad to Turkey to get the Gastric Sleeve. Our surgeon Dr Ercan Yalcin was amazing, and so was the staff from Anadolu. JENNIFER assisted us throughout our whole journey. She is such a beautiful soul!' },
  ];

  const faqs = [
    { q: 'Sağlık turizmi için Türkiye\'ye nasıl gelebilirim?', a: 'Bizimle iletişime geçtiğinizde, tüm seyahat ve vize süreçleri konusunda size rehberlik ediyoruz. Havalimanı transferi de dahil tüm organizasyonu sizin adınıza gerçekleştiriyoruz.' },
    { q: 'Tedavi sürecim ne kadar sürer?', a: 'Tedavi süresi, uygulanacak prosedüre göre değişiklik gösterir. İlk görüşmede size özel tedavi planı ve tahmini süre hakkında bilgi verilir.' },
    { q: 'Tedavi maliyetleri nedir?', a: 'Maliyetler tedavi türüne göre değişmekle birlikte, Avrupa ve Amerika\'daki fiyatlara göre %40-70 daha ekonomik fiyatlar sunuyoruz.' },
    { q: 'Konaklama ve ulaşım hizmetleri sağlıyor musunuz?', a: 'Evet, havalimanı transferi, otel rezervasyonu ve hastane-otel transferleri dahil tüm lojistik süreçlerde size destek sağlıyoruz.' },
    { q: 'Tercüman hizmeti var mı?', a: 'Evet, İngilizce, Almanca, Arapça, Rusça ve daha birçok dilde tercüman hizmeti sunuyoruz.' },
    { q: 'Tedavi sonrası takip nasıl yapılıyor?', a: 'Tedaviniz tamamlandıktan sonra, düzenli online görüşmeler ve raporlama sistemi ile sağlık durumunuzu takip ediyoruz.' },
  ];

  return (
    <div className="bg-white min-h-screen">
      <Helmet>
        <title>{t('healthTourismPage.heroTitle', 'Sağlık Turizmi')} | {t('common.brand', 'Anadolu Hastaneleri Grubu')}</title>
        <meta name="description" content={t('healthTourismPage.heroSubtitle', "Dünya standartlarında sağlık hizmetleri için Türkiye'nin önde gelen sağlık kuruluşu.")} />
      </Helmet>

      {/* HERO SECTION WITH BANNER */}
      <section className="relative min-h-[600px] flex items-center pt-24 overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0 z-0" aria-hidden="true">
          <img
            src="https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=1920&q=80"
            alt=""
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-primary/95 via-primary/80 to-primary/60" />
        </div>

        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
            >
              <span className="inline-block px-4 py-2 bg-accent/20 text-accent rounded-full text-sm font-bold mb-6">
                {t('common.brand', 'Anadolu Hastaneleri Grubu')}
              </span>
              <h1 className="text-4xl md:text-6xl font-black text-white leading-tight mb-6">
                {t('healthTourismPage.heroTitle', 'Sağlık Turizmi')}
              </h1>
              <p className="text-lg text-white/80 leading-relaxed mb-8 max-w-lg">
                {t('healthTourismPage.heroSubtitle', "Dünya standartlarında sağlık hizmetleri için Türkiye'nin önde gelen sağlık kuruluşu. Modern teknolojimiz, uzman doktor kadromuz ve uluslararası standartlardaki tesislerimizle sağlığınız için buradayız.")}
              </p>
              <div className="flex flex-wrap gap-4">
                <a href="#contact" className="px-8 py-4 bg-accent text-white rounded-xl font-bold hover:bg-accent/90 transition-all shadow-lg">
                  {t('healthTourismPage.contactButton', 'İletişime Geçin')}
                </a>
                <a href="#services" className="px-8 py-4 bg-white/10 text-white border border-white/30 rounded-xl font-bold hover:bg-white/20 transition-all backdrop-blur-sm">
                  {t('healthTourismPage.servicesButton', 'Hizmetlerimiz')}
                </a>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="hidden lg:block"
            >
              <img
                src="https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?auto=format&fit=crop&w=800&q=80"
                alt={t('common.brand', 'Anadolu Hastaneleri')}
                className="rounded-3xl shadow-2xl border-4 border-white/20 w-full object-cover aspect-[4/3]"
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="py-20">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-black text-primary mb-6">{t('healthTourismPage.whyChooseUs', 'Neden Bizi Tercih Etmelisiniz?')}</h2>
              <p className="text-slate-500 mb-8">
                {t('healthTourismPage.whyChooseDesc', 'Anadolu Hastaneleri Grubu olarak, uluslararası hastalara en yüksek kalitede sağlık hizmeti sunuyoruz.')}
              </p>
              <div className="space-y-4">
                {whyUs.map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <FaCheck className="text-accent mt-1 flex-shrink-0" />
                    <div>
                      <h4 className="font-bold text-primary">
                        <AutoTranslate text={item.title} />
                      </h4>
                      <p className="text-sm text-slate-500">
                        <AutoTranslate text={item.desc} />
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {certificates.length > 0 && (
              <div className={certificates.length > 1 ? 'grid grid-cols-1 sm:grid-cols-2 gap-6' : ''}>
                {certificates.map((cert) => (
                  <figure key={cert.id}>
                    <button
                      type="button"
                      onClick={() => setLightboxCert(cert)}
                      className="relative group block w-full cursor-zoom-in rounded-3xl focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/50"
                      aria-label={`${cert.title} - ${certSubtitle(cert)} (büyüt)`}
                    >
                      <div className="absolute inset-0 bg-primary/20 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center z-10">
                        <div className="bg-white/90 p-4 rounded-full shadow-lg transform scale-90 group-hover:scale-100 transition-all duration-300">
                          <FaSearchPlus className="text-primary text-2xl" aria-hidden="true" />
                        </div>
                      </div>
                      <img
                        src={cert.image_url}
                        alt={`${cert.title} - ${certSubtitle(cert)}`}
                        className="rounded-3xl shadow-xl border border-slate-200 w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                      <span className="absolute -bottom-4 -right-4 z-20 bg-accent text-white px-4 py-2 rounded-xl text-xs font-bold shadow-lg">
                        <AutoTranslate text="T.C. Sağlık Bakanlığı Onaylı" />
                      </span>
                    </button>
                    <figcaption className="mt-6 text-center text-sm font-semibold text-primary">
                      {cert.title}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section id="services" className="py-20 bg-slate-50">
        <div className="container-custom">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-black text-primary mb-4">{t('healthTourismPage.servicesTitle', 'Hizmetlerimiz')}</h2>
            <p className="text-slate-500 max-w-2xl mx-auto">
              {t('healthTourismPage.servicesDesc', 'Anadolu Hastaneleri Grubu olarak, uluslararası hastalarımıza geniş bir yelpazede hizmet sunuyoruz.')}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {services.map((service, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-shadow"
              >
                <div className="w-14 h-14 bg-accent/10 rounded-xl flex items-center justify-center text-accent text-2xl mb-6">
                  {service.icon}
                </div>
                <h3 className="text-lg font-bold text-primary mb-3">
                  <AutoTranslate text={service.title} />
                </h3>
                <p className="text-slate-500 text-sm">
                  <AutoTranslate text={service.desc} />
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* TREATMENTS */}
      <section className="py-20">
        <div className="container-custom">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-black text-primary mb-4">{t('healthTourismPage.treatmentsTitle', 'Tedavi Seçenekleri')}</h2>
            <p className="text-slate-500 max-w-2xl mx-auto">
              {t('healthTourismPage.treatmentsDesc', 'Anadolu Hastaneleri Grubu olarak, birçok farklı alanda tedavi hizmeti sunuyoruz.')}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {treatments.map((treatment, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-white p-8 rounded-2xl border border-slate-100 hover:border-accent/20 hover:shadow-lg transition-all"
              >
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary text-xl">
                    {treatment.icon}
                  </div>
                  <h3 className="text-lg font-bold text-primary">
                    <AutoTranslate text={treatment.title} />
                  </h3>
                </div>
                <ul className="space-y-2">
                  {treatment.items.map((item, j) => (
                    <li key={j} className="flex items-center gap-2 text-slate-500 text-sm">
                      <FaCheck className="text-accent text-xs" />
                      <AutoTranslate text={item} />
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* PROCESS */}
      <section className="py-20 bg-primary">
        <div className="container-custom">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-black text-white mb-4">{t('healthTourismPage.processTitle', 'Tedavi Süreci')}</h2>
            <p className="text-white/60 max-w-2xl mx-auto">
              {t('healthTourismPage.processDesc', "Anadolu Hastaneleri Grubu'nda tedavi süreciniz nasıl ilerler?")}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {process.map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="text-center"
              >
                <div className="w-16 h-16 bg-accent rounded-full flex items-center justify-center text-white text-2xl font-black mx-auto mb-6">
                  {item.step}
                </div>
                <h3 className="text-xl font-bold text-white mb-3">
                  <AutoTranslate text={item.title} />
                </h3>
                <p className="text-white/60 text-sm">
                  <AutoTranslate text={item.desc} />
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="py-20">
        <div className="container-custom">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-black text-primary mb-4">{t('healthTourismPage.testimonialsTitle', 'Hasta Yorumları')}</h2>
            <p className="text-slate-500 max-w-2xl mx-auto">
              {t('healthTourismPage.testimonialsDesc', 'Dünyanın dört bir yanından gelen hastalarımızın deneyimleri')}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-white p-8 rounded-2xl border border-slate-100 shadow-lg"
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-primary font-bold">
                    {testimonial.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-bold text-primary">{testimonial.name}</h4>
                    <p className="text-sm text-slate-500">
                      <AutoTranslate text={testimonial.country} />
                    </p>
                  </div>
                </div>
                <div className="flex gap-1 mb-4">
                  {Array(testimonial.rating).fill(0).map((_, j) => (
                    <span key={j} className="text-accent">★</span>
                  ))}
                </div>
                <p className="text-slate-500 text-sm leading-relaxed">
                  <AutoTranslate text={testimonial.text} />
                </p>
              </motion.div>
            ))}
          </div>
          <div className="text-center mt-8">
            <a
              href="https://www.trustpilot.com/review/anadoluhastaneleri.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent font-medium hover:underline"
            >
              {t('healthTourismPage.trustpilot', 'Trustpilot\'ta tüm yorumları görüntüleyin →')}
            </a>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-slate-50">
        <div className="container-custom">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-black text-primary mb-4">{t('healthTourismPage.faqTitle', 'Sık Sorulan Sorular')}</h2>
            <p className="text-slate-500 max-w-2xl mx-auto">
              {t('healthTourismPage.faqDesc', 'Sağlık turizmi hakkında merak ettiğiniz soruların cevapları')}
            </p>
          </div>
          <div className="max-w-3xl mx-auto space-y-4">
            {faqs.map((faq, i) => (
              <details key={i} className="group bg-white rounded-xl overflow-hidden shadow-sm">
                <summary className="flex justify-between items-center p-6 cursor-pointer font-medium text-primary">
                  <AutoTranslate text={faq.q} />
                  <span className="text-slate-400 group-open:rotate-180 transition-transform">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </summary>
                <div className="px-6 pb-6 text-slate-500">
                  <AutoTranslate text={faq.a} />
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="py-20">
        <div className="container-custom">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-black text-primary mb-4">{t('healthTourismPage.contactTitle', 'İletişime Geçin')}</h2>
            <p className="text-slate-500 max-w-2xl mx-auto">
              {t('healthTourismPage.contactDesc', 'Sağlık turizmi hakkında daha fazla bilgi almak için bizimle iletişime geçin.')}
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
            {/* Contact Info */}
            <div>
              <h3 className="text-xl font-bold text-primary mb-6">{t('healthTourismPage.contactInfoTitle', 'Bize Ulaşın')}</h3>
              <p className="text-slate-500 mb-8">
                {t('healthTourismPage.contactInfoDesc', 'Sağlık turizmi hakkında daha fazla bilgi almak, tedavi seçeneklerini öğrenmek veya randevu almak için bizimle iletişime geçebilirsiniz. Uzman ekibimiz, size en kısa sürede dönüş yapacaktır.')}
              </p>
              <div className="space-y-4 mb-8">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                    <FaPhone />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">{t('healthTourismPage.phoneLabel', 'Telefon')}</p>
                    <a href="tel:4445058" className="text-primary font-medium">+90 212 444 50 58</a>
                  </div>
                </div>
                {/* Tercümanlar sayfası: dilini konuşan danışmana doğrudan ulaşım */}
                <Link
                  to="/tercumanlar"
                  className="group flex items-center gap-4 rounded-2xl border border-primary/15 bg-primary/5 p-4 transition-all hover:border-primary/40 hover:bg-primary/10 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="w-12 h-12 flex-shrink-0 rounded-full bg-primary text-white flex items-center justify-center text-xl">
                    <FaLanguage aria-hidden="true" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-primary">
                      <AutoTranslate text="Tercüman ve Danışman Desteği" />
                    </span>
                    <span className="block text-sm text-slate-500">
                      <AutoTranslate text="Dilinizi konuşan danışmanlarımızı görün ve doğrudan ulaşın." />
                    </span>
                  </span>
                  <FaChevronRight aria-hidden="true" className="flex-shrink-0 text-primary transition-transform group-hover:translate-x-1 rtl:rotate-180" />
                </Link>
              </div>
              <div>
                <p className="text-sm text-slate-500 mb-4">{t('footer.followUs', 'Bizi Takip Edin')}</p>
                <div className="flex gap-3">
                  {[FaFacebookF, FaTwitter, FaInstagram, FaYoutube].map((Icon, i) => (
                    <a key={i} href="#" className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary hover:bg-primary hover:text-white transition-colors" aria-label="Sosyal Medya">
                      <Icon />
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <div>
              <h3 className="text-xl font-bold text-primary mb-6">{t('common.contactForm', 'İletişim Formu')}</h3>
              {submitted && (
                <div role="status" className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4 text-green-800">
                  <div className="flex items-start gap-3">
                    <FaCheckCircle className="mt-0.5 flex-shrink-0 text-green-600" aria-hidden="true" />
                    <p className="text-sm font-medium">
                      {t('healthTourismPage.submitSuccess', 'Mesajınız bize ulaştı. Uluslararası hasta ekibimiz en kısa sürede sizinle iletişime geçecek.')}
                    </p>
                  </div>
                </div>
              )}
              <form className="space-y-6" onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="ht-name" className="block text-sm font-medium text-slate-600 mb-2">
                      {t('common.name', 'Ad Soyad')} <span className="text-coral-500" aria-hidden="true">*</span>
                    </label>
                    <input id="ht-name" name="name" type="text" required aria-required="true" placeholder={t('contactPage.placeholderName', 'Adınız Soyadınız')} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-primary" />
                  </div>
                  <div>
                    <label htmlFor="ht-email" className="block text-sm font-medium text-slate-600 mb-2">
                      {t('common.email', 'E-posta')} <span className="text-coral-500" aria-hidden="true">*</span>
                    </label>
                    <input id="ht-email" name="email" type="email" required aria-required="true" placeholder={t('contactPage.placeholderEmail', 'ornek@email.com')} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-primary" />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="ht-phone" className="block text-sm font-medium text-slate-600 mb-2">{t('common.phone', 'Telefon')}</label>
                    <input id="ht-phone" name="phone" type="tel" placeholder={t('contactPage.placeholderPhone', '0555 123 45 67')} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-primary" />
                  </div>
                  <div>
                    <label htmlFor="ht-country" className="block text-sm font-medium text-slate-600 mb-2">{t('healthTourismPage.countryLabel', 'Ülke')}</label>
                    <input id="ht-country" name="country" type="text" placeholder={t('healthTourismPage.countryLabel', 'Ülke')} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-primary" />
                  </div>
                </div>
                <div>
                  <label htmlFor="ht-treatment" className="block text-sm font-medium text-slate-600 mb-2">{t('healthTourismPage.treatmentLabel', 'İlgilendiğiniz Tedavi')}</label>
                  <select id="ht-treatment" name="treatment" defaultValue="" className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-primary bg-white">
                    <option value="">{t('healthTourismPage.selectTreatment', 'Tedavi Seçiniz')}</option>
                    {TREATMENT_OPTIONS.map((o) => (
                      <TreatmentOption key={o.value} option={o} />
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ht-message" className="block text-sm font-medium text-slate-600 mb-2">
                    {t('common.message', 'Mesajınız')} <span className="text-coral-500" aria-hidden="true">*</span>
                  </label>
                  <textarea id="ht-message" name="message" rows={4} required aria-required="true" placeholder={t('contactPage.placeholderMessage', 'Mesajınızı buraya yazınız...')} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-primary resize-none" />
                </div>
                <div className="flex items-start gap-2">
                  <input type="checkbox" id="ht-consent" name="consent" required aria-required="true" className="mt-1" />
                  <label htmlFor="ht-consent" className="text-sm text-slate-500">
                    {t('common.consentText', 'Kişisel verilerimin, tarafıma dönüş yapılması amacıyla işlenmesine izin veriyorum.')} <span className="text-coral-500" aria-hidden="true">*</span>
                  </label>
                </div>
                <TurnstileWidget onVerify={setCaptchaToken} />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-60"
                >
                  {submitting ? t('common.sending', 'Gönderiliyor...') : t('common.send', 'Gönder')}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* LIGHTBOX MODAL */}
      <AnimatePresence>
        {lightboxCert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxCert(null)}
            className="fixed inset-0 bg-slate-900/90 backdrop-blur-md flex items-center justify-center z-[9999] p-4 cursor-zoom-out"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 180 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full max-h-[90vh] flex flex-col items-center"
            >
              <button
                onClick={() => setLightboxCert(null)}
                className="absolute -top-12 right-0 text-white hover:text-accent text-3xl font-bold transition-colors"
                aria-label="Kapat"
              >
                &times;
              </button>
              <img
                src={lightboxCert.image_url}
                alt={`${lightboxCert.title} - ${certSubtitle(lightboxCert)}`}
                className="max-w-full max-h-[80vh] object-contain rounded-2xl shadow-2xl border-4 border-white/10"
              />
              <p className="text-white/80 text-sm mt-4 font-semibold tracking-wider uppercase">
                {lightboxCert.title} · <AutoTranslate text={certSubtitle(lightboxCert)} />
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default HealthTourismPage;
