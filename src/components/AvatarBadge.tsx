import React from 'react';

interface AvatarBadgeProps {
  nickname: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  speaking?: boolean;
  online?: boolean;
  colorSeed?: number;
}

const AVATAR_COLORS = [
  '#4C8DFF',
  '#38C77B',
  '#F5B942',
  '#68B9FF',
  '#9B7BFF',
  '#E45B65',
  '#2BB5A8',
];

export const AvatarBadge: React.FC<AvatarBadgeProps> = ({
  nickname,
  size = 'sm',
  speaking = false,
  online = true,
  colorSeed,
}) => {
  const idx =
    colorSeed !== undefined
      ? Math.abs(colorSeed) % AVATAR_COLORS.length
      : nickname.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % AVATAR_COLORS.length;
  const bg = AVATAR_COLORS[idx];
  const initials = nickname.slice(0, 2).toUpperCase();

  const sizeClasses =
    size === 'xs'
      ? 'w-5 h-5 text-[10px]'
      : size === 'sm'
      ? 'w-6 h-6 text-[10px]'
      : size === 'md'
      ? 'w-9 h-9 text-xs'
      : 'w-12 h-12 text-sm';

  return (
    <div
      className={`relative shrink-0 rounded-md flex items-center justify-center font-semibold text-white select-none transition-shadow duration-150 ${sizeClasses} ${
        speaking
          ? 'ring-2 ring-[#38C77B] shadow-[0_0_10px_rgba(56,199,123,0.45)]'
          : ''
      } ${!online ? 'opacity-50 grayscale-[40%]' : ''}`}
      style={{ backgroundColor: bg }}
    >
      {initials}
    </div>
  );
};
