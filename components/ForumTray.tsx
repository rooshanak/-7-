'use client';

import {
  Award,
  Coins,
  Cpu,
  Dices,
  Layers,
  Lock,
  Palette,
  Printer,
  RotateCcw,
  Scissors,
  Sparkles,
  Store,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  DIE_STYLE_META,
  DieColor,
  MACHINE_DICE,
  PlayerSheet,
  QUADRANT_META,
  RolledDie,
  SpecialDieColor,
} from '@/lib/game-data';
import { canPlayerUseDie, getDieCost } from '@/lib/game-engine';
import { toFa } from '@/lib/utils';

interface ForumTrayProps {
  forumDice: RolledDie[];
  globalUnlockedSpecials: SpecialDieColor[];
  activePlayer: PlayerSheet;
  selectedDieId: string | null;
  phase: 'NEED_SHAKE' | 'SELECT_DIE' | 'BONUS_PICK' | 'HANDOFF' | 'RESOLVING';
  shakeCount: number;
  onShake: () => void;
  onSelectDie: (die: RolledDie) => void;
  onPass: () => void;
}

function DieIcon({
  color,
  className = 'w-4 h-4',
}: {
  color: DieColor;
  className?: string;
}) {
  switch (color) {
    case 'grey':
      return <Layers className={className} />;
    case 'blue':
      return <Printer className={className} />;
    case 'yellow':
      return <Store className={className} />;
    case 'green':
      return <Palette className={className} />;
    case 'red':
      return <Scissors className={className} />;
    case 'white':
      return <Sparkles className={className} />;
    case 'black':
      return <Cpu className={className} />;
    case 'purple':
      return <Award className={className} />;
  }
}

export function ForumTray({
  forumDice,
  globalUnlockedSpecials,
  activePlayer,
  selectedDieId,
  phase,
  shakeCount,
  onShake,
  onSelectDie,
  onPass,
}: ForumTrayProps) {
  const specialDefs = MACHINE_DICE.filter((d) => d.isSpecial);
  const playerCoins = activePlayer.coins;
  const trayDiscount = activePlayer.trayDiscount;

  return (
    <div className="forum-felt-surface rounded-2xl border border-[#2A3B4C] p-5 text-[#F4F2EC] shadow-sm flex flex-col gap-4">
      {/* Tray Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div>
          <h2 className="text-base font-bold tracking-tight text-white">
            سینی ماشین‌آلات چاپ (همیشه ۷ تاس فعال)
          </h2>
          <p className="text-xs text-[#A5B4C3] mt-0.5">
            {phase === 'NEED_SHAKE'
              ? 'سینی را تکان دهید تا ۷ تاس ماشین‌آلات در ۴ بخش هزینه پخش شوند'
              : phase === 'BONUS_PICK'
                ? 'ابتدا پاداش زنجیره‌ای تکمیل بخش را روی برگه چاپخانه انتخاب کنید'
                : trayDiscount > 0
                  ? `نوبت ${activePlayer.name} · تخفیف سینی فعال: ${toFa(trayDiscount)} سکه کمتر برای هر تاس`
                  : `نوبت ${activePlayer.name} · روی یک تاس قابل پرداخت کلیک کنید یا برای +۳ سکه پاس بدهید`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {phase === 'NEED_SHAKE' ? (
            <button
              type="button"
              onClick={onShake}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-lg bg-[#D4951F] hover:bg-[#E0A129] text-[#141D26] text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Dices className="w-4 h-4" />
              تکان دادن سینی
            </button>
          ) : (
            <button
              type="button"
              onClick={onPass}
              disabled={phase !== 'SELECT_DIE'}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-white/10 hover:bg-white/18 disabled:opacity-45 text-white border border-white/15 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Coins className="w-4 h-4 text-[#F2C166]" />
              پاس دادن (+۳ سکه)
            </button>
          )}
        </div>
      </div>

      {/* 4 Cost Quadrants Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {QUADRANT_META.map((quad) => {
          const diceInQuad = forumDice.filter((d) => d.quadrant === quad.cost);
          const actualCost = Math.max(0, quad.cost - trayDiscount);
          const canAffordQuad = playerCoins >= actualCost;

          return (
            <div
              key={quad.cost}
              className={`rounded-xl border p-3.5 min-h-[132px] flex flex-col justify-between transition-colors ${
                canAffordQuad
                  ? 'bg-[#1D2B39]/90 border-white/12'
                  : 'bg-[#131D27]/75 border-white/8 opacity-75'
              }`}
            >
              {/* Quadrant Header */}
              <div className="flex items-center justify-between text-xs pb-2 mb-2 border-b border-white/8">
                <span className="font-semibold text-[#D6DFE8]">
                  {quad.title}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-[#F2C166]">
                  <Coins className="w-3.5 h-3.5" />
                  {actualCost === 0 ? 'رایگان' : `${toFa(actualCost)} سکه`}
                  {trayDiscount > 0 &&
                    quad.cost > 0 &&
                    actualCost < quad.cost && (
                      <span className="text-[11px] text-[#94A3B8] line-through mr-1">
                        {toFa(quad.cost)}
                      </span>
                    )}
                </span>
              </div>

              {/* Dice Inside Quadrant */}
              {phase === 'NEED_SHAKE' ? (
                <div className="flex-1 flex items-center justify-center text-xs text-[#7E90A3]">
                  آماده تکان دادن سینی
                </div>
              ) : diceInQuad.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-xs text-[#697B8E]">
                  خالی در این دور
                </div>
              ) : (
                <div className="flex flex-wrap gap-2.5">
                  {diceInQuad.map((die) => {
                    const style = DIE_STYLE_META[die.color];
                    const cost = getDieCost(die, trayDiscount);
                    const personallyUnlocked = canPlayerUseDie(
                      activePlayer,
                      die
                    );
                    const usable =
                      personallyUnlocked &&
                      playerCoins >= cost &&
                      phase === 'SELECT_DIE';
                    const isSelected = selectedDieId === die.id;

                    return (
                      <motion.button
                        key={`${die.id}-${shakeCount}`}
                        type="button"
                        initial={{
                          opacity: 0,
                          scale: 0.85,
                          rotate: die.rotation * 2,
                        }}
                        animate={{
                          opacity: 1,
                          scale: 1,
                          rotate: isSelected ? 0 : die.rotation * 0.45,
                        }}
                        transition={{
                          duration: 0.22,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        disabled={!usable}
                        onClick={() => onSelectDie(die)}
                        title={
                          !personallyUnlocked
                            ? `این ماشین ویژه توسط رقیب وارد سینی شده اما هنوز روی برگه ${activePlayer.name} باز نشده است`
                            : `${die.name} — ${die.face.description}`
                        }
                        className={`relative text-right rounded-xl border-2 px-3 py-2.5 min-w-[118px] flex-1 max-w-[172px] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C166] ${
                          style.bg
                        } ${style.text} ${
                          isSelected
                            ? 'border-[#F2C166] ring-2 ring-[#F2C166]/45 -translate-y-0.5 shadow-md cursor-pointer'
                            : usable
                              ? `${style.border} hover:-translate-y-0.5 hover:shadow-sm cursor-pointer`
                              : 'border-white/15 opacity-45 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5 mb-1">
                          <span
                            className={`text-[11px] font-medium truncate ${style.accentText}`}
                          >
                            {style.label}
                          </span>
                          {!personallyUnlocked ? (
                            <Lock className="w-3.5 h-3.5 shrink-0 opacity-90" />
                          ) : (
                            <DieIcon
                              color={die.color}
                              className="w-3.5 h-3.5 shrink-0 opacity-90"
                            />
                          )}
                        </div>
                        <div className="text-sm font-bold leading-snug">
                          {die.face.shortLabel}
                        </div>
                        <div
                          className={`text-[10px] mt-0.5 truncate ${style.accentText}`}
                        >
                          {!personallyUnlocked
                            ? 'قفل روی برگه شما'
                            : die.name}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Special Unlockable Machines Dock (Replaces Grey Dice) */}
      <div className="border-t border-white/10 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
        <span className="text-[#A5B4C3] font-medium shrink-0">
          جایگزینی ماشین‌های ویژه به جای تاس خاکستری:
        </span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {specialDefs.map((def) => {
            const color = def.color as SpecialDieColor;
            const inForum = globalUnlockedSpecials.includes(color);
            const mine = activePlayer.unlockedDice.includes(color);

            return (
              <div
                key={def.id}
                title={def.unlockHint}
                className={`inline-flex items-center gap-1.5 ${
                  mine
                    ? 'text-[#F2C166] font-semibold'
                    : inForum
                      ? 'text-[#D6DFE8]'
                      : 'text-[#899BAE]'
                }`}
              >
                {mine ? (
                  <DieIcon color={def.color} className="w-3.5 h-3.5" />
                ) : (
                  <Lock className="w-3 h-3 opacity-70" />
                )}
                <span>{def.name}</span>
                <span className="text-[11px] opacity-80">
                  (
                  {mine
                    ? 'فعال برای شما'
                    : inForum
                      ? 'در سینی · قفل برای شما'
                      : 'قفل'}
                  )
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {phase === 'SELECT_DIE' && selectedDieId && (
        <div className="flex items-center justify-between gap-2 pt-1 text-xs text-[#CBD5E1]">
          <span>
            تاس انتخاب شد — روی خانه روشن‌شده در برگه کلیک کنید (در صورت کمبود
            مواد، خرید اضطراری از همسایه هم فعال است).
          </span>
          <button
            type="button"
            onClick={() => {
              const found = forumDice.find((d) => d.id === selectedDieId);
              if (found) onSelectDie(found);
            }}
            className="inline-flex items-center gap-1 text-[#F2C166] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            تغییر تاس
          </button>
        </div>
      )}
    </div>
  );
}
