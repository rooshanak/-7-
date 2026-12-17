'use client';

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Coins,
  Eye,
  Gauge,
  Sparkles,
} from 'lucide-react';
import { PlayerSheet, RESOURCE_META, ResourceType } from '@/lib/game-data';
import { countCompletedSections, getWonderById } from '@/lib/game-engine';
import { toFa } from '@/lib/utils';

interface NeighborsStripProps {
  activePlayer: PlayerSheet;
  rightNeighbor: PlayerSheet;
  leftNeighbor: PlayerSheet;
  onInspectPlayer: (playerId: string) => void;
}

const RES_ORDER: ResourceType[] = ['paper', 'ink', 'plate', 'coating'];

export function NeighborsStrip({
  activePlayer,
  rightNeighbor,
  leftNeighbor,
  onInspectPlayer,
}: NeighborsStripProps) {
  const rivals = [
    {
      sheet: rightNeighbor,
      positionLabel: 'همسایه راست',
      PositionIcon: ArrowRight,
      mySpeed: activePlayer.rightSpeed,
      theirSpeed: rightNeighbor.leftSpeed,
    },
    {
      sheet: leftNeighbor,
      positionLabel: 'همسایه چپ',
      PositionIcon: ArrowLeft,
      mySpeed: activePlayer.leftSpeed,
      theirSpeed: leftNeighbor.rightSpeed,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {rivals.map(
        ({ sheet, positionLabel, PositionIcon, mySpeed, theirSpeed }) => {
          const wonder = getWonderById(sheet.wonderId);
          const sections = countCompletedSections(sheet);
          const diff = mySpeed - theirSpeed;
          const speedStatus =
            diff > 0
              ? { label: `شما جلوترید (${toFa(mySpeed)} به ${toFa(theirSpeed)}) · +۵`, cls: 'text-[#157A56]' }
              : diff === 0
                ? { label: `برابر (${toFa(mySpeed)} به ${toFa(theirSpeed)}) · +۲`, cls: 'text-[#B37212]' }
                : { label: `عقب‌ترید (${toFa(mySpeed)} به ${toFa(theirSpeed)}) · -۲`, cls: 'text-[#BD224E]' };

          const tradableResources = RES_ORDER.filter(
            (r) => sheet.resources[r] > 0
          ).map((r) => RESOURCE_META[r].shortName);

          return (
            <button
              key={sheet.id}
              type="button"
              onClick={() => onInspectPlayer(sheet.id)}
              className="text-right bg-white hover:bg-[#FAF9F5] rounded-xl border border-[#DCD8CE] hover:border-[#0077A8] px-4 py-3.5 flex flex-col gap-2 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <div className="flex items-center gap-2 min-w-0">
                  <PositionIcon className="w-4 h-4 text-[#64748B] shrink-0" />
                  <span className="text-sm font-bold text-[#18222D] truncate">
                    {sheet.name}
                  </span>
                  <span className="text-xs text-[#64748B] shrink-0">
                    ({positionLabel})
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0077A8] group-hover:underline shrink-0">
                  <Eye className="w-3.5 h-3.5" />
                  مشاهده برگه
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-[#4A5563] tabular-nums">
                <span className={`font-bold inline-flex items-center gap-1 ${speedStatus.cls}`}>
                  <Gauge className="w-3.5 h-3.5" />
                  {speedStatus.label}
                </span>
                <span aria-hidden="true" className="text-[#CBC6BA]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#B7791F]" />
                  {wonder.name} ({toFa(sheet.wonderStagesBuilt)}/۴)
                </span>
                <span aria-hidden="true" className="text-[#CBC6BA]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#157A56]" />
                  کامل: {toFa(sections)}/۳
                </span>
                <span aria-hidden="true" className="text-[#CBC6BA]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-[#B7791F]" />
                  {toFa(sheet.coins)} سکه
                </span>
              </div>

              <div className="w-full text-[11px] text-[#54616E] pt-1.5 border-t border-[#EFECE4] flex flex-wrap items-center justify-between gap-2">
                <span className="truncate">
                  مواد قابل تجارت (۱ سکه):{' '}
                  <strong className="text-[#18222D]">
                    {tradableResources.length > 0
                      ? tradableResources.join('، ')
                      : 'هنوز ندارد'}
                  </strong>
                </span>
                {sheet.lastActionSummary && (
                  <span className="truncate text-[#64748B]">
                    آخرین حرکت: {sheet.lastActionSummary}
                  </span>
                )}
              </div>
            </button>
          );
        }
      )}
    </div>
  );
}
