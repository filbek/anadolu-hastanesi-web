import type { FlagComponent } from 'country-flag-icons/react/3x2';
import {
  AE, AL, AM, AZ, BA, BG, DE, DZ, EG, ES, FR, GB, GE, GR, HR, HU, IE, IQ, IR, IT, KG, KZ, LY,
  MA, MD, ME, MK, NL, NZ, RO, RS, RU, SA, SI, TJ, TM, TN, UA, US, UZ, XK, ZA,
} from 'country-flag-icons/react/3x2';

/**
 * Tercüman listesindeki etiketlerin (ülke / bölge / dil adı) bayrak karşılıkları.
 * Etiketler panelden serbest metin girilir; burada tanınmayan etiket bayraksız
 * gösterilir ve çevrilmez. Yeni ülke eklemek için: bileşeni içe aktarın, FLAGS'e ekleyin
 * ve LABELS'a Türkçe adını (küçük harf, Türkçe karaktersiz) İngilizcesiyle yazın.
 */
const FLAGS: Record<string, FlagComponent> = {
  AE, AL, AM, AZ, BA, BG, DE, DZ, EG, ES, FR, GB, GE, GR, HR, HU, IE, IQ, IR, IT, KG, KZ, LY,
  MA, MD, ME, MK, NL, NZ, RO, RS, RU, SA, SI, TJ, TM, TN, UA, US, UZ, XK, ZA,
};

type LabelInfo = {
  /** Gösterilecek bayrakların ülke kodları */
  codes: string[];
  /** İngilizce karşılığı (sayfa varsayılan olarak İngilizce açılır) */
  en: string;
  /** Tek ülke etiketi: diğer dillerde ülke adı tarayıcıdan (Intl) alınır */
  country?: true;
  /** Dil etiketi: diğer dillerde dil adı tarayıcıdan (Intl) alınır */
  language?: string;
};

const LABELS: Record<string, LabelInfo> = {
  // Ülkeler
  almanya: { codes: ['DE'], en: 'Germany', country: true },
  amerika: { codes: ['US'], en: 'United States', country: true },
  abd: { codes: ['US'], en: 'United States', country: true },
  arnavutluk: { codes: ['AL'], en: 'Albania', country: true },
  azerbaycan: { codes: ['AZ'], en: 'Azerbaijan', country: true },
  bae: { codes: ['AE'], en: 'United Arab Emirates', country: true },
  birlesikarapemirlikleri: { codes: ['AE'], en: 'United Arab Emirates', country: true },
  bosnahersek: { codes: ['BA'], en: 'Bosnia and Herzegovina', country: true },
  bosna: { codes: ['BA'], en: 'Bosnia', country: true },
  bulgaristan: { codes: ['BG'], en: 'Bulgaria', country: true },
  cezayir: { codes: ['DZ'], en: 'Algeria', country: true },
  ermenistan: { codes: ['AM'], en: 'Armenia', country: true },
  fas: { codes: ['MA'], en: 'Morocco', country: true },
  fransa: { codes: ['FR'], en: 'France', country: true },
  guneyafrika: { codes: ['ZA'], en: 'South Africa', country: true },
  gurcistan: { codes: ['GE'], en: 'Georgia', country: true },
  hirvatistan: { codes: ['HR'], en: 'Croatia', country: true },
  hollanda: { codes: ['NL'], en: 'Netherlands', country: true },
  ingiltere: { codes: ['GB'], en: 'England', country: true },
  irak: { codes: ['IQ'], en: 'Iraq', country: true },
  iran: { codes: ['IR'], en: 'Iran', country: true },
  irlanda: { codes: ['IE'], en: 'Ireland', country: true },
  ispanya: { codes: ['ES'], en: 'Spain', country: true },
  italya: { codes: ['IT'], en: 'Italy', country: true },
  karadag: { codes: ['ME'], en: 'Montenegro', country: true },
  kazakistan: { codes: ['KZ'], en: 'Kazakhstan', country: true },
  kirgizistan: { codes: ['KG'], en: 'Kyrgyzstan', country: true },
  kosova: { codes: ['XK'], en: 'Kosovo', country: true },
  kuzeymakedonya: { codes: ['MK'], en: 'North Macedonia', country: true },
  makedonya: { codes: ['MK'], en: 'North Macedonia', country: true },
  libya: { codes: ['LY'], en: 'Libya', country: true },
  macaristan: { codes: ['HU'], en: 'Hungary', country: true },
  misir: { codes: ['EG'], en: 'Egypt', country: true },
  moldova: { codes: ['MD'], en: 'Moldova', country: true },
  ozbekistan: { codes: ['UZ'], en: 'Uzbekistan', country: true },
  romanya: { codes: ['RO'], en: 'Romania', country: true },
  rusya: { codes: ['RU'], en: 'Russia', country: true },
  sirbistan: { codes: ['RS'], en: 'Serbia', country: true },
  slovenya: { codes: ['SI'], en: 'Slovenia', country: true },
  suudiarabistan: { codes: ['SA'], en: 'Saudi Arabia', country: true },
  tacikistan: { codes: ['TJ'], en: 'Tajikistan', country: true },
  tunus: { codes: ['TN'], en: 'Tunisia', country: true },
  turkmenistan: { codes: ['TM'], en: 'Turkmenistan', country: true },
  ukrayna: { codes: ['UA'], en: 'Ukraine', country: true },
  yenizelanda: { codes: ['NZ'], en: 'New Zealand', country: true },
  yunanistan: { codes: ['GR'], en: 'Greece', country: true },
  // Bölgeler
  balkanlar: { codes: ['RS', 'BA', 'MK', 'ME'], en: 'Balkans' },
  turkicumhuriyetler: { codes: ['KZ', 'UZ', 'KG', 'TM', 'AZ'], en: 'Turkic Republics' },
  // Diller (ülkesi ayrıca yazılmışsa bayrak tekrarlanmaz)
  almanca: { codes: ['DE'], en: 'German', language: 'de' },
  arnavutca: { codes: ['AL'], en: 'Albanian', language: 'sq' },
  bulgarca: { codes: ['BG'], en: 'Bulgarian', language: 'bg' },
  fransizca: { codes: ['FR'], en: 'French', language: 'fr' },
  ingilizce: { codes: ['GB'], en: 'English', language: 'en' },
  ispanyolca: { codes: ['ES'], en: 'Spanish', language: 'es' },
  macarca: { codes: ['HU'], en: 'Hungarian', language: 'hu' },
  rus: { codes: ['RU'], en: 'Russian', language: 'ru' },
  rusca: { codes: ['RU'], en: 'Russian', language: 'ru' },
  arapca: { codes: ['SA'], en: 'Arabic', language: 'ar' },
  azerice: { codes: ['AZ'], en: 'Azerbaijani', language: 'az' },
  bosnakca: { codes: ['BA'], en: 'Bosnian', language: 'bs' },
  ermenice: { codes: ['AM'], en: 'Armenian', language: 'hy' },
  farsca: { codes: ['IR'], en: 'Persian', language: 'fa' },
  felemenkce: { codes: ['NL'], en: 'Dutch', language: 'nl' },
  hollandaca: { codes: ['NL'], en: 'Dutch', language: 'nl' },
  gurcuce: { codes: ['GE'], en: 'Georgian', language: 'ka' },
  hirvatca: { codes: ['HR'], en: 'Croatian', language: 'hr' },
  italyanca: { codes: ['IT'], en: 'Italian', language: 'it' },
  kazakca: { codes: ['KZ'], en: 'Kazakh', language: 'kk' },
  kirgizca: { codes: ['KG'], en: 'Kyrgyz', language: 'ky' },
  makedonca: { codes: ['MK'], en: 'Macedonian', language: 'mk' },
  ozbekce: { codes: ['UZ'], en: 'Uzbek', language: 'uz' },
  romence: { codes: ['RO'], en: 'Romanian', language: 'ro' },
  rumence: { codes: ['RO'], en: 'Romanian', language: 'ro' },
  sirpca: { codes: ['RS'], en: 'Serbian', language: 'sr' },
  slovence: { codes: ['SI'], en: 'Slovenian', language: 'sl' },
  tacikce: { codes: ['TJ'], en: 'Tajik', language: 'tg' },
  turkce: { codes: [], en: 'Turkish', language: 'tr' },
  turkmence: { codes: ['TM'], en: 'Turkmen', language: 'tk' },
  ukraynaca: { codes: ['UA'], en: 'Ukrainian', language: 'uk' },
  yunanca: { codes: ['GR'], en: 'Greek', language: 'el' },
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
  (LABELS[normalize(label)]?.codes || []).map((code) => ({ code, Flag: FLAGS[code] }));

const capitalize = (text: string, lang: string) =>
  text.charAt(0).toLocaleUpperCase(lang) + text.slice(1);

/** Etiket bir dil adıysa ("Fransızca") true; ülke / bölge etiketlerinde false. */
export const isLanguageLabel = (label: string): boolean => !!LABELS[normalize(label)]?.language;

/**
 * Panelde Türkçe girilen etiketin sayfa dilindeki karşılığı ("İngiltere" -> "England").
 * Türkçede ve tanınmayan etiketlerde girilen metin aynen döner; İngilizce dışındaki
 * dillerde bölge adları için İngilizce karşılık kullanılır.
 */
export const translateLabel = (label: string, lang: string): string => {
  const info = LABELS[normalize(label)];
  if (!info || lang === 'tr') return label;
  if (lang === 'en') return info.en;
  try {
    if (info.country) {
      return new Intl.DisplayNames([lang], { type: 'region' }).of(info.codes[0]) || info.en;
    }
    if (info.language) {
      const name = new Intl.DisplayNames([lang], { type: 'language' }).of(info.language);
      return name ? capitalize(name, lang) : info.en;
    }
  } catch {
    /* Intl.DisplayNames yoksa İngilizce karşılık */
  }
  return info.en;
};

/** Bayrağın erişilebilir adı için ülke adı, sayfa dilinde ("Kazakistan", "Kazakhstan"…). */
export const countryName = (code: string, lang: string): string => {
  try {
    return new Intl.DisplayNames([lang], { type: 'region' }).of(code) || code;
  } catch {
    return code;
  }
};
