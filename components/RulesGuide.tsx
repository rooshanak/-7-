'use client';

import {
  Award,
  CheckCircle2,
  Coins,
  Crown,
  Dices,
  Layers,
  Printer,
  Scissors,
  Sparkles,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';

interface RulesGuideProps {
  onClose?: () => void;
  onStartGame?: () => void;
  isModal?: boolean;
}

export function RulesGuide({
  onClose,
  onStartGame,
  isModal = false,
}: RulesGuideProps) {
  const content = (
    <div className="space-y-8 text-[#18222D]">
      <div className="flex items-start justify-between gap-4 border-b border-[#DCD8CE] pb-5">
        <div>
          <p className="text-xs font-medium text-[#0077A8] mb-1">
            راهنمای ساده و همه‌فهم برای همه بازیکنان
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-balance">
            قوانین «هفت شاهکار چاپ» در ۳ دقیقه
          </h2>
          <p className="text-sm text-[#54616E] mt-1.5 max-w-2xl leading-relaxed">
            شهرک چاپ شما دو تخته تصویری دارد: تخته روز (تولید) و تخته شب (بازار
            و افتخارات). بدون نیاز به هیچ آشنایی قبلی با چاپخانه، در چند دقیقه
            کاملاً به بازی مسلط می‌شوید.
          </p>
        </div>
        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن راهنما"
            className="p-2 rounded-lg text-[#54616E] hover:text-[#18222D] hover:bg-[#EAE7DF] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* 3-Step Turn Loop */}
      <section className="space-y-4">
        <h3 className="text-lg font-bold">۱. هر دور بازی فقط ۳ قدم دارد</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-[#DCD8CE] rounded-xl p-5 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <Dices className="w-5 h-5 text-[#0077A8] shrink-0" />
              <h4 className="font-bold text-sm">قدم اول: تکان دادن سینی</h4>
            </div>
            <p className="text-sm text-[#4A5563] leading-relaxed">
              همیشه ۷ تاس داخل سینی تکان می‌خورند و در چهار بخش هزینه (۰ تا ۳
              سکه) پخش می‌شوند. همه چاپخانه‌ها از همین یک رول مشترک انتخاب
              می‌کنند.
            </p>
          </div>

          <div className="bg-white border border-[#DCD8CE] rounded-xl p-5 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <Coins className="w-5 h-5 text-[#C6831B] shrink-0" />
              <h4 className="font-bold text-sm">قدم دوم: انتخاب تاس یا پاس</h4>
            </div>
            <p className="text-sm text-[#4A5563] leading-relaxed">
              یک تاس قابل پرداخت انتخاب کنید (یا با «پاس دادن» ۳ سکه بگیرید).
              اگر ماده‌ای را کم داشتید، با ۱ سکه از همسایه (یا ۲ سکه بازار آزاد)
              تأمین می‌شود.
            </p>
          </div>

          <div className="bg-white border border-[#DCD8CE] rounded-xl p-5 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#157A56] shrink-0" />
              <h4 className="font-bold text-sm">قدم سوم: ثبت روی ساختمان‌ها</h4>
            </div>
            <p className="text-sm text-[#4A5563] leading-relaxed">
              خانه روشن‌شده روی ساختمان مربوطه یا مرحله هم‌رنگ شاهکار چاپی را
              کلیک کنید. با کامل شدن هر ساختمان یا شاهکار، یک پاداش طلایی
              زنجیره‌ای باز می‌شود!
            </p>
          </div>
        </div>
      </section>

      {/* Chain Combos & Neighbor Trade */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#FFF8E6] border border-[#E7CB8B] rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-[#6B4408]">
            <Zap className="w-5 h-5 text-[#C6831B]" />
            <h3 className="font-bold text-base">
              نوار طلایی پاداش‌های زنجیره‌ای
            </h3>
          </div>
          <p className="text-sm text-[#594119] leading-relaxed">
            با پر کردن کامل هر ساختمان یا ۴ مرحله شاهکار، علاوه بر +۳ امتیاز،
            یکی از ۴ پاداش پایین تخته را انتخاب می‌کنید: پیشروی رایگان در یک
            ساختمان دیگر، ۱ ماده رایگان، ۵ سکه نقد، یا تقویت سرعت ارسال دوطرفه!
          </p>
        </div>

        <div className="bg-[#ECE9E0] border border-[#D8D3C7] rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#283645]" />
            <h3 className="font-bold text-base">
              ۴ ماده اولیه دائمی (کاغذ، مرکب، قالب چاپ، روکش)
            </h3>
          </div>
          <p className="text-sm text-[#3F4B57] leading-relaxed">
            مواد اولیه بعد از باز شدن هرگز تمام نمی‌شوند. اگر ماده‌ای را کم
            داشتید و یکی از همسایه‌ها آن را داشت، تنها با پرداخت ۱ سکه اضافی
            سفارش را ثبت کنید. با کلیک روی اسم هر همسایه می‌توانید برگه کاملش را
            ببینید.
          </p>
        </div>
      </section>

      {/* 6 Illustrated Buildings */}
      <section className="space-y-4">
        <h3 className="text-lg font-bold">۲. آشنایی با ساختمان‌های شهرک چاپ</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="bg-white border border-[#DCD8CE] rounded-xl p-4 space-y-1.5">
            <div className="font-bold text-[#0077A8] flex items-center gap-2">
              <Printer className="w-4 h-4" />
              ساختمان آبی · سالن چاپ افست
            </div>
            <p className="text-[#4A5563] leading-relaxed">
              امتیاز مستقیم بالا از چاپ بروشور، پوشه، کاتالوگ و کتاب می‌دهد.
            </p>
          </div>

          <div className="bg-white border border-[#DCD8CE] rounded-xl p-4 space-y-1.5">
            <div className="font-bold text-[#B37212] flex items-center gap-2">
              <Coins className="w-4 h-4" />
              ساختمان زرد · بازارچه و فروش
            </div>
            <p className="text-[#4A5563] leading-relaxed">
              سکه نقد، تخفیف دائمی هزینه سینی و باز کردن تاس ویژه مشکی (چاپ ۸
              رنگ جوکر).
            </p>
          </div>

          <div className="bg-white border border-[#DCD8CE] rounded-xl p-4 space-y-1.5">
            <div className="font-bold text-[#157A56] flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              ساختمان سبز · استودیو طراحی و رنگ
            </div>
            <p className="text-[#4A5563] leading-relaxed">
              سه نماد دارد: «دقت»، «طیف» و «تراز». جمع کردن هر ۳ نماد متفاوت ۷
              امتیاز ویژه می‌دهد و تاس سفید استادکاران را باز می‌کند.
            </p>
          </div>

          <div className="bg-white border border-[#DCD8CE] rounded-xl p-4 space-y-1.5">
            <div className="font-bold text-[#BD224E] flex items-center gap-2">
              <Scissors className="w-4 h-4" />
              ساختمان قرمز · سالن برش و ارسال (راست و چپ)
            </div>
            <p className="text-[#4A5563] leading-relaxed">
              هر بار انتخاب می‌کنید سرعت ارسال را در برابر همسایه راست یا چپ بالا
              ببرید. پایان بازی هر جبهه جدا مقایسه می‌شود: برد (+۵)، مساوی (+۲)،
              باخت (-۲).
            </p>
          </div>
        </div>
      </section>

      {/* Special Dice + End Game */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-[#DCD8CE] rounded-xl p-5 space-y-2.5">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Crown className="w-5 h-5 text-[#A97518]" />
            ۳ تاس ویژه (جایگزین تاس‌های خاکستری)
          </h3>
          <p className="text-xs text-[#54616E]">
            وقتی هر چاپخانه یک تاس ویژه باز کند، جای یکی از تاس‌های خاکستری را
            می‌گیرد؛ اما فقط کسی که روی برگه خودش آن را باز کرده می‌تواند از آن
            استفاده کند:
          </p>
          <ul className="text-sm text-[#4A5563] space-y-1.5 leading-relaxed">
            <li>
              <strong className="text-[#18222D]">تاس سفید (تالار استادکاران):</strong>{' '}
              جذب استاد رنگ‌شناس، مدیر فروش ارشد یا سرپرست تولید.
            </li>
            <li>
              <strong className="text-[#18222D]">تاس مشکی (چاپ ۸ رنگ):</strong>{' '}
              جوکر پیشروی در هر ساختمان دلخواه + سکه، یا ماده آزاد + ۲ سکه.
            </li>
            <li>
              <strong className="text-[#18222D]">تاس بنفش (نمایشگاه صنفی):</strong>{' '}
              جوایز رقابتی (+۳ پایه و +۶ اضافه در صورت برتری برابر هر دو همسایه).
            </li>
          </ul>
        </div>

        <div className="bg-white border border-[#DCD8CE] rounded-xl p-5 space-y-3">
          <div className="space-y-1.5">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Award className="w-5 h-5 text-[#673C99]" />
              پایان بازی و برنده شدن
            </h3>
            <p className="text-sm text-[#4A5563] leading-relaxed">
              به‌محض اینکه هر چاپخانه‌ای{' '}
              <strong className="text-[#18222D]">۳ بخش کامل</strong> را پر کند،
              زنگ دور پایانی به صدا درمی‌آید. همه فقط ۱ دور آخر بازی می‌کنند و
              بالاترین مجموع امتیاز برنده جشنواره چاپ می‌شود.
            </p>
          </div>
          <div className="pt-2.5 border-t border-[#ECE8DE] space-y-1.5">
            <h4 className="font-bold text-sm flex items-center gap-1.5 text-[#0077A8]">
              <Users className="w-4 h-4" />
              حالت ۱، ۲ یا ۳ نفره کنار هم
            </h4>
            <p className="text-xs text-[#4A5563] leading-relaxed">
              از صفحه اصلی می‌توانید تک‌نفره مقابل دو رقیب هوشمند یا ۲ و ۳ نفره
              کنار دوستان و همکاران روی همین دستگاه بازی کنید.
            </p>
          </div>
        </div>
      </section>

      {onStartGame && (
        <div className="flex items-center justify-end gap-3 pt-2">
          {isModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[#4A5563] hover:text-[#18222D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              بازگشت
            </button>
          )}
          <button
            type="button"
            onClick={onStartGame}
            className="px-6 py-2.5 text-sm font-semibold rounded-lg bg-[#18222D] text-white hover:bg-[#243342] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            شروع بازی در شهرک چاپ
          </button>
        </div>
      )}
    </div>
  );

  if (!isModal) {
    return <div className="max-w-5xl mx-auto px-6 py-10">{content}</div>;
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#111922]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.18 }}
        className="bg-[#F4F2EC] border border-[#D4CFC3] rounded-2xl max-w-4xl w-full max-h-[88vh] overflow-y-auto p-6 md:p-8 shadow-xl"
      >
        {content}
      </motion.div>
    </div>
  );
}
