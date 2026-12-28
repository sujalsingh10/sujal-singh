import { memo, useId } from 'react';
import type { PieceColor, PieceStyle, PieceType } from '../types';

interface ChessPieceSvgProps {
  piece: PieceType;
  color: PieceColor;
  pieceStyle?: PieceStyle;
  className?: string;
}

/**
 * High-contrast vector chess pieces with 4 distinct finishes:
 * - neo: Chess.com-inspired rounded tournament silhouette with subtle bevel shading
 * - wood: Carved woodgrain walnut & maple Staunton pieces (matching Chess.com Wood)
 * - classic: Crisp Cburnett-style outlined pieces
 * - minimal: Ultra-clean flat bullet silhouettes
 */
export const ChessPieceSvg = memo(function ChessPieceSvg({
  piece,
  color,
  pieceStyle = 'neo',
  className,
}: ChessPieceSvgProps) {
  const uid = useId().replace(/:/g, '');
  const isWhite = color === 'w';

  if (pieceStyle === 'neo' || pieceStyle === 'wood') {
    const isWood = pieceStyle === 'wood';
    const gradId = `p-${uid}`;
    const grainId = `g-${uid}`;
    const stroke = isWood
      ? isWhite
        ? '#5b3b1e'
        : '#141210'
      : isWhite
      ? '#2c2b28'
      : '#111110';
    const detailStroke = isWood
      ? isWhite
        ? '#6f4b2a'
        : '#8b8378'
      : isWhite
      ? '#2c2b28'
      : '#d5d2cc';
    const innerFill = isWood
      ? isWhite
        ? '#5b3b1e'
        : '#9a9287'
      : isWhite
      ? '#4a4742'
      : '#dedbd5';

    return (
      <svg
        viewBox="0 0 45 45"
        className={className}
        aria-hidden="true"
        style={{
          overflow: 'visible',
        }}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            {isWood ? (
              isWhite ? (
                <>
                  <stop offset="0%" stopColor="#f3dfb8" />
                  <stop offset="48%" stopColor="#d8b98a" />
                  <stop offset="100%" stopColor="#ab8452" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#655e55" />
                  <stop offset="38%" stopColor="#3c3731" />
                  <stop offset="100%" stopColor="#1c1916" />
                </>
              )
            ) : isWhite ? (
              <>
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="58%" stopColor="#f4f2ec" />
                <stop offset="100%" stopColor="#d7d2c6" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#5e5b55" />
                <stop offset="42%" stopColor="#353330" />
                <stop offset="100%" stopColor="#1b1a18" />
              </>
            )}
          </linearGradient>
          {isWood && (
            <pattern
              id={grainId}
              width="12"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(82)"
            >
              <line
                x1="0"
                y1="1.5"
                x2="12"
                y2="1.5"
                stroke={isWhite ? '#8a6234' : '#0f0d0b'}
                strokeOpacity={isWhite ? 0.16 : 0.28}
                strokeWidth="0.9"
              />
              <line
                x1="0"
                y1="4.5"
                x2="12"
                y2="4.5"
                stroke={isWhite ? '#fff3da' : '#7a7064'}
                strokeOpacity={isWhite ? 0.16 : 0.12}
                strokeWidth="0.7"
              />
            </pattern>
          )}
        </defs>

        <g
          fill={`url(#${gradId})`}
          stroke={stroke}
          strokeWidth={isWood ? 1.85 : 1.65}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {piece === 'P' && (
            <>
              <path d="M 11.5,39.2 C 11.5,36.2 14.2,34.4 16.4,33.4 C 16.9,29.8 18.2,26.1 19.6,23.2 C 17.5,22.4 16.4,21.2 16.4,20 C 16.4,18.9 17.6,18 19.2,17.7 C 17.4,16.5 16.3,14.6 16.3,12.4 C 16.3,8.9 19.1,6.2 22.5,6.2 C 25.9,6.2 28.7,8.9 28.7,12.4 C 28.7,14.6 27.6,16.5 25.8,17.7 C 27.4,18 28.6,18.9 28.6,20 C 28.6,21.2 27.5,22.4 25.4,23.2 C 26.8,26.1 28.1,29.8 28.6,33.4 C 30.8,34.4 33.5,36.2 33.5,39.2 Z" />
              {isWood && (
                <path
                  d="M 11.5,39.2 C 11.5,36.2 14.2,34.4 16.4,33.4 C 16.9,29.8 18.2,26.1 19.6,23.2 C 17.5,22.4 16.4,21.2 16.4,20 C 16.4,18.9 17.6,18 19.2,17.7 C 17.4,16.5 16.3,14.6 16.3,12.4 C 16.3,8.9 19.1,6.2 22.5,6.2 C 25.9,6.2 28.7,8.9 28.7,12.4 C 28.7,14.6 27.6,16.5 25.8,17.7 C 27.4,18 28.6,18.9 28.6,20 C 28.6,21.2 27.5,22.4 25.4,23.2 C 26.8,26.1 28.1,29.8 28.6,33.4 C 30.8,34.4 33.5,36.2 33.5,39.2 Z"
                  fill={`url(#${grainId})`}
                  stroke="none"
                />
              )}
              <path
                d="M 14.5,35.8 C 19.5,34.8 25.5,34.8 30.5,35.8"
                fill="none"
                stroke={detailStroke}
                strokeOpacity={isWood ? 0.55 : isWhite ? 0.3 : 0.35}
                strokeWidth={1.3}
              />
            </>
          )}

          {piece === 'N' && (
            <>
              <path d="M 11,39.2 C 11,35.8 13.6,33.6 16.2,32.7 C 16.6,28.8 19.4,25.5 21.8,23.4 C 20.1,24.4 18.2,24.9 16.3,24.8 C 13.8,24.6 11.4,26.2 9.4,24.8 C 7.5,23.5 7.4,20.5 8.8,18.5 C 10.6,15.8 13.4,12.8 15.8,10.2 C 15.4,8.6 15.2,7.1 15.6,6.4 C 16.5,6.8 17.8,7.9 18.7,8.8 C 19.8,7.2 21,6.1 21.6,5.8 C 22.1,6.6 22.4,8.1 22.3,9.2 C 28.8,9.8 34.4,14.6 35.6,22.4 C 36.4,27.1 35.1,30.8 33.4,32.9 C 34.4,34.4 34.9,36.6 34.9,39.2 Z" />
              {isWood && (
                <path
                  d="M 11,39.2 C 11,35.8 13.6,33.6 16.2,32.7 C 16.6,28.8 19.4,25.5 21.8,23.4 C 20.1,24.4 18.2,24.9 16.3,24.8 C 13.8,24.6 11.4,26.2 9.4,24.8 C 7.5,23.5 7.4,20.5 8.8,18.5 C 10.6,15.8 13.4,12.8 15.8,10.2 C 15.4,8.6 15.2,7.1 15.6,6.4 C 16.5,6.8 17.8,7.9 18.7,8.8 C 19.8,7.2 21,6.1 21.6,5.8 C 22.1,6.6 22.4,8.1 22.3,9.2 C 28.8,9.8 34.4,14.6 35.6,22.4 C 36.4,27.1 35.1,30.8 33.4,32.9 C 34.4,34.4 34.9,36.6 34.9,39.2 Z"
                  fill={`url(#${grainId})`}
                  stroke="none"
                />
              )}
              <path
                d="M 16.4,33.6 C 21.2,32.4 27.6,32.4 32.6,33.6"
                fill="none"
                stroke={detailStroke}
                strokeOpacity={isWood ? 0.55 : isWhite ? 0.35 : 0.38}
                strokeWidth={1.3}
              />
              <circle cx="15.3" cy="14.5" r="1.2" fill={innerFill} stroke="none" />
              <path
                d="M 10.2,22.5 C 11.1,22.1 11.9,21.5 12.4,20.7"
                fill="none"
                stroke={detailStroke}
                strokeOpacity={0.5}
                strokeWidth={1.2}
              />
              <path
                d="M 24.4,11.6 C 28.4,13.6 31.3,17.8 31.9,23.2"
                fill="none"
                stroke={detailStroke}
                strokeOpacity={isWood ? 0.48 : isWhite ? 0.25 : 0.4}
                strokeWidth={1.5}
              />
            </>
          )}

          {piece === 'B' && (
            <>
              <circle cx="22.5" cy="7.5" r="2.6" />
              <path d="M 10.5,39.2 C 11,35.6 13.8,33.8 16.5,32.8 C 14.8,30.2 13.2,26.6 13.2,22.8 C 13.2,16.9 18.2,11.6 22.5,9.6 C 26.8,11.6 31.8,16.9 31.8,22.8 C 31.8,26.6 30.2,30.2 28.5,32.8 C 31.2,33.8 34,35.6 34.5,39.2 Z" />
              {isWood && (
                <path
                  d="M 10.5,39.2 C 11,35.6 13.8,33.8 16.5,32.8 C 14.8,30.2 13.2,26.6 13.2,22.8 C 13.2,16.9 18.2,11.6 22.5,9.6 C 26.8,11.6 31.8,16.9 31.8,22.8 C 31.8,26.6 30.2,30.2 28.5,32.8 C 31.2,33.8 34,35.6 34.5,39.2 Z"
                  fill={`url(#${grainId})`}
                  stroke="none"
                />
              )}
              <path
                d="M 22.5,16.6 L 22.5,22.4 M 19.6,19.5 L 25.4,19.5"
                fill="none"
                stroke={detailStroke}
                strokeWidth={2}
              />
              <path
                d="M 16.8,30.2 C 20.4,29.1 24.6,29.1 28.2,30.2 M 14.4,35.5 C 19.2,34.3 25.8,34.3 30.6,35.5"
                fill="none"
                stroke={detailStroke}
                strokeOpacity={isWood ? 0.55 : isWhite ? 0.4 : 0.45}
                strokeWidth={1.35}
              />
            </>
          )}

          {piece === 'R' && (
            <>
              <path d="M 9.8,39.2 C 9.8,36.4 11.7,34.6 14.2,33.5 L 15.1,19.2 L 11.2,16.4 L 11.2,9.2 L 16.2,9.2 L 16.2,12.2 L 19.8,12.2 L 19.8,9.2 L 25.2,9.2 L 25.2,12.2 L 28.8,12.2 L 28.8,9.2 L 33.8,9.2 L 33.8,16.4 L 29.9,19.2 L 30.8,33.5 C 33.3,34.6 35.2,36.4 35.2,39.2 Z" />
              {isWood && (
                <path
                  d="M 9.8,39.2 C 9.8,36.4 11.7,34.6 14.2,33.5 L 15.1,19.2 L 11.2,16.4 L 11.2,9.2 L 16.2,9.2 L 16.2,12.2 L 19.8,12.2 L 19.8,9.2 L 25.2,9.2 L 25.2,12.2 L 28.8,12.2 L 28.8,9.2 L 33.8,9.2 L 33.8,16.4 L 29.9,19.2 L 30.8,33.5 C 33.3,34.6 35.2,36.4 35.2,39.2 Z"
                  fill={`url(#${grainId})`}
                  stroke="none"
                />
              )}
              <path
                d="M 14.5,17.8 L 30.5,17.8 M 14.2,33.2 L 30.8,33.2 M 12.6,36.4 L 32.4,36.4"
                fill="none"
                stroke={detailStroke}
                strokeOpacity={isWood ? 0.55 : isWhite ? 0.35 : 0.45}
                strokeWidth={1.35}
              />
            </>
          )}

          {piece === 'Q' && (
            <>
              <circle cx="6.2" cy="14.2" r="2.1" />
              <circle cx="13.5" cy="10.2" r="2.1" />
              <circle cx="22.5" cy="8.2" r="2.3" />
              <circle cx="31.5" cy="10.2" r="2.1" />
              <circle cx="38.8" cy="14.2" r="2.1" />
              <path d="M 11,39.2 C 11,35.8 13,33.6 15.2,32.5 L 7.8,16.4 L 15.2,23.2 L 14.2,12.6 L 20.1,21.8 L 22.5,10.8 L 24.9,21.8 L 30.8,12.6 L 29.8,23.2 L 37.2,16.4 L 29.8,32.5 C 32,33.6 34,35.8 34,39.2 Z" />
              {isWood && (
                <path
                  d="M 11,39.2 C 11,35.8 13,33.6 15.2,32.5 L 7.8,16.4 L 15.2,23.2 L 14.2,12.6 L 20.1,21.8 L 22.5,10.8 L 24.9,21.8 L 30.8,12.6 L 29.8,23.2 L 37.2,16.4 L 29.8,32.5 C 32,33.6 34,35.8 34,39.2 Z"
                  fill={`url(#${grainId})`}
                  stroke="none"
                />
              )}
              <path
                d="M 14.4,30.2 C 19.6,28.8 25.4,28.8 30.6,30.2 M 13.4,35.6 C 19.2,34.4 25.8,34.4 31.6,35.6"
                fill="none"
                stroke={detailStroke}
                strokeOpacity={isWood ? 0.55 : isWhite ? 0.4 : 0.45}
                strokeWidth={1.35}
              />
            </>
          )}

          {piece === 'K' && (
            <>
              <path
                d="M 22.5,11.6 L 22.5,5.2 M 19.2,8.1 L 25.8,8.1"
                fill="none"
                stroke={stroke}
                strokeWidth={2.5}
              />
              <path d="M 11.2,39.2 C 11.2,36 13.2,33.7 15.2,32.6 C 10.6,29.6 7.5,24.8 8.3,19.8 C 9.2,14.6 15,12.8 19.8,16.2 C 20.6,13.4 21.6,11.6 22.5,11.6 C 23.4,11.6 24.4,13.4 25.2,16.2 C 30,12.8 35.8,14.6 36.7,19.8 C 37.5,24.8 34.4,29.6 29.8,32.6 C 31.8,33.7 33.8,36 33.8,39.2 Z" />
              {isWood && (
                <path
                  d="M 11.2,39.2 C 11.2,36 13.2,33.7 15.2,32.6 C 10.6,29.6 7.5,24.8 8.3,19.8 C 9.2,14.6 15,12.8 19.8,16.2 C 20.6,13.4 21.6,11.6 22.5,11.6 C 23.4,11.6 24.4,13.4 25.2,16.2 C 30,12.8 35.8,14.6 36.7,19.8 C 37.5,24.8 34.4,29.6 29.8,32.6 C 31.8,33.7 33.8,36 33.8,39.2 Z"
                  fill={`url(#${grainId})`}
                  stroke="none"
                />
              )}
              <path
                d="M 22.5,17.2 L 22.5,28.6"
                fill="none"
                stroke={detailStroke}
                strokeOpacity={isWood ? 0.5 : isWhite ? 0.35 : 0.45}
                strokeWidth={1.45}
              />
              <path
                d="M 14.5,31.2 C 19.6,29.6 25.4,29.6 30.5,31.2 M 13.2,35.6 C 19.1,34.2 25.9,34.2 31.8,35.6"
                fill="none"
                stroke={detailStroke}
                strokeOpacity={isWood ? 0.55 : isWhite ? 0.4 : 0.45}
                strokeWidth={1.35}
              />
            </>
          )}
        </g>
      </svg>
    );
  }

  // Minimal flat tournament style
  if (pieceStyle === 'minimal') {
    const fill = isWhite ? '#f8f7f3' : '#1f1e1c';
    const stroke = isWhite ? '#1b1a18' : '#ece9e2';
    return (
      <svg viewBox="0 0 45 45" className={className} aria-hidden="true" style={{ overflow: 'visible' }}>
        <g fill={fill} stroke={stroke} strokeWidth={1.4} strokeLinejoin="round">
          {piece === 'P' && (
            <path d="M 13,38.5 L 32,38.5 L 28,27 L 25,21 A 5.5,5.5 0 1,0 20,21 L 17,27 Z" />
          )}
          {piece === 'N' && (
            <path d="M 12,38.5 L 33,38.5 L 32,20 C 31,12 24,8 17,9 L 15,6 L 13,12 L 9,20 L 13,23 L 19,21 L 17,28 Z" />
          )}
          {piece === 'B' && (
            <>
              <circle cx="22.5" cy="8" r="2.2" />
              <path d="M 12,38.5 L 33,38.5 L 29,31 C 31,24 29,15 22.5,11 C 16,15 14,24 16,31 Z" />
            </>
          )}
          {piece === 'R' && (
            <path d="M 11,38.5 L 34,38.5 L 31,32 L 30,17 L 33,14 L 33,9 L 28,9 L 28,12 L 24.5,12 L 24.5,9 L 20.5,9 L 20.5,12 L 17,12 L 17,9 L 12,9 L 12,14 L 15,17 L 14,32 Z" />
          )}
          {piece === 'Q' && (
            <path d="M 12,38.5 L 33,38.5 L 30,31 L 37,14 L 29,22 L 29.5,10 L 22.5,21 L 15.5,10 L 16,22 L 8,14 L 15,31 Z" />
          )}
          {piece === 'K' && (
            <>
              <path d="M 22.5,13 L 22.5,6 M 19,9 L 26,9" fill="none" stroke={stroke} strokeWidth={2.2} />
              <path d="M 12,38.5 L 33,38.5 L 30,31 C 36,27 36,18 29,17 L 22.5,22 L 16,17 C 9,18 9,27 15,31 Z" />
            </>
          )}
        </g>
      </svg>
    );
  }

  // Classic Cburnett outlined style
  const fill = isWhite ? '#ffffff' : '#1b1a18';
  const stroke = isWhite ? '#111110' : '#f3f1ec';
  const detail = isWhite ? '#111110' : '#e4e1db';
  const strokeWidth = isWhite ? 1.8 : 1.5;

  return (
    <svg viewBox="0 0 45 45" className={className} aria-hidden="true" style={{ overflow: 'visible' }}>
      <g
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {piece === 'P' && (
          <path d="M 22.5,9 C 18.8,9 15.8,12 15.8,15.7 C 15.8,17.8 16.8,19.7 18.4,20.9 C 15.6,22.4 13.7,25.4 13.7,28.8 C 13.7,30.8 14.3,32.6 15.4,34.1 L 11.5,37.8 C 11.1,38.2 11.3,39 11.9,39 L 33.1,39 C 33.7,39 33.9,38.2 33.5,37.8 L 29.6,34.1 C 30.7,32.6 31.3,30.8 31.3,28.8 C 31.3,25.4 29.4,22.4 26.6,20.9 C 28.2,19.7 29.2,17.8 29.2,15.7 C 29.2,12 26.2,9 22.5,9 Z" />
        )}
        {piece === 'N' && (
          <>
            <path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" />
            <path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" />
            <circle cx="9" cy="25.5" r="0.7" fill={detail} stroke="none" />
            <ellipse
              cx="14.9"
              cy="15.7"
              rx="0.9"
              ry="1.6"
              transform="rotate(28 14.9 15.7)"
              fill={detail}
              stroke="none"
            />
          </>
        )}
        {piece === 'B' && (
          <>
            <path d="M 9,36 C 12.39,35.03 19.11,36.43 22.5,34 C 25.89,36.43 32.61,35.03 36,36 C 36,36 37.65,36.54 39,38 C 38.32,38.97 37.35,38.99 36,38.5 C 32.61,37.53 25.89,38.96 22.5,37.5 C 19.11,38.96 12.39,37.53 9,38.5 C 7.646,38.99 6.677,38.97 6,38 C 7.354,36.06 9,36 9,36 Z" />
            <path d="M 15,32 C 17.5,34.5 27.5,34.5 30,32 C 30.5,30.5 30,30 30,30 C 30,27.5 27.5,26 27.5,26 C 33,24.5 33.5,14.5 22.5,10.5 C 11.5,14.5 12,24.5 17.5,26 C 17.5,26 15,27.5 15,30 C 15,30 14.5,30.5 15,32 Z" />
            <circle cx="22.5" cy="8" r="2.5" />
            <path
              d="M 17.5,26 L 27.5,26 M 15,30 L 30,30 M 22.5,15.5 L 22.5,20.5 M 20,18 L 25,18"
              fill="none"
              stroke={detail}
              strokeWidth={1.6}
            />
          </>
        )}
        {piece === 'R' && (
          <>
            <path d="M 9,39 L 36,39 L 36,36 L 9,36 L 9,39 Z" />
            <path d="M 12,36 L 12,32 L 33,32 L 33,36 L 12,36 Z" />
            <path d="M 11,14 L 11,9 L 15,9 L 15,11 L 20,11 L 20,9 L 25,9 L 25,11 L 30,11 L 30,9 L 34,9 L 34,14" />
            <path d="M 34,14 L 31,17 L 14,17 L 11,14" />
            <path d="M 31,17 L 31,29.5 L 14,29.5 L 14,17" />
            <path d="M 31,29.5 L 32.5,32 L 12.5,32 L 14,29.5" />
            <path d="M 11,14 L 34,14" fill="none" stroke={detail} strokeWidth={1.4} />
          </>
        )}
        {piece === 'Q' && (
          <>
            <circle cx="6" cy="12" r="2" />
            <circle cx="14" cy="9" r="2" />
            <circle cx="22.5" cy="8" r="2" />
            <circle cx="31" cy="9" r="2" />
            <circle cx="39" cy="12" r="2" />
            <path d="M 9,26 C 17.5,24.5 30,24.5 36,26 L 38.5,13.5 L 31,25 L 30.7,10.9 L 25.5,24.5 L 22.5,10 L 19.5,24.5 L 14.3,10.9 L 14,25 L 6.5,13.5 L 9,26 Z" />
            <path d="M 9,26 C 9,28 10.5,28 11.5,30 C 12.5,31.5 12.5,31 12,33.5 C 10.5,34.5 10.5,36 10.5,36 C 9,37.5 11,38.5 11,38.5 C 17.5,39.5 27.5,39.5 34,38.5 C 34,38.5 35.5,37.5 34,36 C 34,36 34.5,34.5 33,33.5 C 32.5,31 32.5,31.5 33.5,30 C 34.5,28 36,28 36,26 C 27.5,24.5 17.5,24.5 9,26 Z" />
            <path
              d="M 11.5,30 C 15,29 30,29 33.5,30 M 12,33.5 C 18,32.5 27,32.5 33,33.5"
              fill="none"
              stroke={detail}
              strokeWidth={1.4}
            />
          </>
        )}
        {piece === 'K' && (
          <>
            <path d="M 22.5,11.63 L 22.5,6 M 20,8 L 25,8" fill="none" stroke={stroke} strokeWidth={2.2} />
            <path d="M 22.5,25 C 22.5,25 27,17.5 25.5,14.5 C 25.5,14.5 24.5,12 22.5,12 C 20.5,12 19.5,14.5 19.5,14.5 C 18,17.5 22.5,25 22.5,25" />
            <path d="M 11.5,37 C 17,40.5 27,40.5 32.5,37 L 32.5,30 C 32.5,30 41.5,25.5 38.5,19.5 C 34.5,13 25,16 22.5,23.5 L 22.5,27 L 22.5,23.5 C 19,16 9.5,13 6.5,19.5 C 3.5,25.5 11.5,29.5 11.5,29.5 L 11.5,37 Z" />
            <path
              d="M 11.5,30 C 17,27 27,27 32.5,30 M 11.5,33.5 C 17,30.5 27,30.5 32.5,33.5 M 11.5,37 C 17,34 27,34 32.5,37"
              fill="none"
              stroke={detail}
              strokeWidth={1.4}
            />
          </>
        )}
      </g>
    </svg>
  );
});
