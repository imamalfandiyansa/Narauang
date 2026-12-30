import {
  Award,
  Banknote,
  BookOpen,
  Briefcase,
  Bus,
  Car,
  ChartCandlestick,
  CircleParking,
  CirclePlus,
  Code2,
  Coffee,
  Coins,
  Compass,
  CreditCard,
  DollarSign,
  Ellipsis,
  Film,
  Flame,
  Fuel,
  Gamepad2,
  Gift,
  Globe,
  GraduationCap,
  HeartPulse,
  Home,
  Joystick,
  Landmark,
  Laptop,
  LayoutDashboard,
  Music,
  Pencil,
  PiggyBank,
  Pill,
  Plane,
  Receipt,
  Repeat,
  Shield,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Soup,
  Sparkles,
  Stethoscope,
  Tag,
  TrendingUp,
  Trophy,
  User,
  Utensils,
  Wallet,
  WalletCards,
  WashingMachine,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export type CategoryIconSize = 'sm' | 'md' | 'lg';

export interface CategoryIconProps {
  iconName: string;
  color: string;
  size?: CategoryIconSize;
  className?: string;
}

const ICON_MAP: Record<string, LucideIcon> = {
  // Makanan & Minuman
  utensils: Utensils,
  soup: Soup,
  coffee: Coffee,
  'shopping-cart': ShoppingCart,
  'shopping-bag': ShoppingBag,

  // Transportasi
  car: Car,
  fuel: Fuel,
  'circle-parking': CircleParking,
  wrench: Wrench,
  bus: Bus,
  plane: Plane,

  // Pendidikan & Kerja
  'graduation-cap': GraduationCap,
  'book-open': BookOpen,
  laptop: Laptop,
  pencil: Pencil,
  briefcase: Briefcase,
  'code-2': Code2,

  // Tagihan & Utilitas
  receipt: Receipt,
  wifi: Wifi,
  zap: Zap,
  repeat: Repeat,
  smartphone: Smartphone,
  home: Home,

  // Kebutuhan Pribadi & Kesehatan
  user: User,
  sparkles: Sparkles,
  shirt: Shirt,
  'washing-machine': WashingMachine,
  'heart-pulse': HeartPulse,
  pill: Pill,
  stethoscope: Stethoscope,

  // Hiburan & Hadiah
  'gamepad-2': Gamepad2,
  joystick: Joystick,
  compass: Compass,
  music: Music,
  film: Film,
  gift: Gift,

  // Finansial, Dompet & Investasi
  'piggy-bank': PiggyBank,
  shield: Shield,
  'candlestick-chart': ChartCandlestick,
  'chart-candlestick': ChartCandlestick,
  banknote: Banknote,
  wallet: Wallet,
  'wallet-cards': WalletCards,
  landmark: Landmark,
  'credit-card': CreditCard,
  coins: Coins,
  'dollar-sign': DollarSign,
  'trending-up': TrendingUp,

  // Gamifikasi & Lainnya
  flame: Flame,
  award: Award,
  trophy: Trophy,
  'shield-check': ShieldCheck,
  globe: Globe,
  'layout-dashboard': LayoutDashboard,
  ellipsis: Ellipsis,
  'plus-circle': CirclePlus,
  'circle-plus': CirclePlus,
  tag: Tag,
};

export const AVAILABLE_CATEGORY_ICONS = Object.keys(ICON_MAP);

export function getCategoryIconComponent(
  iconName?: string | null,
): LucideIcon | null {
  if (!iconName) return null;
  const normalized = iconName.trim().toLowerCase();
  if (!normalized) return null;
  return ICON_MAP[normalized] ?? null;
}

const SIZE_CLASSES: Record<
  CategoryIconSize,
  { container: string; icon: string }
> = {
  sm: { container: 'w-8 h-8 rounded-lg', icon: 'w-4 h-4' },
  md: { container: 'w-10 h-10 rounded-xl', icon: 'w-5 h-5' },
  lg: { container: 'w-12 h-12 rounded-xl', icon: 'w-6 h-6' },
};

export function CategoryIcon({
  iconName,
  color,
  size = 'md',
  className = '',
}: CategoryIconProps) {
  const IconComponent = getCategoryIconComponent(iconName) ?? Tag;
  const dimensions = SIZE_CLASSES[size];

  return (
    <span
      aria-hidden="true"
      className={[
        'inline-flex items-center justify-center shrink-0 border',
        dimensions.container,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        color,
        backgroundColor: `color-mix(in srgb, ${color} var(--category-icon-tint, 18%), transparent)`,
        borderColor: `color-mix(in srgb, ${color} 24%, transparent)`,
      }}
    >
      <IconComponent className={dimensions.icon} />
    </span>
  );
}
