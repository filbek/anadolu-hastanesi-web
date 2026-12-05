import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import {
  FaUserTie,
  FaUserMd,
  FaBriefcaseMedical,
  FaChevronRight,
  FaCrown,
  FaSpinner,
  FaSitemap,
  FaFilePdf,
  FaExternalLinkAlt,
} from 'react-icons/fa';
import { supabase } from '../lib/supabase';
import type { ManagementTeamMember, Doctor, Hospital } from '../lib/supabase';
import LastUpdated from '../components/ui/LastUpdated';
import SectionNav from '../components/common/SectionNav';

/* ─── Avatar helper ─── */
const avatar = (name: string) =>
  `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1e3a5f&color=fff&size=400&bold=true`;

interface MemberWithDoctor extends ManagementTeamMember {
  doctor?: Doctor | null;
}

/** Şube sekmelerinde "hastaneye bağlı olmayan" (grup geneli) üyeler için kullanılan anahtar */
const GROUP_KEY = 'group';

const hospitalKey = (hospitalId: ManagementTeamMember['hospital_id']) =>
  hospitalId === null || hospitalId === undefined || hospitalId === '' ? GROUP_KEY : String(hospitalId);

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.5 },
};

/** Açık (henüz atanmamış) pozisyon mu? */
const isOpenPosition = (name: string) =>
  name === '—' || name === '-' || name.toLowerCase().includes('açık');

const memberImage = (member: MemberWithDoctor): string => {
  if (member.doctor?.image) return member.doctor.image;
  if (member.image) return member.image;
  return avatar(member.name);
};

/** Hiyerarşi görünümünde kullanılan kişi kartı. `featured`: en üst seviye. */
const HierarchyCard = ({
  member,
  featured = false,
  positionOpenLabel,
}: {
  member: MemberWithDoctor;
  featured?: boolean;
  positionOpenLabel: string;
}) => {
  const isEmpty = isOpenPosition(member.name);
  const isDoctor = member.role === 'chief_physician' || member.role === 'assistant_chief';
  return (
    <div
      className={`h-full rounded-2xl p-6 border transition-all duration-300 flex flex-col items-center text-center ${
        isEmpty
          ? 'bg-white/60 border-dashed border-gray-200 text-gray-400'
          : featured
            ? 'bg-white border-gray-100 border-t-4 border-t-primary shadow-lg'
            : 'bg-white border-gray-100 hover:shadow-lg'
      }`}
    >
      <div
        className={`${featured ? 'w-36 h-36' : 'w-28 h-28'} rounded-full border-[5px] overflow-hidden mb-4 ${
          isEmpty ? 'border-gray-200 bg-gray-100' : 'border-white shadow-lg'
        }`}
      >
        {!isEmpty ? (
          <img src={memberImage(member)} alt={member.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300">
            <FaBriefcaseMedical size={28} aria-hidden="true" />
          </div>
        )}
      </div>

      <div
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold mb-2 ${
          isEmpty ? 'bg-gray-100 text-gray-500' : 'bg-primary/10 text-primary'
        }`}
      >
        {isDoctor ? <FaUserMd aria-hidden="true" /> : <FaUserTie aria-hidden="true" />}
        {member.title}
      </div>

      <h3
        className={`${featured ? 'text-lg' : 'text-base'} font-bold mb-1 ${
          isEmpty ? 'text-gray-500' : 'text-secondary'
        }`}
      >
        {isEmpty ? positionOpenLabel : member.name}
      </h3>

      {member.department && <p className="text-gray-500 text-sm">{member.department}</p>}
    </div>
  );
};

const roleSectionMeta: Record<string, { label: string; title: string; highlight: string; icon: React.ReactNode }> = {
  board: {
    label: 'Üst Yönetim',
    title: 'Yönetim',
    highlight: 'Kurulu',
    icon: <FaCrown />,
  },
  chief_physician: {
    label: 'Tıbbi Yönetim',
    title: 'Başhekimlik',
    highlight: 'Kadrosu',
    icon: <FaUserMd />,
  },
  assistant_chief: {
    label: 'Tıbbi Yönetim',
    title: 'Başhekimlik',
    highlight: 'Kadrosu',
    icon: <FaUserMd />,
  },
  health_care_manager: {
    label: 'İdari Yönetim',
    title: 'İdari ve Hizmet',
    highlight: 'Yönetimi',
    icon: <FaBriefcaseMedical />,
  },
  it_unit: {
    label: 'İdari Yönetim',
    title: 'İdari ve Hizmet',
    highlight: 'Yönetimi',
    icon: <FaBriefcaseMedical />,
  },
  general_manager_deputy: {
    label: 'İdari Yönetim',
    title: 'İdari ve Hizmet',
    highlight: 'Yönetimi',
    icon: <FaBriefcaseMedical />,
  },
  financial_affairs_manager: {
    label: 'İdari Yönetim',
    title: 'İdari ve Hizmet',
    highlight: 'Yönetimi',
    icon: <FaBriefcaseMedical />,
  },
  hospitality_services_manager: {
    label: 'İdari Yönetim',
    title: 'İdari ve Hizmet',
    highlight: 'Yönetimi',
    icon: <FaBriefcaseMedical />,
  },
  quality_management_manager: {
    label: 'İdari Yönetim',
    title: 'İdari ve Hizmet',
    highlight: 'Yönetimi',
    icon: <FaBriefcaseMedical />,
  },
  administrative: {
    label: 'İdari Yönetim',
    title: 'İdari ve Hizmet',
    highlight: 'Yönetimi',
    icon: <FaBriefcaseMedical />,
  },
};

// "Grup Yönetimi" sekmesi şimdilik pasif. Yeniden açmak için true yapın.
const GROUP_TAB_ENABLED = false;

const ManagementPage = () => {
  const { t } = useTranslation();
  const [members, setMembers] = useState<MemberWithDoctor[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // scope_key ('group' | hospital id) → PDF URL
  const [orgCharts, setOrgCharts] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchManagementTeam();
    fetchOrgCharts();
  }, []);

  // Şema tablosu henüz yoksa / hata verirse sayfa etkilenmesin; bölüm gizli kalır.
  const fetchOrgCharts = async () => {
    try {
      const { data, error } = await supabase
        .from('management_org_charts')
        .select('scope_key, pdf_url');
      if (error) throw error;
      const map: Record<string, string> = {};
      (data || []).forEach((row: { scope_key: string; pdf_url: string | null }) => {
        if (row.pdf_url) map[row.scope_key] = row.pdf_url;
      });
      setOrgCharts(map);
    } catch (err) {
      console.error('Error fetching management org charts:', err);
    }
  };

  const fetchManagementTeam = async () => {
    try {
      setLoading(true);
      setError(null);

      const [{ data, error }, { data: hospitalData, error: hospitalError }] = await Promise.all([
        supabase
          .from('management_team')
          .select(`
            *,
            doctor:doctor_id(id, name, title, image, department_id)
          `)
          .eq('is_active', true)
          .order('display_order', { ascending: true })
          .order('created_at', { ascending: true }),
        supabase
          .from('hospitals')
          .select('id, name, slug, display_order, is_active')
          .order('display_order', { ascending: true }),
      ]);

      if (error) throw error;
      if (hospitalError) throw hospitalError;

      setMembers(data || []);
      setHospitals((hospitalData || []) as Hospital[]);
    } catch (err: any) {
      console.error('Error fetching management team:', err);
      setError(err?.message || t('management.loadError', 'Yönetim ekibi yüklenirken bir hata oluştu.'));
    } finally {
      setLoading(false);
    }
  };

  const getMemberImage = memberImage;

  /* ─── Şube (hastane) bazlı gruplama ─── */
  const tabs = useMemo(() => {
    const list: { key: string; label: string; shortLabel: string }[] = [];

    if (GROUP_TAB_ENABLED && members.some(m => hospitalKey(m.hospital_id) === GROUP_KEY)) {
      list.push({
        key: GROUP_KEY,
        label: t('management.groupManagement', 'Grup Yönetimi'),
        shortLabel: t('management.groupManagement', 'Grup Yönetimi'),
      });
    }

    hospitals.forEach(hospital => {
      const key = String(hospital.id);
      if (!members.some(m => hospitalKey(m.hospital_id) === key)) return;
      list.push({
        key,
        label: hospital.name,
        shortLabel: hospital.name.replace(/^Özel\s+/i, '').replace(/\s*Anadolu Hastanesi$/i, ''),
      });
    });

    return list;
  }, [members, hospitals]);

  useEffect(() => {
    if (tabs.length === 0) {
      setActiveTab(null);
      return;
    }
    setActiveTab(prev => (prev && tabs.some(tab => tab.key === prev) ? prev : tabs[0].key));
  }, [tabs]);

  const activeTabMeta = tabs.find(tab => tab.key === activeTab) || null;
  const visibleMembers = activeTab
    ? members.filter(m => hospitalKey(m.hospital_id) === activeTab)
    : [];

  /* ─── Organizasyon şeması hiyerarşisi (parent_id) ───
     Sekmedeki üyelerden en az biri bir üst yöneticiye bağlanmışsa sekme
     hiyerarşik çizilir; aksi halde rol bazlı eski görünüm kullanılır. */
  const hierarchy = useMemo(() => {
    const ids = new Set(visibleMembers.map(m => m.id));
    const hasParent = (m: MemberWithDoctor) =>
      m.parent_id != null && m.parent_id !== m.id && ids.has(m.parent_id);
    if (!visibleMembers.some(hasParent)) return null;

    const childrenOf = new Map<number, MemberWithDoctor[]>();
    const roots: MemberWithDoctor[] = [];
    visibleMembers.forEach(m => {
      if (hasParent(m)) {
        const list = childrenOf.get(m.parent_id as number) || [];
        list.push(m);
        childrenOf.set(m.parent_id as number, list);
      } else {
        roots.push(m);
      }
    });

    // Üstten alta (seviye seviye) dolaş: her yönetici için bağlı kadro grubu
    const groups: { parent: MemberWithDoctor; children: MemberWithDoctor[] }[] = [];
    const seen = new Set<number>(roots.map(r => r.id));
    const queue = [...roots];
    while (queue.length > 0) {
      const node = queue.shift() as MemberWithDoctor;
      const kids = (childrenOf.get(node.id) || []).filter(k => !seen.has(k.id));
      if (kids.length === 0) continue;
      kids.forEach(k => seen.add(k.id));
      groups.push({ parent: node, children: kids });
      queue.push(...kids);
    }
    // Döngüsel bağlanmış (hatalı) kayıtlar kaybolmasın: en üst seviyeye ekle
    visibleMembers.forEach(m => {
      if (!seen.has(m.id)) roots.push(m);
    });

    return { roots, groups };
  }, [members, activeTab]);

  const flatMembers = hierarchy ? [] : visibleMembers;
  const boardMembers = flatMembers.filter(m => m.role === 'board');
  const chiefPhysicians = flatMembers.filter(m => m.role === 'chief_physician');
  const assistantChiefs = flatMembers.filter(m => m.role === 'assistant_chief');

  const adminRoles = [
    'administrative',
    'health_care_manager',
    'it_unit',
    'general_manager_deputy',
    'financial_affairs_manager',
    'hospitality_services_manager',
    'quality_management_manager',
  ];
  const adminMembers = flatMembers.filter(m => adminRoles.includes(m.role));

  // Grup sekmesi pasifken "Grup Geneli" şeması kaybolmasın: kendi şeması
  // olmayan hastane sekmelerinde grup şeması gösterilir.
  const activeOrgChartUrl = activeTab
    ? orgCharts[activeTab] || (!GROUP_TAB_ENABLED ? orgCharts[GROUP_KEY] : null) || null
    : null;

  const hasMedical = chiefPhysicians.length > 0 || assistantChiefs.length > 0;
  const hasAdmin = adminMembers.length > 0;

  return (
    <>
      <Helmet>
        <title>{t('management.pageTitle', 'Yönetim Kadromuz')} | Anadolu Hastaneleri Grubu</title>
        <meta
          name="description"
          content={t('management.metaDescription', 'Anadolu Hastaneleri Grubu yönetim kadrosu ve hastane yönetim ekibi.')}
        />
      </Helmet>

      {/* ─── HERO ─── */}
      <section className="relative min-h-[480px] md:min-h-[520px] flex items-center overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?ixlib=rb-4.0.3&auto=format&fit=crop&w=2400&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a1628]/95 via-[#0a1628]/80 to-[#0a1628]/50" />
        <div className="absolute left-0 top-0 h-full w-1 bg-accent" />

        <div className="container-custom relative z-10 py-24">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-3xl"
          >
            <div className="flex items-center gap-2 mb-6">
              <span className="block h-px w-10 bg-accent" />
              <span className="text-accent text-xs uppercase tracking-[0.25em] font-semibold">
                {t('management.corporateTag', 'Kurumsal')}
              </span>
            </div>

            <h1 className="text-4xl md:text-6xl font-black text-white leading-tight mb-6">
              {t('management.heroTitle1', 'Yönetim')}
              <br />
              <span className="text-accent">{t('management.heroTitle2', 'Kadromuz')}</span>
            </h1>

            <p className="text-white/70 text-lg md:text-xl leading-relaxed max-w-xl">
              {t('management.heroDesc', 'Anadolu Hastaneleri Grubu olarak, uzman ve deneyimli yönetim kadromuzla sağlık hizmetlerinde sürdürülebilir kalite ve hasta memnuniyetini önceliklendiriyoruz.')}
            </p>
          </motion.div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 overflow-hidden">
          <svg viewBox="0 0 1440 60" preserveAspectRatio="none" className="w-full h-12 md:h-16 fill-gray-50">
            <polygon points="0,60 1440,0 1440,60" />
          </svg>
        </div>
      </section>

      <SectionNav />

      {/* ─── LOADING / ERROR ─── */}
      {loading && (
        <section className="bg-gray-50 py-20">
          <div className="container-custom flex flex-col items-center justify-center">
            <FaSpinner className="animate-spin text-primary text-4xl mb-4" />
            <p className="text-gray-600">{t('management.loading', 'Yönetim ekibi yükleniyor...')}</p>
          </div>
        </section>
      )}

      {error && !loading && (
        <section className="bg-gray-50 py-20">
          <div className="container-custom text-center">
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={fetchManagementTeam}
              className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
            >
              Tekrar Dene
            </button>
          </div>
        </section>
      )}

      {!loading && !error && members.length === 0 && (
        <section className="bg-gray-50 py-20">
          <div className="container-custom text-center">
            <p className="text-gray-500 text-lg">{t('management.empty', 'Henüz yönetim ekibi bilgisi eklenmemiş.')}</p>
          </div>
        </section>
      )}

      {/* ─── ŞUBE SEÇİMİ ─── */}
      {!loading && !error && tabs.length > 1 && (
        <section className="bg-gray-50 pt-12 lg:pt-16">
          <div className="container-custom">
            <p className="text-xs uppercase tracking-[0.25em] text-gray-500 font-bold mb-4">
              {t('management.selectHospital', 'Hastane Seçin')}
            </p>
            <div
              role="tablist"
              aria-label={t('management.tabsLabel', 'Hastane yönetim kadroları')}
              className="flex flex-wrap gap-2 border-b border-gray-200 pb-px"
            >
              {tabs.map(tab => {
                const isActive = tab.key === activeTab;
                return (
                  <button
                    key={tab.key}
                    role="tab"
                    type="button"
                    id={`management-tab-${tab.key}`}
                    aria-selected={isActive}
                    aria-controls="management-tabpanel"
                    onClick={() => setActiveTab(tab.key)}
                    className={`px-5 py-3 rounded-t-xl text-sm md:text-base font-bold transition-colors border border-b-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${isActive
                        ? 'bg-white text-primary border-gray-200'
                        : 'bg-transparent text-gray-500 border-transparent hover:text-primary hover:bg-white/60'
                      }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {!loading && !error && activeTabMeta && visibleMembers.length === 0 && (
        <section className="bg-gray-50 py-20">
          <div className="container-custom text-center">
            <p className="text-gray-500 text-lg">
              {t('management.branchEmpty', '{{branch}} için henüz yönetim kadrosu bilgisi eklenmemiş.', { branch: activeTabMeta.label })}
            </p>
          </div>
        </section>
      )}

      <div
        id="management-tabpanel"
        role={tabs.length > 1 ? 'tabpanel' : undefined}
        aria-labelledby={tabs.length > 1 && activeTab ? `management-tab-${activeTab}` : undefined}
      >
      {/* ─── AKTİF ŞUBE BAŞLIĞI ─── */}
      {!loading && !error && tabs.length > 1 && activeTabMeta && visibleMembers.length > 0 && (
        <section className="bg-gray-50 pt-14 lg:pt-20">
          <div className="container-custom">
            <h2 className="text-2xl md:text-3xl font-black text-secondary">
              {activeTabMeta.label}
              <span className="text-primary"> {t('management.branchTeam', 'Yönetim Kadrosu')}</span>
            </h2>
          </div>
        </section>
      )}

      {/* ─── HİYERARŞİK GÖRÜNÜM (organizasyon şeması) ─── */}
      {!loading && !error && hierarchy && (
        <>
          <section className="bg-gray-50 py-16 lg:py-20">
            <div className="container-custom">
              <motion.div {...fadeUp} className="flex items-center gap-3 mb-6">
                <span className="block h-px flex-1 bg-gray-200 max-w-[60px]" />
                <span className="text-xs uppercase tracking-[0.25em] text-primary font-bold">
                  {t('management.hierarchyLabel', 'Organizasyon Yapısı')}
                </span>
              </motion.div>

              <motion.h2 {...fadeUp} className="text-3xl md:text-4xl font-black text-secondary mb-12">
                {t('management.hierarchyTitle', 'Üst')}{' '}
                <span className="text-primary">{t('management.hierarchyHighlight', 'Yönetim')}</span>
              </motion.h2>

              <ul className={`list-none p-0 m-0 ${hierarchy.roots.length === 1 ? 'max-w-sm mx-auto' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6'}`}>
                {hierarchy.roots.map((member, idx) => (
                  <motion.li
                    key={member.id}
                    {...fadeUp}
                    transition={{ duration: 0.5, delay: idx * 0.08 }}
                  >
                    <HierarchyCard
                      member={member}
                      featured
                      positionOpenLabel={t('management.positionOpen', 'Pozisyon Açık')}
                    />
                  </motion.li>
                ))}
              </ul>
            </div>
          </section>

          {hierarchy.groups.map((group, groupIdx) => (
            <section
              key={group.parent.id}
              className={`${groupIdx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} py-16 lg:py-20`}
            >
              <div className="container-custom">
                <motion.div {...fadeUp} className="flex items-center gap-4 mb-10">
                  <div className="w-16 h-16 rounded-full border-4 border-white shadow-md overflow-hidden flex-shrink-0 bg-gray-100">
                    <img
                      src={getMemberImage(group.parent)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-primary font-bold mb-1">
                      {t('management.reportsLabel', 'Bağlı Yönetim Kadrosu')}
                    </p>
                    <h2 className="text-xl md:text-2xl font-black text-secondary">
                      {group.parent.title}
                      {!isOpenPosition(group.parent.name) && (
                        <span className="text-gray-500 font-semibold"> — {group.parent.name}</span>
                      )}
                    </h2>
                  </div>
                </motion.div>

                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 list-none p-0 m-0 border-l-4 border-primary/20 pl-4 md:pl-8">
                  {group.children.map((member, idx) => (
                    <motion.li
                      key={member.id}
                      {...fadeUp}
                      transition={{ duration: 0.5, delay: idx * 0.07 }}
                    >
                      <HierarchyCard
                        member={member}
                        positionOpenLabel={t('management.positionOpen', 'Pozisyon Açık')}
                      />
                    </motion.li>
                  ))}
                </ul>
              </div>
            </section>
          ))}
        </>
      )}

      {/* ─── BAŞKAN VEKİLİ / ÜST YÖNETİM ─── */}
      {!loading && boardMembers.length > 0 && (
        <section className="bg-gray-50 py-20 lg:py-28">
          <div className="container-custom">
            <motion.div {...fadeUp} className="flex items-center gap-3 mb-12">
              <span className="block h-px flex-1 bg-gray-200 max-w-[60px]" />
              <span className="text-xs uppercase tracking-[0.25em] text-primary font-bold">
                {t('management.boardLabel', 'Üst Yönetim')}
              </span>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {boardMembers.map((member, idx) => (
                <motion.div
                  key={member.id}
                  {...fadeUp}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  className="max-w-sm mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100"
                >
                  <div className="h-32 bg-primary relative">
                    <div className="absolute -bottom-16 left-1/2 -translate-x-1/2">
                      <div className="w-36 h-36 rounded-full border-[5px] border-white shadow-xl overflow-hidden bg-gray-100">
                        <img
                          src={getMemberImage(member)}
                          alt={member.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                    <div className="absolute top-4 right-4 text-white/20 text-4xl">
                      {roleSectionMeta.board.icon}
                    </div>
                  </div>
                  <div className="pt-20 pb-8 px-6 text-center">
                    <h3 className="text-xl font-bold text-secondary mb-1">{member.name}</h3>
                    <p className="text-primary font-semibold text-sm mb-2">{member.title}</p>
                    {member.department && (
                      <p className="text-gray-500 text-sm">{member.department}</p>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─── TIBBİ YÖNETİM ─── */}
      {!loading && hasMedical && (
        <section className="bg-white py-20 lg:py-28">
          <div className="container-custom">
            <motion.div {...fadeUp} className="flex items-center gap-3 mb-6">
              <span className="block h-px flex-1 bg-gray-200 max-w-[60px]" />
              <span className="text-xs uppercase tracking-[0.25em] text-primary font-bold">
                {t('management.medicalLabel', 'Tıbbi Yönetim')}
              </span>
            </motion.div>

            <motion.h2 {...fadeUp} className="text-3xl md:text-4xl font-black text-secondary mb-12">
              {t('management.medicalTitle', 'Başhekimlik')} <span className="text-primary">{t('management.medicalHighlight', 'Kadrosu')}</span>
            </motion.h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Başhekim(ler) - öne çıkan */}
              {chiefPhysicians.map((member, idx) => (
                <motion.div
                  key={member.id}
                  {...fadeUp}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  className="md:col-span-2 lg:col-span-2 bg-primary rounded-2xl p-8 md:p-10 flex flex-col md:flex-row items-center gap-6 md:gap-8 text-white shadow-xl"
                >
                  <div className="w-40 h-40 md:w-44 md:h-44 rounded-full border-[5px] border-white/20 overflow-hidden flex-shrink-0 shadow-lg">
                    <img
                      src={getMemberImage(member)}
                      alt={member.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="text-center md:text-left">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-bold mb-3">
                      <FaUserMd />
                      {member.title}
                    </div>
                    <h3 className="text-2xl font-bold mb-1">{member.name}</h3>
                    {member.department && <p className="text-white/80 text-lg">{member.department}</p>}
                  </div>
                </motion.div>
              ))}

              {/* Başhekim Yardımcıları */}
              {assistantChiefs.map((member, idx) => (
                <motion.div
                  key={member.id}
                  {...fadeUp}
                  transition={{ duration: 0.5, delay: (chiefPhysicians.length + idx) * 0.1 }}
                  className="bg-gray-50 rounded-2xl p-6 border border-gray-100 hover:shadow-lg transition-shadow duration-300 flex flex-col items-center text-center"
                >
                  <div className="w-32 h-32 rounded-full border-[5px] border-white shadow-lg overflow-hidden mb-4">
                    <img
                      src={getMemberImage(member)}
                      alt={member.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-bold mb-2">
                    <FaUserMd />
                    {member.title}
                  </div>
                  <h3 className="text-base font-bold text-secondary mb-1">{member.name}</h3>
                  {member.department && <p className="text-gray-500 text-sm">{member.department}</p>}
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─── İDARİ YÖNETİM ─── */}
      {!loading && hasAdmin && (
        <section className="bg-gray-50 py-20 lg:py-28">
          <div className="container-custom">
            <motion.div {...fadeUp} className="flex items-center gap-3 mb-6">
              <span className="block h-px flex-1 bg-gray-200 max-w-[60px]" />
              <span className="text-xs uppercase tracking-[0.25em] text-primary font-bold">
                {t('management.adminLabel', 'İdari Yönetim')}
              </span>
            </motion.div>

            <motion.h2 {...fadeUp} className="text-3xl md:text-4xl font-black text-secondary mb-12">
              {t('management.adminTitle', 'İdari ve Hizmet')} <span className="text-primary">{t('management.adminHighlight', 'Yönetimi')}</span>
            </motion.h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {adminMembers.map((member, idx) => {
                const isEmpty = isOpenPosition(member.name);
                return (
                  <motion.div
                    key={member.id}
                    {...fadeUp}
                    transition={{ duration: 0.5, delay: idx * 0.07 }}
                    className={`rounded-2xl p-6 border transition-all duration-300 flex flex-col items-center text-center ${isEmpty
                        ? 'bg-white/60 border-dashed border-gray-200 text-gray-400'
                        : 'bg-white border-gray-100 hover:shadow-lg'
                      }`}
                  >
                    <div
                      className={`w-32 h-32 rounded-full border-[5px] overflow-hidden mb-4 ${isEmpty ? 'border-gray-200 bg-gray-100' : 'border-white shadow-lg'
                        }`}
                    >
                      {!isEmpty ? (
                        <img
                          src={getMemberImage(member)}
                          alt={member.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300">
                          <FaBriefcaseMedical size={28} />
                        </div>
                      )}
                    </div>

                    <div
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold mb-2 ${isEmpty ? 'bg-gray-100 text-gray-400' : 'bg-ocean-50 text-ocean-600'
                        }`}
                    >
                      {isEmpty ? <FaBriefcaseMedical /> : <FaUserTie />}
                      {member.title}
                    </div>

                    <h3
                      className={`text-base font-bold mb-1 ${isEmpty ? 'text-gray-400' : 'text-secondary'
                        }`}
                    >
                      {isEmpty ? t('management.positionOpen', 'Pozisyon Açık') : member.name}
                    </h3>

                    {member.department && (
                      <p className="text-gray-500 text-sm">{member.department}</p>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ─── ORGANİZASYON ŞEMASI ─── */}
      {!loading && !error && activeOrgChartUrl && (
        <section className="bg-white py-20 lg:py-28">
          <div className="container-custom">
            <motion.div {...fadeUp} className="flex items-center gap-3 mb-6">
              <span className="block h-px flex-1 bg-gray-200 max-w-[60px]" />
              <span className="text-xs uppercase tracking-[0.25em] text-primary font-bold">
                {t('management.orgChartLabel', 'Kurumsal Yapı')}
              </span>
            </motion.div>

            <motion.h2 {...fadeUp} className="text-3xl md:text-4xl font-black text-secondary mb-12 flex items-center gap-3">
              <FaSitemap className="text-primary" aria-hidden="true" />
              <span>
                {t('management.orgChartTitle', 'Organizasyon')}{' '}
                <span className="text-primary">{t('management.orgChartHighlight', 'Şeması')}</span>
              </span>
            </motion.h2>

            <motion.div {...fadeUp} className="flex justify-center">
              <a
                href={activeOrgChartUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block max-w-4xl w-full rounded-2xl overflow-hidden border border-gray-200 shadow-md bg-slate-50 group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="relative w-full h-[420px] md:h-[600px] bg-white pointer-events-none">
                  <object
                    data={`${activeOrgChartUrl}#toolbar=0&navpanes=0&view=FitH`}
                    type="application/pdf"
                    className="w-full h-full"
                    aria-label={t('management.orgChartFull', 'Organizasyon Şeması')}
                  >
                    <iframe
                      src={activeOrgChartUrl}
                      title={t('management.orgChartFull', 'Organizasyon Şeması')}
                      className="w-full h-full"
                    />
                  </object>
                  <div className="absolute inset-0 bg-[#0a1628]/0 group-hover:bg-[#0a1628]/40 transition-colors duration-300 flex items-center justify-center">
                    <div className="bg-white/95 text-primary font-bold px-6 py-3 rounded-xl flex items-center gap-2 shadow-lg scale-90 group-hover:scale-100 transition-transform duration-300">
                      <FaExternalLinkAlt />
                      {t('quality.openPdf', 'Tıklayın, PDF Açılsın')}
                    </div>
                  </div>
                </div>
                <div className="bg-white border-t border-gray-100 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <FaFilePdf className="text-red-500 text-xl" aria-hidden="true" />
                    <span>{t('quality.orgFileName', 'Organizasyon Şeması (PDF)')}</span>
                  </div>
                  <span className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white font-bold rounded-xl group-hover:brightness-110 transition-all text-sm">
                    <FaExternalLinkAlt className="text-xs" aria-hidden="true" />
                    {t('quality.openPdfButton', 'PDF Olarak Aç')}
                  </span>
                </div>
              </a>
            </motion.div>
          </div>
        </section>
      )}

      </div>

      {/* ─── BOTTOM CTA STRIP ─── */}
      <section className="bg-primary py-14">
        <div className="container-custom flex flex-col md:flex-row items-center justify-between gap-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <p className="text-accent text-xs uppercase tracking-[0.2em] font-bold mb-2">
              {t('common.brand', 'Anadolu Hastaneleri Grubu')}
            </p>
            <h3 className="text-2xl md:text-3xl font-black text-white">
              {t('common.ctaTitle', '"Herşey Sağlığınız İçin..."')}
            </h3>
          </motion.div>
          <motion.a
            href="/iletisim"
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="flex-shrink-0 inline-flex items-center gap-2 px-8 py-4 bg-accent text-white font-bold rounded-xl hover:brightness-110 transition-all"
          >
            {t('common.contactUs', 'İletişime Geçin')}
            <FaChevronRight className="text-sm" />
          </motion.a>
        </div>
      </section>

      <section className="bg-white py-6 border-t border-gray-100">
        <div className="container-custom">
          <LastUpdated />
        </div>
      </section>
    </>
  );
};

export default ManagementPage;
