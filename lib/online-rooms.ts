'use client';

import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestore-errors';
import {
  PRINT_WONDERS,
  type PlayerSheet,
  type RolledDie,
  type SpecialDieColor,
} from './game-data';
import {
  calculateScoreBreakdown,
  countCompletedSections,
  createInitialSheet,
  runRivalTurn,
  shakeForumDice,
} from './game-engine';
import { toFa } from './utils';

export type RoomStatus = 'waiting' | 'playing' | 'finished';
export type RoomPhase = 'NEED_SHAKE' | 'SELECTING' | 'FINISHED';

export interface OnlineRoomDoc {
  id: string;
  hostUid: string;
  status: RoomStatus;
  maxHumans: 2 | 3;
  participantUids: string[];
  round: number;
  phase: RoomPhase;
  forumDice: RolledDie[];
  globalUnlockedSpecials: SpecialDieColor[];
  isFinalTurnActive: boolean;
  finalTurnTriggeredBy: string;
  bannerNotice: string;
  winnerName: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OnlineSeatDoc {
  seatIndex: 0 | 1 | 2;
  uid: string;
  isHuman: boolean;
  name: string;
  wonderId: string;
  submittedRound: number;
  newlyUnlocked: SpecialDieColor[];
  lastSummary: string;
  sheet: PlayerSheet;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SPECIAL_DIE_NAMES: Record<SpecialDieColor, string> = {
  white: 'تاس سفید استادکاران',
  black: 'تاس مشکی جوکر',
  purple: 'تاس بنفش انجمن صنفی',
};

export const WORKSHOP_NAME_MAX_LENGTH = 32;

export function sanitizeWorkshopName(raw: string, fallback: string): string {
  const trimmed = raw.trim().slice(0, WORKSHOP_NAME_MAX_LENGTH);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return code;
}

function sanitizeSheetForFirestore(sheet: PlayerSheet): PlayerSheet {
  return {
    id: sheet.id,
    name: sanitizeWorkshopName(sheet.name, 'چاپخانه'),
    isHuman: Boolean(sheet.isHuman),
    wonderId: sheet.wonderId,
    coins: sheet.coins,
    trayDiscount: sheet.trayDiscount,
    resources: {
      paper: sheet.resources.paper ?? 0,
      ink: sheet.resources.ink ?? 0,
      plate: sheet.resources.plate ?? 0,
      coating: sheet.resources.coating ?? 0,
    },
    unlockedDice: [...sheet.unlockedDice],
    wonderStagesBuilt: sheet.wonderStagesBuilt,
    offsetCount: sheet.offsetCount,
    salesCount: sheet.salesCount,
    lithoSymbols: [...sheet.lithoSymbols],
    binderyCount: sheet.binderyCount,
    rightSpeed: sheet.rightSpeed,
    leftSpeed: sheet.leftSpeed,
    masterSlots: [...sheet.masterSlots],
    guildSlots: [...sheet.guildSlots],
    usedBonuses: [...sheet.usedBonuses],
    claimedSectionCount: sheet.claimedSectionCount,
    bonusVp: sheet.bonusVp,
    lastActionSummary: (sheet.lastActionSummary ?? '').slice(0, 160),
  };
}

export async function createOnlineRoom(params: {
  uid: string;
  workshopName: string;
  wonderId: string;
  maxHumans: 2 | 3;
}): Promise<string> {
  const roomId = generateRoomCode();
  const safeName = sanitizeWorkshopName(params.workshopName, 'چاپخانه میزبان');
  const roomRef = doc(db, 'rooms', roomId);
  const seat0Ref = doc(db, 'rooms', roomId, 'seats', 'seat_0');

  const initialSheet = sanitizeSheetForFirestore(
    createInitialSheet('seat_0', safeName, params.wonderId, true)
  );

  const batch = writeBatch(db);
  batch.set(roomRef, {
    hostUid: params.uid,
    status: 'waiting',
    maxHumans: params.maxHumans,
    participantUids: [params.uid],
    round: 1,
    phase: 'NEED_SHAKE',
    forumDice: [],
    globalUnlockedSpecials: [],
    isFinalTurnActive: false,
    finalTurnTriggeredBy: '',
    bannerNotice: 'اتاق ساخته شد؛ کد اتاق را برای هم‌بازی خود بفرستید.',
    winnerName: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(seat0Ref, {
    seatIndex: 0,
    uid: params.uid,
    isHuman: true,
    name: safeName,
    wonderId: params.wonderId,
    submittedRound: 0,
    newlyUnlocked: [],
    lastSummary: '',
    sheet: initialSheet,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return roomId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `rooms/${roomId}`);
  }
}

export async function joinOnlineRoom(params: {
  roomCode: string;
  uid: string;
  workshopName: string;
  preferredWonderId: string;
}): Promise<{ roomId: string; seatIndex: 0 | 1 | 2 }> {
  const roomId = normalizeRoomCode(params.roomCode);
  if (roomId.length !== 6) {
    throw new Error('کد اتاق باید دقیقاً ۶ کاراکتر حروف انگلیسی و عدد باشد.');
  }

  const roomPath = `rooms/${roomId}`;
  const roomRef = doc(db, 'rooms', roomId);
  let roomSnap;
  try {
    roomSnap = await getDoc(roomRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, roomPath);
  }

  if (!roomSnap.exists()) {
    throw new Error('اتاقی با این کد پیدا نشد. کد ۶ رقمی را دوباره بررسی کنید.');
  }

  const roomData = roomSnap.data() as Omit<OnlineRoomDoc, 'id'>;

  // Idempotent rejoin if already a participant
  const existingIdx = roomData.participantUids.indexOf(params.uid);
  if (existingIdx !== -1) {
    return { roomId, seatIndex: existingIdx as 0 | 1 | 2 };
  }

  if (roomData.status !== 'waiting') {
    throw new Error('این بازی قبلاً شروع شده یا به پایان رسیده است.');
  }

  if (roomData.participantUids.length >= roomData.maxHumans) {
    throw new Error('ظرفیت این اتاق تکمیل شده است.');
  }

  // Inspect existing seats to avoid duplicate Wonders
  const seatsPath = `rooms/${roomId}/seats`;
  let seatsSnap;
  try {
    seatsSnap = await getDocs(collection(db, 'rooms', roomId, 'seats'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, seatsPath);
  }

  const takenWonders = new Set<string>();
  seatsSnap.docs.forEach((d) => {
    const s = d.data() as OnlineSeatDoc;
    takenWonders.add(s.wonderId);
  });

  const chosenWonderId = takenWonders.has(params.preferredWonderId)
    ? PRINT_WONDERS.find((w) => !takenWonders.has(w.id))?.id ??
      PRINT_WONDERS[1].id
    : params.preferredWonderId;

  const newSeatIndex = roomData.participantUids.length as 1 | 2;
  const seatId = `seat_${newSeatIndex}`;
  const safeName = sanitizeWorkshopName(
    params.workshopName,
    newSeatIndex === 1 ? 'چاپخانه دوم' : 'چاپخانه سوم'
  );

  const initialSheet = sanitizeSheetForFirestore(
    createInitialSheet(seatId, safeName, chosenWonderId, true)
  );

  const batch = writeBatch(db);
  batch.update(roomRef, {
    participantUids: [...roomData.participantUids, params.uid],
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'rooms', roomId, 'seats', seatId), {
    seatIndex: newSeatIndex,
    uid: params.uid,
    isHuman: true,
    name: safeName,
    wonderId: chosenWonderId,
    submittedRound: 0,
    newlyUnlocked: [],
    lastSummary: '',
    sheet: initialSheet,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { roomId, seatIndex: newSeatIndex };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${roomPath}/seats/${seatId}`);
  }
}

export async function updateWaitingSeat(params: {
  roomId: string;
  seatIndex: 0 | 1 | 2;
  workshopName: string;
  wonderId: string;
}): Promise<void> {
  const seatId = `seat_${params.seatIndex}`;
  const seatPath = `rooms/${params.roomId}/seats/${seatId}`;
  const safeName = sanitizeWorkshopName(
    params.workshopName,
    `چاپخانه ${toFa(params.seatIndex + 1)}`
  );
  const freshSheet = sanitizeSheetForFirestore(
    createInitialSheet(seatId, safeName, params.wonderId, true)
  );

  try {
    await updateDoc(doc(db, 'rooms', params.roomId, 'seats', seatId), {
      name: safeName,
      wonderId: params.wonderId,
      sheet: freshSheet,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, seatPath);
  }
}

export async function startOnlineMatch(params: {
  roomId: string;
  hostUid: string;
  maxHumans: 2 | 3;
  seats: OnlineSeatDoc[];
}): Promise<void> {
  const roomRef = doc(db, 'rooms', params.roomId);
  const dice = shakeForumDice([]);
  const batch = writeBatch(db);

  // If 2P online room, create the 3rd neighbor as an AI printing house so left/right competition works identically
  if (params.maxHumans === 2 && !params.seats.some((s) => s.seatIndex === 2)) {
    const takenWonders = new Set(params.seats.map((s) => s.wonderId));
    const aiWonder =
      PRINT_WONDERS.find((w) => !takenWonders.has(w.id)) ?? PRINT_WONDERS[2];
    const aiName = 'چاپخانه سپهر (رقیب هوشمند)';
    const aiSheet = sanitizeSheetForFirestore(
      createInitialSheet('seat_2', aiName, aiWonder.id, false)
    );

    batch.set(doc(db, 'rooms', params.roomId, 'seats', 'seat_2'), {
      seatIndex: 2,
      uid: params.hostUid,
      isHuman: false,
      name: aiName,
      wonderId: aiWonder.id,
      submittedRound: 0,
      newlyUnlocked: [],
      lastSummary: '',
      sheet: aiSheet,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.update(roomRef, {
    status: 'playing',
    phase: 'SELECTING',
    forumDice: dice,
    bannerNotice:
      'بازی همزمان شروع شد! همه بازیکنان همزمان تاس دور ۱ را انتخاب می‌کنند.',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${params.roomId}`);
  }
}

export async function submitSimultaneousMove(params: {
  roomId: string;
  seatIndex: 0 | 1 | 2;
  round: number;
  nextSheet: PlayerSheet;
  newlyUnlocked: SpecialDieColor[];
  lastSummary: string;
}): Promise<void> {
  const seatId = `seat_${params.seatIndex}`;
  const seatPath = `rooms/${params.roomId}/seats/${seatId}`;

  try {
    await updateDoc(doc(db, 'rooms', params.roomId, 'seats', seatId), {
      sheet: sanitizeSheetForFirestore(params.nextSheet),
      submittedRound: params.round,
      newlyUnlocked: Array.from(new Set(params.newlyUnlocked)).slice(0, 3),
      lastSummary: params.lastSummary.slice(0, 160),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, seatPath);
  }
}

export async function advanceOnlineRoundAsHost(params: {
  room: OnlineRoomDoc;
  seats: OnlineSeatDoc[];
}): Promise<void> {
  const { room, seats } = params;
  const orderedSeats = [0, 1, 2].map(
    (idx) => seats.find((s) => s.seatIndex === idx)!
  );
  if (orderedSeats.some((s) => !s)) return;

  const workingSheets: PlayerSheet[] = orderedSeats.map((s) => s.sheet);
  const allNewUnlocks: SpecialDieColor[] = [];
  orderedSeats.forEach((s) => {
    if (s.isHuman && s.newlyUnlocked.length > 0) {
      allNewUnlocks.push(...s.newlyUnlocked);
    }
  });

  const batch = writeBatch(db);
  const roomRef = doc(db, 'rooms', room.id);

  // Run AI 3rd neighbor turn if seat 2 is AI
  const seat2 = orderedSeats[2];
  if (!seat2.isHuman) {
    const aiRes = runRivalTurn(
      workingSheets[2],
      room.forumDice,
      workingSheets[0],
      workingSheets[1],
      'litho-wonder'
    );
    workingSheets[2] = aiRes.nextSheet;
    allNewUnlocks.push(...aiRes.newlyUnlocked);

    batch.update(doc(db, 'rooms', room.id, 'seats', 'seat_2'), {
      sheet: sanitizeSheetForFirestore(aiRes.nextSheet),
      submittedRound: room.round,
      newlyUnlocked: Array.from(new Set(aiRes.newlyUnlocked)).slice(0, 3),
      lastSummary: (aiRes.nextSheet.lastActionSummary ?? '').slice(0, 160),
      updatedAt: serverTimestamp(),
    });
  }

  const trulyNewGlobal = Array.from(new Set(allNewUnlocks)).filter(
    (c) => !room.globalUnlockedSpecials.includes(c)
  );
  const nextGlobalUnlocks: SpecialDieColor[] =
    trulyNewGlobal.length > 0
      ? [...room.globalUnlockedSpecials, ...trulyNewGlobal].slice(0, 3)
      : room.globalUnlockedSpecials;

  // If this WAS the final round, finish the room!
  if (room.isFinalTurnActive) {
    const scores = [0, 1, 2].map((i) =>
      calculateScoreBreakdown(
        workingSheets[i],
        workingSheets[(i + 1) % 3],
        workingSheets[(i + 2) % 3]
      )
    );
    let bestIdx = 0;
    for (let i = 1; i < 3; i++) {
      if (scores[i].total > scores[bestIdx].total) bestIdx = i;
    }
    const winnerName = sanitizeWorkshopName(
      workingSheets[bestIdx].name,
      'برنده'
    );

    batch.update(roomRef, {
      status: 'finished',
      phase: 'FINISHED',
      globalUnlockedSpecials: nextGlobalUnlocks,
      isFinalTurnActive: true,
      finalTurnTriggeredBy: room.finalTurnTriggeredBy.slice(0, 40),
      winnerName: winnerName.slice(0, 40),
      bannerNotice: `بازی به پایان رسید! برنده: ${winnerName} با ${toFa(scores[bestIdx].total)} امتیاز`.slice(
        0,
        240
      ),
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `rooms/${room.id}`);
    }
  }

  // Otherwise check 3-Completed-Sections End-Game Trigger
  let triggerName = room.finalTurnTriggeredBy;
  if (!triggerName) {
    for (const sh of workingSheets) {
      if (countCompletedSections(sh) >= 3) {
        triggerName = sh.name.slice(0, 40);
        break;
      }
    }
  }

  const nextRound = Math.min(60, room.round + 1);
  const nextDice = shakeForumDice(nextGlobalUnlocks);
  const unlockMsg =
    trulyNewGlobal.length > 0
      ? ` · وارد سینی شد: ${trulyNewGlobal.map((c) => SPECIAL_DIE_NAMES[c]).join(' و ')}`
      : '';

  const notice = triggerName
    ? `زنگ دور پایانی! ${triggerName} سه بخش کامل کرد. همه بازیکنان فقط ۱ دور نهایی فرصت دارند${unlockMsg}`
    : `دور ${toFa(nextRound)} شروع شد! همه همزمان تاس خود را انتخاب کنید${unlockMsg}`;

  batch.update(roomRef, {
    round: nextRound,
    phase: 'SELECTING',
    forumDice: nextDice,
    globalUnlockedSpecials: nextGlobalUnlocks,
    isFinalTurnActive: Boolean(triggerName),
    finalTurnTriggeredBy: triggerName.slice(0, 40),
    bannerNotice: notice.slice(0, 240),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${room.id}`);
  }
}

export function subscribeToRoom(
  roomId: string,
  onRoom: (room: OnlineRoomDoc | null) => void
): () => void {
  const path = `rooms/${roomId}`;
  return onSnapshot(
    doc(db, 'rooms', roomId),
    (snap) => {
      if (!snap.exists()) {
        onRoom(null);
        return;
      }
      onRoom({ id: snap.id, ...(snap.data() as Omit<OnlineRoomDoc, 'id'>) });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeToSeats(
  roomId: string,
  onSeats: (seats: OnlineSeatDoc[]) => void
): () => void {
  const path = `rooms/${roomId}/seats`;
  return onSnapshot(
    collection(db, 'rooms', roomId, 'seats'),
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as OnlineSeatDoc)
        .sort((a, b) => a.seatIndex - b.seatIndex);
      onSeats(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
