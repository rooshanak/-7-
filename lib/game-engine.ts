import {
  BINDERY_TRACK,
  BonusId,
  GUILD_SLOTS,
  LITHO_META,
  LITHO_TRACK,
  LithoSymbol,
  MACHINE_DICE,
  MASTER_SLOTS,
  NeighborSide,
  OFFSET_TRACK,
  PRINT_WONDERS,
  PlayerSheet,
  RESOURCE_META,
  ResourceReq,
  ResourceType,
  RolledDie,
  SALES_TRACK,
  ScoreBreakdown,
  SpecialDieColor,
  WonderDefinition,
} from './game-data';

export type ActionTarget =
  | { type: 'resource'; resource: ResourceType; bonusCoins?: number }
  | { type: 'offset'; bonusCoins?: number }
  | { type: 'sales'; bonusCoins?: number }
  | { type: 'litho'; symbol: LithoSymbol; bonusCoins?: number }
  | { type: 'bindery'; side: NeighborSide; bonusCoins?: number; extraSpeed?: number }
  | { type: 'master'; slotIndex: number; bonusCoins?: number }
  | { type: 'guild'; slotIndex: number; bonusCoins?: number }
  | { type: 'wonder'; bonusCoins?: number }
  | { type: 'coins'; amount: number };

export interface AvailableAction {
  id: string;
  target: ActionTarget;
  label: string;
  detail: string;
  highlightKey: string;
  tradeCost: number;
  tradeLabel?: string;
}

export function getWonderById(id: string): WonderDefinition {
  return PRINT_WONDERS.find((w) => w.id === id) ?? PRINT_WONDERS[0];
}

export function createInitialSheet(
  id: string,
  name: string,
  wonderId: string,
  isHuman: boolean
): PlayerSheet {
  const wonder = getWonderById(wonderId);
  const resources: Record<ResourceType, number> = {
    paper: 0,
    ink: 0,
    plate: 0,
    coating: 0,
  };
  resources[wonder.startingResource] = 1;

  return {
    id,
    name,
    isHuman,
    wonderId: wonder.id,
    coins: 4,
    trayDiscount: 0,
    resources,
    unlockedDice: [],
    wonderStagesBuilt: 0,
    offsetCount: 0,
    salesCount: 0,
    lithoSymbols: [],
    binderyCount: 0,
    rightSpeed: 0,
    leftSpeed: 0,
    masterSlots: [false, false, false],
    guildSlots: [false, false, false],
    usedBonuses: [],
    claimedSectionCount: 0,
    bonusVp: 0,
  };
}

export function getDieCost(die: RolledDie, trayDiscount: number): number {
  return Math.max(0, die.quadrant - trayDiscount);
}

export function canPlayerUseDie(sheet: PlayerSheet, die: RolledDie): boolean {
  if (!die.isSpecial) return true;
  return sheet.unlockedDice.includes(die.color as SpecialDieColor);
}

/**
 * Computes the emergency trade cost (in coins) to cover missing materials.
 * - 1 coin per missing unit if at least one neighbor owns that material
 * - 2 coins per missing unit if neither neighbor owns it (open market)
 * - `allowMissingFree` lets a special face ignore up to N missing materials for free
 */
export function computeTradeCost(
  sheet: PlayerSheet,
  req: ResourceReq,
  rightNeighbor: PlayerSheet,
  leftNeighbor: PlayerSheet,
  allowMissingFree = 0
): { totalMissing: number; tradeCost: number; neighborHelped: boolean } {
  const missingUnits: Array<{ res: ResourceType; unitCost: number; fromNeighbor: boolean }> = [];

  (Object.keys(req) as ResourceType[]).forEach((res) => {
    const needed = req[res] ?? 0;
    const owned = sheet.resources[res] ?? 0;
    const deficit = Math.max(0, needed - owned);
    for (let i = 0; i < deficit; i++) {
      const neighborHas =
        (rightNeighbor.resources[res] ?? 0) > 0 ||
        (leftNeighbor.resources[res] ?? 0) > 0;
      missingUnits.push({
        res,
        unitCost: neighborHas ? 1 : 2,
        fromNeighbor: neighborHas,
      });
    }
  });

  // Sort descending so free-ignore waives the most expensive missing unit first
  missingUnits.sort((a, b) => b.unitCost - a.unitCost);
  const payable = missingUnits.slice(allowMissingFree);
  const tradeCost = payable.reduce((sum, u) => sum + u.unitCost, 0);
  const neighborHelped = payable.some((u) => u.fromNeighbor);

  return {
    totalMissing: missingUnits.length,
    tradeCost,
    neighborHelped,
  };
}

export function hasRequiredResources(
  sheet: PlayerSheet,
  req: ResourceReq,
  allowMissing = 0
): boolean {
  let missing = 0;
  (Object.keys(req) as ResourceType[]).forEach((res) => {
    const needed = req[res] ?? 0;
    const owned = sheet.resources[res] ?? 0;
    if (owned < needed) missing += needed - owned;
  });
  return missing <= allowMissing;
}

export function formatResourceReq(req: ResourceReq): string {
  const parts: string[] = [];
  (Object.keys(req) as ResourceType[]).forEach((res) => {
    const qty = req[res] ?? 0;
    if (qty > 0) {
      parts.push(
        qty > 1
          ? `${qty}× ${RESOURCE_META[res].shortName}`
          : RESOURCE_META[res].shortName
      );
    }
  });
  return parts.length > 0 ? parts.join(' + ') : 'رایگان';
}

/**
 * Exact 7 Wonders Dice Forum replacement rule:
 * Always 7 dice in the Forum!
 * - Unlocking White replaces grey-3
 * - Unlocking Black replaces grey-2
 * - Unlocking Purple replaces grey-1
 */
export function shakeForumDice(globalUnlockedSpecials: SpecialDieColor[]): RolledDie[] {
  const replacedGreyIds = new Set<string>();
  MACHINE_DICE.forEach((d) => {
    if (
      d.isSpecial &&
      d.replacesGreyId &&
      globalUnlockedSpecials.includes(d.color as SpecialDieColor)
    ) {
      replacedGreyIds.add(d.replacesGreyId);
    }
  });

  const activeDefs = MACHINE_DICE.filter((d) => {
    if (d.isSpecial) {
      return globalUnlockedSpecials.includes(d.color as SpecialDieColor);
    }
    return !replacedGreyIds.has(d.id);
  });

  const quadrants: Array<0 | 1 | 2 | 3> = activeDefs.map(() => {
    const r = Math.random();
    if (r < 0.28) return 0;
    if (r < 0.56) return 1;
    if (r < 0.80) return 2;
    return 3;
  });

  if (!quadrants.includes(0)) {
    quadrants[Math.floor(Math.random() * quadrants.length)] = 0;
  }
  const cheapCount = quadrants.filter((q) => q <= 1).length;
  if (cheapCount < 2 && quadrants.length >= 2) {
    const idx = quadrants.findIndex((q) => q >= 2);
    if (idx !== -1) quadrants[idx] = 1;
  }

  return activeDefs.map((def, idx) => {
    const face = def.faces[Math.floor(Math.random() * def.faces.length)];
    return {
      id: def.id,
      color: def.color,
      name: def.name,
      machineType: def.machineType,
      isSpecial: def.isSpecial,
      face,
      quadrant: quadrants[idx],
      rotation: Math.floor(Math.random() * 11) - 5,
    };
  });
}

export function pickBestMissingLithoSymbol(sheet: PlayerSheet): LithoSymbol {
  const counts: Record<LithoSymbol, number> = {
    halftone: 0,
    pantone: 0,
    calibration: 0,
  };
  sheet.lithoSymbols.forEach((s) => {
    counts[s] += 1;
  });
  const ordered: LithoSymbol[] = ['halftone', 'pantone', 'calibration'];
  ordered.sort((a, b) => counts[a] - counts[b]);
  return ordered[0];
}

export function getAvailableActionsForDie(
  sheet: PlayerSheet,
  die: RolledDie,
  rightNeighbor: PlayerSheet,
  leftNeighbor: PlayerSheet
): AvailableAction[] {
  if (!canPlayerUseDie(sheet, die)) return [];

  const dieCost = getDieCost(die, sheet.trayDiscount);
  const remainingCoins = sheet.coins - dieCost;
  if (remainingCoins < 0) return [];

  const actions: AvailableAction[] = [];
  const face = die.face;
  const wonder = getWonderById(sheet.wonderId);

  const checkTrade = (req: ResourceReq, allowFree = 0) => {
    const t = computeTradeCost(sheet, req, rightNeighbor, leftNeighbor, allowFree);
    if (t.tradeCost > remainingCoins) return null;
    if (t.totalMissing - allowFree > 2) return null; // Max 2 missing materials bought via trade
    return {
      tradeCost: t.tradeCost,
      tradeLabel:
        t.tradeCost > 0
          ? t.neighborHelped
            ? `+${t.tradeCost} سکه تأمین از همسایه`
            : `+${t.tradeCost} سکه خرید اضطراری`
          : undefined,
    };
  };

  const addResourceAction = (res: ResourceType, bonusCoins = 0) => {
    if (sheet.resources[res] < 2) {
      actions.push({
        id: `res-${res}`,
        target: { type: 'resource', resource: res, bonusCoins },
        label: `باز کردن ${RESOURCE_META[res].name}`,
        detail:
          bonusCoins > 0
            ? `واحد دائمی ${RESOURCE_META[res].shortName} + ${bonusCoins} سکه`
            : `۱ واحد دائمی ${RESOURCE_META[res].shortName}`,
        highlightKey: `resource:${res}`,
        tradeCost: 0,
      });
    }
  };

  const addOffsetAction = (bonusCoins = 0, ignoreMissing = 0) => {
    if (sheet.offsetCount < OFFSET_TRACK.length) {
      const slot = OFFSET_TRACK[sheet.offsetCount];
      const tr = checkTrade(slot.req, ignoreMissing);
      if (tr) {
        actions.push({
          id: `offset-${slot.index}`,
          target: { type: 'offset', bonusCoins },
          label: `سالن چاپ: ${slot.title}`,
          detail: bonusCoins > 0 ? `${slot.rewardText} + ${bonusCoins} سکه` : slot.rewardText,
          highlightKey: `track:offset:${slot.index}`,
          tradeCost: tr.tradeCost,
          tradeLabel: tr.tradeLabel,
        });
      }
    }
  };

  const addSalesAction = (bonusCoins = 0, ignoreMissing = 0) => {
    if (sheet.salesCount < SALES_TRACK.length) {
      const slot = SALES_TRACK[sheet.salesCount];
      const tr = checkTrade(slot.req, ignoreMissing);
      if (tr) {
        actions.push({
          id: `sales-${slot.index}`,
          target: { type: 'sales', bonusCoins },
          label: `بازارچه فروش: ${slot.title}`,
          detail: bonusCoins > 0 ? `${slot.rewardText} + ${bonusCoins} سکه` : slot.rewardText,
          highlightKey: `track:sales:${slot.index}`,
          tradeCost: tr.tradeCost,
          tradeLabel: tr.tradeLabel,
        });
      }
    }
  };

  const addLithoAction = (symbol: LithoSymbol, bonusCoins = 0, ignoreMissing = 0) => {
    if (sheet.lithoSymbols.length < LITHO_TRACK.length) {
      const slot = LITHO_TRACK[sheet.lithoSymbols.length];
      const tr = checkTrade(slot.req, ignoreMissing);
      if (tr) {
        actions.push({
          id: `litho-${slot.index}-${symbol}`,
          target: { type: 'litho', symbol, bonusCoins },
          label: `طراحی و رنگ (${LITHO_META[symbol].short}): ${slot.title}`,
          detail: bonusCoins > 0 ? `${slot.rewardText} + ${bonusCoins} سکه` : slot.rewardText,
          highlightKey: `track:litho:${slot.index}`,
          tradeCost: tr.tradeCost,
          tradeLabel: tr.tradeLabel,
        });
      }
    }
  };

  const addBinderyActions = (extraSpeed: number, bonusCoins = 0, ignoreMissing = 0) => {
    if (sheet.binderyCount < BINDERY_TRACK.length) {
      const slot = BINDERY_TRACK[sheet.binderyCount];
      const tr = checkTrade(slot.req, ignoreMissing);
      if (tr) {
        const totalSpeed = (slot.speedBonus ?? 1) + extraSpeed;
        actions.push({
          id: `bindery-${slot.index}-right`,
          target: { type: 'bindery', side: 'right', bonusCoins, extraSpeed },
          label: `برش و ارسال به سمت راست (${rightNeighbor.name})`,
          detail: `+${totalSpeed} سرعت راست · ${slot.vp} امتیاز${bonusCoins > 0 ? ` + ${bonusCoins} سکه` : ''}`,
          highlightKey: `track:bindery:${slot.index}:right`,
          tradeCost: tr.tradeCost,
          tradeLabel: tr.tradeLabel,
        });
        actions.push({
          id: `bindery-${slot.index}-left`,
          target: { type: 'bindery', side: 'left', bonusCoins, extraSpeed },
          label: `برش و ارسال به سمت چپ (${leftNeighbor.name})`,
          detail: `+${totalSpeed} سرعت چپ · ${slot.vp} امتیاز${bonusCoins > 0 ? ` + ${bonusCoins} سکه` : ''}`,
          highlightKey: `track:bindery:${slot.index}:left`,
          tradeCost: tr.tradeCost,
          tradeLabel: tr.tradeLabel,
        });
      }
    }
  };

  const addMasterActions = (bonusCoins = 0, ignoreMissing = 0) => {
    MASTER_SLOTS.forEach((slot) => {
      if (!sheet.masterSlots[slot.index]) {
        const tr = checkTrade(slot.req, ignoreMissing);
        if (tr) {
          actions.push({
            id: `master-${slot.index}`,
            target: { type: 'master', slotIndex: slot.index, bonusCoins },
            label: `جذب استادکار: ${slot.title}`,
            detail: bonusCoins > 0 ? `${slot.rewardText} + ${bonusCoins} سکه` : slot.rewardText,
            highlightKey: `track:master:${slot.index}`,
            tradeCost: tr.tradeCost,
            tradeLabel: tr.tradeLabel,
          });
        }
      }
    });
  };

  const addGuildActions = (bonusCoins = 0, ignoreMissing = 0) => {
    GUILD_SLOTS.forEach((slot) => {
      if (!sheet.guildSlots[slot.index]) {
        const tr = checkTrade(slot.req, ignoreMissing);
        if (tr) {
          actions.push({
            id: `guild-${slot.index}`,
            target: { type: 'guild', slotIndex: slot.index, bonusCoins },
            label: `انجمن صنفی: ${slot.title}`,
            detail: bonusCoins > 0 ? `+${slot.baseVp} تا +${slot.baseVp + slot.competitiveVp} امتیاز + ${bonusCoins} سکه` : `+${slot.baseVp} پایه (+${slot.competitiveVp} در صورت برتری)`,
            highlightKey: `track:guild:${slot.index}`,
            tradeCost: tr.tradeCost,
            tradeLabel: tr.tradeLabel,
          });
        }
      }
    });
  };

  const addWonderAction = (bonusCoins = 0, ignoreMissing = 0) => {
    if (sheet.wonderStagesBuilt < wonder.stages.length) {
      const stage = wonder.stages[sheet.wonderStagesBuilt];
      const tr = checkTrade(stage.req, ignoreMissing);
      if (tr) {
        actions.push({
          id: `wonder-${stage.stage}`,
          target: { type: 'wonder', bonusCoins },
          label: `ساخت مرحله ${stage.stage} شاهکار: ${stage.title}`,
          detail: bonusCoins > 0 ? `${stage.rewardText} + ${bonusCoins} سکه` : stage.rewardText,
          highlightKey: `wonder:${stage.stage - 1}`,
          tradeCost: tr.tradeCost,
          tradeLabel: tr.tradeLabel,
        });
      }
    }
  };

  switch (face.kind) {
    case 'res-paper':
      addResourceAction('paper');
      break;
    case 'res-ink':
      addResourceAction('ink');
      break;
    case 'res-plate':
      addResourceAction('plate');
      break;
    case 'res-coating':
      addResourceAction('coating');
      break;
    case 'res-wild':
      (['paper', 'ink', 'plate', 'coating'] as ResourceType[]).forEach((r) =>
        addResourceAction(r)
      );
      break;
    case 'coins-2':
      actions.push({
        id: 'coins-2',
        target: { type: 'coins', amount: 2 },
        label: 'دریافت ۲ سکه نقد',
        detail: 'افزودن ۲ سکه به نقدینگی چاپخانه',
        highlightKey: 'coins',
        tradeCost: 0,
      });
      break;
    case 'coins-3':
      actions.push({
        id: 'coins-3',
        target: { type: 'coins', amount: 3 },
        label: 'دریافت ۳ سکه پیش‌پرداخت',
        detail: 'افزودن ۳ سکه به صندوق چاپخانه',
        highlightKey: 'coins',
        tradeCost: 0,
      });
      addSalesAction(0);
      break;
    case 'offset-step':
      addOffsetAction(0);
      break;
    case 'offset-step-coin':
      addOffsetAction(1);
      break;
    case 'offset-ignore-req':
      addOffsetAction(0, 1);
      break;
    case 'sales-step':
      addSalesAction(0);
      break;
    case 'sales-step-coin':
      addSalesAction(1);
      break;
    case 'litho-halftone':
      addLithoAction('halftone');
      break;
    case 'litho-pantone':
      addLithoAction('pantone');
      break;
    case 'litho-calibration':
      addLithoAction('calibration');
      break;
    case 'bindery-1':
      addBinderyActions(0);
      break;
    case 'bindery-2':
      addBinderyActions(1);
      break;
    case 'bindery-coin':
      addBinderyActions(0, 1);
      break;
    case 'master-recruit':
      addMasterActions(0);
      break;
    case 'master-or-wonder':
      addMasterActions(0);
      addWonderAction(0, 1);
      break;
    case 'black-wild-building':
      addOffsetAction(1);
      addSalesAction(1);
      addLithoAction(pickBestMissingLithoSymbol(sheet), 1);
      addBinderyActions(0, 1);
      addMasterActions(1);
      addGuildActions(1);
      addWonderAction(1, 0);
      break;
    case 'black-res-coin':
      (['paper', 'ink', 'plate', 'coating'] as ResourceType[]).forEach((r) =>
        addResourceAction(r, 2)
      );
      actions.push({
        id: 'black-coins-4',
        target: { type: 'coins', amount: 4 },
        label: 'دریافت ۴ سکه درآمد فوری',
        detail: 'دریافت ۴ سکه نقد از سفارش فوری افست ۸ رنگ',
        highlightKey: 'coins',
        tradeCost: 0,
      });
      break;
    case 'guild-step':
      addGuildActions(0);
      break;
    case 'guild-step-coin':
      addGuildActions(2);
      break;
  }

  // Only allow constructing the next Wonder stage if the drafted die matches that stage's required machine color
  if (
    !actions.some((a) => a.target.type === 'wonder') &&
    sheet.wonderStagesBuilt < wonder.stages.length
  ) {
    const nextStage = wonder.stages[sheet.wonderStagesBuilt];
    if (die.color === nextStage.requiredDie) {
      addWonderAction(0, 0);
    }
  }

  if (actions.length === 0) {
    actions.push({
      id: 'fallback-coins-2',
      target: { type: 'coins', amount: 2 },
      label: 'فروش کار خرده (+۲ سکه)',
      detail: 'بخش مرتبط پر است یا مواد کافی نیست؛ ۲ سکه دریافت می‌کنید',
      highlightKey: 'coins',
      tradeCost: 0,
    });
  }

  return actions;
}

/**
 * Generates free-choice actions when a player picks the `free-track` or `free-resource` Chain Combo Bonus!
 */
export function getChainBonusSubActions(
  sheet: PlayerSheet,
  bonusId: 'free-track' | 'free-resource',
  rightNeighbor: PlayerSheet,
  leftNeighbor: PlayerSheet
): AvailableAction[] {
  const actions: AvailableAction[] = [];

  if (bonusId === 'free-resource') {
    (['paper', 'ink', 'plate', 'coating'] as ResourceType[]).forEach((res) => {
      if (sheet.resources[res] < 2) {
        actions.push({
          id: `bonus-res-${res}`,
          target: { type: 'resource', resource: res },
          label: `باز کردن رایگان ${RESOURCE_META[res].name}`,
          detail: 'پاداش زنجیره‌ای تکمیل بخش',
          highlightKey: `resource:${res}`,
          tradeCost: 0,
        });
      }
    });
    if (actions.length === 0) {
      actions.push({
        id: 'bonus-res-fallback',
        target: { type: 'coins', amount: 4 },
        label: 'انبار پر است (+۴ سکه جایگزین)',
        detail: 'پاداش زنجیره‌ای تکمیل بخش',
        highlightKey: 'coins',
        tradeCost: 0,
      });
    }
    return actions;
  }

  // free-track: mark next slot in ANY incomplete section ignoring resource requirements!
  if (sheet.offsetCount < OFFSET_TRACK.length) {
    const slot = OFFSET_TRACK[sheet.offsetCount];
    actions.push({
      id: `bonus-offset-${slot.index}`,
      target: { type: 'offset' },
      label: `سالن چاپ رایگان: ${slot.title}`,
      detail: slot.rewardText,
      highlightKey: `track:offset:${slot.index}`,
      tradeCost: 0,
    });
  }
  if (sheet.salesCount < SALES_TRACK.length) {
    const slot = SALES_TRACK[sheet.salesCount];
    actions.push({
      id: `bonus-sales-${slot.index}`,
      target: { type: 'sales' },
      label: `بازارچه فروش رایگان: ${slot.title}`,
      detail: slot.rewardText,
      highlightKey: `track:sales:${slot.index}`,
      tradeCost: 0,
    });
  }
  if (sheet.lithoSymbols.length < LITHO_TRACK.length) {
    const slot = LITHO_TRACK[sheet.lithoSymbols.length];
    const sym = pickBestMissingLithoSymbol(sheet);
    actions.push({
      id: `bonus-litho-${slot.index}`,
      target: { type: 'litho', symbol: sym },
      label: `طراحی و رنگ رایگان (${LITHO_META[sym].short})`,
      detail: slot.rewardText,
      highlightKey: `track:litho:${slot.index}`,
      tradeCost: 0,
    });
  }
  if (sheet.binderyCount < BINDERY_TRACK.length) {
    const slot = BINDERY_TRACK[sheet.binderyCount];
    actions.push({
      id: `bonus-bindery-right`,
      target: { type: 'bindery', side: 'right' },
      label: `برش و ارسال رایگان به راست (${rightNeighbor.name})`,
      detail: slot.rewardText,
      highlightKey: `track:bindery:${slot.index}:right`,
      tradeCost: 0,
    });
    actions.push({
      id: `bonus-bindery-left`,
      target: { type: 'bindery', side: 'left' },
      label: `برش و ارسال رایگان به چپ (${leftNeighbor.name})`,
      detail: slot.rewardText,
      highlightKey: `track:bindery:${slot.index}:left`,
      tradeCost: 0,
    });
  }
  const wonder = getWonderById(sheet.wonderId);
  if (sheet.wonderStagesBuilt < wonder.stages.length) {
    const stage = wonder.stages[sheet.wonderStagesBuilt];
    actions.push({
      id: `bonus-wonder`,
      target: { type: 'wonder' },
      label: `ساخت رایگان مرحله ${stage.stage} شاهکار`,
      detail: stage.rewardText,
      highlightKey: `wonder:${stage.stage - 1}`,
      tradeCost: 0,
    });
  }
  MASTER_SLOTS.forEach((slot) => {
    if (!sheet.masterSlots[slot.index]) {
      actions.push({
        id: `bonus-master-${slot.index}`,
        target: { type: 'master', slotIndex: slot.index },
        label: `جذب رایگان: ${slot.title}`,
        detail: slot.rewardText,
        highlightKey: `track:master:${slot.index}`,
        tradeCost: 0,
      });
    }
  });
  GUILD_SLOTS.forEach((slot) => {
    if (!sheet.guildSlots[slot.index]) {
      actions.push({
        id: `bonus-guild-${slot.index}`,
        target: { type: 'guild', slotIndex: slot.index },
        label: `ثبت رایگان: ${slot.title}`,
        detail: `+${slot.baseVp} تا +${slot.baseVp + slot.competitiveVp} امتیاز`,
        highlightKey: `track:guild:${slot.index}`,
        tradeCost: 0,
      });
    }
  });

  return actions;
}

export function countCompletedSections(sheet: PlayerSheet): number {
  let completed = 0;
  if (sheet.wonderStagesBuilt >= 4) completed += 1;
  if (sheet.offsetCount >= OFFSET_TRACK.length) completed += 1;
  if (sheet.salesCount >= SALES_TRACK.length) completed += 1;
  if (sheet.lithoSymbols.length >= LITHO_TRACK.length) completed += 1;
  if (sheet.binderyCount >= BINDERY_TRACK.length) completed += 1;
  if (sheet.masterSlots.every(Boolean)) completed += 1;
  if (sheet.guildSlots.every(Boolean)) completed += 1;
  return completed;
}

export function getPendingBonusCount(sheet: PlayerSheet): number {
  const completed = countCompletedSections(sheet);
  const availablePool = 4 - sheet.usedBonuses.length;
  return Math.max(0, Math.min(completed - sheet.claimedSectionCount, availablePool));
}

export function applyActionToSheet(
  sheet: PlayerSheet,
  action: AvailableAction,
  totalCoinCost: number
): {
  nextSheet: PlayerSheet;
  newlyUnlocked: SpecialDieColor[];
  summary: string;
} {
  const next: PlayerSheet = {
    ...sheet,
    coins: Math.max(0, sheet.coins - totalCoinCost),
    resources: { ...sheet.resources },
    unlockedDice: [...sheet.unlockedDice],
    lithoSymbols: [...sheet.lithoSymbols],
    masterSlots: [...sheet.masterSlots],
    guildSlots: [...sheet.guildSlots],
    usedBonuses: [...sheet.usedBonuses],
  };

  const newlyUnlocked: SpecialDieColor[] = [];
  const unlock = (c: SpecialDieColor) => {
    if (!next.unlockedDice.includes(c)) {
      next.unlockedDice.push(c);
      newlyUnlocked.push(c);
    }
  };

  const t = action.target;
  let summary = action.label;

  if (t.type === 'resource') {
    next.resources[t.resource] = Math.min(2, next.resources[t.resource] + 1);
    if (t.bonusCoins) next.coins += t.bonusCoins;
  } else if (t.type === 'coins') {
    next.coins += t.amount;
  } else if (t.type === 'offset') {
    if (next.offsetCount < OFFSET_TRACK.length) {
      next.offsetCount += 1;
      if (t.bonusCoins) next.coins += t.bonusCoins;
    }
  } else if (t.type === 'sales') {
    if (next.salesCount < SALES_TRACK.length) {
      const slot = SALES_TRACK[next.salesCount];
      next.salesCount += 1;
      if (slot.coins) next.coins += slot.coins;
      if (slot.discount) next.trayDiscount += slot.discount;
      if (slot.unlocksDie) unlock(slot.unlocksDie);
      if (t.bonusCoins) next.coins += t.bonusCoins;
    }
  } else if (t.type === 'litho') {
    if (next.lithoSymbols.length < LITHO_TRACK.length) {
      const slot = LITHO_TRACK[next.lithoSymbols.length];
      next.lithoSymbols.push(t.symbol);
      if (slot.unlocksDie) unlock(slot.unlocksDie);
      if (t.bonusCoins) next.coins += t.bonusCoins;
    }
  } else if (t.type === 'bindery') {
    if (next.binderyCount < BINDERY_TRACK.length) {
      const slot = BINDERY_TRACK[next.binderyCount];
      next.binderyCount += 1;
      const gain = (slot.speedBonus ?? 1) + (t.extraSpeed ?? 0);
      if (t.side === 'right') {
        next.rightSpeed += gain;
      } else {
        next.leftSpeed += gain;
      }
      if (t.bonusCoins) next.coins += t.bonusCoins;
    }
  } else if (t.type === 'master') {
    if (!next.masterSlots[t.slotIndex]) {
      const slot = MASTER_SLOTS[t.slotIndex];
      next.masterSlots[t.slotIndex] = true;
      if (slot.discount) next.trayDiscount += slot.discount;
      if (slot.bothSpeed) {
        next.rightSpeed += slot.bothSpeed;
        next.leftSpeed += slot.bothSpeed;
      }
      if (t.bonusCoins) next.coins += t.bonusCoins;
    }
  } else if (t.type === 'guild') {
    if (!next.guildSlots[t.slotIndex]) {
      next.guildSlots[t.slotIndex] = true;
      if (t.bonusCoins) next.coins += t.bonusCoins;
    }
  } else if (t.type === 'wonder') {
    const wonder = getWonderById(next.wonderId);
    if (next.wonderStagesBuilt < wonder.stages.length) {
      const stage = wonder.stages[next.wonderStagesBuilt];
      next.wonderStagesBuilt += 1;
      if (stage.coins) next.coins += stage.coins;
      if (stage.bothSpeed) {
        next.rightSpeed += stage.bothSpeed;
        next.leftSpeed += stage.bothSpeed;
      }
      if (stage.discount) next.trayDiscount += stage.discount;
      if (stage.unlocksDie) unlock(stage.unlocksDie);
      if (stage.freeTrack === 'offset' && next.offsetCount < OFFSET_TRACK.length) {
        next.offsetCount += 1;
      }
      if (t.bonusCoins) next.coins += t.bonusCoins;
      summary = `مرحله ${stage.stage} شاهکار (${stage.title})`;
    }
  }

  // Personal milestone unlocks
  const totalMaterials =
    next.resources.paper +
    next.resources.ink +
    next.resources.plate +
    next.resources.coating;
  if (totalMaterials >= 4) unlock('black');
  if (countCompletedSections(next) >= 1) unlock('purple');
  if (next.wonderStagesBuilt >= 2) unlock('white');

  next.lastActionSummary = summary;
  return {
    nextSheet: next,
    newlyUnlocked,
    summary,
  };
}

export function applyImmediateBonus(
  sheet: PlayerSheet,
  bonusId: 'coin-burst' | 'double-speed'
): PlayerSheet {
  const next: PlayerSheet = {
    ...sheet,
    usedBonuses: [...sheet.usedBonuses, bonusId],
    claimedSectionCount: sheet.claimedSectionCount + 1,
  };
  if (bonusId === 'coin-burst') {
    next.coins += 5;
    next.lastActionSummary = 'پاداش زنجیره‌ای: +۵ سکه نقد';
  } else if (bonusId === 'double-speed') {
    next.rightSpeed += 1;
    next.leftSpeed += 1;
    next.bonusVp += 2;
    next.lastActionSummary = 'پاداش زنجیره‌ای: +۱ سرعت دوطرفه و +۲ امتیاز';
  }
  return next;
}

export function applySubActionBonus(
  sheet: PlayerSheet,
  bonusId: 'free-track' | 'free-resource',
  subAction: AvailableAction
): {
  nextSheet: PlayerSheet;
  newlyUnlocked: SpecialDieColor[];
  summary: string;
} {
  const prepared: PlayerSheet = {
    ...sheet,
    usedBonuses: [...sheet.usedBonuses, bonusId],
    claimedSectionCount: sheet.claimedSectionCount + 1,
  };
  return applyActionToSheet(prepared, subAction, 0);
}

export function passTurn(sheet: PlayerSheet): PlayerSheet {
  return {
    ...sheet,
    coins: sheet.coins + 3,
    lastActionSummary: 'پاس داد و +۳ سکه ذخیره کرد',
  };
}

export function runRivalTurn(
  rival: PlayerSheet,
  forumDice: RolledDie[],
  rightNeighbor: PlayerSheet,
  leftNeighbor: PlayerSheet,
  strategy: 'offset-bindery' | 'litho-wonder'
): {
  nextSheet: PlayerSheet;
  newlyUnlocked: SpecialDieColor[];
  chosenDieName: string | null;
} {
  const usable = forumDice.filter(
    (d) =>
      canPlayerUseDie(rival, d) &&
      getDieCost(d, rival.trayDiscount) <= rival.coins
  );

  if (usable.length === 0) {
    return {
      nextSheet: passTurn(rival),
      newlyUnlocked: [],
      chosenDieName: null,
    };
  }

  let bestScore = -999;
  let bestChoice: { die: RolledDie; action: AvailableAction; totalCost: number } | null = null;

  for (const die of usable) {
    const dieCost = getDieCost(die, rival.trayDiscount);
    const actions = getAvailableActionsForDie(rival, die, rightNeighbor, leftNeighbor);

    for (const act of actions) {
      const totalCost = dieCost + act.tradeCost;
      let score = -totalCost * 1.35;
      const t = act.target;

      if (t.type === 'wonder') {
        score += strategy === 'litho-wonder' ? 12 : 9.5;
      } else if (t.type === 'resource') {
        const totalRes =
          rival.resources.paper +
          rival.resources.ink +
          rival.resources.plate +
          rival.resources.coating;
        const ownedThis = rival.resources[t.resource];
        score += totalRes < 4 ? (ownedThis === 0 ? 11.5 : 6) : ownedThis === 0 ? 7.5 : 3;
      } else if (t.type === 'offset') {
        score += strategy === 'offset-bindery' ? 10.5 : 7.5;
        if (rival.offsetCount === 4) score += 6;
      } else if (t.type === 'bindery') {
        const behind =
          t.side === 'right'
            ? rival.rightSpeed <= rightNeighbor.leftSpeed
            : rival.leftSpeed <= leftNeighbor.rightSpeed;
        score += (strategy === 'offset-bindery' ? 9.5 : 6) + (behind ? 2.5 : 0);
        if (rival.binderyCount === 4) score += 6;
      } else if (t.type === 'sales') {
        score += rival.coins <= 2 ? 9.5 : 6.5;
        if (rival.salesCount === 1) score += 3;
      } else if (t.type === 'litho') {
        const hasSymbol = rival.lithoSymbols.includes(t.symbol);
        score += strategy === 'litho-wonder' ? (hasSymbol ? 7 : 11.5) : hasSymbol ? 5 : 8;
        if (rival.lithoSymbols.length === 4) score += 6;
      } else if (t.type === 'master') {
        score += 11;
      } else if (t.type === 'guild') {
        score += 11.5;
      } else if (t.type === 'coins') {
        score += rival.coins <= 1 ? 6 : 2;
      }

      score += Math.random() * 1.5;

      if (score > bestScore) {
        bestScore = score;
        bestChoice = { die, action: act, totalCost };
      }
    }
  }

  if (!bestChoice || (bestScore < 1.5 && rival.coins < 3)) {
    return {
      nextSheet: passTurn(rival),
      newlyUnlocked: [],
      chosenDieName: null,
    };
  }

  const res = applyActionToSheet(rival, bestChoice.action, bestChoice.totalCost);
  let finalSheet = res.nextSheet;
  const allUnlocks = [...res.newlyUnlocked];

  // Auto-resolve any chain-combo bonuses the rival earned this turn
  let safety = 0;
  while (getPendingBonusCount(finalSheet) > 0 && safety < 3) {
    safety += 1;
    if (!finalSheet.usedBonuses.includes('free-track')) {
      const subs = getChainBonusSubActions(
        finalSheet,
        'free-track',
        rightNeighbor,
        leftNeighbor
      );
      if (subs.length > 0) {
        const subRes = applySubActionBonus(finalSheet, 'free-track', subs[0]);
        finalSheet = subRes.nextSheet;
        allUnlocks.push(...subRes.newlyUnlocked);
        continue;
      }
    }
    if (!finalSheet.usedBonuses.includes('double-speed')) {
      finalSheet = applyImmediateBonus(finalSheet, 'double-speed');
    } else if (!finalSheet.usedBonuses.includes('coin-burst')) {
      finalSheet = applyImmediateBonus(finalSheet, 'coin-burst');
    } else if (!finalSheet.usedBonuses.includes('free-resource')) {
      const subs = getChainBonusSubActions(
        finalSheet,
        'free-resource',
        rightNeighbor,
        leftNeighbor
      );
      if (subs.length > 0) {
        const subRes = applySubActionBonus(finalSheet, 'free-resource', subs[0]);
        finalSheet = subRes.nextSheet;
        allUnlocks.push(...subRes.newlyUnlocked);
      }
    } else {
      break;
    }
  }

  return {
    nextSheet: finalSheet,
    newlyUnlocked: Array.from(new Set(allUnlocks)),
    chosenDieName: bestChoice.die.name,
  };
}

export function calculateScoreBreakdown(
  sheet: PlayerSheet,
  rightNeighbor: PlayerSheet,
  leftNeighbor: PlayerSheet
): ScoreBreakdown {
  const wonder = getWonderById(sheet.wonderId);

  let wonderVp = 0;
  for (let i = 0; i < sheet.wonderStagesBuilt; i++) {
    wonderVp += wonder.stages[i]?.vp ?? 0;
  }

  let offsetVp = 0;
  for (let i = 0; i < sheet.offsetCount; i++) {
    offsetVp += OFFSET_TRACK[i]?.vp ?? 0;
  }

  let salesVp = 0;
  for (let i = 0; i < sheet.salesCount; i++) {
    salesVp += SALES_TRACK[i]?.vp ?? 0;
  }

  let lithoVp = 0;
  for (let i = 0; i < sheet.lithoSymbols.length; i++) {
    lithoVp += LITHO_TRACK[i]?.vp ?? 0;
  }
  const counts: Record<LithoSymbol, number> = {
    halftone: 0,
    pantone: 0,
    calibration: 0,
  };
  sheet.lithoSymbols.forEach((s) => {
    counts[s] += 1;
  });
  const lithoSetCount = Math.min(
    counts.halftone,
    counts.pantone,
    counts.calibration
  );
  lithoVp += lithoSetCount * 7;

  let binderyTrackVp = 0;
  for (let i = 0; i < sheet.binderyCount; i++) {
    binderyTrackVp += BINDERY_TRACK[i]?.vp ?? 0;
  }

  // Two-sided symmetrical neighbor comparison:
  // My rightSpeed vs Right Neighbor's leftSpeed; My leftSpeed vs Left Neighbor's rightSpeed
  const compare = (
    mine: number,
    theirs: number
  ): { res: 'win' | 'tie' | 'loss'; vp: number } => {
    if (mine > theirs) return { res: 'win', vp: 5 };
    if (mine === theirs) return { res: 'tie', vp: 2 };
    return { res: 'loss', vp: -2 };
  };

  const rightComp = compare(sheet.rightSpeed, rightNeighbor.leftSpeed);
  const leftComp = compare(sheet.leftSpeed, leftNeighbor.rightSpeed);
  const neighborCompetitionVp = rightComp.vp + leftComp.vp;

  // Master Printers Gallery (White Die)
  let mastersVp = 0;
  MASTER_SLOTS.forEach((slot) => {
    if (sheet.masterSlots[slot.index]) {
      mastersVp += slot.vp;
      if (slot.lithoSetExtraVp) {
        mastersVp += lithoSetCount * slot.lithoSetExtraVp;
      }
    }
  });

  // Competitive Guild Court (Purple Die)
  const guildCompetitiveHits = [
    sheet.offsetCount >= rightNeighbor.offsetCount &&
      sheet.offsetCount >= leftNeighbor.offsetCount,
    sheet.lithoSymbols.length >= rightNeighbor.lithoSymbols.length &&
      sheet.lithoSymbols.length >= leftNeighbor.lithoSymbols.length,
    sheet.wonderStagesBuilt >= rightNeighbor.wonderStagesBuilt &&
      sheet.wonderStagesBuilt >= leftNeighbor.wonderStagesBuilt,
  ];

  let guildVp = 0;
  GUILD_SLOTS.forEach((slot) => {
    if (sheet.guildSlots[slot.index]) {
      guildVp += slot.baseVp;
      if (guildCompetitiveHits[slot.index]) {
        guildVp += slot.competitiveVp;
      }
    }
  });

  const completedSections = countCompletedSections(sheet);
  const coinsVp = Math.floor(sheet.coins / 3);
  const completionBonusVp = completedSections * 3;
  const bonusExtraVp = sheet.bonusVp;

  const total =
    wonderVp +
    offsetVp +
    salesVp +
    lithoVp +
    binderyTrackVp +
    neighborCompetitionVp +
    mastersVp +
    guildVp +
    coinsVp +
    completionBonusVp +
    bonusExtraVp;

  return {
    wonderVp,
    offsetVp,
    salesVp,
    lithoVp,
    lithoSetCount,
    binderyTrackVp,
    neighborCompetitionVp,
    rightComparison: rightComp.res,
    leftComparison: leftComp.res,
    mastersVp,
    guildVp,
    guildCompetitiveHits,
    coinsVp,
    completionBonusVp,
    bonusExtraVp,
    completedSections,
    total,
  };
}
