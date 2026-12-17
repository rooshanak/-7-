'use client';

import Image from 'next/image';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  Coins,
  Crown,
  Gauge,
  Layers,
  Moon,
  Palette,
  Printer,
  Scissors,
  Sparkles,
  Store,
  Sun,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  BINDERY_TRACK,
  BONUS_OPTIONS,
  BonusId,
  DIE_STYLE_META,
  GUILD_SLOTS,
  LITHO_META,
  LITHO_TRACK,
  MASTER_SLOTS,
  OFFSET_TRACK,
  PlayerSheet,
  RESOURCE_META,
  ResourceType,
  RolledDie,
  SALES_TRACK,
  ScoreBreakdown,
} from '@/lib/game-data';
import {
  AvailableAction,
  countCompletedSections,
  formatResourceReq,
  getDieCost,
  getWonderById,
  hasRequiredResources,
} from '@/lib/game-engine';
import { toFa } from '@/lib/utils';
import { CAMPUS_WING_ARTWORK } from './artwork';
import { WonderVisual } from './WonderVisual';

interface WorkshopSheetProps {
  sheet: PlayerSheet;
  rightNeighbor: PlayerSheet;
  leftNeighbor: PlayerSheet;
  score: ScoreBreakdown;
  selectedDie: RolledDie | null;
  availableActions: AvailableAction[];
  pendingBonusCount: number;
  activeSubBonus: 'free-track' | 'free-resource' | null;
  onExecuteAction: (action: AvailableAction) => void;
  onSelectBonusOption: (bonusId: BonusId) => void;
  onCancelSubBonus: () => void;
}

const RESOURCES_ORDER: ResourceType[] = ['paper', 'ink', 'plate', 'coating'];

export function WorkshopSheet({
  sheet,
  rightNeighbor,
  leftNeighbor,
  score,
  selectedDie,
  availableActions,
  pendingBonusCount,
  activeSubBonus,
  onExecuteAction,
  onSelectBonusOption,
  onCancelSubBonus,
}: WorkshopSheetProps) {
  const wonder = getWonderById(sheet.wonderId);
  const completedSections = countCompletedSections(sheet);

  const findAction = (key: string): AvailableAction | undefined =>
    availableActions.find((a) => a.highlightKey === key);

  const findBinderyActionsForSlot = (idx: number) => ({
    right: findAction(`track:bindery:${idx}:right`),
    left: findAction(`track:bindery:${idx}:left`),
  });

  const coinActions = availableActions.filter((a) => a.target.type === 'coins');

  return (
    <div className="rounded-2xl border border-[#C8C0AE] bg-[#EDE7D8] shadow-sm overflow-hidden">
      {/* Top Tabletop Summary Strip */}
      <div className="px-5 py-4 bg-[#FAF8F2] border-b border-[#D8D1C0] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <WonderVisual
            wonder={wonder}
            compact
            className="w-14 h-14 rounded-xl border border-[#CFC7B5] shrink-0"
          />
          <div className="min-w-0">
            <div className="text-xs text-[#54616E]">
              شهرک چاپ {sheet.name} · شاهکار انتخابی
            </div>
            <h2 className="text-lg font-extrabold text-[#18222D] truncate">
              {wonder.name}
            </h2>
          </div>
        </div>

        {/* Clean Unboxed Key Metrics */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm tabular-nums">
          <div className="flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-[#B7791F]" />
            <span className="text-[#54616E]">سکه:</span>
            <strong className="font-bold text-[#18222D]">
              {toFa(sheet.coins)}
            </strong>
          </div>
          <span aria-hidden="true" className="text-[#C8C0AE]">
            ·
          </span>
          <div className="flex items-center gap-1.5">
            <Gauge className="w-4 h-4 text-[#BD224E]" />
            <span className="text-[#54616E]">سرعت (راست / چپ):</span>
            <strong className="font-bold text-[#18222D]">
              {toFa(sheet.rightSpeed)} / {toFa(sheet.leftSpeed)}
            </strong>
          </div>
          <span aria-hidden="true" className="text-[#C8C0AE]">
            ·
          </span>
          <div className="flex items-center gap-1.5">
            <Check className="w-4 h-4 text-[#157A56]" />
            <span className="text-[#54616E]">بخش کامل:</span>
            <strong className="font-bold text-[#18222D]">
              {toFa(completedSections)} از ۳
            </strong>
          </div>
          <span aria-hidden="true" className="text-[#C8C0AE]">
            ·
          </span>
          <div className="flex items-center gap-1.5">
            <Award className="w-4 h-4 text-[#0077A8]" />
            <span className="text-[#54616E]">امتیاز فعلی:</span>
            <strong className="font-bold text-[#0077A8]">
              {toFa(score.total)}
            </strong>
          </div>
        </div>
      </div>

      {/* CHAIN-COMBO BONUS PICKER BANNER (Top Immediate Prompt) */}
      {pendingBonusCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="px-5 py-4 bg-[#172330] border-b-2 border-[#D4A44A] text-[#FAF8F2] space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#F5CB74]">
              <Zap className="w-4 h-4" />
              <h3 className="text-sm font-extrabold">
                پاداش زنجیره‌ای تکمیل بخش! ({toFa(pendingBonusCount)} انتخاب
                باقی‌مانده)
              </h3>
            </div>
            {activeSubBonus && (
              <button
                type="button"
                onClick={onCancelSubBonus}
                className="text-xs font-semibold text-[#F5CB74] hover:underline cursor-pointer"
              >
                بازگشت به لیست پاداش‌ها
              </button>
            )}
          </div>

          {!activeSubBonus ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {BONUS_OPTIONS.map((opt) => {
                const used = sheet.usedBonuses.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={used}
                    onClick={() => onSelectBonusOption(opt.id)}
                    className={`text-right rounded-xl border p-3 transition-all flex flex-col justify-between gap-1.5 ${
                      used
                        ? 'bg-white/5 border-white/10 opacity-45 cursor-not-allowed'
                        : 'bg-[#213244] border-[#D4A44A] hover:bg-[#2B4057] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-[#F5CB74]">
                        {opt.title}
                      </span>
                      {used && (
                        <Check className="w-3.5 h-3.5 text-[#5BD19F] shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-[#CBD5E1] leading-relaxed">
                      {used ? 'قبلاً استفاده شده' : opt.description}
                    </p>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-[#E2E8F0]">
                {activeSubBonus === 'free-resource'
                  ? 'ماده اولیه دلخواه خود را انتخاب کنید تا رایگان به انبار اضافه شود:'
                  : 'خانه رایگان دلخواه را بزنید (حتی روی ساختمان‌های پایین هم روشن شده است):'}
              </p>
              <div className="flex flex-wrap gap-2">
                {availableActions.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => onExecuteAction(act)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#D4A44A] hover:bg-[#E2B55E] text-[#141E28] text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                    <span>{act.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Quick Action Strip when a Die is Selected */}
      {selectedDie && pendingBonusCount === 0 && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
          className="px-5 py-3.5 bg-[#E6F2F8] border-b border-[#B9D7E7] flex flex-col gap-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="font-bold text-[#10384B]">
              تاس انتخابی: {selectedDie.name} ({selectedDie.face.label}) — هزینه
              سینی:{' '}
              {getDieCost(selectedDie, sheet.trayDiscount) === 0
                ? 'رایگان'
                : `${toFa(getDieCost(selectedDie, sheet.trayDiscount))} سکه`}
            </div>
            <span className="text-[#3A5A6C]">
              روی یکی از گزینه‌ها یا مستقیم روی خانه روشن‌شده داخل ساختمان‌ها
              کلیک کنید
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {availableActions.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => onExecuteAction(act)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  act.tradeCost > 0
                    ? 'bg-[#283B4E] hover:bg-[#0077A8] text-white border border-[#F2C166]/70'
                    : 'bg-[#18222D] hover:bg-[#0077A8] text-white'
                }`}
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{act.label}</span>
                {act.tradeLabel ? (
                  <span className="text-[#F5CB74] font-semibold">
                    ({toFa(act.tradeLabel)})
                  </span>
                ) : (
                  <span className="text-[#CBD5E1] font-normal">
                    ({act.detail})
                  </span>
                )}
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {/* TOP PARCHMENT DECK: Raw Materials Warehouse + 4-Stage Print Wonder */}
      <div className="p-4 sm:p-5 space-y-5 bg-[#F5F1E6] border-b border-[#D5CEBC]">
        {/* Permanent Raw Materials */}
        <section className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#475569]" />
              <h3 className="text-sm font-extrabold text-[#18222D]">
                انبار مواد اولیه دائمی
              </h3>
            </div>
            <span className="text-xs text-[#54616E]">
              مواد بازشده هرگز تمام نمی‌شوند · کمبود ماده با ۱ سکه از همسایه
              تأمین می‌شود
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {RESOURCES_ORDER.map((res) => {
              const owned = sheet.resources[res];
              const meta = RESOURCE_META[res];
              const action = findAction(`resource:${res}`);
              const isActionable = Boolean(action);

              return (
                <button
                  key={res}
                  type="button"
                  disabled={!isActionable}
                  onClick={() => action && onExecuteAction(action)}
                  className={`text-right rounded-xl border-2 px-3.5 py-2.5 transition-all flex items-center justify-between gap-2 ${
                    isActionable
                      ? 'bg-[#FFFDF4] border-[#0077A8] ring-2 ring-[#0077A8]/25 hover:bg-[#E7F5FB] cursor-pointer shadow-xs'
                      : 'bg-white border-[#DDD6C6] cursor-default'
                  }`}
                >
                  <div>
                    <div className="text-sm font-bold text-[#18222D]">
                      {meta.name}
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      {isActionable
                        ? 'کلیک برای باز کردن'
                        : owned === 2
                          ? 'ظرفیت کامل'
                          : `${toFa(owned)} از ۲ آماده`}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {[0, 1].map((slotIdx) => {
                      const filled = owned > slotIdx;
                      return (
                        <span
                          key={slotIdx}
                          className={`w-6 h-6 rounded-md border flex items-center justify-center text-xs font-bold transition-colors ${
                            filled
                              ? 'bg-[#18222D] border-[#18222D] text-[#F5CB74]'
                              : isActionable && slotIdx === owned
                                ? 'bg-[#0077A8]/15 border-[#0077A8] text-[#0077A8]'
                                : 'bg-[#FAF8F2] border-[#CFC7B5] text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4-Stage Print Wonder */}
        <section className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#B7791F]" />
              <h3 className="text-sm font-extrabold text-[#18222D]">
                ساخت شاهکار چاپی: {wonder.name}
              </h3>
            </div>
            <span className="text-xs text-[#54616E]">
              {sheet.wonderStagesBuilt >= 4
                ? 'شاهکار کامل شد (+۳ امتیاز و پاداش کمبو)'
                : `مرحله ${toFa(sheet.wonderStagesBuilt)} از ۴ · هر مرحله با تاس هم‌رنگ خودش (یا تاس جوکر) ساخته می‌شود`}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {wonder.stages.map((stage, idx) => {
              const built = sheet.wonderStagesBuilt > idx;
              const action = findAction(`wonder:${idx}`);
              const isActionable = Boolean(action);
              const reqMet = hasRequiredResources(sheet, stage.req);
              const dieMeta = DIE_STYLE_META[stage.requiredDie];

              return (
                <button
                  key={stage.stage}
                  type="button"
                  disabled={!isActionable}
                  onClick={() => action && onExecuteAction(action)}
                  className={`text-right rounded-xl border-2 p-3 flex flex-col justify-between gap-2 transition-all ${
                    built
                      ? 'bg-[#E9F5EE] border-[#59A97E]'
                      : isActionable
                        ? 'bg-[#FFF8DF] border-[#D4951F] ring-2 ring-[#D4951F]/35 hover:bg-[#FFEFBD] cursor-pointer shadow-xs'
                        : 'bg-white border-[#DDD6C6] opacity-90 cursor-default'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-bold text-[#54616E] shrink-0">
                        مرحله {toFa(stage.stage)}
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-[#CBC6BA] text-xs"
                      >
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#2C3A47] truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                          style={{ backgroundColor: dieMeta.dot }}
                          aria-hidden="true"
                        />
                        تاس {dieMeta.label}
                      </span>
                    </div>
                    {built ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#157A56] shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        ساخته شد
                      </span>
                    ) : (
                      <span className="w-7 h-7 rounded-full bg-[#18222D] text-[#F5CB74] text-xs font-extrabold flex items-center justify-center tabular-nums shrink-0">
                        +{toFa(stage.vp)}
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="text-sm font-bold text-[#18222D]">
                      {stage.title}
                    </div>
                    <div className="text-[11px] text-[#54616E] mt-0.5">
                      {stage.rewardText}
                    </div>
                  </div>

                  <div className="pt-1.5 border-t border-[#ECE6D8] flex items-center justify-between text-[11px] gap-1">
                    <span
                      className={
                        built
                          ? 'text-[#157A56]'
                          : reqMet
                            ? 'text-[#157A56] font-semibold'
                            : 'text-[#64748B]'
                      }
                    >
                      نیاز: {formatResourceReq(stage.req)}
                    </span>
                    {isActionable && (
                      <span className="font-extrabold text-[#B7791F] shrink-0">
                        {action && action.tradeCost > 0
                          ? `تجارت +${toFa(action.tradeCost)}س`
                          : 'بسازید'}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* =====================================================================
          BOARD 1 — تخته روز: محوطه تولید شهرک چاپ (Day Illustrated Campus)
          ===================================================================== */}
      <div className="p-4 sm:p-5 bg-[#E7DEC8] border-b-2 border-[#CBBFA3] space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sun className="w-4 h-4 text-[#B7791F]" />
            <h3 className="text-sm font-extrabold text-[#2B2317]">
              تخته روز · محوطه تولید (طراحی و رنگ · سالن چاپ · برش و ارسال)
            </h3>
          </div>
          <span className="text-xs text-[#5B503F]">
            با کامل کردن هر ساختمان، یک پاداش طلایی باز می‌شود
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* 1. GREEN PAVILION — استودیو طراحی و رنگ */}
          <div className="rounded-2xl overflow-hidden border-2 border-[#236B4E] bg-[#163628] shadow-sm flex flex-col">
            <div className="relative h-44 w-full shrink-0">
              <Image
                src={CAMPUS_WING_ARTWORK.green}
                alt="ساختمان سبز استودیو طراحی و رنگ"
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="object-cover object-center"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#0E291D]/80 via-transparent to-[#163628]" />
              <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 text-white">
                <div className="inline-flex items-center gap-1.5 font-extrabold text-sm drop-shadow-xs">
                  <Palette className="w-4 h-4 text-[#7EE8B8]" />
                  <span>استودیو طراحی و رنگ</span>
                </div>
                <span className="text-[11px] font-bold text-[#C7F9E2] tabular-nums drop-shadow-xs">
                  ست رنگ: {toFa(score.lithoSetCount)} (+{toFa(score.lithoSetCount * 7)})
                </span>
              </div>
            </div>

            <div className="relative -mt-6 mx-2.5 mb-2.5 rounded-xl bg-[#FAF8F2]/96 border border-[#96C7B1] p-2.5 flex-1 flex flex-col justify-between gap-2">
              <div className="grid grid-cols-5 gap-1.5">
                {LITHO_TRACK.map((slot, idx) => {
                  const symbol = sheet.lithoSymbols[idx];
                  const filled = Boolean(symbol);
                  const action = findAction(`track:litho:${idx}`);
                  const isActionable = Boolean(action);
                  const reqMet = hasRequiredResources(sheet, slot.req);

                  return (
                    <button
                      key={slot.index}
                      type="button"
                      disabled={!isActionable}
                      onClick={() => action && onExecuteAction(action)}
                      title={`${slot.title} (${slot.rewardText}) — نیاز: ${formatResourceReq(slot.req)}`}
                      className={`rounded-lg border-2 p-1.5 text-center flex flex-col justify-between min-h-[84px] transition-all ${
                        filled
                          ? 'bg-[#157A56] border-[#0E563C] text-white shadow-inner'
                          : isActionable
                            ? 'bg-[#DDF7EB] border-[#157A56] ring-2 ring-[#157A56]/35 text-[#0D4A34] cursor-pointer hover:bg-[#C6F0DD] -translate-y-0.5'
                            : 'bg-white border-[#D4E2DB] text-[#3F4B57] cursor-default'
                      }`}
                    >
                      <span className="text-[11px] font-extrabold leading-tight">
                        {filled
                          ? LITHO_META[symbol].short
                          : slot.unlocksDie
                            ? 'تاس سفید'
                            : `+${toFa(slot.vp)}`}
                      </span>
                      <span className="text-[10px] font-semibold leading-tight line-clamp-2">
                        {slot.title}
                      </span>
                      <span
                        className={`text-[9px] truncate ${
                          filled
                            ? 'text-white/85'
                            : action && action.tradeCost > 0
                              ? 'text-[#B37212] font-bold'
                              : reqMet
                                ? 'text-[#157A56] font-bold'
                                : 'text-[#73808C]'
                        }`}
                      >
                        {action && action.tradeCost > 0
                          ? `+${toFa(action.tradeCost)}س`
                          : formatResourceReq(slot.req)}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#3F574B] px-0.5 tabular-nums">
                <span>۳ نماد متفاوت (دقت + طیف + تراز) = +۷ امتیاز</span>
                <strong className="text-[#157A56]">
                  {toFa(sheet.lithoSymbols.length)}/۵
                </strong>
              </div>
            </div>
          </div>

          {/* 2. BLUE PAVILION — سالن چاپ افست */}
          <div className="rounded-2xl overflow-hidden border-2 border-[#0D628B] bg-[#0D2E42] shadow-sm flex flex-col">
            <div className="relative h-44 w-full shrink-0">
              <Image
                src={CAMPUS_WING_ARTWORK.blue}
                alt="ساختمان آبی سالن ماشین‌های چاپ افست"
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="object-cover object-center"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#0A2436]/80 via-transparent to-[#0D2E42]" />
              <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 text-white">
                <div className="inline-flex items-center gap-1.5 font-extrabold text-sm drop-shadow-xs">
                  <Printer className="w-4 h-4 text-[#7AD5FA]" />
                  <span>سالن چاپ افست</span>
                </div>
                <span className="text-[11px] font-bold text-[#CBEFFD] tabular-nums drop-shadow-xs">
                  امتیاز: {toFa(score.offsetVp)}
                </span>
              </div>
            </div>

            <div className="relative -mt-6 mx-2.5 mb-2.5 rounded-xl bg-[#FAF8F2]/96 border border-[#96C7DE] p-2.5 flex-1 flex flex-col justify-between gap-2">
              <div className="grid grid-cols-5 gap-1.5">
                {OFFSET_TRACK.map((slot, idx) => {
                  const filled = sheet.offsetCount > idx;
                  const action = findAction(`track:offset:${idx}`);
                  const isActionable = Boolean(action);
                  const reqMet = hasRequiredResources(sheet, slot.req);

                  return (
                    <button
                      key={slot.index}
                      type="button"
                      disabled={!isActionable}
                      onClick={() => action && onExecuteAction(action)}
                      title={`${slot.title} — نیاز: ${formatResourceReq(slot.req)}`}
                      className={`rounded-lg border-2 p-1.5 text-center flex flex-col justify-between min-h-[84px] transition-all ${
                        filled
                          ? 'bg-[#0077A8] border-[#00557A] text-white shadow-inner'
                          : isActionable
                            ? 'bg-[#DDF2FA] border-[#0077A8] ring-2 ring-[#0077A8]/35 text-[#0B3B52] cursor-pointer hover:bg-[#C6E8F6] -translate-y-0.5'
                            : 'bg-white border-[#D2E0E8] text-[#3F4B57] cursor-default'
                      }`}
                    >
                      <span className="w-6 h-6 mx-auto rounded-full flex items-center justify-center text-xs font-extrabold tabular-nums bg-[#18222D]/8">
                        {filled ? (
                          <Check className="w-4 h-4 text-white" />
                        ) : (
                          `+${toFa(slot.vp)}`
                        )}
                      </span>
                      <span className="text-[10px] font-semibold leading-tight line-clamp-2">
                        {slot.title}
                      </span>
                      <span
                        className={`text-[9px] truncate ${
                          filled
                            ? 'text-white/85'
                            : action && action.tradeCost > 0
                              ? 'text-[#B37212] font-bold'
                              : reqMet
                                ? 'text-[#157A56] font-bold'
                                : 'text-[#73808C]'
                        }`}
                      >
                        {action && action.tradeCost > 0
                          ? `+${toFa(action.tradeCost)}س`
                          : formatResourceReq(slot.req)}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#355162] px-0.5 tabular-nums">
                <span>امتیاز مستقیم بالا از چاپ محصولات</span>
                <strong className="text-[#0077A8]">
                  {toFa(sheet.offsetCount)}/۵
                </strong>
              </div>
            </div>
          </div>

          {/* 3. RED PAVILION — سالن برش و ارسال (رقابت راست و چپ) */}
          <div className="rounded-2xl overflow-hidden border-2 border-[#9B1C40] bg-[#3E1120] shadow-sm flex flex-col">
            <div className="relative h-44 w-full shrink-0">
              <Image
                src={CAMPUS_WING_ARTWORK.red}
                alt="ساختمان قرمز سالن برش و ارسال"
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="object-cover object-center"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#330D19]/80 via-transparent to-[#3E1120]" />
              <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 text-white">
                <div className="inline-flex items-center gap-1.5 font-extrabold text-sm drop-shadow-xs">
                  <Scissors className="w-4 h-4 text-[#FCA6BE]" />
                  <span>سالن برش و ارسال</span>
                </div>
                <span className="text-[11px] font-bold text-[#FDD8E3] tabular-nums drop-shadow-xs">
                  رقابت:{' '}
                  {score.neighborCompetitionVp >= 0
                    ? `+${toFa(score.neighborCompetitionVp)}`
                    : toFa(score.neighborCompetitionVp)}
                </span>
              </div>
            </div>

            <div className="relative -mt-6 mx-2.5 mb-2.5 rounded-xl bg-[#FAF8F2]/96 border border-[#E3B0BF] p-2.5 flex-1 flex flex-col justify-between gap-2">
              <div className="grid grid-cols-5 gap-1.5">
                {BINDERY_TRACK.map((slot, idx) => {
                  const filled = sheet.binderyCount > idx;
                  const pair = findBinderyActionsForSlot(idx);
                  const isActionable = Boolean(pair.right || pair.left);
                  const reqMet = hasRequiredResources(sheet, slot.req);

                  if (isActionable && pair.right && pair.left) {
                    return (
                      <div
                        key={slot.index}
                        className="rounded-lg border-2 border-[#BD224E] bg-[#FCE7EE] p-1 flex flex-col justify-between gap-1 min-h-[84px]"
                      >
                        <span className="text-[9px] font-bold text-[#6E122C] text-center truncate">
                          {slot.title}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            pair.right && onExecuteAction(pair.right)
                          }
                          className="w-full py-1 rounded bg-[#BD224E] hover:bg-[#9B1B40] text-white text-[10px] font-bold cursor-pointer transition-colors"
                        >
                          راست
                        </button>
                        <button
                          type="button"
                          onClick={() => pair.left && onExecuteAction(pair.left)}
                          className="w-full py-1 rounded bg-[#18222D] hover:bg-[#2F4052] text-white text-[10px] font-bold cursor-pointer transition-colors"
                        >
                          چپ
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={slot.index}
                      title={`${slot.title} (${slot.rewardText}) — نیاز: ${formatResourceReq(slot.req)}`}
                      className={`rounded-lg border-2 p-1.5 text-center flex flex-col justify-between min-h-[84px] ${
                        filled
                          ? 'bg-[#BD224E] border-[#8E1638] text-white shadow-inner'
                          : 'bg-white border-[#E9D5DC] text-[#3F4B57]'
                      }`}
                    >
                      <span className="text-[11px] font-extrabold leading-tight">
                        {filled ? (
                          <Check className="w-4 h-4 mx-auto" />
                        ) : (
                          `+${toFa(slot.speedBonus ?? 1)}`
                        )}
                      </span>
                      <span className="text-[10px] font-semibold leading-tight line-clamp-2">
                        {slot.title}
                      </span>
                      <span
                        className={`text-[9px] truncate ${
                          filled
                            ? 'text-white/85'
                            : reqMet
                              ? 'text-[#157A56] font-bold'
                              : 'text-[#73808C]'
                        }`}
                      >
                        {formatResourceReq(slot.req)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#612C3C] px-0.5 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <ArrowRight className="w-3 h-3 text-[#BD224E]" />
                  راست: <strong>{toFa(sheet.rightSpeed)}</strong> به{' '}
                  {toFa(rightNeighbor.leftSpeed)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <ArrowLeft className="w-3 h-3 text-[#BD224E]" />
                  چپ: <strong>{toFa(sheet.leftSpeed)}</strong> به{' '}
                  {toFa(leftNeighbor.rightSpeed)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          BOARD 2 — تخته شب: بازارچه و تالار افتخارات (Night Illustrated Campus)
          ===================================================================== */}
      <div className="p-4 sm:p-5 bg-[#182334] space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#F4EFE3]">
            <Moon className="w-4 h-4 text-[#F5CB74]" />
            <h3 className="text-sm font-extrabold">
              تخته شب · بازار و افتخارات (بازارچه فروش · تالار استادکاران ·
              نمایشگاه صنفی)
            </h3>
          </div>
          <span className="text-xs text-[#9BB0C6]">
            سکه، تخفیف سینی و جوایز بزرگ پایان بازی
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* 4. YELLOW PAVILION — بازارچه و فروش */}
          <div className="rounded-2xl overflow-hidden border-2 border-[#B98223] bg-[#2D210E] shadow-sm flex flex-col">
            <div className="relative h-44 w-full shrink-0">
              <Image
                src={CAMPUS_WING_ARTWORK.yellow}
                alt="ساختمان زرد بازارچه و دفتر فروش شبانه"
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="object-cover object-center"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#1D1508]/80 via-transparent to-[#2D210E]" />
              <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 text-white">
                <div className="inline-flex items-center gap-1.5 font-extrabold text-sm drop-shadow-xs">
                  <Store className="w-4 h-4 text-[#F8D07A]" />
                  <span>بازارچه و فروش</span>
                </div>
                <span className="text-[11px] font-bold text-[#FCE6B5] tabular-nums drop-shadow-xs">
                  تخفیف سینی: {toFa(sheet.trayDiscount)}
                </span>
              </div>
            </div>

            <div className="relative -mt-6 mx-2.5 mb-2.5 rounded-xl bg-[#FAF8F2]/96 border border-[#DFC083] p-2.5 flex-1 flex flex-col justify-between gap-2">
              <div className="grid grid-cols-5 gap-1.5">
                {SALES_TRACK.map((slot, idx) => {
                  const filled = sheet.salesCount > idx;
                  const action = findAction(`track:sales:${idx}`);
                  const isActionable = Boolean(action);
                  const reqMet = hasRequiredResources(sheet, slot.req);

                  return (
                    <button
                      key={slot.index}
                      type="button"
                      disabled={!isActionable}
                      onClick={() => action && onExecuteAction(action)}
                      title={`${slot.title} (${slot.rewardText}) — نیاز: ${formatResourceReq(slot.req)}`}
                      className={`rounded-lg border-2 p-1.5 text-center flex flex-col justify-between min-h-[84px] transition-all ${
                        filled
                          ? 'bg-[#C6831B] border-[#935F0E] text-white shadow-inner'
                          : isActionable
                            ? 'bg-[#FDF1D6] border-[#C6831B] ring-2 ring-[#C6831B]/35 text-[#5D3A07] cursor-pointer hover:bg-[#FBE2B0] -translate-y-0.5'
                            : 'bg-white border-[#E8DEC7] text-[#3F4B57] cursor-default'
                      }`}
                    >
                      <span className="text-[10px] font-extrabold leading-tight">
                        {filled ? (
                          <Check className="w-4 h-4 mx-auto" />
                        ) : slot.discount ? (
                          'تخفیف ۱'
                        ) : slot.unlocksDie ? (
                          'تاس مشکی'
                        ) : (
                          `+${toFa(slot.coins ?? 0)} سکه`
                        )}
                      </span>
                      <span className="text-[10px] font-semibold leading-tight line-clamp-2">
                        {slot.title}
                      </span>
                      <span
                        className={`text-[9px] truncate ${
                          filled
                            ? 'text-white/85'
                            : action && action.tradeCost > 0
                              ? 'text-[#B37212] font-bold'
                              : reqMet
                                ? 'text-[#157A56] font-bold'
                                : 'text-[#73808C]'
                        }`}
                      >
                        {action && action.tradeCost > 0
                          ? `+${toFa(action.tradeCost)}س`
                          : formatResourceReq(slot.req)}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#644819] px-0.5 tabular-nums">
                <span>درآمد نقدی، تخفیف سینی و بازکردن تاس مشکی</span>
                <strong className="text-[#B37212]">
                  {toFa(sheet.salesCount)}/۵
                </strong>
              </div>
            </div>
          </div>

          {/* 5. WHITE / IVORY PAVILION — تالار استادکاران چاپ */}
          <div className="rounded-2xl overflow-hidden border-2 border-[#C8A65C] bg-[#222B3B] shadow-sm flex flex-col">
            <div className="relative h-44 w-full shrink-0">
              <Image
                src={CAMPUS_WING_ARTWORK.white}
                alt="ساختمان سفید و طلایی تالار استادکاران چاپ"
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="object-cover object-center"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#131A26]/80 via-transparent to-[#222B3B]" />
              <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 text-white">
                <div className="inline-flex items-center gap-1.5 font-extrabold text-sm drop-shadow-xs">
                  <Crown className="w-4 h-4 text-[#F5CB74]" />
                  <span>تالار استادکاران (سفید)</span>
                </div>
                <span className="text-[11px] font-bold text-[#F5E7C4] tabular-nums drop-shadow-xs">
                  امتیاز: +{toFa(score.mastersVp)}
                </span>
              </div>
            </div>

            <div className="relative -mt-6 mx-2.5 mb-2.5 rounded-xl bg-[#FAF8F2]/96 border border-[#D9C79B] p-2.5 flex-1 flex flex-col justify-between gap-2">
              <div className="grid grid-cols-3 gap-1.5">
                {MASTER_SLOTS.map((slot) => {
                  const filled = sheet.masterSlots[slot.index];
                  const action = findAction(`track:master:${slot.index}`);
                  const isActionable = Boolean(action);
                  const reqMet = hasRequiredResources(sheet, slot.req);

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!isActionable}
                      onClick={() => action && onExecuteAction(action)}
                      className={`text-right rounded-lg border-2 p-2 transition-all flex flex-col justify-between gap-1.5 min-h-[84px] ${
                        filled
                          ? 'bg-[#213042] border-[#131D29] text-white shadow-inner'
                          : isActionable
                            ? 'bg-[#FFF5D8] border-[#C6831B] ring-2 ring-[#C6831B]/35 text-[#18222D] cursor-pointer hover:bg-[#FDEAB5] -translate-y-0.5'
                            : 'bg-white border-[#E2D9C2] text-[#3F4B57] cursor-default'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-extrabold leading-tight">
                          {slot.title}
                        </span>
                        {filled && (
                          <Check className="w-3.5 h-3.5 shrink-0 text-[#F5CB74]" />
                        )}
                      </div>
                      <p
                        className={`text-[10px] leading-snug ${
                          filled ? 'text-white/85' : 'text-[#54616E]'
                        }`}
                      >
                        {slot.rewardText}
                      </p>
                      <div
                        className={`text-[9px] pt-1 border-t ${
                          filled
                            ? 'border-white/15 text-[#F5CB74]'
                            : action && action.tradeCost > 0
                              ? 'border-[#EFE9DA] text-[#B37212] font-bold'
                              : reqMet
                                ? 'border-[#EFE9DA] text-[#157A56] font-bold'
                                : 'border-[#EFE9DA] text-[#73808C]'
                        }`}
                      >
                        {action && action.tradeCost > 0
                          ? `+${toFa(action.tradeCost)}س`
                          : formatResourceReq(slot.req)}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#524632] px-0.5 tabular-nums">
                <span>با تاس سفید استادان ارشد را جذب کنید</span>
                <strong className="text-[#8F5B14]">
                  {toFa(sheet.masterSlots.filter(Boolean).length)}/۳
                </strong>
              </div>
            </div>
          </div>

          {/* 6. PURPLE PAVILION — نمایشگاه و انجمن صنفی */}
          <div className="rounded-2xl overflow-hidden border-2 border-[#7A4BB5] bg-[#241638] shadow-sm flex flex-col">
            <div className="relative h-44 w-full shrink-0">
              <Image
                src={CAMPUS_WING_ARTWORK.purple}
                alt="ساختمان بنفش نمایشگاه و انجمن صنفی چاپ"
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="object-cover object-center"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#190D2B]/80 via-transparent to-[#241638]" />
              <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 text-white">
                <div className="inline-flex items-center gap-1.5 font-extrabold text-sm drop-shadow-xs">
                  <Award className="w-4 h-4 text-[#D9B8FF]" />
                  <span>نمایشگاه صنفی (بنفش)</span>
                </div>
                <span className="text-[11px] font-bold text-[#EBDDFC] tabular-nums drop-shadow-xs">
                  امتیاز: +{toFa(score.guildVp)}
                </span>
              </div>
            </div>

            <div className="relative -mt-6 mx-2.5 mb-2.5 rounded-xl bg-[#FAF8F2]/96 border border-[#C6B1E0] p-2.5 flex-1 flex flex-col justify-between gap-2">
              <div className="grid grid-cols-3 gap-1.5">
                {GUILD_SLOTS.map((slot) => {
                  const filled = sheet.guildSlots[slot.index];
                  const action = findAction(`track:guild:${slot.index}`);
                  const isActionable = Boolean(action);
                  const reqMet = hasRequiredResources(sheet, slot.req);
                  const leading = score.guildCompetitiveHits[slot.index];

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!isActionable}
                      onClick={() => action && onExecuteAction(action)}
                      className={`text-right rounded-lg border-2 p-2 transition-all flex flex-col justify-between gap-1.5 min-h-[84px] ${
                        filled
                          ? 'bg-[#673C99] border-[#492770] text-white shadow-inner'
                          : isActionable
                            ? 'bg-[#EFE5FC] border-[#673C99] ring-2 ring-[#673C99]/35 text-[#361D57] cursor-pointer hover:bg-[#E1CFF9] -translate-y-0.5'
                            : 'bg-white border-[#DFD5EB] text-[#3F4B57] cursor-default'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-extrabold leading-tight">
                          {slot.title}
                        </span>
                        {filled && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </div>
                      <span
                        className={`text-[10px] font-bold ${
                          filled
                            ? 'text-[#F5CB74]'
                            : leading
                              ? 'text-[#157A56]'
                              : 'text-[#64748B]'
                        }`}
                      >
                        {leading ? 'پیشتاز (+۹ امت)' : 'پایه (+۳ امت)'}
                      </span>
                      <div
                        className={`text-[9px] pt-1 border-t ${
                          filled
                            ? 'border-white/15 text-white/85'
                            : action && action.tradeCost > 0
                              ? 'border-[#ECE6F5] text-[#B37212] font-bold'
                              : reqMet
                                ? 'border-[#ECE6F5] text-[#157A56] font-bold'
                                : 'border-[#ECE6F5] text-[#73808C]'
                        }`}
                      >
                        {filled
                          ? 'ثبت شد'
                          : action && action.tradeCost > 0
                            ? `+${toFa(action.tradeCost)}س`
                            : formatResourceReq(slot.req)}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#4C346B] px-0.5 tabular-nums">
                <span>رقابت با هر دو همسایه برای +۶ امتیاز اضافه</span>
                <strong className="text-[#673C99]">
                  {toFa(sheet.guildSlots.filter(Boolean).length)}/۳
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          ICONIC BOTTOM GOLD-LAUREL BONUS BAR (Inspired by 7 Wonders Dice Footer)
          ===================================================================== */}
      <div className="px-4 sm:px-5 py-4 bg-[#111B26] border-t-2 border-[#D4A44A] text-[#FAF8F2]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#F5CB74]" />
            <span className="text-xs sm:text-sm font-extrabold text-[#F5CB74]">
              نوار پاداش‌های زنجیره‌ای تکمیل ساختمان
            </span>
          </div>
          <span className="text-[11px] text-[#9EB2C6] tabular-nums">
            هر ساختمان کامل‌شده = +۳ امتیاز + انتخاب ۱ پاداش طلایی (استفاده‌شده:{' '}
            {toFa(sheet.usedBonuses.length)} از ۴)
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {BONUS_OPTIONS.map((opt) => {
            const used = sheet.usedBonuses.includes(opt.id);
            const selectable = pendingBonusCount > 0 && !used && !activeSubBonus;

            return (
              <button
                key={opt.id}
                type="button"
                disabled={!selectable}
                onClick={() => selectable && onSelectBonusOption(opt.id)}
                className={`rounded-xl border px-3 py-2.5 text-right flex items-center gap-2.5 transition-all ${
                  used
                    ? 'bg-[#192A22] border-[#3E8E68] text-[#B8F2D4] cursor-default'
                    : selectable
                      ? 'bg-[#2A2210] border-[#F5CB74] ring-2 ring-[#F5CB74]/35 hover:bg-[#3A2F15] text-white cursor-pointer'
                      : 'bg-[#182432] border-[#304256] text-[#CBD5E1] cursor-default'
                }`}
              >
                <span
                  className={`w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    used
                      ? 'bg-[#157A56] border-[#6AE0AA] text-white'
                      : selectable
                        ? 'bg-[#D4A44A] border-[#F8DC95] text-[#141E28]'
                        : 'bg-[#111B26] border-[#6B5B35] text-[#D4A44A]'
                  }`}
                >
                  {used ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Zap className="w-4 h-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">
                    {opt.shortTitle}
                  </div>
                  <div className="text-[10px] opacity-80 truncate">
                    {used
                      ? 'دریافت شد'
                      : selectable
                        ? 'کلیک برای انتخاب'
                        : 'با تکمیل ۱ بخش باز می‌شود'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Direct Coin Action shortcut when a coin-producing die face is selected */}
        {coinActions.length > 0 && pendingBonusCount === 0 && (
          <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-white/10">
            {coinActions.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => onExecuteAction(act)}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-[#D4A44A] hover:bg-[#E2B55E] text-[#141E28] text-xs font-bold transition-colors cursor-pointer"
              >
                <Coins className="w-4 h-4" />
                {act.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
