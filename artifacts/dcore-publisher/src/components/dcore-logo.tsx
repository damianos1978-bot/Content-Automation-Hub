import React from "react";

const GOLD = "#c9a84c";
const GOLD_DIM = "#8a6e2a";
const SILVER = "#9fb3c8";
const NAVY = "#0d1f3c";
const NAVY_DEEP = "#06101c";
const NAVY_MID = "#0f2444";

interface DcoreLogoProps {
  variant?: "full" | "compact" | "square" | "favicon";
  dsBrothersText?: string;
  className?: string;
}

function CornerDiamond({ x, y }: { x: number; y: number }) {
  return (
    <polygon
      points={`${x},${y - 5} ${x + 5},${y} ${x},${y + 5} ${x - 5},${y}`}
      fill={GOLD}
      opacity={0.9}
    />
  );
}

export function DcoreLogo({ variant = "full", dsBrothersText, className = "" }: DcoreLogoProps) {
  if (variant === "favicon") {
    return (
      <svg viewBox="0 0 48 48" className={className} xmlns="http://www.w3.org/2000/svg">
        <rect x="1" y="1" width="46" height="46" rx="4" fill={NAVY} stroke={GOLD} strokeWidth="2" />
        <rect x="4" y="4" width="40" height="40" rx="2" fill="none" stroke={GOLD} strokeWidth="0.5" opacity="0.5" />
        <text x="24" y="32" textAnchor="middle" fill={GOLD} fontSize="22" fontWeight="900" fontFamily="'Arial Black', Arial, sans-serif" letterSpacing="1">DC</text>
      </svg>
    );
  }

  if (variant === "square") {
    return (
      <svg viewBox="0 0 120 120" className={className} xmlns="http://www.w3.org/2000/svg">
        <rect x="1.5" y="1.5" width="117" height="117" rx="4" fill={NAVY} stroke={GOLD} strokeWidth="2.5" />
        <rect x="6" y="6" width="108" height="108" rx="2" fill="none" stroke={GOLD} strokeWidth="0.75" opacity="0.4" />
        <CornerDiamond x={14} y={14} />
        <CornerDiamond x={106} y={14} />
        <CornerDiamond x={14} y={106} />
        <CornerDiamond x={106} y={106} />
        <text x="60" y="62" textAnchor="middle" fill={GOLD} fontSize="32" fontWeight="900" fontFamily="'Arial Black', Arial, sans-serif" letterSpacing="4">D-CORE</text>
        <line x1="20" y1="72" x2="100" y2="72" stroke={GOLD} strokeWidth="0.75" opacity="0.6" />
        <text x="60" y="90" textAnchor="middle" fill={SILVER} fontSize="9" fontFamily="Arial, sans-serif" letterSpacing="3" fontWeight="400">CONSTRUCTION LTD</text>
      </svg>
    );
  }

  if (variant === "compact") {
    return (
      <svg viewBox="0 0 190 56" className={className} xmlns="http://www.w3.org/2000/svg">
        <rect x="1" y="1" width="188" height="54" rx="3" fill={NAVY} stroke={GOLD} strokeWidth="1.5" />
        <rect x="4" y="4" width="182" height="48" rx="1.5" fill="none" stroke={GOLD} strokeWidth="0.5" opacity="0.35" />
        <CornerDiamond x={10} y={10} />
        <CornerDiamond x={180} y={10} />
        <CornerDiamond x={10} y={46} />
        <CornerDiamond x={180} y={46} />
        <text x="95" y="29" textAnchor="middle" fill={GOLD} fontSize="22" fontWeight="900" fontFamily="'Arial Black', Arial, sans-serif" letterSpacing="5">D-CORE</text>
        <line x1="18" y1="36" x2="172" y2="36" stroke={GOLD} strokeWidth="0.5" opacity="0.5" />
        <text x="95" y="47" textAnchor="middle" fill={SILVER} fontSize="7" fontFamily="Arial, sans-serif" letterSpacing="3.5" fontWeight="400">CONSTRUCTION LTD</text>
      </svg>
    );
  }

  const stripText = dsBrothersText || "";
  const stripActive = stripText.trim().length > 0;

  return (
    <svg viewBox="0 0 320 175" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="badgeBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f2444" />
          <stop offset="100%" stopColor="#0a1a30" />
        </linearGradient>
        <linearGradient id="goldText" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8c96a" />
          <stop offset="50%" stopColor={GOLD} />
          <stop offset="100%" stopColor="#a07830" />
        </linearGradient>
      </defs>

      {/* Main badge body */}
      <rect x="1.5" y="1.5" width="317" height="130" rx="5" fill="url(#badgeBg)" stroke={GOLD} strokeWidth="2.5" />
      {/* Inner border */}
      <rect x="7" y="7" width="306" height="118" rx="2.5" fill="none" stroke={GOLD} strokeWidth="0.75" opacity="0.4" />

      {/* Corner diamonds */}
      <CornerDiamond x={16} y={16} />
      <CornerDiamond x={304} y={16} />
      <CornerDiamond x={16} y={117} />
      <CornerDiamond x={304} y={117} />

      {/* Top decorative line pair */}
      <line x1="28" y1="22" x2="100" y2="22" stroke={GOLD} strokeWidth="0.5" opacity="0.5" />
      <line x1="220" y1="22" x2="292" y2="22" stroke={GOLD} strokeWidth="0.5" opacity="0.5" />

      {/* D-CORE main text */}
      <text
        x="160"
        y="82"
        textAnchor="middle"
        fill="url(#goldText)"
        fontSize="58"
        fontWeight="900"
        fontFamily="'Arial Black', 'Impact', Arial, sans-serif"
        letterSpacing="10"
      >
        D-CORE
      </text>

      {/* Divider with centre ornament */}
      <line x1="28" y1="96" x2="140" y2="96" stroke={GOLD} strokeWidth="0.75" opacity="0.55" />
      <polygon points="158,91 162,96 158,101 154,96" fill={GOLD} opacity="0.7" />
      <line x1="180" y1="96" x2="292" y2="96" stroke={GOLD} strokeWidth="0.75" opacity="0.55" />

      {/* CONSTRUCTION LTD */}
      <text
        x="160"
        y="118"
        textAnchor="middle"
        fill={SILVER}
        fontSize="12.5"
        fontFamily="Arial, sans-serif"
        letterSpacing="6"
        fontWeight="400"
      >
        CONSTRUCTION LTD
      </text>

      {/* Bottom reserved strip */}
      <rect x="1.5" y="138" width="317" height="35" rx="0" fill={NAVY_DEEP} />
      {/* Strip top border (gold) */}
      <line x1="1.5" y1="138" x2="318.5" y2="138" stroke={GOLD} strokeWidth="1.5" />
      {/* Strip outer border continuation */}
      <line x1="1.5" y1="138" x2="1.5" y2="173" stroke={GOLD} strokeWidth="2.5" />
      <line x1="318.5" y1="138" x2="318.5" y2="173" stroke={GOLD} strokeWidth="2.5" />
      <line x1="1.5" y1="173" x2="318.5" y2="173" stroke={GOLD} strokeWidth="2.5" />
      {/* Strip bottom inner border */}
      <line x1="7" y1="168" x2="313" y2="168" stroke={GOLD} strokeWidth="0.5" opacity="0.3" />

      {/* DS Brothers text */}
      {stripActive ? (
        <text
          x="160"
          y="160"
          textAnchor="middle"
          fill={GOLD}
          fontSize="11"
          fontFamily="'Arial Black', Arial, sans-serif"
          letterSpacing="5"
          fontWeight="700"
        >
          {stripText.toUpperCase()}
        </text>
      ) : (
        <text
          x="160"
          y="160"
          textAnchor="middle"
          fill={GOLD_DIM}
          fontSize="9"
          fontFamily="Arial, sans-serif"
          letterSpacing="4"
          fontWeight="400"
          opacity="0.4"
        >
          DS BROTHERS
        </text>
      )}
    </svg>
  );
}

export function DcoreLogoSvgString(dsBrothersText = ""): string {
  const stripText = dsBrothersText.trim();
  const stripActive = stripText.length > 0;
  return `<svg viewBox="0 0 320 175" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="badgeBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0f2444"/>
      <stop offset="100%" stop-color="#0a1a30"/>
    </linearGradient>
    <linearGradient id="goldText" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#e8c96a"/>
      <stop offset="50%" stop-color="#c9a84c"/>
      <stop offset="100%" stop-color="#a07830"/>
    </linearGradient>
  </defs>
  <rect x="1.5" y="1.5" width="317" height="130" rx="5" fill="url(#badgeBg)" stroke="#c9a84c" stroke-width="2.5"/>
  <rect x="7" y="7" width="306" height="118" rx="2.5" fill="none" stroke="#c9a84c" stroke-width="0.75" opacity="0.4"/>
  <polygon points="16,11 21,16 16,21 11,16" fill="#c9a84c" opacity="0.9"/>
  <polygon points="304,11 309,16 304,21 299,16" fill="#c9a84c" opacity="0.9"/>
  <polygon points="16,112 21,117 16,122 11,117" fill="#c9a84c" opacity="0.9"/>
  <polygon points="304,112 309,117 304,122 299,117" fill="#c9a84c" opacity="0.9"/>
  <line x1="28" y1="22" x2="100" y2="22" stroke="#c9a84c" stroke-width="0.5" opacity="0.5"/>
  <line x1="220" y1="22" x2="292" y2="22" stroke="#c9a84c" stroke-width="0.5" opacity="0.5"/>
  <text x="160" y="82" text-anchor="middle" fill="url(#goldText)" font-size="58" font-weight="900" font-family="Arial Black, Impact, Arial, sans-serif" letter-spacing="10">D-CORE</text>
  <line x1="28" y1="96" x2="140" y2="96" stroke="#c9a84c" stroke-width="0.75" opacity="0.55"/>
  <polygon points="158,91 162,96 158,101 154,96" fill="#c9a84c" opacity="0.7"/>
  <line x1="180" y1="96" x2="292" y2="96" stroke="#c9a84c" stroke-width="0.75" opacity="0.55"/>
  <text x="160" y="118" text-anchor="middle" fill="#9fb3c8" font-size="12.5" font-family="Arial, sans-serif" letter-spacing="6" font-weight="400">CONSTRUCTION LTD</text>
  <rect x="1.5" y="138" width="317" height="35" fill="#06101c"/>
  <line x1="1.5" y1="138" x2="318.5" y2="138" stroke="#c9a84c" stroke-width="1.5"/>
  <line x1="1.5" y1="138" x2="1.5" y2="173" stroke="#c9a84c" stroke-width="2.5"/>
  <line x1="318.5" y1="138" x2="318.5" y2="173" stroke="#c9a84c" stroke-width="2.5"/>
  <line x1="1.5" y1="173" x2="318.5" y2="173" stroke="#c9a84c" stroke-width="2.5"/>
  ${stripActive
    ? `<text x="160" y="160" text-anchor="middle" fill="#c9a84c" font-size="11" font-family="Arial Black, Arial, sans-serif" letter-spacing="5" font-weight="700">${stripText.toUpperCase()}</text>`
    : `<text x="160" y="160" text-anchor="middle" fill="#8a6e2a" font-size="9" font-family="Arial, sans-serif" letter-spacing="4" opacity="0.4">DS BROTHERS</text>`}
</svg>`;
}
