import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase, UserCredentials, NewUser, UserProfile } from '../lib/supabase';

type SupabaseContextType = {
  session: Session | null;
  user: User | null;
  userProfile: UserProfile | null;
  /** Profil sorgusu tamamlandı mı — satır bulunamamış olsa bile true olur */
  profileLoaded: boolean;
  loading: boolean;
  signUp: (userData: NewUser) => Promise<{ error: any | null; data: any | null }>;
  signIn: (credentials: UserCredentials) => Promise<{ error: any | null; data: any | null }>;
  signOut: () => Promise<void>;
  updateProfile: (profile: Partial<UserProfile>) => Promise<{ error: any | null; data: any | null }>;
  uploadAvatar: (file: File) => Promise<{ error: any | null; url: string | null }>;
};

const SupabaseContext = createContext<SupabaseContextType | undefined>(undefined);

export function SupabaseProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Safety timeout for loading state
    const loadingTimeout = setTimeout(() => {
      if (loading) {
        console.warn('⚠️ Supabase initialization timed out (10s). Forcing loading to false.');
        setLoading(false);
      }
    }, 10000);

    // Get initial session
    //
    // Profil BEKLENEREK yüklenir: loading erken false olursa rota
    // koruyucuları (AdminRoute) rolü henüz bilmeden karar verir ve
    // kullanıcı gitmek istediği admin sayfasından login'e düşer.
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        await fetchUserProfile(session.user.id);
      } else {
        setProfileLoaded(true);
      }
      setLoading(false);
      clearTimeout(loadingTimeout);
    }).catch(err => {
      console.error('Initial session error:', err);
      setLoading(false);
      clearTimeout(loadingTimeout);
    });

    // Listen for auth changes
    //
    // DİKKAT: Bu geri çağrı supabase-js'in auth kilidi içinde çalışır.
    // İçinde bir Supabase çağrısını await etmek kilitlenmeye yol açar
    // (ekran sonsuza kadar yükleniyor kalır). Bu yüzden profil sorgusu
    // beklenmez, kilit bırakıldıktan sonra çalışsın diye kuyruğa alınır.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        setTimeout(() => { void fetchUserProfile(session.user.id); }, 0);
      } else {
        setUserProfile(null);
        setProfileLoaded(true);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const fetchUserProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error('Profile fetch error:', error);
        return;
      }

      // Satır yoksa da null yazılır; aksi halde önceki kullanıcının
      // profili ekranda kalır.
      setUserProfile((data as UserProfile) ?? null);
    } catch (error) {
      console.error('Error fetching user profile:', error);
    } finally {
      // Sorgu hata verse bile "denendi" say — rota koruyucuları
      // sonsuza kadar bekleme ekranında kalmasın.
      setProfileLoaded(true);
    }
  };

  const signUp = async ({ email, password, full_name, phone }: NewUser) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name,
            phone,
          },
        },
      });

      if (error) {
        return { error, data: null };
      }

      if (data.user) {
        // Rol asla istemciden atanmaz; yetkilendirme veritabanında yapılır
        const { error: profileError } = await supabase.from('profiles').insert([
          {
            id: data.user.id,
            full_name,
            email,
            phone,
            role: 'user',
          },
        ]);

        if (profileError) {
          return { error: profileError, data: null };
        }
      }

      return { data, error: null };
    } catch (error) {
      return { error, data: null };
    }
  };

  const signIn = async ({ email, password }: UserCredentials) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (!error && data.user) {
        setUser(data.user);
        setSession(data.session);
        // Rol bilgisi yalnızca veritabanındaki profilden okunur
        await fetchUserProfile(data.user.id);
      }

      return { data, error };
    } catch (error) {
      return { error, data: null };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const updateProfile = async (profile: Partial<UserProfile>) => {
    try {
      if (!user) {
        throw new Error('User not authenticated');
      }

      // role, id ve email istemciden güncellenemez
      const safeUpdates: Partial<UserProfile> = { ...profile };
      delete safeUpdates.role;
      delete safeUpdates.allowed_admin_paths;
      delete safeUpdates.allowed_hospital_ids;
      delete safeUpdates.id;
      delete safeUpdates.email;

      const { data, error } = await supabase
        .from('profiles')
        .update({
          ...safeUpdates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (error) {
        return { error, data: null };
      }

      // Update local state
      setUserProfile((prev) => {
        if (!prev) return null;
        return { ...prev, ...safeUpdates };
      });

      return { data, error: null };
    } catch (error) {
      return { error, data: null };
    }
  };

  const uploadAvatar = async (file: File) => {
    try {
      if (!user) {
        throw new Error('User not authenticated');
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Math.random()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('user-avatars')
        .upload(filePath, file);

      if (uploadError) {
        return { error: uploadError, url: null };
      }

      const { data } = supabase.storage.from('user-avatars').getPublicUrl(filePath);
      const avatarUrl = data.publicUrl;

      // Update user profile with new avatar URL
      const { error: updateError } = await updateProfile({ avatar_url: avatarUrl });

      if (updateError) {
        return { error: updateError, url: null };
      }

      return { error: null, url: avatarUrl };
    } catch (error) {
      return { error, url: null };
    }
  };

  const value = {
    session,
    user,
    userProfile,
    profileLoaded,
    loading,
    signUp,
    signIn,
    signOut,
    updateProfile,
    uploadAvatar,
  };

  return <SupabaseContext.Provider value={value}>{children}</SupabaseContext.Provider>;
}

export function useSupabase() {
  const context = useContext(SupabaseContext);
  if (context === undefined) {
    throw new Error('useSupabase must be used within a SupabaseProvider');
  }
  return context;
}
