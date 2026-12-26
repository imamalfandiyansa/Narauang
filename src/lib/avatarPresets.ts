export interface AvatarPreset {
  id: string;
  label: string;
  accentColor: string;
  dataUrl: string;
}

function encodeSvgDataUrl(svg: string): string {
  const compact = svg.replace(/\s+/g, ' ').replace(/>\s+</g, '><').trim();
  return `data:image/svg+xml;utf8,${encodeURIComponent(compact)}`;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'emerald-sprout',
    label: 'Tunas Emerald',
    accentColor: '#0E7C52',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <rect width="120" height="120" rx="28" fill="#D7F2E5"/>
        <circle cx="60" cy="64" r="34" fill="#0E7C52"/>
        <path d="M60 32 C60 20, 74 16, 80 22 C76 30, 68 34, 60 32 Z" fill="#34D399"/>
        <path d="M60 32 C60 22, 47 18, 42 24 C46 31, 53 34, 60 32 Z" fill="#10B981"/>
        <circle cx="48" cy="60" r="4.5" fill="#FFFFFF"/>
        <circle cx="72" cy="60" r="4.5" fill="#FFFFFF"/>
        <circle cx="49" cy="60" r="2" fill="#0F2419"/>
        <circle cx="73" cy="60" r="2" fill="#0F2419"/>
        <path d="M51 72 Q60 80 69 72" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
        <circle cx="38" cy="68" r="4" fill="#34D399" opacity="0.6"/>
        <circle cx="82" cy="68" r="4" fill="#34D399" opacity="0.6"/>
      </svg>
    `),
  },
  {
    id: 'sage-cat',
    label: 'Kucing Sage',
    accentColor: '#16A34A',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <rect width="120" height="120" rx="28" fill="#EBF5EE"/>
        <polygon points="30,52 38,24 56,42" fill="#15803D"/>
        <polygon points="90,52 82,24 64,42" fill="#15803D"/>
        <polygon points="35,48 40,31 51,42" fill="#86EFAC"/>
        <polygon points="85,48 80,31 69,42" fill="#86EFAC"/>
        <circle cx="60" cy="66" r="32" fill="#16A34A"/>
        <circle cx="48" cy="62" r="4.5" fill="#0F2419"/>
        <circle cx="72" cy="62" r="4.5" fill="#0F2419"/>
        <circle cx="49.5" cy="60.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="73.5" cy="60.5" r="1.5" fill="#FFFFFF"/>
        <polygon points="56,69 64,69 60,74" fill="#FDE68A"/>
        <path d="M53 77 Q60 82 67 77" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: 'amber-fox',
    label: 'Rubah Amber',
    accentColor: '#D97706',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <rect width="120" height="120" rx="28" fill="#FEF3C7"/>
        <polygon points="28,54 36,22 58,44" fill="#D97706"/>
        <polygon points="92,54 84,22 62,44" fill="#D97706"/>
        <polygon points="34,48 39,30 52,43" fill="#FDE68A"/>
        <polygon points="86,48 81,30 68,43" fill="#FDE68A"/>
        <ellipse cx="60" cy="67" rx="34" ry="30" fill="#EA580C"/>
        <path d="M29 72 Q60 98 91 72 Q76 86 60 86 Q44 86 29 72 Z" fill="#FFFBEB"/>
        <circle cx="47" cy="61" r="4.2" fill="#1C1917"/>
        <circle cx="73" cy="61" r="4.2" fill="#1C1917"/>
        <circle cx="48.5" cy="59.5" r="1.4" fill="#FFFFFF"/>
        <circle cx="74.5" cy="59.5" r="1.4" fill="#FFFFFF"/>
        <circle cx="60" cy="72" r="4.5" fill="#1C1917"/>
      </svg>
    `),
  },
  {
    id: 'sky-bear',
    label: 'Beruang Biru',
    accentColor: '#2563EB',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <rect width="120" height="120" rx="28" fill="#DBEAFE"/>
        <circle cx="34" cy="40" r="13" fill="#2563EB"/>
        <circle cx="86" cy="40" r="13" fill="#2563EB"/>
        <circle cx="34" cy="40" r="6.5" fill="#93C5FD"/>
        <circle cx="86" cy="40" r="6.5" fill="#93C5FD"/>
        <circle cx="60" cy="65" r="33" fill="#2563EB"/>
        <ellipse cx="60" cy="75" rx="15" ry="11" fill="#EFF6FF"/>
        <circle cx="47" cy="59" r="4.2" fill="#0F172A"/>
        <circle cx="73" cy="59" r="4.2" fill="#0F172A"/>
        <circle cx="48.5" cy="57.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="74.5" cy="57.5" r="1.5" fill="#FFFFFF"/>
        <ellipse cx="60" cy="71" rx="5" ry="3.6" fill="#1E3A8A"/>
        <path d="M54 78 Q60 82 66 78" fill="none" stroke="#1E3A8A" stroke-width="2.8" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: 'mint-whale',
    label: 'Paus Mint',
    accentColor: '#0D9488',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <rect width="120" height="120" rx="28" fill="#CCFBF1"/>
        <path d="M60 32 C60 22, 52 18, 46 22" fill="none" stroke="#0D9488" stroke-width="4" stroke-linecap="round"/>
        <path d="M60 32 C60 22, 68 18, 74 22" fill="none" stroke="#0D9488" stroke-width="4" stroke-linecap="round"/>
        <rect x="24" y="40" width="72" height="50" rx="25" fill="#0D9488"/>
        <path d="M32 76 Q60 92 88 76 L88 80 Q60 95 32 80 Z" fill="#99F6E4"/>
        <circle cx="46" cy="62" r="4.5" fill="#042F2E"/>
        <circle cx="74" cy="62" r="4.5" fill="#042F2E"/>
        <circle cx="47.5" cy="60.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="75.5" cy="60.5" r="1.5" fill="#FFFFFF"/>
        <path d="M53 71 Q60 77 67 71" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: 'violet-owl',
    label: 'Burung Hantu',
    accentColor: '#7C3AED',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <rect width="120" height="120" rx="28" fill="#EDE9FE"/>
        <polygon points="32,46 38,24 52,38" fill="#6D28D9"/>
        <polygon points="88,46 82,24 68,38" fill="#6D28D9"/>
        <rect x="28" y="34" width="64" height="62" rx="30" fill="#7C3AED"/>
        <circle cx="46" cy="58" r="13" fill="#FFFFFF"/>
        <circle cx="74" cy="58" r="13" fill="#FFFFFF"/>
        <circle cx="47" cy="58" r="6" fill="#1E1B4B"/>
        <circle cx="73" cy="58" r="6" fill="#1E1B4B"/>
        <circle cx="49" cy="56" r="2" fill="#FFFFFF"/>
        <circle cx="75" cy="56" r="2" fill="#FFFFFF"/>
        <polygon points="55,67 65,67 60,76" fill="#FBBF24"/>
      </svg>
    `),
  },
  {
    id: 'coral-smile',
    label: 'Matahari Hangat',
    accentColor: '#E11D48',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <rect width="120" height="120" rx="28" fill="#FFE4E6"/>
        <circle cx="60" cy="60" r="36" fill="#FB7185"/>
        <circle cx="60" cy="60" r="28" fill="#FDA4AF"/>
        <path d="M42 56 Q47 50 52 56" fill="none" stroke="#881337" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M68 56 Q73 50 78 56" fill="none" stroke="#881337" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M49 69 Q60 79 71 69" fill="none" stroke="#881337" stroke-width="3.8" stroke-linecap="round"/>
        <circle cx="38" cy="64" r="4" fill="#E11D48" opacity="0.35"/>
        <circle cx="82" cy="64" r="4" fill="#E11D48" opacity="0.35"/>
      </svg>
    `),
  },
  {
    id: 'slate-bot',
    label: 'Bot Ceria',
    accentColor: '#0F766E',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <rect width="120" height="120" rx="28" fill="#E2E8F0"/>
        <line x1="60" y1="22" x2="60" y2="36" stroke="#334155" stroke-width="4" stroke-linecap="round"/>
        <circle cx="60" cy="20" r="6" fill="#10B981"/>
        <rect x="26" y="36" width="68" height="56" rx="18" fill="#1E293B"/>
        <rect x="35" y="47" width="50" height="24" rx="10" fill="#0F172A"/>
        <circle cx="49" cy="59" r="5" fill="#34D399"/>
        <circle cx="71" cy="59" r="5" fill="#34D399"/>
        <rect x="46" y="78" width="28" height="5" rx="2.5" fill="#34D399"/>
      </svg>
    `),
  },
];

export interface CompressedAvatarResult {
  dataUrl: string;
  byteSize: number;
  format: 'webp' | 'jpeg';
}

const TARGET_SIZE = 200;
const MAX_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.round((base64.length * 3) / 4);
}

/**
 * Memproses file foto di browser memakai HTML Canvas:
 * - Crop persegi tepat di tengah
 * - Resize ke 200x200px
 * - Kompresi WebP (~0.8) dengan fallback JPEG (~0.8) agar ringan (~15-30 KB)
 */
export async function compressImageToSquareDataUrl(
  file: File,
): Promise<CompressedAvatarResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Pilih file gambar (JPG, PNG, atau WebP).');
  }

  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Ukuran file terlalu besar (maksimal 10 MB).');
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error('File gambar tidak dapat dibaca oleh browser.'));
      el.src = objectUrl;
    });

    const side = Math.min(img.naturalWidth, img.naturalHeight);
    if (side <= 0) {
      throw new Error('Dimensi gambar tidak valid.');
    }

    const sx = (img.naturalWidth - side) / 2;
    const sy = (img.naturalHeight - side) / 2;

    const canvas = document.createElement('canvas');
    canvas.width = TARGET_SIZE;
    canvas.height = TARGET_SIZE;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser tidak mendukung pemrosesan Canvas.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, side, side, 0, 0, TARGET_SIZE, TARGET_SIZE);

    let format: 'webp' | 'jpeg' = 'webp';
    let dataUrl = canvas.toDataURL('image/webp', 0.8);

    // Beberapa browser lama mengembalikan PNG bila WebP encoding tidak didukung
    if (!dataUrl.startsWith('data:image/webp')) {
      format = 'jpeg';
      dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    }

    // Jika foto sangat detail > 45 KB, turunkan kualitas sedikit agar tetap super ringan
    let byteSize = estimateDataUrlBytes(dataUrl);
    if (byteSize > 45_000) {
      const mime = format === 'webp' ? 'image/webp' : 'image/jpeg';
      dataUrl = canvas.toDataURL(mime, 0.68);
      byteSize = estimateDataUrlBytes(dataUrl);
    }

    return { dataUrl, byteSize, format };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
