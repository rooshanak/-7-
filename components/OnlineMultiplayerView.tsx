'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Dices,
  Globe,
  Link2,
  LogIn,
  LogOut,
  Play,
  Plus,
  Sparkles,
  Users,
  Wifi,
} from 'lucide-react';
import { auth, logOut, signInWithGoogle } from '@/lib/firebase';
import {
  type BonusId,
  PRINT_WONDERS,
  type PlayerSheet,
  RESOURCE_META,
  type RolledDie,
  type SpecialDieColor,
} from '@/lib/game-data';
import {
  type AvailableAction,
  applyActionToSheet,
  applyImmediateBonus,
  applySubActionBonus,
  calculateScoreBreakdown,
  getAvailableActionsForDie,
  getChainBonusSubActions,
  getDieCost,
  getPendingBonusCount,
  getWonderById,
} from '@/lib/game-engine';
import {
  advanceOnlineRoundAsHost,
  createOnlineRoom,
  joinOnlineRoom,
  normalizeRoomCode,
  type OnlineRoomDoc,
  type OnlineSeatDoc,
  sanitizeWorkshopName,
  startOnlineMatch,
  submitSimultaneousMove,
  subscribeToRoom,
  subscribeToSeats,
  updateWaitingSeat,
  WORKSHOP_NAME_MAX_LENGTH,
} from '@/lib/online-rooms';
import { soundFX } from '@/lib/sound';
import { toFa } from '@/lib/utils';
import { FinalScoreModal } from './FinalScoreModal';
import { ForumTray } from './ForumTray';
import { NeighborsStrip } from './NeighborsStrip';
import { RivalInspectorModal } from './RivalInspectorModal';
import { WonderVisual } from './WonderVisual';
import { WorkshopSheet } from './WorkshopSheet';

interface OnlineMultiplayerViewProps {
  defaultWorkshopName: string;
  onDefaultWorkshopNameChange: (name: string) => void;
  initialRoomCode?: string;
  onBackHome: () => void;
  onSaveOnlineHistory: (record: {
    wonderId: string;
    wonderName: string;
    score: number;
    won: boolean;
    rounds: number;
    completedSections: number;
    maxHumans: 2 | 3;
  }) => void;
}

export function OnlineMultiplayerView({
  defaultWorkshopName,
  onDefaultWorkshopNameChange,
  initialRoomCode = '',
  onBackHome,
  onSaveOnlineHistory,
}: OnlineMultiplayerViewProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  // Lobby form state
  const [workshopName, setWorkshopName] = useState(defaultWorkshopName);
  const [createMaxHumans, setCreateMaxHumans] = useState<2 | 3>(2);
  const [selectedWonderId, setSelectedWonderId] = useState<string>(
    PRINT_WONDERS[0].id
  );
  const [joinCodeInput, setJoinCodeInput] = useState(
    normalizeRoomCode(initialRoomCode)
  );
  const [busyAction, setBusyAction] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedFlag, setCopiedFlag] = useState<'code' | 'link' | null>(null);

  // Active room live state
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [room, setRoom] = useState<OnlineRoomDoc | null>(null);
  const [seats, setSeats] = useState<OnlineSeatDoc[]>([]);

  // Local simultaneous turn staging (before committing to Firestore)
  const [selectedDieId, setSelectedDieId] = useState<string | null>(null);
  const [stagedSheet, setStagedSheet] = useState<PlayerSheet | null>(null);
  const [stagedUnlocks, setStagedUnlocks] = useState<SpecialDieColor[]>([]);
  const [stagedSummary, setStagedSummary] = useState<string>('');
  const [activeSubBonus, setActiveSubBonus] = useState<
    'free-track' | 'free-resource' | null
  >(null);
  const [inspectPlayerId, setInspectPlayerId] = useState<string | null>(null);

  const advancingRoundRef = useRef<number>(0);
  const savedFinishedRoomRef = useRef<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Subscribe to room & seats ONLY when authenticated and inside a room
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid || !activeRoomId) return;
    const unsubRoom = subscribeToRoom(activeRoomId, (nextRoom) => {
      setRoom(nextRoom);
    });
    const unsubSeats = subscribeToSeats(activeRoomId, (nextSeats) => {
      setSeats(nextSeats);
    });
    return () => {
      unsubRoom();
      unsubSeats();
    };
  }, [authReady, uid, activeRoomId]);

  const mySeat = useMemo(() => {
    if (!uid) return null;
    return seats.find((s) => s.isHuman && s.uid === uid) ?? null;
  }, [seats, uid]);

  const isHost = Boolean(room && uid && room.hostUid === uid);
  const orderedSeats = useMemo(() => {
    return [0, 1, 2].map((idx) => seats.find((s) => s.seatIndex === idx) ?? null);
  }, [seats]);

  const mySeatIndex = mySeat?.seatIndex ?? 0;
  const rightNeighborSeat = orderedSeats[(mySeatIndex + 1) % 3];
  const leftNeighborSeat = orderedSeats[(mySeatIndex + 2) % 3];

  const hasSubmittedThisRound = Boolean(
    room && mySeat && mySeat.submittedRound >= room.round
  );

  // Active local working sheet (staged if claiming Chain Combo bonus, otherwise synced seat sheet)
  const workingMySheet = stagedSheet ?? mySeat?.sheet ?? null;
  const pendingBonusCount = workingMySheet
    ? getPendingBonusCount(workingMySheet)
    : 0;

  // Reset local turn staging whenever the room advances to a new round
  const currentRoomRound = room?.round ?? 0;
  useEffect(() => {
    queueMicrotask(() => {
      setSelectedDieId(null);
      setStagedSheet(null);
      setStagedUnlocks([]);
      setStagedSummary('');
      setActiveSubBonus(null);
    });
  }, [currentRoomRound, activeRoomId]);

  // Check if ALL human players have submitted the current round -> Host automatically advances round!
  const humanSeats = useMemo(
    () => seats.filter((s) => s.isHuman),
    [seats]
  );
  const allHumansSubmitted = Boolean(
    room &&
      room.status === 'playing' &&
      seats.length === 3 &&
      humanSeats.length === room.maxHumans &&
      humanSeats.every((s) => s.submittedRound === room.round)
  );

  useEffect(() => {
    if (!isHost || !room || !allHumansSubmitted) return;
    if (advancingRoundRef.current === room.round) return;
    advancingRoundRef.current = room.round;

    const timer = window.setTimeout(() => {
      void advanceOnlineRoundAsHost({ room, seats }).catch((err) => {
        advancingRoundRef.current = 0;
        setErrorMessage(
          err instanceof Error ? err.message : 'خطا در شروع دور بعدی اتاق.'
        );
      });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [isHost, allHumansSubmitted, room, seats]);

  // Save finished online match record once
  const roomStatus = room?.status ?? null;
  const roomIdVal = room?.id ?? null;
  useEffect(() => {
    if (
      roomStatus !== 'finished' ||
      !roomIdVal ||
      !mySeat ||
      !rightNeighborSeat ||
      !leftNeighborSeat ||
      !room
    ) {
      return;
    }
    if (savedFinishedRoomRef.current === roomIdVal) return;
    savedFinishedRoomRef.current = roomIdVal;

    const myScore = calculateScoreBreakdown(
      mySeat.sheet,
      rightNeighborSeat.sheet,
      leftNeighborSeat.sheet
    );
    const rScore = calculateScoreBreakdown(
      rightNeighborSeat.sheet,
      leftNeighborSeat.sheet,
      mySeat.sheet
    );
    const lScore = calculateScoreBreakdown(
      leftNeighborSeat.sheet,
      mySeat.sheet,
      rightNeighborSeat.sheet
    );
    const maxTotal = Math.max(myScore.total, rScore.total, lScore.total);
    const wonder = getWonderById(mySeat.sheet.wonderId);

    soundFX.playVictory();
    onSaveOnlineHistory({
      wonderId: wonder.id,
      wonderName: wonder.name,
      score: myScore.total,
      won: myScore.total >= maxTotal,
      rounds: room.round,
      completedSections: myScore.completedSections,
      maxHumans: room.maxHumans,
    });
  }, [
    roomStatus,
    roomIdVal,
    mySeat,
    rightNeighborSeat,
    leftNeighborSeat,
    room,
    onSaveOnlineHistory,
  ]);

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? 'ورود با حساب گوگل تکمیل نشد. لطفاً دوباره امتحان کنید.'
          : 'خطا در ورود به حساب گوگل.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleWorkshopNameChange = (val: string) => {
    const clipped = val.slice(0, WORKSHOP_NAME_MAX_LENGTH);
    setWorkshopName(clipped);
    onDefaultWorkshopNameChange(clipped);
  };

  const handleCreateRoom = async () => {
    if (!uid) return;
    setErrorMessage(null);
    setBusyAction(true);
    try {
      const code = await createOnlineRoom({
        uid,
        workshopName: sanitizeWorkshopName(workshopName, 'چاپخانه میزبان'),
        wonderId: selectedWonderId,
        maxHumans: createMaxHumans,
      });
      advancingRoundRef.current = 0;
      setActiveRoomId(code);
      soundFX.playSelectDie();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'خطا در ساخت اتاق آنلاین.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!uid) return;
    setErrorMessage(null);
    setBusyAction(true);
    try {
      const res = await joinOnlineRoom({
        roomCode: joinCodeInput,
        uid,
        workshopName: sanitizeWorkshopName(workshopName, 'چاپخانه مهمان'),
        preferredWonderId: selectedWonderId,
      });
      advancingRoundRef.current = 0;
      setActiveRoomId(res.roomId);
      soundFX.playSelectDie();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'خطا در ورود به اتاق.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleLobbySaveMySeat = async (nextWonderId: string, nextName?: string) => {
    if (!activeRoomId || !mySeat) return;
    setErrorMessage(null);
    try {
      await updateWaitingSeat({
        roomId: activeRoomId,
        seatIndex: mySeat.seatIndex,
        workshopName: sanitizeWorkshopName(
          nextName ?? workshopName,
          mySeat.name
        ),
        wonderId: nextWonderId,
      });
      soundFX.playSelectDie();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'خطا در ذخیره تغییرات چاپخانه.'
      );
    }
  };

  const handleStartOnlineGame = async () => {
    if (!room || !uid || !isHost) return;
    setErrorMessage(null);
    setBusyAction(true);
    try {
      await startOnlineMatch({
        roomId: room.id,
        hostUid: uid,
        maxHumans: room.maxHumans,
        seats,
      });
      soundFX.playShake();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'خطا در شروع بازی آنلاین.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const copyRoomValue = async (mode: 'code' | 'link') => {
    if (!room) return;
    const text =
      mode === 'code'
        ? room.id
        : `${window.location.origin}${window.location.pathname}?room=${room.id}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFlag(mode);
      window.setTimeout(() => setCopiedFlag(null), 1800);
    } catch {
      setCopiedFlag(null);
    }
  };

  const handleLeaveRoom = () => {
    setActiveRoomId(null);
    setRoom(null);
    setSeats([]);
    setSelectedDieId(null);
    setStagedSheet(null);
    setStagedUnlocks([]);
    setStagedSummary('');
    setActiveSubBonus(null);
    setErrorMessage(null);
    advancingRoundRef.current = 0;
  };

  // Gameplay handlers during simultaneous play
  const selectedDie: RolledDie | null = useMemo(() => {
    if (!room || !selectedDieId) return null;
    return room.forumDice.find((d) => d.id === selectedDieId) ?? null;
  }, [room, selectedDieId]);

  const availableActions: AvailableAction[] = useMemo(() => {
    if (
      !room ||
      room.status !== 'playing' ||
      hasSubmittedThisRound ||
      !workingMySheet ||
      !rightNeighborSeat ||
      !leftNeighborSeat
    ) {
      return [];
    }
    if (pendingBonusCount > 0) {
      if (activeSubBonus) {
        return getChainBonusSubActions(
          workingMySheet,
          activeSubBonus,
          rightNeighborSeat.sheet,
          leftNeighborSeat.sheet
        );
      }
      return [];
    }
    if (!selectedDie) return [];
    return getAvailableActionsForDie(
      workingMySheet,
      selectedDie,
      rightNeighborSeat.sheet,
      leftNeighborSeat.sheet
    );
  }, [
    room,
    hasSubmittedThisRound,
    workingMySheet,
    rightNeighborSeat,
    leftNeighborSeat,
    pendingBonusCount,
    activeSubBonus,
    selectedDie,
  ]);

  const commitFinishedTurn = async (
    finalSheet: PlayerSheet,
    unlocks: SpecialDieColor[],
    summary: string
  ) => {
    if (!room || !mySeat) return;
    setBusyAction(true);
    setErrorMessage(null);
    try {
      await submitSimultaneousMove({
        roomId: room.id,
        seatIndex: mySeat.seatIndex,
        round: room.round,
        nextSheet: finalSheet,
        newlyUnlocked: unlocks,
        lastSummary: summary,
      });
      setStagedSheet(null);
      setSelectedDieId(null);
      setActiveSubBonus(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'خطا در ثبت حرکت شما.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleSelectDie = (die: RolledDie) => {
    if (hasSubmittedThisRound || pendingBonusCount > 0 || busyAction) return;
    soundFX.playSelectDie();
    setSelectedDieId((prev) => (prev === die.id ? null : die.id));
  };

  const handlePass = () => {
    if (
      !room ||
      !workingMySheet ||
      hasSubmittedThisRound ||
      pendingBonusCount > 0 ||
      busyAction
    ) {
      return;
    }
    soundFX.playCoins();
    const updated: PlayerSheet = {
      ...workingMySheet,
      coins: workingMySheet.coins + 3,
      lastActionSummary: 'پاس و دریافت +۳ سکه',
    };
    void commitFinishedTurn(updated, [], 'پاس (+۳ سکه)');
  };

  const handleExecuteAction = (action: AvailableAction) => {
    if (!workingMySheet || hasSubmittedThisRound || busyAction) return;

    // Chain-combo free sub-bonus step
    if (pendingBonusCount > 0 && activeSubBonus) {
      const bonusId = activeSubBonus;
      const result = applySubActionBonus(workingMySheet, bonusId, action);
      const nextWithBonus = result.nextSheet;
      const mergedUnlocks = Array.from(
        new Set([...stagedUnlocks, ...result.newlyUnlocked])
      );
      const combinedSummary = stagedSummary
        ? `${stagedSummary} + کمبو: ${result.summary}`
        : result.summary;

      soundFX.playStamp();
      setActiveSubBonus(null);

      if (getPendingBonusCount(nextWithBonus) > 0) {
        setStagedSheet(nextWithBonus);
        setStagedUnlocks(mergedUnlocks);
        setStagedSummary(combinedSummary);
      } else {
        void commitFinishedTurn(nextWithBonus, mergedUnlocks, combinedSummary);
      }
      return;
    }

    if (!selectedDie) return;
    const dieCost = getDieCost(selectedDie, workingMySheet.trayDiscount);
    const totalCoinCost = dieCost + action.tradeCost;
    if (workingMySheet.coins < totalCoinCost) return;

    const result = applyActionToSheet(workingMySheet, action, totalCoinCost);
    if (action.target.type === 'coins') {
      soundFX.playCoins();
    } else {
      soundFX.playStamp();
    }

    if (getPendingBonusCount(result.nextSheet) > 0) {
      soundFX.playUnlock();
      setStagedSheet(result.nextSheet);
      setStagedUnlocks(result.newlyUnlocked);
      setStagedSummary(result.summary);
      setSelectedDieId(null);
    } else {
      void commitFinishedTurn(
        result.nextSheet,
        result.newlyUnlocked,
        result.summary
      );
    }
  };

  const handleSelectBonusOption = (bonusId: BonusId) => {
    if (!workingMySheet || busyAction) return;
    if (bonusId === 'free-track' || bonusId === 'free-resource') {
      setActiveSubBonus(bonusId);
      soundFX.playSelectDie();
      return;
    }

    const nextWithBonus = applyImmediateBonus(workingMySheet, bonusId);
    const bonusSummary = nextWithBonus.lastActionSummary ?? 'پاداش زنجیره‌ای';
    const combinedSummary = stagedSummary
      ? `${stagedSummary} + ${bonusSummary}`
      : bonusSummary;
    soundFX.playUnlock();

    if (getPendingBonusCount(nextWithBonus) > 0) {
      setStagedSheet(nextWithBonus);
      setStagedSummary(combinedSummary);
    } else {
      void commitFinishedTurn(nextWithBonus, stagedUnlocks, combinedSummary);
    }
  };

  // =========================================================================
  // RENDER 1: Auth Loading or Google Sign-In Gate
  // =========================================================================
  if (!authReady) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 text-center text-sm text-[#54616E]">
        در حال بررسی وضعیت اتصال آنلاین...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white border border-[#DCD7CB] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0077A8]">
                <Globe className="w-4 h-4" />
                <span>بازی آنلاین و همزمان (اینترنت یا وای‌فای مشترک)</span>
              </div>
              <h1 className="text-2xl font-extrabold text-[#18222D]">
                ورود به اتاق بازی همزمان
              </h1>
              <p className="text-sm text-[#4A5563] leading-relaxed">
                در حالت آنلاین، شما و هم‌بازی‌تان روی دو گوشی یا سیستم جداگانه
                وارد یک اتاق با کد ۶ رقمی می‌شوید و همه در هر دور{' '}
                <strong>به‌صورت همزمان</strong> از سینی مشترک تاس انتخاب می‌کنید
                (هم روی اینترنت و هم روی یک شبکه وای‌فای محلی کار می‌کند).
              </p>
            </div>
          </div>

          {errorMessage && (
            <div className="rounded-xl border border-[#F2C6D2] bg-[#FCEFF3] px-4 py-3 text-xs font-semibold text-[#BD224E]">
              {errorMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={authBusy}
              onClick={handleGoogleSignIn}
              className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-[#18222D] hover:bg-[#0077A8] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              {authBusy ? 'در حال ورود...' : 'ورود با حساب گوگل برای بازی آنلاین'}
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-lg border border-[#CFCAC0] bg-[#FAF9F5] hover:bg-[#EFECE4] text-[#18222D] text-sm font-semibold transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              بازگشت به خانه
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER 2: Create or Join Room Lobby Entry
  // =========================================================================
  if (!activeRoomId || !room) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-white border border-[#DCD7CB] rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0077A8]">
              <Wifi className="w-4 h-4" />
              <span>بازی آنلاین همزمان · ۲ یا ۳ نفره روی دستگاه‌های جداگانه</span>
            </div>
            <h1 className="text-2xl font-extrabold text-[#18222D]">
              ساخت اتاق جدید یا ورود با کد دعوت
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void logOut()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CFCAC0] bg-[#FAF9F5] hover:bg-[#EFECE4] text-xs font-semibold text-[#4A5563] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              خروج از حساب
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CFCAC0] bg-white hover:bg-[#FAF9F5] text-xs font-semibold text-[#18222D] cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              خانه
            </button>
          </div>
        </div>

        {/* Custom Printing House Name Input */}
        <div className="bg-white border border-[#DCD7CB] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <label
              htmlFor="online-workshop-name"
              className="text-sm font-bold text-[#18222D] block"
            >
              نام چاپخانه شما در بازی آنلاین
            </label>
            <p className="text-xs text-[#54616E] mt-0.5">
              این نام روی برگه شما، نوار همسایه‌ها و جدول امتیاز نهایی نمایش
              داده می‌شود.
            </p>
          </div>
          <input
            id="online-workshop-name"
            type="text"
            value={workshopName}
            onChange={(e) => handleWorkshopNameChange(e.target.value)}
            maxLength={WORKSHOP_NAME_MAX_LENGTH}
            placeholder="مثلاً: چاپخانه افست پارس"
            className="px-3.5 py-2.5 rounded-lg border border-[#CFCAC0] bg-[#FAF9F5] text-sm font-semibold text-[#18222D] w-full sm:w-72 focus:outline-2 focus:outline-[#0077A8]"
          />
        </div>

        {errorMessage && (
          <div className="rounded-xl border border-[#F2C6D2] bg-[#FCEFF3] px-4 py-3 text-xs font-semibold text-[#BD224E]">
            {errorMessage}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Card A: Create Room */}
          <div className="bg-white border border-[#DCD7CB] rounded-2xl p-6 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[#18222D]">
                <Plus className="w-5 h-5 text-[#0077A8]" />
                <h2 className="text-lg font-bold">ساخت اتاق جدید (میزبان)</h2>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-[#54616E] block">
                  تعداد بازیکنان آنلاین:
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  {([2, 3] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setCreateMaxHumans(cnt)}
                      className={`px-3.5 py-2.5 rounded-xl border text-right transition-colors cursor-pointer ${
                        createMaxHumans === cnt
                          ? 'bg-[#18222D] border-[#18222D] text-white'
                          : 'bg-[#FAF9F5] border-[#DCD7CB] text-[#18222D] hover:bg-[#F0EDE5]'
                      }`}
                    >
                      <div className="text-sm font-bold">
                        {cnt === 2 ? '۲ نفره آنلاین' : '۳ نفره آنلاین'}
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          createMaxHumans === cnt
                            ? 'text-[#CBD5E1]'
                            : 'text-[#64748B]'
                        }`}
                      >
                        {cnt === 2
                          ? 'شما + هم‌بازی + ۱ همسایه هوشمند'
                          : '۳ چاپخانه واقعی در یک اتاق'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-[#54616E] block">
                  شاهکار چاپی انتخابی شما:
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {PRINT_WONDERS.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setSelectedWonderId(w.id)}
                      className={`px-3 py-2 rounded-lg border text-right text-xs font-bold transition-colors cursor-pointer truncate ${
                        selectedWonderId === w.id
                          ? 'bg-[#E7F5FB] border-[#0077A8] text-[#00587A]'
                          : 'bg-[#FAF9F5] border-[#E2DDD1] text-[#334155] hover:border-[#BDB7A8]'
                      }`}
                    >
                      {w.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={busyAction}
              onClick={handleCreateRoom}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-[#18222D] hover:bg-[#0077A8] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              <Dices className="w-4 h-4" />
              {busyAction ? 'در حال ساخت اتاق...' : 'ساخت اتاق و دریافت کد ۶ رقمی'}
            </button>
          </div>

          {/* Card B: Join Room by Code */}
          <div className="bg-white border border-[#DCD7CB] rounded-2xl p-6 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[#18222D]">
                <Users className="w-5 h-5 text-[#157A56]" />
                <h2 className="text-lg font-bold">ورود به اتاق هم‌بازی</h2>
              </div>
              <p className="text-sm text-[#4A5563] leading-relaxed">
                کد ۶ کاراکتری که میزبان برایتان فرستاده را وارد کنید تا مستقیم
                وارد همان اتاق شوید. بعد از ورود می‌توانید شاهکار چاپی خودتان را
                هم عوض کنید.
              </p>

              <div className="space-y-2">
                <label
                  htmlFor="join-room-code-input"
                  className="text-xs font-semibold text-[#54616E] block"
                >
                  کد اتاق (۶ کاراکتر):
                </label>
                <input
                  id="join-room-code-input"
                  type="text"
                  dir="ltr"
                  value={joinCodeInput}
                  onChange={(e) =>
                    setJoinCodeInput(normalizeRoomCode(e.target.value))
                  }
                  placeholder="مثلاً: PR74K2"
                  maxLength={6}
                  className="w-full px-4 py-3 rounded-xl border border-[#CFCAC0] bg-[#FAF9F5] text-center text-xl font-extrabold tracking-[0.28em] text-[#18222D] uppercase focus:outline-2 focus:outline-[#157A56]"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={busyAction || joinCodeInput.length !== 6}
              onClick={handleJoinRoom}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-[#157A56] hover:bg-[#116446] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              {busyAction ? 'در حال اتصال...' : 'ورود به اتاق بازی'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER 3: Waiting Room (Share Code & Customize Name / Wonder)
  // =========================================================================
  if (room.status === 'waiting') {
    const canStart = isHost && humanSeats.length === room.maxHumans;
    const takenByOthers = new Set(
      seats
        .filter((s) => s.uid !== uid)
        .map((s) => s.wonderId)
    );

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-[#18222D] text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="text-xs text-[#94A3B8]">
              اتاق انتظار بازی آنلاین همزمان ({toFa(room.maxHumans)} نفره)
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-[#CBD5E1]">کد اتاق:</span>
              <span
                dir="ltr"
                className="text-3xl font-extrabold tracking-[0.24em] text-[#F5CB74] tabular-nums"
              >
                {room.id}
              </span>
            </div>
            <p className="text-xs text-[#CBD5E1]">
              این کد یا لینک دعوت را برای هم‌بازی خود بفرستید تا روی گوشی یا
              کامپیوتر خودش وارد شود.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void copyRoomValue('code')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#273545] hover:bg-[#324459] text-xs font-bold text-white cursor-pointer"
            >
              {copiedFlag === 'code' ? (
                <Check className="w-3.5 h-3.5 text-[#59C999]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedFlag === 'code' ? 'کد کپی شد' : 'کپی کد اتاق'}
            </button>
            <button
              type="button"
              onClick={() => void copyRoomValue('link')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0077A8] hover:bg-[#0089C2] text-xs font-bold text-white cursor-pointer"
            >
              {copiedFlag === 'link' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Link2 className="w-3.5 h-3.5" />
              )}
              {copiedFlag === 'link' ? 'لینک کپی شد' : 'کپی لینک دعوت'}
            </button>
            <button
              type="button"
              onClick={handleLeaveRoom}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#3B4D61] hover:bg-[#243242] text-xs font-semibold text-[#CBD5E1] cursor-pointer"
            >
              خروج از اتاق
            </button>
          </div>
        </div>

        {errorMessage && (
          <div className="rounded-xl border border-[#F2C6D2] bg-[#FCEFF3] px-4 py-3 text-xs font-semibold text-[#BD224E]">
            {errorMessage}
          </div>
        )}

        {/* Joined Players Roster */}
        <div className="bg-white border border-[#DCD7CB] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#18222D]">
              چاپخانه‌های حاضر در اتاق ({toFa(humanSeats.length)} از{' '}
              {toFa(room.maxHumans)})
            </h2>
            <span className="text-xs text-[#54616E]">
              {humanSeats.length < room.maxHumans
                ? 'منتظر پیوستن هم‌بازی...'
                : 'همه بازیکنان آماده‌اند!'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[0, 1, 2].map((idx) => {
              const seat = orderedSeats[idx];
              const isAiSlot = room.maxHumans === 2 && idx === 2;
              if (isAiSlot) {
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-dashed border-[#CFCAC0] bg-[#FAF9F5] p-4 space-y-1"
                  >
                    <div className="text-xs font-bold text-[#64748B]">
                      صندلی ۳ · همسایه هوشمند
                    </div>
                    <div className="text-sm font-bold text-[#334155]">
                      چاپخانه سپهر (خودکار)
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      برای تکمیل رقابت راست و چپ
                    </div>
                  </div>
                );
              }
              if (!seat) {
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-dashed border-[#CFCAC0] bg-[#FAF9F5] p-4 flex items-center gap-2.5 text-xs text-[#64748B]"
                  >
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>در انتظار ورود بازیکن {toFa(idx + 1)}...</span>
                  </div>
                );
              }

              const w = getWonderById(seat.wonderId);
              const isMe = seat.uid === uid;
              return (
                <div
                  key={idx}
                  className={`rounded-xl border p-4 space-y-1.5 ${
                    isMe
                      ? 'bg-[#FFFDF5] border-[#0077A8]'
                      : 'bg-white border-[#DCD7CB]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-[#54616E]">
                    <span>
                      بازیکن {toFa(idx + 1)} {idx === 0 ? '· میزبان' : ''}
                    </span>
                    {isMe && (
                      <span className="font-bold text-[#0077A8]">شما</span>
                    )}
                  </div>
                  <div className="text-sm font-extrabold text-[#18222D]">
                    {seat.name}
                  </div>
                  <div className="text-xs text-[#4A5563]">
                    شاهکار: {w.name}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* My Seat Customizer inside Lobby */}
        {mySeat && (
          <div className="bg-white border border-[#DCD7CB] rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#18222D]">
                  تنظیم نام چاپخانه و شاهکار چاپی شما
                </h3>
                <p className="text-xs text-[#54616E]">
                  پیش از شروع بازی می‌توانید نام و شاهکار خود را تغییر دهید.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={workshopName}
                  onChange={(e) => handleWorkshopNameChange(e.target.value)}
                  onBlur={() =>
                    void handleLobbySaveMySeat(mySeat.wonderId, workshopName)
                  }
                  maxLength={WORKSHOP_NAME_MAX_LENGTH}
                  className="px-3 py-2 rounded-lg border border-[#CFCAC0] bg-[#FAF9F5] text-sm font-semibold text-[#18222D] w-52 focus:outline-2 focus:outline-[#0077A8]"
                />
                <button
                  type="button"
                  onClick={() =>
                    void handleLobbySaveMySeat(mySeat.wonderId, workshopName)
                  }
                  className="px-3.5 py-2 rounded-lg bg-[#18222D] hover:bg-[#0077A8] text-white text-xs font-bold cursor-pointer"
                >
                  ذخیره نام
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {PRINT_WONDERS.map((w) => {
                const isMine = mySeat.wonderId === w.id;
                const taken = takenByOthers.has(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    disabled={taken}
                    onClick={() => void handleLobbySaveMySeat(w.id)}
                    className={`text-right rounded-xl overflow-hidden border transition-all flex flex-col ${
                      isMine
                        ? 'border-[#0077A8] ring-2 ring-[#0077A8]/30 bg-[#F4FAFD] cursor-pointer'
                        : taken
                          ? 'border-[#E5E1D8] opacity-50 cursor-not-allowed bg-white'
                          : 'border-[#DCD7CB] hover:border-[#A8A397] bg-white cursor-pointer'
                    }`}
                  >
                    <WonderVisual wonder={w} className="w-full aspect-16/9" />
                    <div className="p-2.5 space-y-0.5">
                      <div className="text-xs font-bold text-[#18222D] truncate">
                        {w.name}
                      </div>
                      <div className="text-[11px] text-[#54616E]">
                        {taken
                          ? 'انتخاب‌شده'
                          : `شروع: ${RESOURCE_META[w.startingResource].shortName}`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Host Start Button or Guest Waiting Note */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#DCD7CB] rounded-2xl p-5">
          {isHost ? (
            <>
              <div className="text-sm text-[#4A5563]">
                {canStart
                  ? 'همه بازیکنان وارد اتاق شدند؛ برای تکان دادن سینی دور اول کلیک کنید.'
                  : `منتظر ورود ${toFa(room.maxHumans - humanSeats.length)} بازیکن دیگر برای شروع بازی...`}
              </div>
              <button
                type="button"
                disabled={!canStart || busyAction}
                onClick={handleStartOnlineGame}
                className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-xl bg-[#157A56] hover:bg-[#116446] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                <Dices className="w-4 h-4" />
                {busyAction ? 'در حال شروع...' : 'شروع بازی آنلاین همزمان'}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#18222D]">
              <Clock className="w-4 h-4 text-[#0077A8]" />
              <span>
                شما وارد اتاق شدید؛ به محض کلیک میزبان روی دکمه شروع، بازی
                به‌صورت همزمان آغاز می‌شود.
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER 4: Active Simultaneous Playing Room (or Finished)
  // =========================================================================
  if (!mySeat || !workingMySheet || !rightNeighborSeat || !leftNeighborSeat) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 text-center text-sm text-[#54616E]">
        در حال همگام‌سازی برگه چاپخانه‌ها...
      </div>
    );
  }

  const myScore = calculateScoreBreakdown(
    workingMySheet,
    rightNeighborSeat.sheet,
    leftNeighborSeat.sheet
  );

  const finalModalPlayers = [mySeat, rightNeighborSeat, leftNeighborSeat].map(
    (seat, i, arr) => ({
      sheet: seat.sheet,
      breakdown: calculateScoreBreakdown(
        seat.sheet,
        arr[(i + 1) % 3].sheet,
        arr[(i + 2) % 3].sheet
      ),
    })
  );

  const inspectedEntry = inspectPlayerId
    ? finalModalPlayers.find((p) => p.sheet.id === inspectPlayerId) ?? null
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Live Simultaneous Room Header Bar */}
      <div className="bg-white border border-[#DCD7CB] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="font-extrabold text-[#18222D] tabular-nums">
            دور {toFa(room.round)}
          </span>
          <span aria-hidden="true" className="text-[#CBC6BA]">
            ·
          </span>
          <span className="text-xs font-bold text-[#0077A8]">
            اتاق آنلاین{' '}
            <span dir="ltr" className="font-mono tracking-wider">
              {room.id}
            </span>
          </span>
          <span aria-hidden="true" className="text-[#CBC6BA]">
            ·
          </span>
          <span className="text-xs text-[#4A5563]">
            چاپخانه شما: <strong className="text-[#18222D]">{workingMySheet.name}</strong>
          </span>
          {room.isFinalTurnActive && (
            <>
              <span aria-hidden="true" className="text-[#CBC6BA]">
                ·
              </span>
              <span className="font-bold text-[#BD224E] text-xs">
                دور پایانی ({room.finalTurnTriggeredBy})
              </span>
            </>
          )}
        </div>

        {/* Simultaneous Player Readiness Indicators */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {humanSeats.map((s) => {
            const done = s.submittedRound >= room.round;
            return (
              <span
                key={s.seatIndex}
                className={`inline-flex items-center gap-1 font-semibold ${
                  done ? 'text-[#157A56]' : 'text-[#64748B]'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <Clock className="w-3.5 h-3.5" />
                )}
                <span>{s.name}</span>
              </span>
            );
          })}
          <button
            type="button"
            onClick={handleLeaveRoom}
            className="text-xs font-semibold text-[#64748B] hover:text-[#BD224E] cursor-pointer pr-2 border-r border-[#E2DDD1]"
          >
            خروج
          </button>
        </div>
      </div>

      {/* Live Notice Banner */}
      <div
        className={`rounded-xl border px-4 py-3 text-sm flex items-center gap-2.5 ${
          hasSubmittedThisRound && room.status === 'playing'
            ? 'bg-[#E9F5EE] border-[#59A97E] text-[#115E42]'
            : room.isFinalTurnActive
              ? 'bg-[#FCEFF3] border-[#F2C6D2] text-[#BD224E]'
              : 'bg-white border-[#DCD7CB] text-[#18222D]'
        }`}
      >
        <Sparkles className="w-4 h-4 shrink-0 text-[#C6831B]" />
        <span className="font-medium">
          {hasSubmittedThisRound && room.status === 'playing'
            ? `حرکت شما در دور ${toFa(room.round)} ثبت شد! به محض ثبت حرکت سایر هم‌بازی‌ها، سینی دور بعدی خودکار تکان داده می‌شود...`
            : room.bannerNotice}
        </span>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-[#F2C6D2] bg-[#FCEFF3] px-4 py-3 text-xs font-semibold text-[#BD224E]">
          {errorMessage}
        </div>
      )}

      {/* Shared Forum Dice Tray */}
      <ForumTray
        forumDice={room.forumDice}
        globalUnlockedSpecials={room.globalUnlockedSpecials}
        activePlayer={workingMySheet}
        selectedDieId={selectedDieId}
        phase={
          hasSubmittedThisRound
            ? 'RESOLVING'
            : pendingBonusCount > 0
              ? 'BONUS_PICK'
              : 'SELECT_DIE'
        }
        shakeCount={room.round}
        onShake={() => {}}
        onSelectDie={handleSelectDie}
        onPass={handlePass}
      />

      {/* Right & Left Neighbors Strip */}
      <NeighborsStrip
        activePlayer={workingMySheet}
        rightNeighbor={rightNeighborSeat.sheet}
        leftNeighbor={leftNeighborSeat.sheet}
        onInspectPlayer={(id) => setInspectPlayerId(id)}
      />

      {/* Interactive Player Workshop Sheet */}
      <WorkshopSheet
        sheet={workingMySheet}
        rightNeighbor={rightNeighborSeat.sheet}
        leftNeighbor={leftNeighborSeat.sheet}
        score={myScore}
        selectedDie={hasSubmittedThisRound ? null : selectedDie}
        availableActions={availableActions}
        pendingBonusCount={hasSubmittedThisRound ? 0 : pendingBonusCount}
        activeSubBonus={activeSubBonus}
        onExecuteAction={handleExecuteAction}
        onSelectBonusOption={handleSelectBonusOption}
        onCancelSubBonus={() => setActiveSubBonus(null)}
      />

      {/* Neighbor Inspector Modal */}
      {inspectedEntry && (
        <RivalInspectorModal
          sheet={inspectedEntry.sheet}
          score={inspectedEntry.breakdown}
          onClose={() => setInspectPlayerId(null)}
        />
      )}

      {/* Online Match Finished Scoreboard */}
      {room.status === 'finished' && (
        <FinalScoreModal
          players={finalModalPlayers}
          rounds={room.round}
          mode={room.maxHumans === 2 ? '2p' : '3p'}
          onPlayAgain={handleLeaveRoom}
          onBackHome={() => {
            handleLeaveRoom();
            onBackHome();
          }}
        />
      )}
    </div>
  );
}
