import {
  Building2, Cog, Factory, GraduationCap, Handshake, Server, ShoppingCart, Store, User, Users, Wallet, Warehouse, type LucideIcon,
} from 'lucide-react';
import type { Character } from '../../data/characters';

const ICONS: Record<string, LucideIcon> = { Building2, Cog, Factory, GraduationCap, Handshake, Server, ShoppingCart, Store, User, Users, Wallet, Warehouse };

/** React twin of story/Avatar.astro: flat, abstract head-and-shoulders with a role badge. */
export function AvatarView({ who, size = 42 }: { who: Character; size?: number }) {
  const Badge = ICONS[who.icon] ?? User;
  return (
    <span className="avatar" style={{ ['--who' as string]: who.color, ['--s' as string]: `${size}px`, position: 'relative', display: 'inline-block', inlineSize: size, blockSize: size, flex: 'none' }} title={who.name}>
      <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" style={{ display: 'block' }}>
        <circle cx="24" cy="24" r="24" style={{ fill: `color-mix(in srgb, ${who.color} 16%, var(--avatar-bg))` }} />
        <circle cx="24" cy="19" r="8.5" fill={who.color} />
        <path d="M8.5 41.5c2.6-8.2 8.6-12 15.5-12s12.9 3.8 15.5 12A23.9 23.9 0 0 1 24 48a23.9 23.9 0 0 1-15.5-6.5Z" fill={who.color} />
      </svg>
      <span className="avatar-badge-r" style={{ color: who.color, borderColor: who.color }}>
        <Badge size={Math.round(size * 0.3)} strokeWidth={1.75} aria-hidden />
      </span>
    </span>
  );
}
