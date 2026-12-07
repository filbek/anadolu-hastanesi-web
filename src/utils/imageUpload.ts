import { supabase } from '../lib/supabase';

// Admin formlarındaki resim yüklemeleri için ortak yardımcı.
// Büyük dosyalar (telefon/fotoğraf makinesi çıktıları) bucket boyut sınırına
// takıldığında bağlantı yarıda kesiliyor ve tarayıcı yalnızca "Failed to fetch"
// diyordu. Bu yüzden resim yüklemeden önce küçültülür, ağ hatasında yeniden
// denenir ve hata mesajı anlaşılır hale getirilir.

const MAX_DIMENSION = 2000;
const COMPRESS_OVER_BYTES = 1024 * 1024; // 1 MB üstü dosyalar küçültülür
const HARD_LIMIT_BYTES = 5 * 1024 * 1024; // en dar bucket sınırı (doctor-images)

const loadImage = (file: File): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image load failed'));
    };
    img.src = url;
  });

const renderToFile = (
  img: HTMLImageElement,
  maxDimension: number,
  quality: number,
  baseName: string
): Promise<File | null> =>
  new Promise((resolve) => {
    const ratio = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * ratio));
    canvas.height = Math.max(1, Math.round(img.height * ratio));
    const ctx = canvas.getContext('2d');
    if (!ctx) return resolve(null);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    // WebP: şeffaf arka planlı PNG doktor fotoğraflarında saydamlık korunur
    canvas.toBlob(
      (blob) => {
        if (!blob || blob.type !== 'image/webp') return resolve(null);
        resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp', lastModified: Date.now() }));
      },
      'image/webp',
      quality
    );
  });

/** Büyük resimleri yüklemeden önce küçültür; küçültülemiyorsa orijinali döner. */
export const prepareImageForUpload = async (file: File): Promise<File> => {
  if (!file.type.startsWith('image/')) return file;
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return file;
  if (file.size <= COMPRESS_OVER_BYTES) return file;

  try {
    const img = await loadImage(file);
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
    const attempts: Array<[number, number]> = [
      [MAX_DIMENSION, 0.85],
      [1600, 0.8],
      [1200, 0.7],
    ];
    let best: File | null = null;
    for (const [dimension, quality] of attempts) {
      const candidate = await renderToFile(img, dimension, quality, baseName);
      if (!candidate) break;
      best = candidate;
      if (candidate.size <= COMPRESS_OVER_BYTES) break;
    }
    return best && best.size < file.size ? best : file;
  } catch {
    return file;
  }
};

const isNetworkError = (error: any): boolean => {
  const message = String(error?.message || error || '');
  return /failed to fetch|networkerror|load failed|network request failed/i.test(message);
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Resmi (gerekirse küçülterek) verilen bucket/klasöre yükler ve public URL döner.
 * Hata durumunda kullanıcıya gösterilebilir Türkçe mesajla Error fırlatır.
 */
export const uploadImageToBucket = async (bucket: string, folder: string, file: File): Promise<string> => {
  if (!file.type.startsWith('image/')) {
    throw new Error('Lütfen geçerli bir resim dosyası seçin (JPG, PNG veya WebP).');
  }

  const prepared = await prepareImageForUpload(file);
  if (prepared.size > HARD_LIMIT_BYTES) {
    throw new Error(
      `Dosya çok büyük (${(prepared.size / 1024 / 1024).toFixed(1)} MB). Lütfen 5 MB'dan küçük bir resim seçin.`
    );
  }

  const ext = (prepared.name.split('.').pop() || 'jpg').toLowerCase();
  const filePath = `${folder}/${Math.random().toString(36).slice(2)}-${Date.now()}.${ext}`;

  let lastError: any = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const { error } = await supabase.storage
        .from(bucket)
        .upload(filePath, prepared, { contentType: prepared.type, upsert: true });
      if (!error) {
        return supabase.storage.from(bucket).getPublicUrl(filePath).data.publicUrl;
      }
      lastError = error;
    } catch (error) {
      lastError = error;
    }
    if (!isNetworkError(lastError)) break;
    await wait(800 * (attempt + 1));
  }

  if (isNetworkError(lastError)) {
    throw new Error(
      'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin; sorun sürerse sayfayı yenileyin veya reklam engelleyici/VPN kullanıyorsanız kapatıp deneyin.'
    );
  }
  throw new Error(lastError?.message || 'Bilinmeyen hata');
};
