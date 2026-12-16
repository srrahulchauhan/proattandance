import React from 'react';

export function Avatar({ employee, size = 44, online = false }) {
  const name = employee?.name || 'Employee';
  const photo = employee?.photo;
  const bg = employee?.avatarBg || '#E6EFFD';
  const skin = employee?.avatarSkin || '#E8B89A';
  const hair = employee?.avatarHair || '#1E2430';
  const shirt = employee?.avatarShirt || '#2C3E50';
  const gender = employee?.gender || 'male';

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      aria-label={name}
    >
      {photo ? (
        <img
          src={photo}
          alt={name}
          className="h-full w-full rounded-full object-cover shadow-sm ring-2 ring-white"
        />
      ) : (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          className="block rounded-full shadow-sm"
          style={{ background: bg }}
        >
          <path
            d="M12 64 C13 48, 22 44, 32 44 C42 44, 51 48, 52 64 Z"
            fill={shirt}
          />
          <path d="M26 44 L32 51 L38 44 Z" fill="#FFFFFF" opacity="0.92" />
          <rect x="27" y="36" width="10" height="10" rx="4" fill={skin} />
          {gender === 'female' && (
            <path
              d="M18 27 C18 14, 46 14, 46 27 L48 44 C48 47, 43 49, 41 44 L41 29 L23 29 L23 44 C21 49, 16 47, 16 44 Z"
              fill={hair}
            />
          )}
          <ellipse cx="32" cy="27" rx="11.5" ry="13" fill={skin} />
          {gender === 'male' ? (
            <path
              d="M20 25 C20 14, 44 13, 44 25 C42 20, 38 18, 32 18 C26 18, 22 20, 20 25 Z"
              fill={hair}
            />
          ) : (
            <path
              d="M20 25 C20 14, 44 14, 44 25 C40 19, 34 18, 27 20 C24 21, 21 23, 20 25 Z"
              fill={hair}
            />
          )}
          <circle cx="27.5" cy="27" r="1.4" fill="#1E293B" />
          <circle cx="36.5" cy="27" r="1.4" fill="#1E293B" />
          {gender === 'male' && (
            <path
              d="M23 31 C24 37, 40 37, 41 31 C39 34, 36 35, 32 35 C28 35, 25 34, 23 31 Z"
              fill={hair}
              opacity="0.35"
            />
          )}
          <path
            d="M28.5 32.5 Q32 35 35.5 32.5"
            stroke="#7C3F2C"
            strokeWidth="1.5"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      )}
      {online && (
        <span
          className="absolute bottom-0 right-0 rounded-full border-2 border-white bg-emerald-500"
          style={{
            width: Math.max(10, Math.round(size * 0.26)),
            height: Math.max(10, Math.round(size * 0.26)),
          }}
        />
      )}
    </div>
  );
}
