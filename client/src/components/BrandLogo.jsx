import React from 'react';

export function DottedCross({ size = 22, dark = true }) {
  const dotColor = dark ? '#09227d' : '#ffffff';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="4" r="2.2" fill="#dc0100" />
      <circle cx="12" cy="12" r="2.2" fill="#dc0100" />
      <circle cx="12" cy="20" r="2.2" fill="#dc0100" />
      <circle cx="4" cy="12" r="2.2" fill={dotColor} />
      <circle cx="20" cy="12" r="2.2" fill={dotColor} />
      <circle cx="7.5" cy="7.5" r="1.5" fill={dotColor} opacity="0.55" />
      <circle cx="16.5" cy="16.5" r="1.5" fill={dotColor} opacity="0.55" />
    </svg>
  );
}

export default function BrandLogo({ light = false }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        fontFamily: 'var(--font-heading)',
        fontWeight: 800,
        fontSize: 20,
        letterSpacing: '-0.02em',
      }}
    >
      <DottedCross size={24} dark={!light} />
      <span>
        <span style={{ color: light ? '#ffffff' : '#121d35' }}>URGENT</span>
        <span style={{ color: '#dc0100' }}>CARE</span>
      </span>
    </span>
  );
}
