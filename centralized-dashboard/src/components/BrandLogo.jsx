import React from 'react';

export default function BrandLogo({ size = 54, className = "" }) {
  return (
    <div
      className={`brand-logo-wrapper ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        borderRadius: '12px',
        background: 'radial-gradient(circle, rgba(0, 245, 212, 0.14) 0%, rgba(10, 22, 40, 0) 72%)'
      }}
    >
      <img
        src="/niteops-icon.png"
        alt="NiteOps™ Logo"
        style={{
          width: size,
          height: size,
          objectFit: 'contain',
          filter: 'brightness(1.15) contrast(1.1) drop-shadow(0 0 14px rgba(0, 245, 212, 0.55))'
        }}
      />
    </div>
  );
}
