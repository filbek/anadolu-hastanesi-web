// ============================================================
// Supabase Edge Function: admin-users
//
// Admin panelindeki "Kullanıcılar" bölümünün kullanıcı listeleme /
// oluşturma / güncelleme / silme işlemlerini sunucu tarafında yapar.
//
// NEDEN: supabase.auth.admin.* uçları yalnızca service_role anahtarıyla
// çalışır. Tarayıcıda anon anahtar bulunduğu için doğrudan çağrıldığında
// 403 "User not allowed" döner. Service_role anahtarı ise frontend'e
// konulamaz (tüm RLS'i bypass eder). Bu yüzden işlemler burada yapılır.
//
// GÜVENLİK: Her istekte çağıranın JWT'si doğrulanır ve public.profiles
// tablosundaki rolü 'admin' veya 'super_admin' olmak zorundadır. Rol
// istemciden gelen bilgiye göre değil, veritabanından okunur.
//
// İSTİSNA — çağrı merkezi süpervizörü: profil rolü 'call_center' ve
// chat_agents'ta aktif 'supervisor' olan kullanıcı Canlı Destek → Ekip
// ekranından YALNIZCA call_center hesaplarını açabilir, adını/şifresini
// değiştirebilir ve girişini kapatıp açabilir. Listeleyemez, silemez,
// rol değiştiremez, başka bir süpervizörün hesabına dokunamaz.
//
// SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY edge runtime'da otomatik gelir.
// ============================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ALLOWED_ROLES = ['user', 'editor', 'agency', 'hr', 'call_center', 'admin', 'super_admin'] as const;
type Role = (typeof ALLOWED_ROLES)[number];

// Ajans rolüne verilebilecek modüller. src/lib/roles.ts (AGENCY_MODULES)
// ve agency_role_migration.sql ile aynı liste; istemciden gelen rota
// buradan süzülür ki panelden başka bir modül "izinli" yazılamasın.
const AGENCY_PATHS = [
  '/admin/home-settings',
  '/admin/hero-slides',
  '/admin/hospitals',
  '/admin/departments',
  '/admin/doctors',
  '/admin/articles',
  '/admin/testimonials',
  '/admin/news',
  '/admin/health-tourism',
  '/admin/contact-info',
  '/admin/management-team',
  '/admin/gebe-okulu',
  '/admin/social-responsibility',
  '/admin/pages',
  '/admin/media',
  '/admin/video-content',
];

/** Gönderilmediyse undefined (dokunma); gönderildiyse süzülmüş liste */
const cleanAgencyPaths = (value: unknown): string[] | undefined => {
  if (!Array.isArray(value)) return undefined;
  return AGENCY_PATHS.filter((p) => value.includes(p));
};

/**
 * Ajansın düzenleyebildiği şubeler. Boş liste = tüm şubeler
 * (bkz. agency_hospital_scope_migration.sql). Gönderilmediyse undefined.
 */
const cleanHospitalIds = (value: unknown): number[] | undefined => {
  if (!Array.isArray(value)) return undefined;
  const ids = value.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0);
  return [...new Set(ids)];
};

// Kullanıcı yönetimi yapabilecek roller
const MANAGER_ROLES = ['admin', 'super_admin'];

type Action = 'list' | 'create' | 'update' | 'delete';

interface Payload {
  action?: Action;
  id?: string;
  email?: string;
  password?: string;
  full_name?: string;
  role?: string;
  is_active?: boolean;
  allowed_admin_paths?: string[];
  allowed_hospital_ids?: number[];
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !serviceKey) {
      return json({ error: 'Sunucu yapılandırması eksik' }, 500);
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // --- 1) Çağıranın kimliği ---
    const authHeader = req.headers.get('Authorization') ?? '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return json({ error: 'Oturum bulunamadı' }, 401);
    }

    const { data: caller, error: callerError } = await admin.auth.getUser(token);
    if (callerError || !caller?.user) {
      return json({ error: 'Geçersiz oturum' }, 401);
    }

    // --- 2) Çağıranın rolü veritabanından ---
    const { data: callerProfile, error: profileError } = await admin
      .from('profiles')
      .select('role')
      .eq('id', caller.user.id)
      .maybeSingle();

    if (profileError) {
      console.error('admin-users profil okuma hatası:', profileError);
      return json({ error: 'Yetki doğrulanamadı' }, 500);
    }

    const isManager = !!callerProfile && MANAGER_ROLES.includes(callerProfile.role);

    let isChatSupervisor = false;
    if (!isManager && callerProfile?.role === 'call_center') {
      const { data: agentRow } = await admin
        .from('chat_agents')
        .select('agent_role, is_active')
        .eq('user_id', caller.user.id)
        .maybeSingle();
      isChatSupervisor = !!agentRow?.is_active && agentRow.agent_role === 'supervisor';
    }

    if (!isManager && !isChatSupervisor) {
      return json({ error: 'Bu işlem için yetkiniz yok' }, 403);
    }

    const payload = (await req.json().catch(() => ({}))) as Payload;
    const action = payload.action;

    // --- 2b) Süpervizör sınırları ---
    if (isChatSupervisor) {
      if (action !== 'create' && action !== 'update') {
        return json({ error: 'Bu işlem için yetkiniz yok' }, 403);
      }
      // Süpervizör yalnızca çağrı merkezi hesabı açar; rol değiştiremez
      delete payload.allowed_admin_paths;
      delete payload.allowed_hospital_ids;
      if (action === 'create') payload.role = 'call_center';
      if (action === 'update') {
        delete payload.role;
        delete payload.email;

        if (!payload.id) return json({ error: 'Kullanıcı kimliği eksik' }, 400);

        const [{ data: target }, { data: targetAgent }] = await Promise.all([
          admin.from('profiles').select('role').eq('id', payload.id).maybeSingle(),
          admin
            .from('chat_agents')
            .select('agent_role')
            .eq('user_id', payload.id)
            .maybeSingle(),
        ]);
        if (target?.role !== 'call_center') {
          return json({ error: 'Yalnızca çağrı merkezi hesaplarını düzenleyebilirsiniz' }, 403);
        }
        if (targetAgent?.agent_role === 'supervisor' && payload.id !== caller.user.id) {
          return json({ error: 'Başka bir süpervizörün hesabını yalnızca yönetici düzenleyebilir' }, 403);
        }
      }
    }

    // --- 3) İşlemler ---
    if (action === 'list') {
      const { data, error } = await admin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      if (error) return json({ error: error.message }, 400);

      const ids = data.users.map((u) => u.id);
      const idFilter = ids.length ? ids : ['00000000-0000-0000-0000-000000000000'];
      let { data: profiles, error: profilesError } = await admin
        .from('profiles')
        .select('id, full_name, role, avatar_url, allowed_admin_paths, allowed_hospital_ids')
        .in('id', idFilter);

      // agency_*_migration.sql dosyaları henüz çalıştırılmadıysa sütun yoktur;
      // liste rolsüz görünmesin diye sütunsuz tekrar dene
      if (profilesError) {
        console.error('admin-users profil listesi hatası:', profilesError);
        ({ data: profiles } = await admin
          .from('profiles')
          .select('id, full_name, role, avatar_url')
          .in('id', idFilter) as any);
      }

      const profileById = new Map(
        (profiles ?? []).map((p: any) => [p.id, p]),
      );

      const users = data.users.map((u: any) => {
        const p: any = profileById.get(u.id) ?? {};
        const bannedUntil = u.banned_until ? Date.parse(u.banned_until) : 0;
        return {
          id: u.id,
          email: u.email ?? '',
          full_name: p.full_name || u.user_metadata?.full_name || u.email || '',
          role: (p.role || u.user_metadata?.role || 'user') as Role,
          is_active: !(bannedUntil && bannedUntil > Date.now()),
          created_at: u.created_at,
          last_login: u.last_sign_in_at ?? '',
          avatar_url: p.avatar_url || u.user_metadata?.avatar_url || undefined,
          allowed_admin_paths: p.allowed_admin_paths ?? [],
          allowed_hospital_ids: p.allowed_hospital_ids ?? [],
        };
      });

      return json({ users });
    }

    if (action === 'create') {
      const { email, password, full_name } = payload;
      const role = (payload.role ?? 'user') as Role;
      const isActive = payload.is_active !== false;

      if (!email || !password) {
        return json({ error: 'E-posta ve şifre zorunlu' }, 400);
      }
      if (!ALLOWED_ROLES.includes(role)) {
        return json({ error: 'Geçersiz rol' }, 400);
      }

      const agencyPaths = role === 'agency' ? cleanAgencyPaths(payload.allowed_admin_paths) ?? [] : undefined;
      if (agencyPaths && agencyPaths.length === 0) {
        return json({ error: 'Ajans kullanıcısı için en az bir modül seçin' }, 400);
      }
      const agencyHospitals = role === 'agency' ? cleanHospitalIds(payload.allowed_hospital_ids) : undefined;

      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        ban_duration: isActive ? 'none' : '876000h',
        user_metadata: { full_name: full_name ?? '', role },
      });
      if (error) return json({ error: error.message }, 400);

      const newId = data.user!.id;

      // profiles kaydı trigger ile açılmış olabilir; upsert güvenli yol
      const { error: upsertError } = await admin.from('profiles').upsert(
        {
          id: newId,
          email,
          full_name: full_name ?? '',
          role,
          // Yalnızca ajansta yazılır; migration çalışmamış ortamda diğer
          // rollerin oluşturulması olmayan sütuna takılmasın
          ...(agencyPaths ? { allowed_admin_paths: agencyPaths } : {}),
          ...(agencyHospitals ? { allowed_hospital_ids: agencyHospitals } : {}),
        },
        { onConflict: 'id' },
      );
      if (upsertError) {
        console.error('admin-users profil yazma hatası:', upsertError);
        return json({ error: 'Kullanıcı açıldı ancak profil kaydedilemedi: ' + upsertError.message }, 500);
      }

      return json({
        user: {
          id: newId,
          email,
          full_name: full_name ?? '',
          role,
          is_active: isActive,
          allowed_admin_paths: agencyPaths ?? [],
          allowed_hospital_ids: agencyHospitals ?? [],
          created_at: data.user!.created_at,
          last_login: '',
        },
      });
    }

    if (action === 'update') {
      const { id, email, full_name } = payload;
      const role = payload.role as Role | undefined;

      if (!id) return json({ error: 'Kullanıcı kimliği eksik' }, 400);
      if (role && !ALLOWED_ROLES.includes(role)) {
        return json({ error: 'Geçersiz rol' }, 400);
      }

      // Yönetici kendi rolünü düşüremesin / kendini pasife alamasın
      const selfEdit = id === caller.user.id;
      if (selfEdit && role && !MANAGER_ROLES.includes(role)) {
        return json({ error: 'Kendi yönetici rolünüzü kaldıramazsınız' }, 400);
      }
      if (selfEdit && payload.is_active === false) {
        return json({ error: 'Kendi hesabınızı pasife alamazsınız' }, 400);
      }

      if (payload.password !== undefined && payload.password.length < 6) {
        return json({ error: 'Şifre en az 6 karakter olmalı' }, 400);
      }

      const agencyPaths = cleanAgencyPaths(payload.allowed_admin_paths);
      if (role === 'agency' && agencyPaths && agencyPaths.length === 0) {
        return json({ error: 'Ajans kullanıcısı için en az bir modül seçin' }, 400);
      }
      const agencyHospitals = cleanHospitalIds(payload.allowed_hospital_ids);

      // Yalnızca gönderilen alanlar; eksik rol 'user' diye yazılmasın
      const metadata: Record<string, unknown> = {};
      if (full_name !== undefined) metadata.full_name = full_name;
      if (role) metadata.role = role;

      const attrs: Record<string, unknown> = {};
      if (Object.keys(metadata).length) attrs.user_metadata = metadata;
      if (email) attrs.email = email;
      if (payload.password) attrs.password = payload.password;
      if (payload.is_active !== undefined) {
        attrs.ban_duration = payload.is_active ? 'none' : '876000h';
      }

      if (Object.keys(attrs).length) {
        const { error } = await admin.auth.admin.updateUserById(id, attrs);
        if (error) return json({ error: error.message }, 400);
      }

      // Girişi kapatılan çağrı merkezi hesabı otomatik atama almasın;
      // açılınca ekibe geri dönsün.
      if (payload.is_active !== undefined) {
        const { data: tp } = await admin
          .from('profiles')
          .select('role')
          .eq('id', id)
          .maybeSingle();
        if ((role ?? tp?.role) === 'call_center') {
          await admin
            .from('chat_agents')
            .update({ is_active: payload.is_active })
            .eq('user_id', id);
        }
      }

      const profileUpdate: Record<string, unknown> = {};
      if (email) profileUpdate.email = email;
      if (full_name !== undefined) profileUpdate.full_name = full_name;
      if (role) profileUpdate.role = role;
      if (agencyPaths) profileUpdate.allowed_admin_paths = agencyPaths;
      if (agencyHospitals) profileUpdate.allowed_hospital_ids = agencyHospitals;

      if (Object.keys(profileUpdate).length) {
        const { error: pErr } = await admin
          .from('profiles')
          .update(profileUpdate)
          .eq('id', id);
        if (pErr) {
          console.error('admin-users profil güncelleme hatası:', pErr);
          return json({ error: 'Profil güncellenemedi: ' + pErr.message }, 500);
        }
      }

      return json({ ok: true });
    }

    if (action === 'delete') {
      const { id } = payload;
      if (!id) return json({ error: 'Kullanıcı kimliği eksik' }, 400);
      if (id === caller.user.id) {
        return json({ error: 'Kendi hesabınızı silemezsiniz' }, 400);
      }

      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) return json({ error: error.message }, 400);

      return json({ ok: true });
    }

    return json({ error: 'Bilinmeyen işlem' }, 400);
  } catch (err) {
    console.error('admin-users error:', err);
    return json({ error: String(err) }, 500);
  }
});
