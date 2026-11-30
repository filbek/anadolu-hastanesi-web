import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { FaSearch, FaEdit, FaTrash, FaUserPlus, FaSave } from 'react-icons/fa';
import { callAdminUsers } from '../../services/adminUsersService';
import { supabase } from '../../lib/supabase';
import { AGENCY_MODULES } from '../../lib/roles';

const AGENCY_GROUPS = Array.from(new Set(AGENCY_MODULES.map((m) => m.group)));

interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'editor' | 'agency' | 'hr' | 'call_center' | 'user' | 'super_admin';
  is_active: boolean;
  /** Ajans rolünde görülebilen admin rotaları */
  allowed_admin_paths?: string[];
  /** Ajans rolünde düzenlenebilen şubeler; boş = tüm şubeler */
  allowed_hospital_ids?: number[];
  created_at: string;
  last_login: string;
  avatar_url?: string;
}

const AdminUsers = () => {
  const { t } = useTranslation();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    email: '',
    full_name: '',
    role: 'user' as User['role'],
    is_active: true,
    password: '',
    allowed_admin_paths: [] as string[],
    // Şube yetkisi: all_hospitals açıkken liste yok sayılır
    all_hospitals: true,
    allowed_hospital_ids: [] as number[]
  });
  const [hospitals, setHospitals] = useState<{ id: number; name: string }[]>([]);

  useEffect(() => {
    fetchUsers();
    // Ajans şube yetkisi kutuları için
    supabase
      .from('hospitals')
      .select('id, name')
      .order('name')
      .then(({ data }) => setHospitals((data || []) as { id: number; name: string }[]));
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setLoadError(null);

      const { users: fetched } = await callAdminUsers<{ users: User[] }>({ action: 'list' });
      setUsers(fetched || []);
    } catch (error: any) {
      console.error('Error fetching users:', error);
      setUsers([]);
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const isAgency = formData.role === 'agency';
    if (isAgency && formData.allowed_admin_paths.length === 0) {
      alert(t('admin.users.agencyNoModules', 'Ajans kullanıcısı için en az bir menü seçin.'));
      return;
    }
    if (isAgency && !formData.all_hospitals && formData.allowed_hospital_ids.length === 0) {
      alert(t('admin.users.agencyNoHospitals', 'En az bir şube seçin ya da "Tüm şubeler"i işaretleyin.'));
      return;
    }
    // Boş şube listesi "tüm şubeler" demektir
    const hospitalIds = formData.all_hospitals ? [] : formData.allowed_hospital_ids;
    // Yalnızca ajansta gönderilir; diğer rollerde kayıtlı liste değişmez
    const agencyFields = isAgency
      ? { allowed_admin_paths: formData.allowed_admin_paths, allowed_hospital_ids: hospitalIds }
      : {};

    try {
      setSaving(true);

      if (editingUser) {
        await callAdminUsers({
          action: 'update',
          id: editingUser.id,
          email: formData.email,
          full_name: formData.full_name,
          role: formData.role,
          is_active: formData.is_active,
          ...agencyFields,
          // Boşsa gönderilmez; şifre değişmez
          ...(formData.password ? { password: formData.password } : {})
        });

        const {
          password: _password,
          allowed_admin_paths: _paths,
          allowed_hospital_ids: _hospitalIds,
          all_hospitals: _allHospitals,
          ...rest
        } = formData;
        setUsers(users.map(user =>
          user.id === editingUser.id
            ? { ...user, ...rest, ...agencyFields }
            : user
        ));
      } else {
        const { user: created } = await callAdminUsers<{ user: User }>({
          action: 'create',
          email: formData.email,
          password: formData.password,
          full_name: formData.full_name,
          role: formData.role,
          is_active: formData.is_active,
          ...agencyFields
        });

        setUsers([created, ...users]);
      }

      setShowForm(false);
      setEditingUser(null);
      setFormData({
        email: '',
        full_name: '',
        role: 'user',
        is_active: true,
        password: '',
        allowed_admin_paths: [],
        all_hospitals: true,
        allowed_hospital_ids: []
      });

      alert(editingUser ? t('admin.userUpdated', 'Kullanıcı güncellendi!') : t('admin.userCreated', 'Kullanıcı oluşturuldu!'));
    } catch (error: any) {
      console.error('Error saving user:', error);
      alert(t('admin.userSaveError', 'Kullanıcı kaydedilirken hata oluştu: ') + error.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteUser = async (id: string) => {
    if (!confirm(t('admin.confirmDeleteUser', 'Bu kullanıcıyı silmek istediğinizden emin misiniz?'))) return;

    try {
      await callAdminUsers({ action: 'delete', id });

      setUsers(users.filter(user => user.id !== id));
      alert(t('admin.userDeleted', 'Kullanıcı silindi!'));
    } catch (error: any) {
      console.error('Error deleting user:', error);
      alert(t('admin.userDeleteError', 'Kullanıcı silinirken hata oluştu: ') + error.message);
    }
  };

  const editUser = (user: User) => {
    setEditingUser(user);
    setFormData({
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      is_active: user.is_active,
      password: '',
      allowed_admin_paths: user.allowed_admin_paths ?? [],
      all_hospitals: (user.allowed_hospital_ids ?? []).length === 0,
      allowed_hospital_ids: user.allowed_hospital_ids ?? []
    });
    setShowForm(true);
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'super_admin':
        return 'bg-amber-100 text-amber-800';
      case 'admin':
        return 'bg-red-100 text-red-800';
      case 'editor':
        return 'bg-blue-100 text-blue-800';
      case 'agency':
        return 'bg-indigo-100 text-indigo-800';
      case 'hr':
        return 'bg-purple-100 text-purple-800';
      case 'call_center':
        return 'bg-teal-100 text-teal-800';
      default:
        return 'bg-green-100 text-green-800';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'super_admin':
        return t('admin.role.superAdmin', 'Süper Yönetici');
      case 'admin':
        return t('admin.role.admin', 'Yönetici');
      case 'editor':
        return t('admin.role.editor', 'Editör');
      case 'agency':
        return t('admin.role.agency', 'Ajans');
      case 'hr':
        return t('admin.role.hr', 'İnsan Kaynakları');
      case 'call_center':
        return t('admin.role.callCenter', 'Çağrı Merkezi');
      default:
        return t('admin.role.user', 'Kullanıcı');
    }
  };

  const filteredUsers = users.filter(user =>
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.full_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold text-primary">{t('admin.users.title', 'Kullanıcı Yönetimi')}</h1>
        <button
          onClick={() => {
            setShowForm(true);
            setEditingUser(null);
            setFormData({
              email: '',
              full_name: '',
              role: 'user',
              is_active: true,
              password: '',
              allowed_admin_paths: [],
              all_hospitals: true,
              allowed_hospital_ids: []
            });
          }}
          className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors flex items-center"
        >
          <FaUserPlus className="mr-2" />
          {t('admin.users.new', 'Yeni Kullanıcı')}
        </button>
      </div>

      {loadError && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4 mb-6">
          {t('admin.users.loadError', 'Kullanıcılar yüklenemedi: ')}{loadError}
        </div>
      )}

      {/* Search */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <div className="relative">
          <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder={t('admin.users.searchPlaceholder', 'Kullanıcı ara...')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('admin.label.user', 'Kullanıcı')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('admin.label.role', 'Rol')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('admin.label.status', 'Durum')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('admin.label.lastLogin', 'Son Giriş')}
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('admin.label.actions', 'İşlemler')}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        {user.avatar_url ? (
                          <img
                            className="h-10 w-10 rounded-full"
                            src={user.avatar_url}
                            alt={user.full_name}
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center">
                            <span className="text-white font-medium text-sm">
                              {user.full_name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{user.full_name}</div>
                        <div className="text-sm text-gray-500">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getRoleBadgeColor(user.role)}`}>
                      {getRoleLabel(user.role)}
                    </span>
                    {user.role === 'agency' && (
                      <div className="mt-1 text-xs text-gray-500">
                        {(user.allowed_admin_paths ?? []).length} {t('admin.users.agencyModuleCount', 'menü')}
                        {' · '}
                        {(user.allowed_hospital_ids ?? []).length === 0
                          ? t('admin.users.agencyAllHospitals', 'tüm şubeler')
                          : `${(user.allowed_hospital_ids ?? []).length} ${t('admin.users.agencyHospitalCount', 'şube')}`}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${user.is_active
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                      }`}>
                      {user.is_active ? t('admin.active', 'Aktif') : t('admin.passive', 'Pasif')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {user.last_login ? new Date(user.last_login).toLocaleDateString('tr-TR') : t('admin.never', 'Hiç giriş yapmadı')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                    <button
                      onClick={() => editUser(user)}
                      className="text-blue-600 hover:text-blue-800 transition-colors"
                      title={t('admin.edit', 'Düzenle')}
                    >
                      <FaEdit />
                    </button>
                    <button
                      onClick={() => deleteUser(user.id)}
                      className="text-red-600 hover:text-red-800 transition-colors"
                      title={t('admin.delete', 'Sil')}
                    >
                      <FaTrash />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {filteredUsers.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 text-6xl mb-4">👥</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">{t('admin.users.notFound', 'Kullanıcı bulunamadı')}</h3>
          <p className="text-gray-500 mb-4">
            {searchTerm ? t('admin.searchNoResults', 'Arama kriterlerinize uygun kullanıcı bulunamadı.') : t('admin.users.empty', 'Henüz hiç kullanıcı bulunmuyor.')}
          </p>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-semibold mb-4">
              {editingUser ? t('admin.users.edit', 'Kullanıcı Düzenle') : t('admin.users.new', 'Yeni Kullanıcı')}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.label.email', 'E-posta')}
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.label.fullName', 'Ad Soyad')}
                </label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                />
              </div>

              <div>
                <label htmlFor="user-password" className="block text-sm font-medium text-gray-700 mb-1">
                  {editingUser
                    ? t('admin.label.newPassword', 'Yeni Şifre')
                    : t('admin.label.password', 'Şifre')}
                </label>
                <input
                  id="user-password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  required={!editingUser}
                  minLength={6}
                  autoComplete="new-password"
                  placeholder={editingUser ? t('admin.users.passwordKeep', 'Boş bırakılırsa değişmez') : undefined}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.label.role', 'Rol')}
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="user">{t('admin.role.user', 'Kullanıcı')}</option>
                  <option value="editor">{t('admin.role.editor', 'Editör')}</option>
                  <option value="agency">{t('admin.role.agency', 'Ajans')}</option>
                  <option value="hr">{t('admin.role.hr', 'İnsan Kaynakları')}</option>
                  <option value="call_center">{t('admin.role.callCenter', 'Çağrı Merkezi')}</option>
                  <option value="admin">{t('admin.role.admin', 'Yönetici')}</option>
                </select>
              </div>

              {formData.role === 'agency' && (
                <fieldset className="border border-gray-200 rounded-lg p-4">
                  <legend className="px-1 text-sm font-medium text-gray-700">
                    {t('admin.users.agencyModules', 'Görebileceği menüler')}
                  </legend>
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs text-gray-500">
                      {t(
                        'admin.users.agencyModulesHint',
                        'Ajans yalnızca işaretlenen bölümleri görür ve düzenleyebilir.'
                      )}
                    </p>
                    <div className="flex-shrink-0 space-x-3 text-xs">
                      <button
                        type="button"
                        className="text-primary hover:underline"
                        onClick={() =>
                          setFormData({ ...formData, allowed_admin_paths: AGENCY_MODULES.map((m) => m.path) })
                        }
                      >
                        {t('admin.selectAll', 'Tümünü seç')}
                      </button>
                      <button
                        type="button"
                        className="text-gray-500 hover:underline"
                        onClick={() => setFormData({ ...formData, allowed_admin_paths: [] })}
                      >
                        {t('admin.clear', 'Temizle')}
                      </button>
                    </div>
                  </div>
                  {AGENCY_GROUPS.map((group) => (
                    <div key={group} className="mb-3 last:mb-0">
                      <div className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1.5">
                        {group}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5">
                        {AGENCY_MODULES.filter((m) => m.group === group).map((m) => (
                          <label key={m.path} className="flex items-center text-sm text-gray-700">
                            <input
                              type="checkbox"
                              className="mr-2"
                              checked={formData.allowed_admin_paths.includes(m.path)}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  allowed_admin_paths: e.target.checked
                                    ? [...formData.allowed_admin_paths, m.path]
                                    : formData.allowed_admin_paths.filter((p) => p !== m.path)
                                })
                              }
                            />
                            {m.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </fieldset>
              )}

              {formData.role === 'agency' && (
                <fieldset className="border border-gray-200 rounded-lg p-4">
                  <legend className="px-1 text-sm font-medium text-gray-700">
                    {t('admin.users.agencyHospitals', 'Düzenleyebileceği şubeler')}
                  </legend>
                  <p className="text-xs text-gray-500 mb-3">
                    {t(
                      'admin.users.agencyHospitalsHint',
                      'Hastaneler, Doktorlar, Yönetim Ekibi, Gebe Okulu, Sosyal Sorumluluk, Hasta Yorumları ve bölümlerin randevu kodlarında geçerlidir. Haberler, Bölümler, Sağlık Rehberi gibi şube ayrımı olmayan menüler bundan etkilenmez.'
                    )}
                  </p>
                  <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                    <input
                      type="checkbox"
                      className="mr-2"
                      checked={formData.all_hospitals}
                      onChange={(e) => setFormData({ ...formData, all_hospitals: e.target.checked })}
                    />
                    {t('admin.users.allHospitals', 'Tüm şubeler')}
                  </label>
                  {!formData.all_hospitals && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 pl-5">
                      {hospitals.map((h) => (
                        <label key={h.id} className="flex items-center text-sm text-gray-700">
                          <input
                            type="checkbox"
                            className="mr-2"
                            checked={formData.allowed_hospital_ids.includes(h.id)}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                allowed_hospital_ids: e.target.checked
                                  ? [...formData.allowed_hospital_ids, h.id]
                                  : formData.allowed_hospital_ids.filter((x) => x !== h.id)
                              })
                            }
                          />
                          {h.name}
                        </label>
                      ))}
                    </div>
                  )}
                </fieldset>
              )}

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="mr-2"
                />
                <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
                  {t('admin.label.active', 'Aktif')}
                </label>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  {t('admin.cancel', 'İptal')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark flex items-center disabled:opacity-60"
                >
                  <FaSave className="mr-2" />
                  {saving
                    ? t('admin.saving', 'Kaydediliyor...')
                    : editingUser ? t('admin.update', 'Güncelle') : t('admin.create', 'Oluştur')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
