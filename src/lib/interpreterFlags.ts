import type { FlagComponent } from 'country-flag-icons/react/3x2';
import {
  AE, AL, AM, AZ, BA, BG, DE, DZ, EG, ES, FR, GB, GE, GR, HR, HU, IE, IQ, IR, IT, KG, KZ, LY,
  MA, MD, ME, MK, NL, NZ, RO, RS, RU, SA, SI, TJ, TM, TN, UA, US, UZ, XK, ZA,
} from 'country-flag-icons/react/3x2';

/**
 * Tercüman listesindeki etiketlerin (ülke / bölge / dil adı) bayrak karşılıkları.
 * Etiketler panelden serbest metin girilir; burada tanınmayan etiket bayraksız
 * gösterilir. Yeni ülke eklemek için: bileşeni içe aktarın, FLAGS'e ekleyin ve
 * LABEL_CODES'a Türkçe adını (küçük harf, Türkçe karaktersiz) yazın.
 */
const FLAGS: Record<string, FlagComponent> = {
  AE, AL, AM, AZ, BA, BG, DE, DZ, EG, ES, FR, GB, GE, GR, HR, HU, IE, IQ, IR, IT, KG, KZ, LY,
  MA, MD, ME, MK, NL, NZ, RO, RS, RU, SA, SI, TJ, TM, TN, UA, US, UZ, XK, ZA,
};

const LABEL_CODES: Record<string, string[]> = {
  // Ülkeler
  almanya: ['DE'],
  amerika: ['US'],
  abd: ['US'],
  arnavutluk: ['AL'],
  azerbaycan: ['AZ'],
  bae: ['AE'],
  birlesikarapemirlikleri: ['AE'],
  bosnahersek: ['BA'],
  bosna: ['BA'],
  bulgaristan: ['BG'],
  cezayir: ['DZ'],
  ermenistan: ['AM'],
  fas: ['MA'],
  fransa: ['FR'],
  guneyafrika: ['ZA'],
  gurcistan: ['GE'],
  hirvatistan: ['HR'],
  hollanda: ['NL'],
  ingiltere: ['GB'],
  irak: ['IQ'],
  iran: ['IR'],
  irlanda: ['IE'],
  ispanya: ['ES'],
  italya: ['IT'],
  karadag: ['ME'],
  kazakistan: ['KZ'],
  kirgizistan: ['KG'],
  kosova: ['XK'],
  kuzeymakedonya: ['MK'],
  makedonya: ['MK'],
  libya: ['LY'],
  macaristan: ['HU'],
  misir: ['EG'],
  moldova: ['MD'],
  ozbekistan: ['UZ'],
  romanya: ['RO'],
  rusya: ['RU'],
  sirbistan: ['RS'],
  slovenya: ['SI'],
  suudiarabistan: ['SA'],
  tacikistan: ['TJ'],
  tunus: ['TN'],
  turkmenistan: ['TM'],
  ukrayna: ['UA'],
  yenizelanda: ['NZ'],
  yunanistan: ['GR'],
  // Bölgeler
  balkanlar: ['RS', 'BA', 'MK', 'ME'],
  turkicumhuriyetler: ['KZ', 'UZ', 'KG', 'TM', 'AZ'],
  // Diller (ülkesi ayrıca yazılmışsa bayrak tekrarlanmaz)
  almanca: ['DE'],
  arnavutca: ['AL'],
  bulgarca: ['BG'],
  fransizca: ['FR'],
  ingilizce: ['GB'],
  ispanyolca: ['ES'],
  macarca: ['HU'],
  rus: ['RU'],
  rusca: ['RU'],
};

/** "Güney Afrika" -> "guneyafrika" */
const normalize = (label: string) =>
  label
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '');

export type LabelFlag = { code: string; Flag: FlagComponent };

/** Etiketin bayrakları; tanınmıyorsa boş dizi. */
export const flagsForLabel = (label: string): LabelFlag[] =>
  (LABEL_CODES[normalize(label)] || []).map((code) => ({ code, Flag: FLAGS[code] }));

/** Bayrağın erişilebilir adı için ülke adı, sayfa dilinde ("Kazakistan", "Kazakhstan"…). */
export const countryName = (code: string, lang: string): string => {
  try {
    return new Intl.DisplayNames([lang], { type: 'region' }).of(code) || code;
  } catch {
    return code;
  }
};
