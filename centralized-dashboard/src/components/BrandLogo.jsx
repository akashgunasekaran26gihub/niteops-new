import React from 'react';

export default function BrandLogo({ size = 42, className = "" }) {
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
        flexShrink: 0
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          filter: 'drop-shadow(0 0 12px rgba(6, 182, 212, 0.45))'
        }}
      >
        <defs>
          <linearGradient id="nsGradPrimary" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00f2fe" />
            <stop offset="50%" stopColor="#4facfe" />
            <stop offset="100%" stopColor="#7928ca" />
          </linearGradient>
          <linearGradient id="nsGradCore" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Outer Tech Hexagon Shield */}
        <polygon
          points="50,4 92,26 92,74 50,96 8,74 8,26"
          stroke="url(#nsGradPrimary)"
          strokeWidth="3.5"
          fill="rgba(15, 23, 42, 0.85)"
          strokeLinejoin="round"
        />

        {/* Inner Circuit Accent Nodes */}
        <circle cx="50" cy="4" r="3" fill="#00f2fe" />
        <circle cx="92" cy="26" r="3" fill="#4facfe" />
        <circle cx="92" cy="74" r="3" fill="#7928ca" />
        <circle cx="50" cy="96" r="3" fill="#00f2fe" />
        <circle cx="8" cy="74" r="3" fill="#7928ca" />
        <circle cx="8" cy="26" r="3" fill="#00f2fe" />

        {/* Central Geometric 'Spark' Pulse Icon */}
        <path
          d="M50 18 L55 38 L75 43 L58 53 L63 76 L48 60 L31 71 L39 50 L22 41 L43 37 Z"
          fill="url(#nsGradPrimary)"
          opacity="0.35"
        />
        
        {/* Dynamic Stylized N-S Core Bolt */}
        <path
          d="M32 68 L48 30 L64 30 L48 50 L68 50 L36 78 L44 58 L32 68 Z"
          fill="url(#nsGradCore)"
          filter="url(#glow)"
        />

        {/* Inner Telemetry Pulse Dot */}
        <circle cx="50" cy="50" r="2.5" fill="#ffffff" />
      </svg>
    </div>
  );
}
