import { useId } from 'react';

interface BrandLogoProps {
  className?: string;
  variant?: 'crest' | 'full';
}

export function BrandLogo({ className = 'w-10 h-10', variant = 'crest' }: BrandLogoProps) {
  const uid = useId().replace(/:/g, '');
  const silverGradId = `silverGrad-${uid}`;
  const dropShadowId = `dropShadow-${uid}`;

  if (variant === 'full') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 800 800"
        className={className}
        role="img"
        aria-label="SVS Custodia Legal y Logística"
      >
        <defs>
          <linearGradient id={silverGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D8DCE0" />
            <stop offset="35%" stopColor="#A6ACB2" />
            <stop offset="65%" stopColor="#E2E6EA" />
            <stop offset="100%" stopColor="#8C9298" />
          </linearGradient>
          <filter id={dropShadowId} x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.18" />
          </filter>
        </defs>
        <rect width="800" height="800" fill="#FFFFFF" />
        <g transform="translate(0, -10)">
          <path
            d="M 400 140 C 365 170, 325 182, 275 182 L 275 315 C 275 405, 330 455, 400 485 C 470 455, 525 405, 525 315 L 525 182 C 475 182, 435 170, 400 140 Z"
            fill="none"
            stroke="#111111"
            strokeWidth="11"
            strokeLinejoin="miter"
          />
          <path
            d="M 400 156 C 368 183, 332 194, 289 194 L 289 313 C 289 395, 338 441, 400 469 C 462 441, 511 395, 511 313 L 511 194 C 468 194, 432 183, 400 156 Z"
            fill="none"
            stroke={`url(#${silverGradId})`}
            strokeWidth="3.5"
          />
          <g strokeLinecap="butt" strokeLinejoin="miter">
            <path
              d="M 426 242 L 400 227 L 374 242 L 374 275 L 426 305 L 426 355 L 400 370 L 374 355"
              fill="none"
              stroke="#111111"
              strokeWidth="14"
            />
            <path
              d="M 358 260 L 332 275 L 332 308 L 385 338 L 385 385 L 358 400 L 332 385 L 332 355"
              fill="none"
              stroke="#111111"
              strokeWidth="14"
            />
            <path
              d="M 468 295 L 468 265 L 442 250 L 415 265 L 415 312 L 468 342 L 468 385 L 442 400 L 415 385"
              fill="none"
              stroke="#111111"
              strokeWidth="14"
            />
            <path
              d="M 342 246 L 400 376 L 458 246"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="22"
            />
            <path
              d="M 342 246 L 400 376 L 458 246"
              fill="none"
              stroke={`url(#${silverGradId})`}
              strokeWidth="14"
              filter={`url(#${dropShadowId})`}
            />
          </g>
        </g>
        <text
          x="400"
          y="610"
          fontFamily="'Playfair Display', 'Didot', 'Bodoni MT', 'Times New Roman', Georgia, serif"
          fontSize="136"
          fontWeight="600"
          letterSpacing="10"
          fill="#111111"
          textAnchor="middle"
        >
          SVS
        </text>
        <text
          x="400"
          y="662"
          fontFamily="'Montserrat', 'Helvetica Neue', Arial, sans-serif"
          fontSize="25"
          fontWeight="500"
          letterSpacing="3.5"
          fill="#5A5E62"
          textAnchor="middle"
        >
          CUSTODIA LEGAL &amp; LOGÍSTICA
        </text>
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="255 118 290 370"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={silverGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#D8DCE0" />
          <stop offset="35%" stopColor="#A6ACB2" />
          <stop offset="65%" stopColor="#E2E6EA" />
          <stop offset="100%" stopColor="#8C9298" />
        </linearGradient>
        <filter id={dropShadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.18" />
        </filter>
      </defs>
      <g transform="translate(0, -10)">
        <path
          d="M 400 140 C 365 170, 325 182, 275 182 L 275 315 C 275 405, 330 455, 400 485 C 470 455, 525 405, 525 315 L 525 182 C 475 182, 435 170, 400 140 Z"
          fill="#FFFFFF"
          stroke="#111111"
          strokeWidth="12"
          strokeLinejoin="miter"
        />
        <path
          d="M 400 156 C 368 183, 332 194, 289 194 L 289 313 C 289 395, 338 441, 400 469 C 462 441, 511 395, 511 313 L 511 194 C 468 194, 432 183, 400 156 Z"
          fill="none"
          stroke={`url(#${silverGradId})`}
          strokeWidth="4"
        />
        <g strokeLinecap="butt" strokeLinejoin="miter">
          <path
            d="M 426 242 L 400 227 L 374 242 L 374 275 L 426 305 L 426 355 L 400 370 L 374 355"
            fill="none"
            stroke="#111111"
            strokeWidth="14"
          />
          <path
            d="M 358 260 L 332 275 L 332 308 L 385 338 L 385 385 L 358 400 L 332 385 L 332 355"
            fill="none"
            stroke="#111111"
            strokeWidth="14"
          />
          <path
            d="M 468 295 L 468 265 L 442 250 L 415 265 L 415 312 L 468 342 L 468 385 L 442 400 L 415 385"
            fill="none"
            stroke="#111111"
            strokeWidth="14"
          />
          <path
            d="M 342 246 L 400 376 L 458 246"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="22"
          />
          <path
            d="M 342 246 L 400 376 L 458 246"
            fill="none"
            stroke={`url(#${silverGradId})`}
            strokeWidth="14"
            filter={`url(#${dropShadowId})`}
          />
        </g>
      </g>
    </svg>
  );
}
