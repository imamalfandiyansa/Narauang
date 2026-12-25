import type { WalletType } from '../types';

export interface WalletPreset {
  id: string;
  label: string;
  suggestedName: string;
  color: string;
  type: WalletType;
  icon: string;
  isCustom?: boolean;
}

export const WALLET_PRESETS: WalletPreset[] = [
  {
    id: 'krom',
    label: 'Krom',
    suggestedName: 'Krom Bank',
    color: '#6D28D9',
    type: 'bank',
    icon: 'landmark',
  },
  {
    id: 'bca',
    label: 'BCA',
    suggestedName: 'BCA',
    color: '#00529B',
    type: 'bank',
    icon: 'landmark',
  },
  {
    id: 'mandiri',
    label: 'Mandiri',
    suggestedName: 'Bank Mandiri',
    color: '#003D79',
    type: 'bank',
    icon: 'landmark',
  },
  {
    id: 'bri',
    label: 'BRI',
    suggestedName: 'BRI',
    color: '#00529C',
    type: 'bank',
    icon: 'landmark',
  },
  {
    id: 'bni',
    label: 'BNI',
    suggestedName: 'BNI',
    color: '#006677',
    type: 'bank',
    icon: 'landmark',
  },
  {
    id: 'jago',
    label: 'Bank Jago',
    suggestedName: 'Bank Jago',
    color: '#D97706',
    type: 'bank',
    icon: 'landmark',
  },
  {
    id: 'seabank',
    label: 'SeaBank',
    suggestedName: 'SeaBank',
    color: '#EA580C',
    type: 'bank',
    icon: 'landmark',
  },
  {
    id: 'gopay',
    label: 'GoPay',
    suggestedName: 'GoPay',
    color: '#00AED6',
    type: 'ewallet',
    icon: 'smartphone',
  },
  {
    id: 'ovo',
    label: 'OVO',
    suggestedName: 'OVO',
    color: '#4C3494',
    type: 'ewallet',
    icon: 'smartphone',
  },
  {
    id: 'dana',
    label: 'DANA',
    suggestedName: 'DANA',
    color: '#118EEA',
    type: 'ewallet',
    icon: 'smartphone',
  },
  {
    id: 'shopeepay',
    label: 'ShopeePay',
    suggestedName: 'ShopeePay',
    color: '#EE4D2D',
    type: 'ewallet',
    icon: 'smartphone',
  },
  {
    id: 'custom',
    label: 'Custom',
    suggestedName: '',
    color: '#0E7C52',
    type: 'cash',
    icon: 'wallet',
    isCustom: true,
  },
];

/**
 * Menghitung apakah teks terang ('light') atau teks gelap ('dark') yang
 * memiliki kontras WCAG lebih tinggi di atas warna latar hex dompet.
 */
export function getReadableTextTone(hexColor: string): 'light' | 'dark' {
  const cleaned = hexColor.trim().replace(/^#/, '');
  const fullHex =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : cleaned;

  if (!/^[0-9a-fA-F]{6}$/.test(fullHex)) {
    return 'light';
  }

  const r = parseInt(fullHex.slice(0, 2), 16) / 255;
  const g = parseInt(fullHex.slice(2, 4), 16) / 255;
  const b = parseInt(fullHex.slice(4, 6), 16) / 255;

  const toLinear = (channel: number) =>
    channel <= 0.03928
      ? channel / 12.92
      : Math.pow((channel + 0.055) / 1.055, 2.4);

  const luminance =
    0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

  // Ambang kontras WCAG: warna latar dengan luminans > 0.42 lebih terbaca dengan teks gelap
  return luminance > 0.42 ? 'dark' : 'light';
}
