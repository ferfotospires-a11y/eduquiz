import React from 'react';

export interface AvatarConfig {
  hair?: string;
  eyes?: string;
  clothing?: string;
  skinColor?: string;
  hairColor?: string;
  clothingColor?: string;
  eyeColor?: string;
}

export const DEFAULT_AVATAR: AvatarConfig = {
  hair: 'short',
  eyes: 'normal',
  clothing: 'shirt',
  skinColor: '#FFDBAC',
  hairColor: '#4B2C20',
  clothingColor: '#6366f1',
  eyeColor: '#000000',
};

interface AvatarProps {
  config?: AvatarConfig;
  size?: number;
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({ config = DEFAULT_AVATAR, size = 100, className }) => {
  const finalConfig = { ...DEFAULT_AVATAR, ...config };
  const { hair, eyes, clothing, skinColor, hairColor, clothingColor, eyeColor } = finalConfig;

  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 100 100" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Background Circle for consistency */}
      <circle cx="50" cy="50" r="48" fill="#F8FAFC" stroke="#F1F5F9" strokeWidth="1" />
      
      {/* Face */}
      <circle cx="50" cy="45" r="30" fill={skinColor} />
      
      {/* Eyes */}
      {eyes === 'normal' && (
        <>
          <circle cx="40" cy="45" r="3.5" fill={eyeColor} />
          <circle cx="60" cy="45" r="3.5" fill={eyeColor} />
          {/* Eye highlights */}
          <circle cx="41" cy="44" r="1" fill="white" />
          <circle cx="61" cy="44" r="1" fill="white" />
        </>
      )}
      {eyes === 'wink' && (
        <>
          <path d="M35 45 Q40 40 45 45" stroke={eyeColor} strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <circle cx="60" cy="45" r="3.5" fill={eyeColor} />
          <circle cx="61" cy="44" r="1" fill="white" />
        </>
      )}
      {eyes === 'glasses' && (
        <>
          <circle cx="40" cy="45" r="7" stroke="#334155" strokeWidth="2" fill="rgba(255,255,255,0.2)" />
          <circle cx="60" cy="45" r="7" stroke="#334155" strokeWidth="2" fill="rgba(255,255,255,0.2)" />
          <path d="M47 45 H53" stroke="#334155" strokeWidth="2" />
          <circle cx="40" cy="45" r="2" fill={eyeColor} />
          <circle cx="60" cy="45" r="2" fill={eyeColor} />
        </>
      )}
      {eyes === 'happy' && (
        <>
          <path d="M35 48 Q40 42 45 48" stroke={eyeColor} strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M55 48 Q60 42 65 48" stroke={eyeColor} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </>
      )}

      {/* Mouth */}
      <path d="M42 62 Q50 68 58 62" stroke="#334155" strokeWidth="2.5" fill="none" strokeLinecap="round" />

      {/* Hair */}
      {hair === 'short' && (
        <path d="M20 45 Q20 15 50 15 Q80 15 80 45 L75 45 Q75 25 50 25 Q25 25 25 45 Z" fill={hairColor} />
      )}
      {hair === 'long' && (
        <path d="M20 45 Q20 15 50 15 Q80 15 80 45 V75 Q80 80 75 80 H25 Q20 80 20 75 Z" fill={hairColor} />
      )}
      {hair === 'curly' && (
        <path d="M20 45 Q20 10 50 10 Q80 10 80 45 Q85 45 85 50 Q85 55 80 55 Q80 60 75 60 Q75 65 70 65 H30 Q25 65 25 60 Q20 60 20 55 Q15 55 15 50 Q15 45 20 45 Z" fill={hairColor} />
      )}
      {hair === 'spike' && (
        <path d="M20 45 Q20 25 30 20 L40 10 L50 20 L60 10 L70 20 Q80 25 80 45 L75 45 Q75 30 50 30 Q25 30 25 45 Z" fill={hairColor} />
      )}
      {hair === 'bald' && null}

      {/* Clothing */}
      {clothing === 'shirt' && (
        <path d="M20 75 Q20 100 50 100 Q80 100 80 75 L70 70 Q50 80 30 70 Z" fill={clothingColor} />
      )}
      {clothing === 'hoodie' && (
        <>
          <path d="M20 75 Q20 100 50 100 Q80 100 80 75 L70 70 Q50 80 30 70 Z" fill={clothingColor} />
          <path d="M40 75 L50 85 L60 75" stroke="rgba(0,0,0,0.1)" strokeWidth="4" fill="none" />
          <circle cx="50" cy="85" r="2" fill="rgba(255,255,255,0.3)" />
        </>
      )}
      {clothing === 'dress' && (
        <path d="M30 70 L15 100 H85 L70 70 Q50 80 30 70 Z" fill={clothingColor} />
      )}
      {clothing === 'suit' && (
        <>
          <path d="M20 75 Q20 100 50 100 Q80 100 80 75 L70 70 Q50 80 30 70 Z" fill={clothingColor} />
          <path d="M50 75 L40 100 L60 100 Z" fill="white" opacity="0.8" />
          <path d="M50 75 L45 85 L50 90 L55 85 Z" fill="#334155" />
        </>
      )}
    </svg>
  );
};
