'use client';

import {
  Award,
  Check,
  Coins,
  Crown,
  Gauge,
  Layers,
  Palette,
  Printer,
  Scissors,
  Store,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  GUILD_SLOTS,
  LITHO_META,
  MASTER_SLOTS,
  PlayerSheet,
  RESOURCE_META,
  ResourceType,
  ScoreBreakdown,
} from '@/lib/game-data';
import { countCompletedSections, getWonderById } from '@/lib/game-engine';
import { toFa } from '@/lib/utils';
import { WonderVisual } from './WonderVisual';

interface RivalInspectorModalProps {
  sheet: PlayerSheet;
  score: ScoreBreakdown;
  onClose: () => void;
}

const RES_ORDER: ResourceType[] = ['paper', 'ink', 'plate', 'coating'];

export function RivalInspectorModal({
  sheet,
  score,
  onClose,
}: RivalInspectorModalProps) {
  const wonder = getWonderById(sheet.wonderId);
  const completedSections = countCompletedSections(sheet);

  return (
    <div className="fixed inset-0 z-50 bg-[#111922]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.18 }}
        className="bg-[#F4F2EC] border border-[#D4CFC3] rounded-2xl max-w-3xl w-full max-h-[88vh] overflow-y-auto p-6 shadow-xl space-y-5"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#DCD8CE] pb-4">
          <div className="flex items-center gap-3.5">
            <WonderVisual
              wonder={wonder}
              compact
              className="w-14 h-14 rounded-xl border border-[#D8D4CA] shrink-0"
            />
            <div>
              <p className="text-xs text-[#54616E]">
                بازرسی برگه چاپخانه رقیب · {wonder.name}
              </p>
              <h2 className="text-xl font-bold text-[#18222D]">{sheet.name}</h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="p-2 rounded-lg text-[#54616E] hover:text-[#18222D] hover:bg-[#EAE7DF] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Key Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
          <div className="bg-white border border-[#DCD8CE] rounded-xl p-3.5">
            <div className="text-xs text-[#54616E] flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-[#0077A8]" />
              امتیاز تخمینی
            </div>
            <div className="text-xl font-extrabold text-[#0077A8] mt-1">
              {toFa(score.total)}
            </div>
          </div>
          <div className="bg-white border border-[#DCD8CE] rounded-xl p-3.5">
            <div className="text-xs text-[#54616E] flex items-center gap-1">
              <Coins className="w-3.5 h-3.5 text-[#B7791F]" />
              سکه / تخفیف
            </div>
            <div className="text-xl font-extrabold text-[#18222D] mt-1">
              {toFa(sheet.coins)} / {toFa(sheet.trayDiscount)}
            </div>
          </div>
          <div className="bg-white border border-[#DCD8CE] rounded-xl p-3.5">
            <div className="text-xs text-[#54616E] flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5 text-[#BD224E]" />
              سرعت (راست/چپ)
            </div>
            <div className="text-xl font-extrabold text-[#18222D] mt-1">
              {toFa(sheet.rightSpeed)} / {toFa(sheet.leftSpeed)}
            </div>
          </div>
          <div className="bg-white border border-[#DCD8CE] rounded-xl p-3.5">
            <div className="text-xs text-[#54616E] flex items-center gap-1">
              <Check className="w-3.5 h-3.5 text-[#157A56]" />
              بخش‌های کامل
            </div>
            <div className="text-xl font-extrabold text-[#157A56] mt-1">
              {toFa(completedSections)} از ۳
            </div>
          </div>
        </div>

        {/* Raw Materials */}
        <div className="bg-white border border-[#DCD8CE] rounded-xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#18222D]">
            <Layers className="w-4 h-4 text-[#475569]" />
            مواد اولیه انبار (قابل تأمین اضطراری با ۱ سکه)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
            {RES_ORDER.map((res) => (
              <div
                key={res}
                className="rounded-lg border border-[#E6E2D8] bg-[#FAF9F5] px-3 py-2 flex items-center justify-between"
              >
                <span className="font-semibold text-[#18222D]">
                  {RESOURCE_META[res].name}
                </span>
                <strong className="text-[#0077A8]">
                  {toFa(sheet.resources[res])}/۲
                </strong>
              </div>
            ))}
          </div>
        </div>

        {/* Department Progress Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm tabular-nums">
          <div className="bg-white border border-[#DCD8CE] rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#0F3F56] inline-flex items-center gap-1.5">
                <Printer className="w-4 h-4 text-[#0077A8]" />
                سالن چاپ افست
              </span>
              <span className="text-xs font-bold text-[#0077A8]">
                {toFa(sheet.offsetCount)} از ۵ ({toFa(score.offsetVp)} امتیاز)
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#613E08] inline-flex items-center gap-1.5">
                <Store className="w-4 h-4 text-[#B37212]" />
                بازارچه و فروش
              </span>
              <span className="text-xs font-bold text-[#B37212]">
                {toFa(sheet.salesCount)} از ۵ ({toFa(score.salesVp)} امتیاز)
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#0F4C36] inline-flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-[#157A56]" />
                استودیو طراحی و رنگ
              </span>
              <span className="text-xs font-bold text-[#157A56]">
                {toFa(sheet.lithoSymbols.length)} از ۵ (
                {sheet.lithoSymbols.length > 0
                  ? sheet.lithoSymbols.map((s) => LITHO_META[s].short).join('، ')
                  : 'خالی'}
                )
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#6E122C] inline-flex items-center gap-1.5">
                <Scissors className="w-4 h-4 text-[#BD224E]" />
                سالن برش و ارسال
              </span>
              <span className="text-xs font-bold text-[#BD224E]">
                {toFa(sheet.binderyCount)} از ۵
              </span>
            </div>
          </div>

          <div className="bg-white border border-[#DCD8CE] rounded-xl p-4 space-y-2.5 text-xs">
            <div>
              <div className="font-bold text-[#5C3D08] flex items-center gap-1.5 mb-1">
                <Crown className="w-3.5 h-3.5 text-[#A97518]" />
                استادکاران جذب‌شده ({toFa(sheet.masterSlots.filter(Boolean).length)}/۳)
              </div>
              <div className="text-[#4A5563]">
                {MASTER_SLOTS.filter((m) => sheet.masterSlots[m.index])
                  .map((m) => m.title)
                  .join('، ') || 'هنوز استادی جذب نشده'}
              </div>
            </div>
            <div className="pt-2 border-t border-[#EFECE4]">
              <div className="font-bold text-[#3D2161] flex items-center gap-1.5 mb-1">
                <Award className="w-3.5 h-3.5 text-[#673C99]" />
                جوایز انجمن صنفی ({toFa(sheet.guildSlots.filter(Boolean).length)}/۳)
              </div>
              <div className="text-[#4A5563]">
                {GUILD_SLOTS.filter((g) => sheet.guildSlots[g.index])
                  .map((g) => g.title)
                  .join('، ') || 'هنوز جایزه‌ای ثبت نشده'}
              </div>
            </div>
            <div className="pt-2 border-t border-[#EFECE4]">
              <div className="font-bold text-[#18222D] mb-1">
                پیشرفت شاهکار چاپی ({toFa(sheet.wonderStagesBuilt)}/۴)
              </div>
              <div className="text-[#4A5563]">
                {wonder.stages
                  .slice(0, sheet.wonderStagesBuilt)
                  .map((s) => s.title)
                  .join(' ← ') || 'هنوز مرحله‌ای ساخته نشده'}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
