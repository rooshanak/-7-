'use client';

import Image from 'next/image';
import { BookOpen, CalendarDays, Dices, Layers } from 'lucide-react';
import { WonderDefinition } from '@/lib/game-data';
import { WONDER_ARTWORK } from './artwork';

interface WonderVisualProps {
  wonder: WonderDefinition;
  className?: string;
  compact?: boolean;
}

export function WonderVisual({
  wonder,
  className = '',
  compact = false,
}: WonderVisualProps) {
  if (wonder.imageKey && WONDER_ARTWORK[wonder.imageKey]) {
    return (
      <div
        className={`relative overflow-hidden bg-[#EAE6DC] ${className}`}
      >
        <Image
          src={WONDER_ARTWORK[wonder.imageKey]}
          alt={wonder.name}
          fill
          sizes={compact ? '120px' : '(max-width: 768px) 100vw, 33vw'}
          className="object-cover"
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  // Bespoke offset proofing-sheet graphic card for non-image Wonders (calendar, magazine, boardgame)
  const Icon =
    wonder.id === 'calendar'
      ? CalendarDays
      : wonder.id === 'magazine'
        ? BookOpen
        : wonder.id === 'boardgame'
          ? Dices
          : Layers;

  return (
    <div
      className={`relative overflow-hidden bg-[#EDEAE1] flex flex-col justify-between p-4 border-b border-[#DCD7CB] ${className}`}
    >
      {/* Registration crop corner hairlines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 border border-dashed border-[#18222D]/15"
      />

      {/* Top CMYK proofing calibration strip */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-1" aria-hidden="true">
          <span className="w-3 h-1.5 bg-[#0082B4]" />
          <span className="w-3 h-1.5 bg-[#C82353]" />
          <span className="w-3 h-1.5 bg-[#D4951F]" />
          <span className="w-3 h-1.5 bg-[#18222D]" />
        </div>
        {!compact && (
          <span className="font-mono text-[10px] text-[#54616E] tracking-wider">
            OFFSET PROOF
          </span>
        )}
      </div>

      {/* Center geometric print mark */}
      <div className="relative z-10 flex items-center justify-center my-auto py-3">
        <div
          className={`${
            compact ? 'w-10 h-10' : 'w-16 h-16'
          } rounded-xl flex items-center justify-center border border-[#18222D]/12 bg-white shadow-xs`}
        >
          <Icon
            className={compact ? 'w-5 h-5' : 'w-8 h-8'}
            style={{ color: wonder.accentHex }}
          />
        </div>
      </div>

      {/* Bottom spec caption */}
      {!compact && (
        <div className="relative z-10 flex items-center justify-between text-[11px] text-[#54616E]">
          <span className="truncate">{wonder.subtitle}</span>
        </div>
      )}
    </div>
  );
}
