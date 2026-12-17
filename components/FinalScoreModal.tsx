'use client';

import { Award, RotateCcw, Trophy } from 'lucide-react';
import { motion } from 'motion/react';
import { GameMode, PlayerSheet, ScoreBreakdown } from '@/lib/game-data';
import { getWonderById } from '@/lib/game-engine';
import { toFa } from '@/lib/utils';

interface FinalScoreModalProps {
  players: Array<{
    sheet: PlayerSheet;
    breakdown: ScoreBreakdown;
  }>;
  rounds: number;
  mode: GameMode;
  onPlayAgain: () => void;
  onBackHome: () => void;
}

export function FinalScoreModal({
  players,
  rounds,
  mode,
  onPlayAgain,
  onBackHome,
}: FinalScoreModalProps) {
  const sorted = [...players].sort(
    (a, b) => b.breakdown.total - a.breakdown.total
  );
  const winner = sorted[0];
  const humanWon = winner.sheet.isHuman;

  const rows: Array<{
    label: string;
    getValue: (b: ScoreBreakdown) => number;
  }> = [
    { label: 'ساخت شاهکار چاپی', getValue: (b) => b.wonderVp },
    { label: 'سالن چاپ افست (آبی)', getValue: (b) => b.offsetVp },
    { label: 'بازارچه و فروش (زرد)', getValue: (b) => b.salesVp },
    { label: 'استودیو طراحی و رنگ (سبز)', getValue: (b) => b.lithoVp },
    { label: 'سالن برش و ارسال (قرمز)', getValue: (b) => b.binderyTrackVp },
    { label: 'رقابت سرعت ارسال (راست و چپ)', getValue: (b) => b.neighborCompetitionVp },
    { label: 'تالار استادکاران (سفید)', getValue: (b) => b.mastersVp },
    { label: 'نمایشگاه و انجمن صنفی (بنفش)', getValue: (b) => b.guildVp },
    { label: 'پاداش تکمیل ساختمان‌ها و کمبوها', getValue: (b) => b.completionBonusVp + b.bonusExtraVp },
    { label: 'نقدینگی باقیمانده (هر ۳ سکه +۱)', getValue: (b) => b.coinsVp },
  ];

  const headline =
    mode === 'solo'
      ? humanWon
        ? 'تبریک! چاپخانه شما برنده شد'
        : `${winner.sheet.name} برنده این دوره شد`
      : `تبریک به ${winner.sheet.name} — قهرمان جشنواره چاپ!`;

  return (
    <div className="fixed inset-0 z-50 bg-[#111922]/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="bg-[#F4F2EC] border border-[#D4CFC3] rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 shadow-xl space-y-6"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCD8CE] pb-5">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-[#18222D] text-[#F2C166] flex items-center justify-center shrink-0">
              {humanWon ? (
                <Trophy className="w-6 h-6" />
              ) : (
                <Award className="w-6 h-6" />
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-[#54616E]">
                کارنامه نهایی جشنواره چاپ افست · پایان پس از {toFa(rounds)} دور
              </p>
              <h2 className="text-2xl font-bold text-[#18222D]">{headline}</h2>
            </div>
          </div>

          <div className="text-left tabular-nums">
            <div className="text-xs text-[#54616E]">بالاترین امتیاز</div>
            <div className="text-3xl font-extrabold text-[#0077A8]">
              {toFa(winner.breakdown.total)} امتیاز
            </div>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="bg-white rounded-xl border border-[#DCD8CE] overflow-x-auto">
          <table className="w-full text-sm text-right border-collapse">
            <thead>
              <tr className="border-b border-[#E5E1D8] bg-[#FAF9F5]">
                <th className="py-3 px-4 font-bold text-[#4A5563]">
                  بخش امتیازدهی
                </th>
                {sorted.map(({ sheet }, idx) => (
                  <th
                    key={sheet.id}
                    className={`py-3 px-4 font-bold text-center ${
                      sheet.isHuman ? 'text-[#0077A8]' : 'text-[#18222D]'
                    }`}
                  >
                    <div>
                      {idx === 0 ? 'مقام اول · ' : ''}
                      {sheet.name}
                    </div>
                    <div className="text-[11px] font-normal text-[#64748B] mt-0.5">
                      {getWonderById(sheet.wonderId).name}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4] tabular-nums">
              {rows.map((row) => (
                <tr key={row.label} className="hover:bg-[#FAF9F5]/60">
                  <td className="py-2.5 px-4 text-[#3F4B57] font-medium">
                    {row.label}
                  </td>
                  {sorted.map(({ sheet, breakdown }) => {
                    const val = row.getValue(breakdown);
                    return (
                      <td
                        key={sheet.id}
                        className={`py-2.5 px-4 text-center font-semibold ${
                          val < 0
                            ? 'text-[#BD224E]'
                            : val > 0
                              ? 'text-[#18222D]'
                              : 'text-[#94A3B8]'
                        }`}
                      >
                        {val > 0 ? `+${toFa(val)}` : toFa(val)}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr className="bg-[#FAF9F5] font-extrabold text-base border-t-2 border-[#DCD8CE]">
                <td className="py-3.5 px-4 text-[#18222D]">مجموع نهایی</td>
                {sorted.map(({ sheet, breakdown }) => (
                  <td
                    key={sheet.id}
                    className={`py-3.5 px-4 text-center ${
                      sheet.id === winner.sheet.id
                        ? 'text-[#0077A8]'
                        : 'text-[#18222D]'
                    }`}
                  >
                    {toFa(breakdown.total)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onBackHome}
            className="px-5 py-2.5 min-h-[42px] rounded-lg border border-[#CFCAC0] bg-white hover:bg-[#FAF9F5] text-[#18222D] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            تغییر حالت یا شاهکار
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[42px] rounded-lg bg-[#18222D] hover:bg-[#0077A8] text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            شروع بازی جدید
          </button>
        </div>
      </motion.div>
    </div>
  );
}
