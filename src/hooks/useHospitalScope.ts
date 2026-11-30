import { useSupabase } from '../contexts/SupabaseContext';
import { agencyHospitalIdsFor } from '../lib/roles';

type Id = number | string | null | undefined;

/**
 * Şube kısıtlı ajans için admin ekranlarındaki listeleri ve şube
 * seçimlerini daraltır. Kısıtı olmayan herkes için (yönetici, editör,
 * şubesi sınırlanmamış ajans) hiçbir şeyi değiştirmez.
 *
 * KOZMETİKTİR: asıl kapı agency_hospital_scope_migration.sql'deki RLS
 * politikalarıdır. Buradaki filtre, ajansın kaydedemeyeceği kayıtları
 * görüp "kaydettim ama olmadı" yaşamasını önler.
 */
export const useHospitalScope = () => {
  const { userProfile } = useSupabase();
  const ids = agencyHospitalIdsFor(userProfile);
  const restricted = ids !== null;

  /** Bu şubenin kaydını düzenleyebilir mi? Kısıtlıyken boş şube → hayır */
  const allows = (hospitalId: Id): boolean => {
    if (!ids) return true;
    if (hospitalId === null || hospitalId === undefined || hospitalId === '') return false;
    return ids.includes(Number(hospitalId));
  };

  /** Hastane listesi (liste ekranı ya da şube seçim kutusu) */
  const scopeHospitals = <T extends { id: Id }>(list: T[]): T[] =>
    restricted ? list.filter((h) => allows(h.id)) : list;

  /** hospital_id taşıyan kayıtlar (doktor, yönetim ekibi, seminer...) */
  const scopeRows = <T extends { hospital_id?: Id }>(rows: T[]): T[] =>
    restricted ? rows.filter((r) => allows(r.hospital_id)) : rows;

  return { restricted, allows, scopeHospitals, scopeRows };
};
