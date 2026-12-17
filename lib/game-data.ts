export type ResourceType = 'paper' | 'ink' | 'plate' | 'coating';

export type DieColor =
  | 'grey'
  | 'blue'
  | 'yellow'
  | 'green'
  | 'red'
  | 'white'
  | 'black'
  | 'purple';

export type SpecialDieColor = 'white' | 'black' | 'purple';

export type TrackId = 'offset' | 'sales' | 'litho' | 'bindery' | 'masters' | 'guild';

export type LithoSymbol = 'halftone' | 'pantone' | 'calibration';

export type NeighborSide = 'right' | 'left';

export type BonusId = 'free-track' | 'free-resource' | 'coin-burst' | 'double-speed';

export type GameMode = 'solo' | '2p' | '3p';

export type DieFaceKind =
  | 'res-paper'
  | 'res-ink'
  | 'res-plate'
  | 'res-coating'
  | 'res-wild'
  | 'coins-2'
  | 'coins-3'
  | 'offset-step'
  | 'offset-step-coin'
  | 'offset-ignore-req'
  | 'sales-step'
  | 'sales-step-coin'
  | 'litho-halftone'
  | 'litho-pantone'
  | 'litho-calibration'
  | 'bindery-1'
  | 'bindery-2'
  | 'bindery-coin'
  | 'master-recruit'
  | 'master-or-wonder'
  | 'black-wild-building'
  | 'black-res-coin'
  | 'guild-step'
  | 'guild-step-coin';

export interface DieFace {
  kind: DieFaceKind;
  label: string;
  shortLabel: string;
  description: string;
}

export interface MachineDieDef {
  id: string;
  color: DieColor;
  name: string;
  machineType: string;
  isSpecial: boolean;
  replacesGreyId?: 'grey-1' | 'grey-2' | 'grey-3';
  unlockHint?: string;
  faces: DieFace[];
}

export interface RolledDie {
  id: string;
  color: DieColor;
  name: string;
  machineType: string;
  isSpecial: boolean;
  face: DieFace;
  quadrant: 0 | 1 | 2 | 3;
  rotation: number;
}

export type ResourceReq = Partial<Record<ResourceType, number>>;

export interface TrackSlot {
  index: number;
  title: string;
  vp: number;
  coins?: number;
  discount?: number;
  speedBonus?: number;
  unlocksDie?: SpecialDieColor;
  req: ResourceReq;
  rewardText: string;
}

export interface MasterSlot {
  index: number;
  id: 'color-master' | 'sales-director' | 'production-chief';
  title: string;
  role: string;
  vp: number;
  discount?: number;
  bothSpeed?: number;
  lithoSetExtraVp?: number;
  req: ResourceReq;
  rewardText: string;
}

export interface GuildSlot {
  index: number;
  id: 'offset-leader' | 'litho-leader' | 'wonder-leader';
  title: string;
  baseVp: number;
  competitiveVp: number;
  ruleText: string;
  req: ResourceReq;
}

export interface BonusOptionDef {
  id: BonusId;
  title: string;
  shortTitle: string;
  description: string;
}

export interface WonderStage {
  stage: number;
  title: string;
  requiredDie: DieColor;
  req: ResourceReq;
  vp: number;
  coins?: number;
  bothSpeed?: number;
  freeTrack?: 'offset';
  discount?: number;
  unlocksDie?: SpecialDieColor;
  rewardText: string;
}

export interface WonderDefinition {
  id: string;
  name: string;
  subtitle: string;
  spec: string;
  startingResource: ResourceType;
  accentHex: string;
  imageKey?: 'shahnameh' | 'packaging' | 'catalog' | 'poster';
  stages: WonderStage[];
}

export interface PlayerSheet {
  id: string;
  name: string;
  isHuman: boolean;
  wonderId: string;
  coins: number;
  trayDiscount: number;
  resources: Record<ResourceType, number>; // 0..2 permanently unlocked
  unlockedDice: SpecialDieColor[]; // personal unlocks for special dice
  wonderStagesBuilt: number; // 0..4
  offsetCount: number; // 0..5
  salesCount: number; // 0..5
  lithoSymbols: LithoSymbol[]; // 0..5
  binderyCount: number; // 0..5
  rightSpeed: number; // delivery pressure against right neighbor
  leftSpeed: number; // delivery pressure against left neighbor
  masterSlots: boolean[]; // [color-master, sales-director, production-chief]
  guildSlots: boolean[]; // [offset-leader, litho-leader, wonder-leader]
  usedBonuses: BonusId[]; // chain-combo bonuses already claimed
  claimedSectionCount: number; // how many completed sections already granted a bonus
  bonusVp: number;
  lastActionSummary?: string;
}

export interface ScoreBreakdown {
  wonderVp: number;
  offsetVp: number;
  salesVp: number;
  lithoVp: number;
  lithoSetCount: number;
  binderyTrackVp: number;
  neighborCompetitionVp: number;
  rightComparison: 'win' | 'tie' | 'loss';
  leftComparison: 'win' | 'tie' | 'loss';
  mastersVp: number;
  guildVp: number;
  guildCompetitiveHits: boolean[];
  coinsVp: number;
  completionBonusVp: number;
  bonusExtraVp: number;
  completedSections: number;
  total: number;
}

export interface GameHistoryRecord {
  id: string;
  dateIso: string;
  wonderId: string;
  wonderName: string;
  score: number;
  won: boolean;
  rounds: number;
  completedSections: number;
  mode?: GameMode;
}

export const BONUS_OPTIONS: BonusOptionDef[] = [
  {
    id: 'free-track',
    title: '۱ پیشروی رایگان در هر ساختمان',
    shortTitle: 'پیشروی رایگان',
    description: 'خانه بعدی هر ساختمان دلخواه (یا شاهکار) را بدون نیاز به مواد اولیه ثبت کنید',
  },
  {
    id: 'free-resource',
    title: '۱ ماده اولیه دائمی آزاد',
    shortTitle: 'ماده آزاد',
    description: 'یک واحد کاغذ، مرکب، قالب چاپ یا روکش به‌صورت دائمی به انبار اضافه کنید',
  },
  {
    id: 'coin-burst',
    title: '۵ سکه نقد فوری',
    shortTitle: '+۵ سکه نقد',
    description: '۵ سکه نقدی فوری به صندوق چاپخانه اضافه می‌شود',
  },
  {
    id: 'double-speed',
    title: 'ارسال دوطرفه (+۲ امتیاز)',
    shortTitle: 'سرعت +۲ امت',
    description: '+۱ سرعت ارسال برابر همسایه راست، +۱ برابر همسایه چپ و +۲ امتیاز',
  },
];

export const RESOURCE_META: Record<
  ResourceType,
  { name: string; shortName: string; colorClass: string; badgeBg: string }
> = {
  paper: {
    name: 'کاغذ چاپ',
    shortName: 'کاغذ',
    colorClass: 'text-[#3B4C5E]',
    badgeBg: 'bg-[#ECEAE2] text-[#283645] border-[#CFCBC0]',
  },
  ink: {
    name: 'مرکب رنگی',
    shortName: 'مرکب',
    colorClass: 'text-[#006B94]',
    badgeBg: 'bg-[#E3F2F8] text-[#00587A] border-[#B4DCEC]',
  },
  plate: {
    name: 'قالب چاپ',
    shortName: 'قالب',
    colorClass: 'text-[#4B5563]',
    badgeBg: 'bg-[#E8ECEF] text-[#2F3A45] border-[#C6CFD7]',
  },
  coating: {
    name: 'روکش محافظ',
    shortName: 'روکش',
    colorClass: 'text-[#8F5B14]',
    badgeBg: 'bg-[#F8EFE0] text-[#7A4C0E] border-[#E4CFA8]',
  },
};

export const LITHO_META: Record<
  LithoSymbol,
  { name: string; short: string; code: string }
> = {
  halftone: { name: 'دقت تصویر', short: 'دقت', code: 'HD' },
  pantone: { name: 'طیف رنگ', short: 'طیف', code: 'CLR' },
  calibration: { name: 'تراز رنگ', short: 'تراز', code: 'BAL' },
};

export const DIE_STYLE_META: Record<
  DieColor,
  {
    bg: string;
    border: string;
    text: string;
    accentText: string;
    label: string;
    dot: string;
  }
> = {
  grey: {
    bg: 'bg-[#E5E3DC]',
    border: 'border-[#9BA3AC]',
    text: 'text-[#1E293B]',
    accentText: 'text-[#475569]',
    label: 'انبار مواد',
    dot: '#64748B',
  },
  blue: {
    bg: 'bg-[#0077A8]',
    border: 'border-[#45B0DB]',
    text: 'text-white',
    accentText: 'text-[#CFEFFC]',
    label: 'سالن چاپ',
    dot: '#0082B4',
  },
  yellow: {
    bg: 'bg-[#C6831B]',
    border: 'border-[#F2C166]',
    text: 'text-white',
    accentText: 'text-[#FEF3D9]',
    label: 'بازارچه فروش',
    dot: '#C6831B',
  },
  green: {
    bg: 'bg-[#157A56]',
    border: 'border-[#4EBC94]',
    text: 'text-white',
    accentText: 'text-[#D3F5E8]',
    label: 'طراحی و رنگ',
    dot: '#15805B',
  },
  red: {
    bg: 'bg-[#BD224E]',
    border: 'border-[#EC6F93]',
    text: 'text-white',
    accentText: 'text-[#FCDCE5]',
    label: 'برش و ارسال',
    dot: '#C82353',
  },
  white: {
    bg: 'bg-[#FAF9F5]',
    border: 'border-[#D4A44A]',
    text: 'text-[#18222D]',
    accentText: 'text-[#8B6215]',
    label: 'استادکاران',
    dot: '#C4912A',
  },
  black: {
    bg: 'bg-[#1A242F]',
    border: 'border-[#64748B]',
    text: 'text-[#F8FAFC]',
    accentText: 'text-[#CBD5E1]',
    label: 'چاپ ۸ رنگ',
    dot: '#1E293B',
  },
  purple: {
    bg: 'bg-[#673C99]',
    border: 'border-[#B18CE0]',
    text: 'text-white',
    accentText: 'text-[#EBDDFC]',
    label: 'نمایشگاه صنفی',
    dot: '#6B3FA0',
  },
};

export const MACHINE_DICE: MachineDieDef[] = [
  {
    id: 'grey-1',
    color: 'grey',
    name: 'انبار کاغذ و برش',
    machineType: 'تأمین مواد ۱',
    isSpecial: false,
    faces: [
      { kind: 'res-paper', label: 'کاغذ چاپ', shortLabel: 'کاغذ', description: 'یک واحد دائمی کاغذ به انبار اضافه می‌کند' },
      { kind: 'res-paper', label: 'کاغذ چاپ', shortLabel: 'کاغذ', description: 'یک واحد دائمی کاغذ به انبار اضافه می‌کند' },
      { kind: 'res-ink', label: 'مرکب رنگی', shortLabel: 'مرکب', description: 'یک واحد دائمی مرکب به انبار اضافه می‌کند' },
      { kind: 'res-plate', label: 'قالب چاپ', shortLabel: 'قالب', description: 'یک واحد دائمی قالب چاپ اضافه می‌کند' },
      { kind: 'res-coating', label: 'روکش محافظ', shortLabel: 'روکش', description: 'یک واحد دائمی روکش اضافه می‌کند' },
      { kind: 'coins-2', label: '+۲ سکه نقد', shortLabel: '+۲ سکه', description: '۲ سکه فوری به صندوق چاپخانه اضافه می‌کند' },
    ],
  },
  {
    id: 'grey-2',
    color: 'grey',
    name: 'بخش مرکب و قالب',
    machineType: 'تأمین مواد ۲',
    isSpecial: false,
    faces: [
      { kind: 'res-ink', label: 'مرکب رنگی', shortLabel: 'مرکب', description: 'یک واحد دائمی مرکب به انبار اضافه می‌کند' },
      { kind: 'res-ink', label: 'مرکب رنگی', shortLabel: 'مرکب', description: 'یک واحد دائمی مرکب به انبار اضافه می‌کند' },
      { kind: 'res-plate', label: 'قالب چاپ', shortLabel: 'قالب', description: 'یک واحد دائمی قالب چاپ اضافه می‌کند' },
      { kind: 'res-plate', label: 'قالب چاپ', shortLabel: 'قالب', description: 'یک واحد دائمی قالب چاپ اضافه می‌کند' },
      { kind: 'res-paper', label: 'کاغذ چاپ', shortLabel: 'کاغذ', description: 'یک واحد دائمی کاغذ به انبار اضافه می‌کند' },
      { kind: 'res-coating', label: 'روکش محافظ', shortLabel: 'روکش', description: 'یک واحد دائمی روکش اضافه می‌کند' },
    ],
  },
  {
    id: 'grey-3',
    color: 'grey',
    name: 'بخش روکش و تکمیل',
    machineType: 'تأمین مواد ۳',
    isSpecial: false,
    faces: [
      { kind: 'res-coating', label: 'روکش محافظ', shortLabel: 'روکش', description: 'یک واحد دائمی روکش اضافه می‌کند' },
      { kind: 'res-coating', label: 'روکش محافظ', shortLabel: 'روکش', description: 'یک واحد دائمی روکش اضافه می‌کند' },
      { kind: 'res-plate', label: 'قالب چاپ', shortLabel: 'قالب', description: 'یک واحد دائمی قالب چاپ اضافه می‌کند' },
      { kind: 'res-paper', label: 'کاغذ چاپ', shortLabel: 'کاغذ', description: 'یک واحد دائمی کاغذ به انبار اضافه می‌کند' },
      { kind: 'res-ink', label: 'مرکب رنگی', shortLabel: 'مرکب', description: 'یک واحد دائمی مرکب به انبار اضافه می‌کند' },
      { kind: 'res-wild', label: 'انتخاب آزاد مواد', shortLabel: 'ماده آزاد', description: 'هر ماده اولیه دلخواهی را دائمی باز می‌کند' },
    ],
  },
  {
    id: 'blue',
    color: 'blue',
    name: 'ماشین چاپ افست',
    machineType: 'چاپ چهاررنگ',
    isSpecial: false,
    faces: [
      { kind: 'offset-step', label: 'چاپ جدید', shortLabel: 'چاپ +۱', description: 'خانه بعدی ساختمان آبی (سالن چاپ) را ثبت می‌کند' },
      { kind: 'offset-step', label: 'چاپ جدید', shortLabel: 'چاپ +۱', description: 'خانه بعدی ساختمان آبی (سالن چاپ) را ثبت می‌کند' },
      { kind: 'offset-step-coin', label: 'چاپ + ۱ سکه', shortLabel: 'چاپ +۱س', description: 'ثبت سالن چاپ به همراه ۱ سکه پاداش' },
      { kind: 'offset-step-coin', label: 'چاپ + ۱ سکه', shortLabel: 'چاپ +۱س', description: 'ثبت سالن چاپ به همراه ۱ سکه پاداش' },
      { kind: 'offset-ignore-req', label: 'چاپ ویژه سریع', shortLabel: 'چاپ ویژه', description: 'ثبت سالن چاپ بدون نیاز به ۱ ماده کمبود' },
      { kind: 'offset-step', label: 'چاپ جدید', shortLabel: 'چاپ +۱', description: 'خانه بعدی ساختمان آبی (سالن چاپ) را ثبت می‌کند' },
    ],
  },
  {
    id: 'yellow',
    color: 'yellow',
    name: 'دفتر فروش و قیمت',
    machineType: 'بازارچه و نقدینگی',
    isSpecial: false,
    faces: [
      { kind: 'sales-step', label: 'ثبت سفارش', shortLabel: 'فروش +۱', description: 'خانه بعدی بازارچه فروش (ساختمان زرد) را ثبت می‌کند' },
      { kind: 'sales-step', label: 'ثبت سفارش', shortLabel: 'فروش +۱', description: 'خانه بعدی بازارچه فروش (ساختمان زرد) را ثبت می‌کند' },
      { kind: 'sales-step-coin', label: 'سفارش + ۱ سکه', shortLabel: 'فروش +۱س', description: 'ثبت بازارچه فروش به همراه ۱ سکه اضافه' },
      { kind: 'sales-step-coin', label: 'سفارش + ۱ سکه', shortLabel: 'فروش +۱س', description: 'ثبت بازارچه فروش به همراه ۱ سکه اضافه' },
      { kind: 'coins-3', label: '+۳ سکه پیش‌پرداخت', shortLabel: '+۳ سکه', description: '۳ سکه فوری (یا ثبت خانه فروش)' },
      { kind: 'coins-3', label: '+۳ سکه پیش‌پرداخت', shortLabel: '+۳ سکه', description: '۳ سکه فوری (یا ثبت خانه فروش)' },
    ],
  },
  {
    id: 'green',
    color: 'green',
    name: 'استودیو طراحی و رنگ',
    machineType: 'کنترل کیفیت رنگ',
    isSpecial: false,
    faces: [
      { kind: 'litho-halftone', label: 'نماد دقت تصویر', shortLabel: 'دقت تصویر', description: 'ثبت نماد «دقت» در استودیو رنگ (ساختمان سبز)' },
      { kind: 'litho-halftone', label: 'نماد دقت تصویر', shortLabel: 'دقت تصویر', description: 'ثبت نماد «دقت» در استودیو رنگ (ساختمان سبز)' },
      { kind: 'litho-pantone', label: 'نماد طیف رنگ', shortLabel: 'طیف رنگ', description: 'ثبت نماد «طیف» در استودیو رنگ (ساختمان سبز)' },
      { kind: 'litho-pantone', label: 'نماد طیف رنگ', shortLabel: 'طیف رنگ', description: 'ثبت نماد «طیف» در استودیو رنگ (ساختمان سبز)' },
      { kind: 'litho-calibration', label: 'نماد تراز رنگ', shortLabel: 'تراز رنگ', description: 'ثبت نماد «تراز» در استودیو رنگ (ساختمان سبز)' },
      { kind: 'litho-calibration', label: 'نماد تراز رنگ', shortLabel: 'تراز رنگ', description: 'ثبت نماد «تراز» در استودیو رنگ (ساختمان سبز)' },
    ],
  },
  {
    id: 'red',
    color: 'red',
    name: 'بخش برش و ارسال',
    machineType: 'رقابت راست و چپ',
    isSpecial: false,
    faces: [
      { kind: 'bindery-1', label: 'سرعت ارسال ۱', shortLabel: 'ارسال ۱', description: 'افزایش سرعت ارسال به انتخاب شما برابر همسایه راست یا چپ' },
      { kind: 'bindery-1', label: 'سرعت ارسال ۱', shortLabel: 'ارسال ۱', description: 'افزایش سرعت ارسال به انتخاب شما برابر همسایه راست یا چپ' },
      { kind: 'bindery-2', label: 'سرعت ارسال ۲', shortLabel: 'ارسال ۲', description: 'افزایش سرعت ارسال +۱ اضافه برابر همسایه راست یا چپ' },
      { kind: 'bindery-2', label: 'سرعت ارسال ۲', shortLabel: 'ارسال ۲', description: 'افزایش سرعت ارسال +۱ اضافه برابر همسایه راست یا چپ' },
      { kind: 'bindery-coin', label: 'ارسال + ۱ سکه', shortLabel: 'ارسال +۱س', description: 'ثبت برش و ارسال برابر راست یا چپ همراه با ۱ سکه' },
      { kind: 'bindery-2', label: 'سرعت ارسال ۲', shortLabel: 'ارسال ۲', description: 'افزایش سرعت ارسال +۱ اضافه برابر همسایه راست یا چپ' },
    ],
  },
  {
    id: 'white',
    color: 'white',
    name: 'طلاکوب و استادکاران',
    machineType: 'جایگزین مواد ۳',
    isSpecial: true,
    replacesGreyId: 'grey-3',
    unlockHint: 'با خانه ۳ طراحی و رنگ یا مرحله ۲ شاهکار باز می‌شود',
    faces: [
      { kind: 'master-recruit', label: 'جذب استادکار چاپ', shortLabel: 'استادکار', description: 'جذب یکی از ۳ استادکار در تالار سفید استادکاران' },
      { kind: 'master-recruit', label: 'جذب استادکار چاپ', shortLabel: 'استادکار', description: 'جذب یکی از ۳ استادکار در تالار سفید استادکاران' },
      { kind: 'master-or-wonder', label: 'استادکار یا شاهکار', shortLabel: 'استاد/شاهکار', description: 'جذب استادکار یا ساخت شاهکار با ۱ ماده کمتر' },
      { kind: 'master-or-wonder', label: 'استادکار یا شاهکار', shortLabel: 'استاد/شاهکار', description: 'جذب استادکار یا ساخت شاهکار با ۱ ماده کمتر' },
      { kind: 'master-recruit', label: 'جذب استادکار چاپ', shortLabel: 'استادکار', description: 'جذب یکی از ۳ استادکار در تالار سفید استادکاران' },
      { kind: 'master-or-wonder', label: 'استادکار یا شاهکار', shortLabel: 'استاد/شاهکار', description: 'جذب استادکار یا ساخت شاهکار با ۱ ماده کمتر' },
    ],
  },
  {
    id: 'black',
    color: 'black',
    name: 'ماشین چاپ ۸ رنگ (جوکر)',
    machineType: 'جایگزین مواد ۲',
    isSpecial: true,
    replacesGreyId: 'grey-2',
    unlockHint: 'با باز کردن ۴ ماده اولیه یا خانه ۴ فروش باز می‌شود',
    faces: [
      { kind: 'black-wild-building', label: 'پیشروی آزاد +۱س', shortLabel: 'جوکر +۱س', description: 'پیشروی در هر ساختمان دلخواه به همراه ۱ سکه' },
      { kind: 'black-wild-building', label: 'پیشروی آزاد +۱س', shortLabel: 'جوکر +۱س', description: 'پیشروی در هر ساختمان دلخواه به همراه ۱ سکه' },
      { kind: 'black-res-coin', label: 'ماده آزاد + ۲ سکه', shortLabel: 'ماده +۲س', description: 'باز کردن هر ماده اولیه دلخواه به همراه ۲ سکه' },
      { kind: 'black-res-coin', label: 'ماده آزاد + ۲ سکه', shortLabel: 'ماده +۲س', description: 'باز کردن هر ماده اولیه دلخواه به همراه ۲ سکه' },
      { kind: 'black-wild-building', label: 'پیشروی آزاد +۱س', shortLabel: 'جوکر +۱س', description: 'پیشروی در هر ساختمان دلخواه به همراه ۱ سکه' },
      { kind: 'black-res-coin', label: 'ماده آزاد + ۲ سکه', shortLabel: 'ماده +۲س', description: 'باز کردن هر ماده اولیه دلخواه به همراه ۲ سکه' },
    ],
  },
  {
    id: 'purple',
    color: 'purple',
    name: 'نمایشگاه و انجمن صنفی',
    machineType: 'جایگزین مواد ۱',
    isSpecial: true,
    replacesGreyId: 'grey-1',
    unlockHint: 'با تکمیل ۱ بخش کامل یا مرحله ۳ شاهکار باز می‌شود',
    faces: [
      { kind: 'guild-step', label: 'جایزه نمایشگاه', shortLabel: 'صنفی +۱', description: 'ثبت یک جایزه رقابتی در نمایشگاه بنفش صنفی' },
      { kind: 'guild-step', label: 'جایزه نمایشگاه', shortLabel: 'صنفی +۱', description: 'ثبت یک جایزه رقابتی در نمایشگاه بنفش صنفی' },
      { kind: 'guild-step-coin', label: 'صنفی + ۲ سکه', shortLabel: 'صنفی +۲س', description: 'ثبت جایزه صنفی به همراه ۲ سکه نقد' },
      { kind: 'guild-step-coin', label: 'صنفی + ۲ سکه', shortLabel: 'صنفی +۲س', description: 'ثبت جایزه صنفی به همراه ۲ سکه نقد' },
      { kind: 'guild-step', label: 'جایزه نمایشگاه', shortLabel: 'صنفی +۱', description: 'ثبت یک جایزه رقابتی در نمایشگاه بنفش صنفی' },
      { kind: 'guild-step-coin', label: 'صنفی + ۲ سکه', shortLabel: 'صنفی +۲س', description: 'ثبت جایزه صنفی به همراه ۲ سکه نقد' },
    ],
  },
];

export const OFFSET_TRACK: TrackSlot[] = [
  { index: 0, title: 'بروشور رنگی', vp: 2, req: {}, rewardText: '+۲ امتیاز' },
  { index: 1, title: 'پوشه اداری', vp: 3, req: { paper: 1 }, rewardText: '+۳ امتیاز' },
  { index: 2, title: 'کاتالوگ محصول', vp: 4, req: { paper: 1, ink: 1 }, rewardText: '+۴ امتیاز' },
  { index: 3, title: 'چاپ کتاب', vp: 5, req: { paper: 1, ink: 1, plate: 1 }, rewardText: '+۵ امتیاز' },
  { index: 4, title: 'دایره‌المعارف مصور', vp: 7, req: { paper: 1, ink: 1, plate: 1, coating: 1 }, rewardText: '+۷ امتیاز · پاداش کمبو' },
];

export const SALES_TRACK: TrackSlot[] = [
  { index: 0, title: 'مشتری محلی', vp: 1, coins: 3, req: {}, rewardText: '+۳ سکه · ۱ امتیاز' },
  { index: 1, title: 'قرارداد سالانه', vp: 1, discount: 1, req: { paper: 1 }, rewardText: 'تخفیف ۱ سکه سینی' },
  { index: 2, title: 'سفارش نمایشگاه', vp: 2, coins: 4, req: { ink: 1 }, rewardText: '+۴ سکه · ۲ امتیاز' },
  { index: 3, title: 'تولید شبانه‌روزی', vp: 3, unlocksDie: 'black', req: { paper: 1, plate: 1 }, rewardText: 'بازشدن تاس مشکی · ۳ امتیاز' },
  { index: 4, title: 'صادرات محصول', vp: 5, coins: 4, req: { ink: 1, coating: 1 }, rewardText: '+۴ سکه · ۵ امتیاز · پاداش کمبو' },
];

export const LITHO_TRACK: TrackSlot[] = [
  { index: 0, title: 'نمونه اولیه', vp: 1, req: {}, rewardText: 'نماد رنگ · ۱ امتیاز' },
  { index: 1, title: 'تنظیم قالب', vp: 2, req: { plate: 1 }, rewardText: 'نماد رنگ · ۲ امتیاز' },
  { index: 2, title: 'تست دقیق رنگ', vp: 2, unlocksDie: 'white', req: { ink: 1, plate: 1 }, rewardText: 'بازشدن تاس سفید · ۲ امتیاز' },
  { index: 3, title: 'استاندارد رنگ', vp: 3, req: { paper: 1, ink: 1, plate: 1 }, rewardText: 'نماد رنگ · ۳ امتیاز' },
  { index: 4, title: 'آزمایشگاه رنگ', vp: 4, req: { ink: 2, plate: 1, coating: 1 }, rewardText: 'نماد رنگ · ۴ امتیاز · پاداش کمبو' },
];

export const BINDERY_TRACK: TrackSlot[] = [
  { index: 0, title: 'تا زدن سریع', vp: 1, speedBonus: 1, req: {}, rewardText: 'سرعت +۱ · ۱ امتیاز' },
  { index: 1, title: 'برش دقیق', vp: 1, speedBonus: 1, req: { paper: 1 }, rewardText: 'سرعت +۱ · ۱ امتیاز' },
  { index: 2, title: 'چسب و جلد', vp: 2, speedBonus: 1, req: { paper: 1, coating: 1 }, rewardText: 'سرعت +۱ · ۲ امتیاز' },
  { index: 3, title: 'صحافی دوختی', vp: 3, speedBonus: 2, req: { paper: 1, plate: 1, coating: 1 }, rewardText: 'سرعت +۲ · ۳ امتیاز' },
  { index: 4, title: 'ارسال یک‌روزه', vp: 4, speedBonus: 2, req: { paper: 2, coating: 1, ink: 1 }, rewardText: 'سرعت +۲ · ۴ امتیاز · پاداش کمبو' },
];

export const MASTER_SLOTS: MasterSlot[] = [
  {
    index: 0,
    id: 'color-master',
    title: 'استاد رنگ‌شناس',
    role: 'متخصص کیفیت رنگ',
    vp: 4,
    lithoSetExtraVp: 3,
    req: { ink: 1 },
    rewardText: '+۴ امتیاز + ۳ امتیاز برای هر ست رنگ',
  },
  {
    index: 1,
    id: 'sales-director',
    title: 'مدیر فروش ارشد',
    role: 'کاهش هزینه سینی',
    vp: 3,
    discount: 1,
    req: { paper: 1 },
    rewardText: '+۳ امتیاز · تخفیف ۱ سکه روی سینی',
  },
  {
    index: 2,
    id: 'production-chief',
    title: 'سرپرست تولید',
    role: 'شتاب ارسال دوطرفه',
    vp: 5,
    bothSpeed: 1,
    req: { plate: 1, coating: 1 },
    rewardText: '+۵ امتیاز · +۱ سرعت راست و چپ',
  },
];

export const GUILD_SLOTS: GuildSlot[] = [
  {
    index: 0,
    id: 'offset-leader',
    title: 'برترین سالن چاپ',
    baseVp: 3,
    competitiveVp: 6,
    ruleText: '+۳ پایه · اگر سالن چاپ شما از هر دو همسایه بیشتر یا مساوی باشد +۶ دیگر',
    req: { paper: 1, ink: 1 },
  },
  {
    index: 1,
    id: 'litho-leader',
    title: 'برترین استودیو رنگ',
    baseVp: 3,
    competitiveVp: 6,
    ruleText: '+۳ پایه · اگر طراحی و رنگ شما از هر دو همسایه بیشتر یا مساوی باشد +۶ دیگر',
    req: { plate: 1, ink: 1 },
  },
  {
    index: 2,
    id: 'wonder-leader',
    title: 'برترین شاهکار چاپی',
    baseVp: 3,
    competitiveVp: 6,
    ruleText: '+۳ پایه · اگر مراحل شاهکار شما از هر دو همسایه بیشتر یا مساوی باشد +۶ دیگر',
    req: { paper: 1, coating: 1 },
  },
];

export const PRINT_WONDERS: WonderDefinition[] = [
  {
    id: 'shahnameh',
    name: 'کتاب نفیس شاهنامه',
    subtitle: 'جلد سخت طلاکوب · صحافی دست‌دوز',
    spec: 'تیراژ کلکسیونی ۱۰۰۰ نسخه · کاغذ کرم مرغوب',
    startingResource: 'paper',
    accentHex: '#0077A8',
    imageKey: 'shahnameh',
    stages: [
      { stage: 1, title: 'صفحه‌آرایی و چاپ برگه‌ها', requiredDie: 'blue', req: { paper: 1 }, vp: 3, coins: 2, rewardText: '+۳ امتیاز · +۲ سکه' },
      { stage: 2, title: 'دوخت صفحات و جلدسازی', requiredDie: 'red', req: { paper: 1, ink: 1 }, vp: 4, unlocksDie: 'white', rewardText: '+۴ امتیاز · بازشدن تاس سفید' },
      { stage: 3, title: 'طلاکوب و برجسته‌کاری جلد', requiredDie: 'green', req: { paper: 1, ink: 1, plate: 1 }, vp: 5, unlocksDie: 'purple', rewardText: '+۵ امتیاز · بازشدن تاس بنفش' },
      { stage: 4, title: 'بسته‌بندی در قاب نفیس', requiredDie: 'yellow', req: { paper: 2, ink: 1, coating: 1 }, vp: 8, rewardText: '+۸ امتیاز · پاداش کمبو' },
    ],
  },
  {
    id: 'packaging',
    name: 'جعبه هدیه عطر و زعفران',
    subtitle: 'جعبه سخت لوکس · روکش مخملی',
    spec: 'مقوای ضخیم مرغوب · برش دقیق لیزری',
    startingResource: 'coating',
    accentHex: '#157A56',
    imageKey: 'packaging',
    stages: [
      { stage: 1, title: 'ساخت قالب برش و نمونه', requiredDie: 'red', req: { coating: 1 }, vp: 2, bothSpeed: 1, rewardText: '+۲ امتیاز · +۱ سرعت راست و چپ' },
      { stage: 2, title: 'چاپ رنگی و روکش مات', requiredDie: 'blue', req: { coating: 1, ink: 1 }, vp: 4, coins: 3, unlocksDie: 'white', rewardText: '+۴ امتیاز · +۳ سکه · تاس سفید' },
      { stage: 3, title: 'مونتاژ جعبه و فوم داخلی', requiredDie: 'green', req: { coating: 1, paper: 1, plate: 1 }, vp: 5, bothSpeed: 1, unlocksDie: 'purple', rewardText: '+۵ امتیاز · +۱ سرعت دوطرفه · تاس بنفش' },
      { stage: 4, title: 'بسته‌بندی صادراتی نهایی', requiredDie: 'yellow', req: { coating: 2, ink: 1, paper: 1 }, vp: 7, rewardText: '+۷ امتیاز · پاداش کمبو' },
    ],
  },
  {
    id: 'catalog',
    name: 'کاتالوگ نمایشگاهی سه‌لت',
    subtitle: 'براق‌کاری موضعی · رنگ‌های زنده',
    spec: 'کاغذ ضخیم مات · تا زدن خودکار',
    startingResource: 'ink',
    accentHex: '#C6831B',
    imageKey: 'catalog',
    stages: [
      { stage: 1, title: 'تنظیم و تست اولیه رنگ', requiredDie: 'green', req: { ink: 1 }, vp: 3, coins: 2, rewardText: '+۳ امتیاز · +۲ سکه' },
      { stage: 2, title: 'چاپ تمام‌رنگی دوطرفه', requiredDie: 'blue', req: { ink: 1, paper: 1 }, vp: 4, unlocksDie: 'white', freeTrack: 'offset', rewardText: '+۴ امتیاز · تاس سفید · +۱ سالن چاپ' },
      { stage: 3, title: 'براق‌کاری برجسته روی جلد', requiredDie: 'red', req: { ink: 1, plate: 1, coating: 1 }, vp: 5, unlocksDie: 'purple', rewardText: '+۵ امتیاز · بازشدن تاس بنفش' },
      { stage: 4, title: 'تا زدن و تحویل نمایشگاه', requiredDie: 'yellow', req: { ink: 2, paper: 1, coating: 1 }, vp: 7, rewardText: '+۷ امتیاز · پاداش کمبو' },
    ],
  },
  {
    id: 'poster',
    name: 'پوستر هنری کلکسیونی',
    subtitle: 'چاپ پنج‌رنگ ویژه · نسخه محدود',
    spec: 'مقوای کتان هنری · شماره‌گذاری دستی',
    startingResource: 'ink',
    accentHex: '#BD224E',
    imageKey: 'poster',
    stages: [
      { stage: 1, title: 'تفکیک رنگ و آماده‌سازی قالب', requiredDie: 'green', req: { ink: 1 }, vp: 3, rewardText: '+۳ امتیاز' },
      { stage: 2, title: 'چاپ رنگ متالیک ویژه', requiredDie: 'blue', req: { ink: 1, plate: 1 }, vp: 5, unlocksDie: 'purple', rewardText: '+۵ امتیاز · بازشدن زودهنگام تاس بنفش' },
      { stage: 3, title: 'روکش محافظ ضدخش', requiredDie: 'yellow', req: { ink: 1, plate: 1, coating: 1 }, vp: 5, unlocksDie: 'white', rewardText: '+۵ امتیاز · بازشدن تاس سفید' },
      { stage: 4, title: 'برش دقیق و مهر اصالت', requiredDie: 'red', req: { ink: 2, plate: 1, paper: 1 }, vp: 9, rewardText: '+۹ امتیاز · پاداش کمبو' },
    ],
  },
  {
    id: 'calendar',
    name: 'سررسید و تقویم مدیران',
    subtitle: 'جلد چرم‌نما · صفحات اختصاصی',
    spec: 'کاغذ مرغوب · پلاک فلزی و ربان نشانگر',
    startingResource: 'plate',
    accentHex: '#8F5B14',
    stages: [
      { stage: 1, title: 'آماده‌سازی قالب صفحات ماهانه', requiredDie: 'green', req: { plate: 1 }, vp: 2, discount: 1, rewardText: '+۲ امتیاز · تخفیف ۱ سکه سینی' },
      { stage: 2, title: 'چاپ صفحات اختصاصی برند', requiredDie: 'blue', req: { plate: 1, paper: 1 }, vp: 3, coins: 4, unlocksDie: 'white', rewardText: '+۳ امتیاز · +۴ سکه · تاس سفید' },
      { stage: 3, title: 'پانچ و فنرزنی صنعتی', requiredDie: 'red', req: { plate: 1, ink: 1, coating: 1 }, vp: 5, unlocksDie: 'purple', rewardText: '+۵ امتیاز · بازشدن تاس بنفش' },
      { stage: 4, title: 'بسته‌بندی هدایای سال نو', requiredDie: 'yellow', req: { plate: 2, paper: 1, ink: 1 }, vp: 7, rewardText: '+۷ امتیاز · پاداش کمبو' },
    ],
  },
  {
    id: 'magazine',
    name: 'مجله تخصصی معماری و هنر',
    subtitle: 'صحافی دوختی · چاپ تمام‌رنگی',
    spec: '۱۶۰ صفحه مصور · روکش نرم روی جلد',
    startingResource: 'paper',
    accentHex: '#2F5577',
    stages: [
      { stage: 1, title: 'چیدمان صفحات و آماده‌سازی', requiredDie: 'green', req: { paper: 1 }, vp: 3, coins: 1, rewardText: '+۳ امتیاز · +۱ سکه' },
      { stage: 2, title: 'چاپ رنگی صفحات عکاسی', requiredDie: 'blue', req: { paper: 1, ink: 1 }, vp: 4, bothSpeed: 1, unlocksDie: 'white', rewardText: '+۴ امتیاز · +۱ سرعت دوطرفه · تاس سفید' },
      { stage: 3, title: 'روکش جلد و جلدسازی دقیق', requiredDie: 'red', req: { paper: 1, plate: 1, coating: 1 }, vp: 5, unlocksDie: 'purple', rewardText: '+۵ امتیاز · بازشدن تاس بنفش' },
      { stage: 4, title: 'توزیع در کتابفروشی‌ها', requiredDie: 'yellow', req: { paper: 2, ink: 1, plate: 1 }, vp: 7, rewardText: '+۷ امتیاز · پاداش کمبو' },
    ],
  },
  {
    id: 'boardgame',
    name: 'جعبه بازی رومیزی چاپ افست',
    subtitle: 'کارت ضخیم · صفحه بازی تاشو',
    spec: 'تولید کامل صفحه، کارت‌ها و جعبه محکم',
    startingResource: 'coating',
    accentHex: '#673C99',
    stages: [
      { stage: 1, title: 'چاپ دسته کارت‌ها و روکش', requiredDie: 'blue', req: { coating: 1 }, vp: 2, coins: 2, rewardText: '+۲ امتیاز · +۲ سکه' },
      { stage: 2, title: 'چسباندن صفحه بازی روی مقوا', requiredDie: 'green', req: { coating: 1, paper: 1 }, vp: 4, unlocksDie: 'black', rewardText: '+۴ امتیاز · بازشدن زودهنگام تاس مشکی' },
      { stage: 3, title: 'برش دقیق مهره‌ها و توکن‌ها', requiredDie: 'red', req: { coating: 1, ink: 1, plate: 1 }, vp: 5, unlocksDie: 'purple', rewardText: '+۵ امتیاز · بازشدن تاس بنفش' },
      { stage: 4, title: 'روکش نهایی و بسته‌بندی جعبه', requiredDie: 'yellow', req: { coating: 2, paper: 1, plate: 1 }, vp: 8, rewardText: '+۸ امتیاز · پاداش کمبو' },
    ],
  },
];

export const QUADRANT_META: Array<{
  cost: 0 | 1 | 2 | 3;
  title: string;
  subtitle: string;
}> = [
  { cost: 0, title: 'بخش رایگان', subtitle: '۰ سکه' },
  { cost: 1, title: 'بخش اقتصادی', subtitle: '۱ سکه' },
  { cost: 2, title: 'بخش استاندارد', subtitle: '۲ سکه' },
  { cost: 3, title: 'بخش فوری', subtitle: '۳ سکه' },
];
