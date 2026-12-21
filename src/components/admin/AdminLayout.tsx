import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useSupabase } from '../../contexts/SupabaseContext';
import {
  canAccessAdminPanel, canUseLiveChat, isCallCenterOnlyRole, restrictedPathsFor, landingPathFor,
  ROLE_LABELS, AppRole,
} from '../../lib/roles';
import {
  fetchConversations, fetchConversationMessages, subscribeToChatChanges,
  hasUnreadForAgent, isRelevantForAgent,
  agentHeartbeat, AgentStatus, AGENT_STATUS_LABELS,
} from '../../services/chatService';
import {
  playChatAlert, notifyNewChat, requestNotificationPermission, primeChatAlerts,
  loadNotificationPrefs, saveNotificationPrefs,
  NotificationPrefs, DEFAULT_PREFS,
} from '../../utils/chatNotifications';
import {
  FaHospital, FaStethoscope, FaUserMd, FaNewspaper, FaUsers,
  FaSignOutAlt, FaTachometerAlt, FaBars, FaTimes, FaCog,
  FaImages, FaFileAlt, FaPhone, FaGlobe, FaEnvelope,
  FaDatabase, FaVideo, FaAward, FaFilePdf, FaChevronRight,
  FaSlideshare, FaComments, FaChartBar, FaCertificate, FaClipboardList, FaHistory, FaUserTie,
  FaBaby, FaHandshake, FaSitemap, FaHandHoldingHeart, FaWhatsapp, FaHeadset,
  FaBell, FaVolumeUp, FaVolumeMute, FaBriefcase, FaLanguage, FaSearch
} from 'react-icons/fa';

/** Sidebar'da rozet gösterilen menü öğesi */
const LIVE_CHAT_PATH = '/admin/live-chat';
const AGENT_STATUS_KEY = 'ahg_agent_status';

/**
 * Menü araması için metni sadeleştirir: küçük harf + Türkçe karakterler
 * ASCII karşılığına. Böylece "iletisim" yazan "İletişim"i, "saglik" yazan
 * "Sağlık"ı bulur.
 */
const normalizeSearch = (text: string) =>
  text
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .trim();

const AdminLayout = () => {
  const { user, signOut, userProfile } = useSupabase();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [unreadChats, setUnreadChats] = useState(0);
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_PREFS);
  // Operatörün seçtiği durum sayfa yenilense de korunsun; eskiden her
  // açılışta "müsait" başlıyor, "meşgul" seçen operatör görüşme alıyordu.
  const [agentStatus, setAgentStatus] = useState<AgentStatus>(() => {
    try {
      const saved = localStorage.getItem(AGENT_STATUS_KEY);
      if (saved === 'online' || saved === 'away' || saved === 'offline') return saved;
    } catch {
      /* yoksay */
    }
    return 'online';
  });
  // Görüşme başına en son bilinen mesaj zamanı. null = henüz ilk yükleme
  // yapılmadı; sayfa açılışında bekleyenler için uyarı çalmasın.
  const seenRef = useRef<Map<string, string> | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const [menuQuery, setMenuQuery] = useState('');
  const menuSearchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPrefs(loadNotificationPrefs());
  }, []);

  // Ctrl+K / Cmd+K: hangi sayfada olunursa olunsun menü aramasına odaklan
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSidebarOpen(true);
        // Kapalı kenar çubuğu açılırken input henüz görünür olmayabilir
        setTimeout(() => {
          menuSearchRef.current?.focus();
          menuSearchRef.current?.select();
        }, 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const togglePref = useCallback(async (key: keyof NotificationPrefs) => {
    // Masaüstü bildirimi izni yalnızca kullanıcı tıklamasından istenebilir
    if (key === 'desktop' && !prefs.desktop) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        alert(
          'Masaüstü bildirimi için tarayıcı izni gerekiyor. ' +
            'Adres çubuğundaki kilit simgesinden bildirimlere izin verebilirsiniz.',
        );
        return;
      }
    }
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    saveNotificationPrefs(next);
    if (key === 'sound' && next.sound) playChatAlert();
  }, [prefs]);

  // Canlı destek rozeti, uyarı sesi ve çevrimiçi sinyali: yöneticiler + çağrı merkezi
  const isChatOperator = !!user && canUseLiveChat(userProfile);

  /*
   * Kısıtlı roller: editör yalnızca içerik modüllerini, ajans yalnızca
   * Kullanıcılar sayfasında kendisine işaretlenen modülleri, İK (hr) yalnızca
   * İnsan Kaynakları modülünü, çağrı merkezi (call_center) yalnızca
   * Canlı Destek'i görür.
   *
   * Buradaki filtre KOZMETİKTİR — asıl kapı veritabanındaki RLS'tir
   * (bkz. hr_role_job_applications_migration.sql). Diğer tabloların
   * politikaları is_admin() üzerine kurulu olduğu için 'hr' rolü adresi
   * elle yazsa bile veri okuyup yazamaz. Menü ve yönlendirme yalnızca
   * kullanıcıyı boş ekranlarla uğraştırmamak için.
   */
  const allowedPaths = user ? restrictedPathsFor(userProfile) : null;
  const canAccessPanel = !!user && canAccessAdminPanel(userProfile);

  const pathAllowed =
    !allowedPaths || allowedPaths.some((p) => location.pathname.startsWith(p));

  // İlk tıklamada ses motorunu aç ve bildirim iznini iste (tarayıcı kuralı)
  useEffect(() => {
    if (!isChatOperator) return;
    return primeChatAlerts(prefs.desktop);
  }, [isChatOperator, prefs.desktop]);

  // Yanıt bekleyen canlı destek görüşmeleri — Realtime ile anlık güncellenir.
  // Operatör hangi sayfada olursa olsun yeni mesajı fark etsin diye burada.
  useEffect(() => {
    if (!isChatOperator) return;

    const refresh = () => {
      fetchConversations('all')
        .then((list) => {
          // Rozet: kendine atanmış ya da havuzda bekleyen, operatörün henüz
          // görmediği ziyaretçi mesajı olan görüşmeler. Yanıtlanan ya da
          // açılıp okunan görüşme sayıdan düşer. Başkasına atanmış işler
          // sayılmaz — operatör başkasının işi için uyarılmamalı.
          const waiting = list.filter(
            (c) => isRelevantForAgent(c, user?.id) && hasUnreadForAgent(c),
          );

          // Yeni ziyaretçi mesajı: bekleyen bir görüşmenin son mesaj zamanı
          // ilerlediyse (ya da görüşme yeni açıldıysa) uyar. Sayının artmasını
          // beklemek, zaten bekleyen görüşmeye gelen mesajları kaçırıyordu.
          const seen = seenRef.current;
          const fresh = seen
            ? waiting.filter((c) => seen.get(c.id) !== c.last_message_at)
            : [];

          seenRef.current = new Map(list.map((c) => [c.id, c.last_message_at]));
          setUnreadChats(waiting.length);

          if (fresh.length === 0) return;
          if (prefs.sound) playChatAlert();
          if (prefs.desktop) {
            const conv = fresh[0];
            const who = conv.visitor_name || 'Ziyaretçi';
            // Karta tıklayınca doğrudan o görüşme açılsın
            const openChat = () => navigate(`${LIVE_CHAT_PATH}?c=${conv.id}`);
            fetchConversationMessages(conv.id)
              .then((msgs) => {
                const last = [...msgs].reverse().find((m) => m.sender_role === 'visitor');
                const preview = last?.content?.trim() || (last?.attachment_name ? `📎 ${last.attachment_name}` : '');
                notifyNewChat(
                  `Yeni mesaj: ${who}`,
                  (preview ? preview.slice(0, 140) : 'Yeni bir canlı destek mesajı var.') +
                    (waiting.length > 1 ? `
${waiting.length} görüşme yanıt bekliyor.` : ''),
                  openChat,
                );
              })
              .catch(() => notifyNewChat(`Yeni mesaj: ${who}`, 'Yeni bir canlı destek mesajı var.', openChat));
          }
        })
        .catch((err) => console.error('Okunmamış sohbet sayısı alınamadı:', err));
    };

    refresh();
    return subscribeToChatChanges(refresh);
  }, [isChatOperator, prefs.sound, prefs.desktop, user?.id, navigate]);

  /*
   * Operatör çevrimiçi sinyali. Otomatik atamanın kime görüşme
   * yollayacağını bu belirler — 90 saniyeden eski sinyal çevrimdışı sayılır.
   *
   * Presence WIDGET'A YANSITILMAZ: çağrı merkezi 7/24 çalışıyor, heartbeat
   * bir aksaklıkla dursa widget "çevrimdışı" derdi ve teknik bir arıza
   * doğrudan hasta erişimine dönüşürdü.
   */
  useEffect(() => {
    try {
      localStorage.setItem(AGENT_STATUS_KEY, agentStatus);
    } catch {
      /* yoksay */
    }
  }, [agentStatus]);

  // Çağrı merkezi her sayfada sinyal gönderir; yönetici yalnızca Canlı
  // Destek sayfasındayken müsait sayılır — slider düzenleyen yöneticiye
  // hasta görüşmesi atanmasın.
  const sendsPresence =
    isChatOperator &&
    (isCallCenterOnlyRole(userProfile) || location.pathname.startsWith(LIVE_CHAT_PATH));

  useEffect(() => {
    if (!sendsPresence) return;

    // Sekme arka plandayken de operatörün seçtiği durum gönderilir. Eskiden
    // arka planda "meşgul" sayılıyordu; operatörler paneli genelde başka
    // sekmede açık tuttuğu için otomatik atama kimseyi bulamıyor, görüşmeler
    // havuzda kalıyordu. Arka planda bildirim kartı + ses uyardığı için
    // görüşme artık kaçmaz. Panel kapanınca sinyal durur ve 90 sn sonra
    // operatör müsait sayılmaz.
    const beat = () => agentHeartbeat(agentStatus);

    // Sekme kapanınca 90 sn beklemeden çevrimdışı say; bu arada açılan
    // görüşme kapanmış panele atanmasın
    const goOffline = () => agentHeartbeat('offline');

    beat();
    const interval = setInterval(beat, 30000);
    document.addEventListener('visibilitychange', beat);
    window.addEventListener('pagehide', goOffline);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', beat);
      window.removeEventListener('pagehide', goOffline);
    };
  }, [sendsPresence, agentStatus]);

  // Yönetici Canlı Destek'ten ayrılınca müsait sayılmasın. Ayrı effect:
  // durum değişiminde çalışmasın ki "çevrimdışı" yeni durumla yarışmasın.
  useEffect(() => {
    if (!sendsPresence) return;
    return () => {
      agentHeartbeat('offline');
    };
  }, [sendsPresence]);

  // Okunmamış sayısı sekme başlığına da yazılsın
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\)\s*/, '');
    document.title = unreadChats > 0 ? `(${unreadChats}) ${base}` : base;
  }, [unreadChats, location.pathname]);

  if (!canAccessPanel) {
    return <Navigate to="/" />;
  }

  // Ajans hesabı açılmış ama henüz modül işaretlenmemiş: yönlendirilecek
  // sayfa yok. Yönlendirme döngüsüne girmek yerine durumu söyle.
  if (allowedPaths && allowedPaths.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
          <h1 className="mb-2 text-lg font-semibold text-slate-900">Henüz modül atanmamış</h1>
          <p className="mb-6 text-sm text-slate-600">
            Hesabınız için yönetim panelinde görüntülenecek bir bölüm tanımlanmamış.
            Lütfen site yöneticisiyle iletişime geçin.
          </p>
          <button
            onClick={() => signOut()}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark"
          >
            Çıkış Yap
          </button>
        </div>
      </div>
    );
  }

  // Kısıtlı rollerde panelin giriş noktası Dashboard değil, kendi modülüdür
  if (!pathAllowed) {
    return <Navigate to={landingPathFor(userProfile)} replace />;
  }

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const navGroups = [
    {
      label: 'SAYFA YÖNETİMİ',
      items: [
        { path: '/admin/home-settings', icon: FaTachometerAlt, label: 'Ana Sayfa', keywords: 'anasayfa homepage giriş' },
        { path: '/admin/hero-slides', icon: FaSlideshare, label: 'Hero Slider', keywords: 'banner kaydırıcı afiş görsel slayt' },
        { path: '/admin/hospitals', icon: FaHospital, label: 'Hastaneler', keywords: 'hastane şube ulaşım adres' },
        { path: '/admin/departments', icon: FaStethoscope, label: 'Bölümler', keywords: 'bölüm branş birim poliklinik tıbbi birimler' },
        { path: '/admin/doctors', icon: FaUserMd, label: 'Doktorlar', keywords: 'doktor hekim özgeçmiş cv randevu' },
        { path: '/admin/articles', icon: FaNewspaper, label: 'Sağlık Rehberi', keywords: 'makale blog yazı' },
        { path: '/admin/testimonials', icon: FaComments, label: 'Hasta Yorumları', keywords: 'yorum görüş referans' },
        { path: '/admin/news', icon: FaNewspaper, label: 'Haberler', keywords: 'haber duyuru etkinlik' },
        { path: '/admin/health-tourism', icon: FaGlobe, label: 'Sağlık Turizmi', keywords: 'uluslararası hasta international' },
        { path: '/admin/contact-info', icon: FaPhone, label: 'İletişim', keywords: 'telefon adres harita e-posta' },
        { path: '/admin/management-team', icon: FaUserTie, label: 'Yönetim Ekibi', keywords: 'yönetici kadro yönetim kurulu' },
        { path: '/admin/management-organization-chart', icon: FaSitemap, label: 'Yönetim Org. Şeması', keywords: 'organizasyon şeması yönetim' },
        { path: '/admin/gebe-okulu', icon: FaBaby, label: 'Gebe Okulu', keywords: 'seminer hamile gebelik' },
        { path: '/admin/social-responsibility', icon: FaHandHoldingHeart, label: 'Sosyal Sorumluluk', keywords: 'kurumsal sosyal proje' },
      ]
    },
    {
      label: 'İÇERİK & MEDYA',
      items: [
        { path: '/admin/pages', icon: FaFileAlt, label: 'Tüm Sayfalar', keywords: 'sayfa içerik metin kurumsal' },
        { path: '/admin/media', icon: FaImages, label: 'Medya Galerisi', keywords: 'resim görsel fotoğraf dosya yükle' },
        { path: '/admin/presentations', icon: FaFilePdf, label: 'Sunumlar', keywords: 'sunum pdf' },
        { path: '/admin/video-content', icon: FaVideo, label: 'Video İçerikler', keywords: 'video youtube' },
      ]
    },
    {
      label: 'HASTA HİZMETLERİ',
      items: [
        // Canlı desteğin tüm alt bölümleri (rapor, ekip, hazır yanıtlar,
        // etiketler, ayarlar) bu sayfanın içindeki sekme çubuğunda.
        { path: LIVE_CHAT_PATH, icon: FaHeadset, label: 'Canlı Destek', keywords: 'chat sohbet mesaj çağrı merkezi hazır yanıtlar etiketler rapor ekip' },
        { path: '/admin/patient-info', icon: FaFilePdf, label: 'Hasta Bilgilendirme', keywords: 'hasta rehberi broşür pdf form' },
        { path: '/admin/contracted-institutions', icon: FaHandshake, label: 'Anlaşmalı Kurumlar', keywords: 'sigorta kurum anlaşma sgk' },
        { path: '/admin/interpreters', icon: FaLanguage, label: 'Tercümanlar', keywords: 'tercüman çevirmen dil' },
        { path: '/admin/patient-feedback', icon: FaClipboardList, label: 'Geri Bildirimler', keywords: 'şikayet öneri memnuniyet anket' },
        { path: '/admin/second-opinion', icon: FaEnvelope, label: 'İkinci Görüş Başvuruları', keywords: 'ikinci görüş başvuru' },
        { path: '/admin/international-requests', icon: FaGlobe, label: 'Sağlık Turizmi Talepleri', keywords: 'uluslararası hasta talep form' },
        { path: '/admin/quality-certificates', icon: FaAward, label: 'Kalite Sertifikaları', keywords: 'kalite sertifika belge' },
        { path: '/admin/quality-committees', icon: FaClipboardList, label: 'Kalite Komiteleri', keywords: 'kalite komite kurul' },
      { path: '/admin/organization-chart', icon: FaSitemap, label: 'Organizasyon Şeması', keywords: 'organizasyon şema' },
      ]
    },
    {
      // İK'nın gördüğü tek grup. İleride ilan yönetimi / pozisyon tanımları
      // eklenirse buraya girer.
      label: 'İNSAN KAYNAKLARI',
      items: [
        { path: '/admin/job-applications', icon: FaBriefcase, label: 'İş Başvuruları', keywords: 'ik kariyer iş başvuru cv' },
      ]
    },
    {
      label: 'SİSTEM',
      items: [
        { path: '/admin/users', icon: FaUsers, label: 'Kullanıcılar', keywords: 'kullanıcı yetki rol hesap şifre' },
        { path: '/admin/site-stats', icon: FaChartBar, label: 'İstatistikler', keywords: 'istatistik sayı rakam' },
        { path: '/admin/accreditations', icon: FaCertificate, label: 'Akreditasyonlar', keywords: 'akreditasyon jci belge' },
        { path: '/admin/translations', icon: FaGlobe, label: 'Otomatik Çeviri', keywords: 'çeviri dil tercüme' },
        { path: '/admin/seo', icon: FaGlobe, label: 'SEO Ayarları', keywords: 'meta başlık açıklama google' },
        { path: '/admin/settings', icon: FaCog, label: 'Site Ayarları', keywords: 'ayar e-posta bildirim çağrı merkezi popup genel' },
        { path: '/admin/whatsapp-routing', icon: FaWhatsapp, label: 'WhatsApp Yönlendirme', keywords: 'whatsapp numara yönlendirme' },
        { path: '/admin/audit-logs', icon: FaHistory, label: 'Aktivite Logları', keywords: 'log kayıt geçmiş işlem' },
        { path: '/admin/test-connection', icon: FaDatabase, label: 'Bağlantı Testi', keywords: 'supabase veritabanı bağlantı test' },
      ]
    }
  ];

  // Kısıtlı rollere yalnızca izinli rotalar gösterilir; boş kalan grup başlığı düşer
  const permittedGroups = allowedPaths
    ? navGroups
        .map((g) => ({ ...g, items: g.items.filter((i) => allowedPaths.includes(i.path)) }))
        .filter((g) => g.items.length > 0)
    : navGroups;

  // Menü araması: yazılan her kelime öğenin adında, anahtar kelimelerinde
  // ya da grup başlığında geçmeli ("saglik talep" -> Sağlık Turizmi Talepleri)
  const queryTokens = normalizeSearch(menuQuery).split(/\s+/).filter(Boolean);
  const visibleGroups = queryTokens.length
    ? permittedGroups
        .map((g) => ({
          ...g,
          items: g.items.filter((i) => {
            const haystack = normalizeSearch(`${i.label} ${i.keywords} ${g.label}`);
            return queryTokens.every((tok) => haystack.includes(tok));
          }),
        }))
        .filter((g) => g.items.length > 0)
    : permittedGroups;
  const firstMatch = queryTokens.length ? visibleGroups[0]?.items[0] : undefined;

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside
        className={`bg-[#0F1F3A] text-slate-300 w-72 flex-shrink-0 transition-all duration-300 ease-in-out border-r border-white/5 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:-ml-72'
          } fixed lg:relative h-full z-50 shadow-2xl`}
      >
        <div className="flex flex-col h-full">
          {/* Logo Section */}
          <div className="p-6 flex items-center justify-between">
            <Link to="/admin" className="flex items-center space-x-3 group">
              <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/30 group-hover:scale-105 transition-transform duration-200">
                <span className="text-white font-bold text-xl">A</span>
              </div>
              <div className="flex flex-col">
                <span className="text-white font-bold tracking-tight text-lg leading-none">ANADOLU</span>
                <span className="text-ocean-400 text-xs font-semibold tracking-widest mt-0.5">ADMIN</span>
              </div>
            </Link>
            <button className="lg:hidden text-slate-400 hover:text-white" onClick={toggleSidebar}>
              <FaTimes size={20} />
            </button>
          </div>

          {/* Menü araması */}
          <div className="px-4 pb-3">
            <div className="relative">
              <FaSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={13} />
              <label htmlFor="admin-menu-search" className="sr-only">Menüde ara</label>
              <input
                id="admin-menu-search"
                ref={menuSearchRef}
                type="search"
                value={menuQuery}
                onChange={(e) => setMenuQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && firstMatch) {
                    navigate(firstMatch.path);
                    setMenuQuery('');
                  } else if (e.key === 'Escape') {
                    setMenuQuery('');
                    e.currentTarget.blur();
                  }
                }}
                placeholder="Menüde ara…"
                autoComplete="off"
                className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 pl-9 pr-14 text-sm text-white placeholder-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              {!menuQuery && (
                <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-white/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-400 lg:block">
                  Ctrl K
                </kbd>
              )}
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto px-4 py-2 custom-scrollbar">
            {queryTokens.length > 0 && visibleGroups.length === 0 && (
              <p className="px-4 py-6 text-center text-sm text-slate-400" role="status">
                “{menuQuery.trim()}” için menü bulunamadı.
              </p>
            )}
            {visibleGroups.map((group, gIdx) => (
              <div key={gIdx} className="mb-8">
                <h3 className="px-4 text-[11px] font-bold text-slate-400 uppercase tracking-[2px] mb-3">
                  {group.label}
                </h3>
                <ul className="space-y-1">
                  {group.items.map((item) => {
                    // Alt rotalarda da vurgulu kalsın:
                    // /admin/live-chat/stats -> "Canlı Destek" aktif
                    const isActive =
                      location.pathname === item.path ||
                      location.pathname.startsWith(`${item.path}/`);
                    // Enter'a basınca açılacak ilk sonuç çerçeveyle belli olsun
                    const isEnterTarget = !isActive && firstMatch?.path === item.path;
                    return (
                      <li key={item.path}>
                        <Link
                          to={item.path}
                          onClick={() => setMenuQuery('')}
                          className={`flex items-center justify-between px-4 py-2.5 rounded-xl transition-all duration-200 group ${isActive
                            ? 'bg-primary text-white shadow-lg shadow-primary/20'
                            : 'hover:bg-white/5 hover:text-white'
                            } ${isEnterTarget ? 'ring-1 ring-primary/60 bg-white/5 text-white' : ''}`}
                        >
                          <div className="flex items-center">
                            <item.icon className={`mr-3.5 transition-colors ${isActive ? 'text-white' : 'group-hover:text-primary'}`} />
                            <span className="text-[14px] font-medium">{item.label}</span>
                          </div>
                          {item.path === LIVE_CHAT_PATH && unreadChats > 0 ? (
                            <span
                              className="ml-2 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-coral px-1.5 text-[11px] font-bold text-white"
                              aria-label={`${unreadChats} yanıtlanmamış görüşme`}
                            >
                              {unreadChats > 9 ? '9+' : unreadChats}
                            </span>
                          ) : (
                            isActive && <FaChevronRight size={10} className="text-white/50" />
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          {/* User Section Bottom */}
          <div className="p-4 bg-black/20 mt-auto">
            <button
              onClick={async () => {
                // Çıkışta çevrimdışı ol; oturum kapanınca sinyal gönderilemez
                if (isChatOperator) await agentHeartbeat('offline');
                signOut();
              }}
              className="flex items-center w-full px-4 py-3 rounded-xl hover:bg-red-500/10 hover:text-red-500 transition-all duration-200 text-slate-400"
            >
              <FaSignOutAlt className="mr-3" />
              <span className="text-sm font-medium">Güvenli Çıkış</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200/60 sticky top-0 z-40">
          <div className="h-full px-8 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                className="lg:hidden p-2 rounded-lg hover:bg-slate-100 transition-colors"
                onClick={toggleSidebar}
              >
                <FaBars className="text-slate-600" />
              </button>
              <div className="hidden md:flex items-center text-slate-400 text-sm">
                <span>Yönetim Paneli</span>
                <FaChevronRight size={10} className="mx-3 opacity-50" />
                <span className="text-slate-900 font-medium capitalize">
                  {location.pathname === '/admin' ? 'Dashboard' : location.pathname.split('/').pop()?.replace('-', ' ')}
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-6">
              {/* Operatör müsaitlik durumu — otomatik atamayı besler */}
              <div className="flex items-center gap-2">
                <label htmlFor="agent-status" className="sr-only">
                  Müsaitlik durumu
                </label>
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    agentStatus === 'online'
                      ? 'bg-green-500'
                      : agentStatus === 'away'
                      ? 'bg-amber-400'
                      : 'bg-slate-300'
                  }`}
                  aria-hidden="true"
                />
                <select
                  id="agent-status"
                  value={agentStatus}
                  onChange={(e) => setAgentStatus(e.target.value as AgentStatus)}
                  title="Canlı destek müsaitlik durumunuz"
                  className="rounded-lg border border-slate-200 bg-white py-1.5 pl-2 pr-7 text-xs font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  {(['online', 'away', 'offline'] as AgentStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {AGENT_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Canlı destek bildirim tercihleri — operatörün başka
                  sekmedeyken yeni sohbeti kaçırmaması için */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => togglePref('sound')}
                  aria-pressed={prefs.sound}
                  title={prefs.sound ? 'Uyarı sesi açık' : 'Uyarı sesi kapalı'}
                  aria-label={prefs.sound ? 'Uyarı sesini kapat' : 'Uyarı sesini aç'}
                  className={`rounded-lg p-2.5 transition-colors ${
                    prefs.sound
                      ? 'bg-primary/10 text-primary'
                      : 'text-slate-400 hover:bg-slate-100'
                  }`}
                >
                  {prefs.sound ? <FaVolumeUp size={14} /> : <FaVolumeMute size={14} />}
                </button>
                <button
                  onClick={() => togglePref('desktop')}
                  aria-pressed={prefs.desktop}
                  title={
                    prefs.desktop
                      ? 'Masaüstü bildirimi açık'
                      : 'Masaüstü bildirimi kapalı'
                  }
                  aria-label={
                    prefs.desktop
                      ? 'Masaüstü bildirimini kapat'
                      : 'Masaüstü bildirimini aç'
                  }
                  className={`relative rounded-lg p-2.5 transition-colors ${
                    prefs.desktop
                      ? 'bg-primary/10 text-primary'
                      : 'text-slate-400 hover:bg-slate-100'
                  }`}
                >
                  <FaBell size={14} />
                  {unreadChats > 0 && (
                    <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-coral" />
                  )}
                </button>
              </div>

              <div className="hidden sm:flex flex-col items-end mr-4">
                <span className="text-slate-900 font-bold text-sm leading-none mb-1">
                  {user?.user_metadata?.full_name || user?.email?.split('@')[0]}
                </span>
                <span className="text-primary text-[11px] font-bold uppercase tracking-wider">
                  {ROLE_LABELS[userProfile?.role as AppRole] ?? 'Kullanıcı'}
                </span>
              </div>

              <div className="relative group">
                <div className="w-11 h-11 rounded-2xl bg-slate-100 overflow-hidden border-2 border-white shadow-sm group-hover:shadow-md transition-all duration-200">
                  {user?.user_metadata?.avatar_url ? (
                    <img
                      src={user.user_metadata.avatar_url}
                      alt="Avatar"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary font-bold">
                      {user?.email?.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                {/* Status Dot */}
                <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full"></div>
              </div>
            </div>
          </div>
        </header>

        {/* Dynamic Content Container */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto px-8 py-8 custom-scrollbar">
          <div className="max-w-7xl mx-auto animate-fade-in">
            {/* Okunmamış sayısı ChatAdminLayout'un sekme rozetinde de
                kullanılıyor; ikinci bir Realtime aboneliği açmamak için
                context ile aktarılıyor. */}
            <Outlet context={{ unreadChats }} />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;

