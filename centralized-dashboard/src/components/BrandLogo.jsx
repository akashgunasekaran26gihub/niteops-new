import React from 'react';

export default function BrandLogo({ size = 48, className = "" }) {
  return (
    <div
      className={`brand-logo-wrapper ${className}`}
      style={{
        width: size,
        height: size,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        flexShrink: 0
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ width: '100%', height: '100%', overflow: 'visible' }}
      >
        <defs>
          <linearGradient id="niteops-shield-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00D6D0" />
            <stop offset="50%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
          <linearGradient id="niteops-core-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00D6D0" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
          <filter id="niteops-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#00D6D0" floodOpacity="0.45" />
          </filter>
        </defs>

        {/* Outer Hexagonal Shield */}
        <path
          d="M50 7 L85 24 V54 C85 73.5 70 88 50 94 C30 88 15 73.5 15 54 V24 L50 7 Z"
          fill="#0B1423"
          stroke="url(#niteops-shield-grad)"
          strokeWidth="3.5"
          filter="url(#niteops-glow)"
        />

        {/* Inner Cyber Facet Layer */}
        <path
          d="M50 15 L78 28.5 V52 C78 67.5 66.5 79.5 50 85 C33.5 79.5 22 67.5 22 52 V28.5 L50 15 Z"
          fill="#101D30"
          stroke="rgba(0, 214, 208, 0.3)"
          strokeWidth="1.5"
        />

        {/* High-Tech 'N' Telemetry Circuit */}
        <path
          d="M36 65 V35 L64 65 V35"
          stroke="url(#niteops-core-grad)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Telemetry Node Points */}
        <circle cx="36" cy="35" r="3.5" fill="#00D6D0" />
        <circle cx="64" cy="65" r="3.5" fill="#10B981" />
        <circle cx="64" cy="35" r="3.5" fill="#00D6D0" />
        <circle cx="36" cy="65" r="3.5" fill="#10B981" />
        <circle cx="50" cy="50" r="3" fill="#FFFFFF" />
      </svg>
    </div>
  );
}
