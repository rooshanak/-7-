'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Check,
  Dices,
  Globe,
  History,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trash2,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import {
  BonusId,
  GameHistoryRecord,
  GameMode,
  PRINT_WONDERS,
  PlayerSheet,
  RESOURCE_META,
  RolledDie,
  SpecialDieColor,
} from '@/lib/game-data';
import {
  AvailableAction,
  applyActionToSheet,
  applyImmediateBonus,
  applySubActionBonus,
  calculateScoreBreakdown,
  canPlayerUseDie,
  countCompletedSections,
  createInitialSheet,
  getAvailableActionsForDie,
  getChainBonusSubActions,
  getDieCost,
  getPendingBonusCount,
  getWonderById,
  passTurn,
  runRivalTurn,
  shakeForumDice,
} from '@/lib/game-engine';
import {
  normalizeRoomCode,
  WORKSHOP_NAME_MAX_LENGTH,
} from '@/lib/online-rooms';
import { soundFX } from '@/lib/sound';
import {
  clearGameHistory,
  loadGameHistory,
  saveGameRecord,
} from '@/lib/storage';
import { toFa } from '@/lib/utils';
import { HERO_TABLE_IMAGE } from './artwork';
import { FinalScoreModal } from './FinalScoreModal';
import { FirebaseErrorBoundary } from './FirebaseErrorBoundary';
import { ForumTray } from './ForumTray';
import { NeighborsStrip } from './NeighborsStrip';
import { OnlineMultiplayerView } from './OnlineMultiplayerView';
import { RivalInspectorModal } from './RivalInspectorModal';
import { RulesGuide } from './RulesGuide';
import { WonderVisual } from './WonderVisual';
import { WorkshopSheet } from './WorkshopSheet';

type AppView = 'HOME' | 'PLAYING' | 'ONLINE' | 'RULES' | 'HISTORY';
type TurnPhase =
  | 'NEED_SHAKE'
  | 'SELECT_DIE'
  | 'BONUS_PICK'
  | 'HANDOFF'
  | 'RESOLVING';

const SPECIAL_DIE_NAMES: Record<SpecialDieColor, string> = {
  white: 'طلاکوب و استادکاران (تاس سفید)',
  black: 'افست ۸ رنگ جوکر (تاس مشکی)',
  purple: 'انجمن صنفی (تاس بنفش)',
};

const DEFAULT_HUMAN_NAMES = ['چاپخانه اول', 'چاپخانه دوم', 'چاپخانه سوم'];

export function PrintWondersApp() {
  const [view, setView] = useState<AppView>('HOME');
  const [gameMode, setGameMode] = useState<GameMode>('solo');
  const [setupSlotIdx, setSetupSlotIdx] = useState<number>(0);
  const [playerWonders, setPlayerWonders] = useState<[string, string, string]>([
    PRINT_WONDERS[0].id,
    PRINT_WONDERS[1].id,
    PRINT_WONDERS[2].id,
  ]);
  const [playerNames, setPlayerNames] = useState<[string, string, string]>([
    'چاپخانه شما',
    'چاپخانه دوم',
    'چاپخانه سوم',
  ]);

  const [muted, setMuted] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [inspectPlayerId, setInspectPlayerId] = useState<string | null>(null);
  const [history, setHistory] = useState<GameHistoryRecord[]>([]);

  // Active Game State (3 print shops in a circle: 0 -> right is 1, left is 2)
  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<TurnPhase>('NEED_SHAKE');
  const [shakeCount, setShakeCount] = useState(0);
  const [players, setPlayers] = useState<
    [PlayerSheet, PlayerSheet, PlayerSheet]
  >(() => [
    createInitialSheet('p0', 'چاپخانه شما', PRINT_WONDERS[0].id, true),
    createInitialSheet('p1', 'چاپخانه فردوسی', PRINT_WONDERS[1].id, false),
    createInitialSheet('p2', 'چاپخانه سپهر', PRINT_WONDERS[2].id, false),
  ]);
  const [activePlayerIdx, setActivePlayerIdx] = useState<number>(0);
  const [globalUnlockedSpecials, setGlobalUnlockedSpecials] = useState<
    SpecialDieColor[]
  >([]);
  const [forumDice, setForumDice] = useState<RolledDie[]>([]);
  const [selectedDieId, setSelectedDieId] = useState<string | null>(null);
  const [activeSubBonus, setActiveSubBonus] = useState<
    'free-track' | 'free-resource' | null
  >(null);
  const [roundUnlocksBuffer, setRoundUnlocksBuffer] = useState<
    SpecialDieColor[]
  >([]);
  const [finalTurnTriggeredBy, setFinalTurnTriggeredBy] = useState<
    string | null
  >(null);
  const [isFinalTurnActive, setIsFinalTurnActive] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  const [initialOnlineRoomCode, setInitialOnlineRoomCode] = useState('');

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setHistory(loadGameHistory());
      try {
        const savedName = window.localStorage.getItem('print_wonders_press_name');
        if (savedName && savedName.trim().length > 0) {
          const clean = savedName.trim().slice(0, WORKSHOP_NAME_MAX_LENGTH);
          setPlayerNames((prev) => [clean, prev[1], prev[2]]);
        }
        const params = new URLSearchParams(window.location.search);
        const roomParam = normalizeRoomCode(params.get('room') ?? '');
        if (roomParam.length === 6) {
          setInitialOnlineRoomCode(roomParam);
          setView('ONLINE');
        }
      } catch {
        // Ignore storage or URL parse issues in restricted iframes
      }
    });
    return () => {
      active = false;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const updatePlayerName = (slotIdx: number, rawValue: string) => {
    const val = rawValue.slice(0, WORKSHOP_NAME_MAX_LENGTH);
    setPlayerNames((prev) => {
      const next: [string, string, string] = [...prev];
      next[slotIdx] = val;
      return next;
    });
    if (slotIdx === 0) {
      try {
        window.localStorage.setItem('print_wonders_press_name', val);
      } catch {
        // Ignore storage errors
      }
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundFX.muted = next;
  };

  const clearPendingTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const humanCount = gameMode === 'solo' ? 1 : gameMode === '2p' ? 2 : 3;

  const handleModeChange = (mode: GameMode) => {
    setGameMode(mode);
    setSetupSlotIdx(0);
    setPlayerNames((prev) => {
      const isDefaultP0 =
        prev[0] === 'چاپخانه شما' || prev[0] === DEFAULT_HUMAN_NAMES[0];
      if (mode === 'solo') {
        return [isDefaultP0 ? 'چاپخانه شما' : prev[0], prev[1], prev[2]];
      }
      return [
        isDefaultP0 ? DEFAULT_HUMAN_NAMES[0] : prev[0],
        prev[1] || DEFAULT_HUMAN_NAMES[1],
        prev[2] || DEFAULT_HUMAN_NAMES[2],
      ];
    });
  };

  const startNewGame = () => {
    clearPendingTimer();

    // Ensure distinct Wonders for all 3 seats
    const chosen: string[] = [];
    for (let i = 0; i < 3; i++) {
      if (i < humanCount) {
        const desired = playerWonders[i];
        if (!chosen.includes(desired)) {
          chosen.push(desired);
        } else {
          const fallback =
            PRINT_WONDERS.find((w) => !chosen.includes(w.id))?.id ??
            PRINT_WONDERS[i].id;
          chosen.push(fallback);
        }
      } else {
        const remaining = PRINT_WONDERS.filter((w) => !chosen.includes(w.id));
        const pick = remaining[Math.floor(Math.random() * remaining.length)];
        chosen.push(pick.id);
      }
    }

    const aiNames = ['چاپخانه فردوسی', 'چاپخانه سپهر'];
    const p0 = createInitialSheet(
      'p0',
      playerNames[0].trim() || (humanCount === 1 ? 'چاپخانه شما' : 'چاپخانه اول'),
      chosen[0],
      true
    );
    const p1 = createInitialSheet(
      'p1',
      humanCount >= 2 ? playerNames[1].trim() || 'چاپخانه دوم' : aiNames[0],
      chosen[1],
      humanCount >= 2
    );
    const p2 = createInitialSheet(
      'p2',
      humanCount >= 3 ? playerNames[2].trim() || 'چاپخانه سوم' : aiNames[1],
      chosen[2],
      humanCount >= 3
    );

    const initialRoll = shakeForumDice([]);

    setPlayers([p0, p1, p2]);
    setActivePlayerIdx(0);
    setGlobalUnlockedSpecials([]);
    setRoundUnlocksBuffer([]);
    setForumDice(initialRoll);
    setSelectedDieId(null);
    setActiveSubBonus(null);
    setInspectPlayerId(null);
    setRound(1);
    setShakeCount((c) => c + 1);
    setPhase('SELECT_DIE');
    setFinalTurnTriggeredBy(null);
    setIsFinalTurnActive(false);
    setGameOver(false);
    setBannerNotice(
      humanCount > 1
        ? `سینی ماشین‌آلات برای دور اول تکان داده شد. نوبت ${p0.name} است (همه بازیکنان از همین رول انتخاب می‌کنند).`
        : 'سینی ماشین‌آلات برای دور اول تکان داده شد. یک تاس انتخاب کنید یا برای +۳ سکه پاس بدهید.'
    );
    setView('PLAYING');
    soundFX.playShake();
  };

  const handleRandomWonder = () => {
    const random =
      PRINT_WONDERS[Math.floor(Math.random() * PRINT_WONDERS.length)];
    setPlayerWonders((prev) => {
      const next: [string, string, string] = [...prev];
      next[setupSlotIdx] = random.id;
      return next;
    });
    soundFX.playSelectDie();
  };

  const handleShakeForum = () => {
    if (phase !== 'NEED_SHAKE' || gameOver) return;
    const rolled = shakeForumDice(globalUnlockedSpecials);
    setForumDice(rolled);
    setSelectedDieId(null);
    setActiveSubBonus(null);
    setActivePlayerIdx(0);
    setRoundUnlocksBuffer([]);
    setShakeCount((c) => c + 1);
    setPhase('SELECT_DIE');
    setBannerNotice(null);
    soundFX.playShake();
  };

  // Neighbor indexing in 3-player circle
  const activePlayer = players[activePlayerIdx];
  const rightNeighborIdx = (activePlayerIdx + 1) % 3;
  const leftNeighborIdx = (activePlayerIdx + 2) % 3;
  const rightNeighbor = players[rightNeighborIdx];
  const leftNeighbor = players[leftNeighborIdx];

  const selectedDie = useMemo(
    () => forumDice.find((d) => d.id === selectedDieId) ?? null,
    [forumDice, selectedDieId]
  );

  const pendingBonusCount = useMemo(
    () => getPendingBonusCount(activePlayer),
    [activePlayer]
  );

  const availableActions = useMemo(() => {
    if (phase === 'BONUS_PICK' && activeSubBonus) {
      return getChainBonusSubActions(
        activePlayer,
        activeSubBonus,
        rightNeighbor,
        leftNeighbor
      );
    }
    if (!selectedDie || phase !== 'SELECT_DIE') return [];
    return getAvailableActionsForDie(
      activePlayer,
      selectedDie,
      rightNeighbor,
      leftNeighbor
    );
  }, [
    phase,
    activeSubBonus,
    activePlayer,
    selectedDie,
    rightNeighbor,
    leftNeighbor,
  ]);

  const handleSelectDie = (die: RolledDie) => {
    if (phase !== 'SELECT_DIE' || gameOver) return;
    if (selectedDieId === die.id) {
      setSelectedDieId(null);
      return;
    }
    if (!canPlayerUseDie(activePlayer, die)) return;
    const cost = getDieCost(die, activePlayer.trayDiscount);
    if (activePlayer.coins < cost) return;
    setSelectedDieId(die.id);
    soundFX.playSelectDie();
  };

  // Finishes the entire round (runs AI turns for non-human seats, updates global unlocks, checks 3-section end trigger)
  const finalizeRound = (
    updatedPlayers: [PlayerSheet, PlayerSheet, PlayerSheet],
    accumulatedUnlocks: SpecialDieColor[],
    lastHumanSummary: string
  ) => {
    setPhase('RESOLVING');
    setSelectedDieId(null);
    setActiveSubBonus(null);

    const nextPlayers: [PlayerSheet, PlayerSheet, PlayerSheet] = [
      updatedPlayers[0],
      updatedPlayers[1],
      updatedPlayers[2],
    ];
    const allNewUnlocks = [...accumulatedUnlocks];

    // Run AI turns for all non-human seats against the exact same Forum roll
    for (let i = 0; i < 3; i++) {
      if (!nextPlayers[i].isHuman) {
        const rIdx = (i + 1) % 3;
        const lIdx = (i + 2) % 3;
        const strategy = i === 1 ? 'offset-bindery' : 'litho-wonder';
        const aiRes = runRivalTurn(
          nextPlayers[i],
          forumDice,
          nextPlayers[rIdx],
          nextPlayers[lIdx],
          strategy
        );
        nextPlayers[i] = aiRes.nextSheet;
        allNewUnlocks.push(...aiRes.newlyUnlocked);
      }
    }

    const trulyNewGlobal = Array.from(new Set(allNewUnlocks)).filter(
      (c) => !globalUnlockedSpecials.includes(c)
    );
    const nextGlobalUnlocks =
      trulyNewGlobal.length > 0
        ? [...globalUnlockedSpecials, ...trulyNewGlobal]
        : globalUnlockedSpecials;

    clearPendingTimer();
    timerRef.current = window.setTimeout(() => {
      setPlayers(nextPlayers);
      setGlobalUnlockedSpecials(nextGlobalUnlocks);
      setRoundUnlocksBuffer([]);
      setActivePlayerIdx(0);

      if (trulyNewGlobal.length > 0) {
        soundFX.playUnlock();
      }

      // If this WAS the final turn, complete the game and save history
      if (isFinalTurnActive) {
        setGameOver(true);
        soundFX.playVictory();

        const scores = [0, 1, 2].map((i) =>
          calculateScoreBreakdown(
            nextPlayers[i],
            nextPlayers[(i + 1) % 3],
            nextPlayers[(i + 2) % 3]
          )
        );
        const maxScore = Math.max(...scores.map((s) => s.total));
        const p0Won = scores[0].total >= maxScore;
        const wonder = getWonderById(nextPlayers[0].wonderId);

        const updatedHist = saveGameRecord({
          id: `${Date.now()}`,
          dateIso: new Date().toISOString(),
          wonderId: wonder.id,
          wonderName: wonder.name,
          score: scores[0].total,
          won: p0Won,
          rounds: round,
          completedSections: scores[0].completedSections,
          mode: gameMode,
        });
        setHistory(updatedHist);
        return;
      }

      // Check 3-Completed-Sections End-Game Trigger
      let triggerName: string | null = finalTurnTriggeredBy;
      if (!triggerName) {
        for (const p of nextPlayers) {
          if (countCompletedSections(p) >= 3) {
            triggerName = p.name;
            break;
          }
        }
      }

      const unlockMsg =
        trulyNewGlobal.length > 0
          ? ` · وارد سینی شد (جایگزین خاکستری): ${trulyNewGlobal
              .map((c) => SPECIAL_DIE_NAMES[c])
              .join(' و ')}`
          : '';

      if (triggerName) {
        setFinalTurnTriggeredBy(triggerName);
        setIsFinalTurnActive(true);
        setBannerNotice(
          `زنگ دور پایانی! ${triggerName} سه بخش کامل کرد. همه چاپخانه‌ها فقط ۱ دور نهایی فرصت دارند${unlockMsg}`
        );
      } else {
        setBannerNotice(`ثبت شد: ${lastHumanSummary}${unlockMsg}`);
      }

      setRound((r) => r + 1);
      setPhase('NEED_SHAKE');
    }, 210);
  };

  // Advances after a human finishes their action (checks for chain bonus first, then next human or finalizeRound)
  const advanceAfterHumanUpdate = (
    nextPlayers: [PlayerSheet, PlayerSheet, PlayerSheet],
    newUnlocks: SpecialDieColor[],
    summaryText: string
  ) => {
    const mergedUnlocks = Array.from(
      new Set([...roundUnlocksBuffer, ...newUnlocks])
    );
    const updatedMe = nextPlayers[activePlayerIdx];

    if (getPendingBonusCount(updatedMe) > 0) {
      setPlayers(nextPlayers);
      setRoundUnlocksBuffer(mergedUnlocks);
      setSelectedDieId(null);
      setActiveSubBonus(null);
      setPhase('BONUS_PICK');
      soundFX.playUnlock();
      setBannerNotice(
        `بخش کامل شد! ${updatedMe.name} یک پاداش زنجیره‌ای انتخابی دریافت کرد.`
      );
      return;
    }

    // Check if there is another human player waiting to draft from this SAME Forum roll
    const nextHumanIdx = nextPlayers.findIndex(
      (p, idx) => idx > activePlayerIdx && p.isHuman
    );

    if (nextHumanIdx !== -1) {
      setPlayers(nextPlayers);
      setRoundUnlocksBuffer(mergedUnlocks);
      setSelectedDieId(null);
      setActiveSubBonus(null);
      setActivePlayerIdx(nextHumanIdx);
      setPhase('HANDOFF');
      setBannerNotice(
        `${updatedMe.name} حرکتش را ثبت کرد (${summaryText}). حالا نوبت ${nextPlayers[nextHumanIdx].name} روی همین سینی است.`
      );
      return;
    }

    finalizeRound(nextPlayers, mergedUnlocks, summaryText);
  };

  const handleExecuteAction = (action: AvailableAction) => {
    if (gameOver) return;

    // Case 1: Executing a Chain-Combo Bonus Sub-Action (free-track / free-resource)
    if (phase === 'BONUS_PICK' && activeSubBonus) {
      const { nextSheet, newlyUnlocked, summary } = applySubActionBonus(
        activePlayer,
        activeSubBonus,
        action
      );
      soundFX.playStamp();
      const nextPlayers: [PlayerSheet, PlayerSheet, PlayerSheet] = [...players];
      nextPlayers[activePlayerIdx] = nextSheet;
      advanceAfterHumanUpdate(nextPlayers, newlyUnlocked, `کمبو: ${summary}`);
      return;
    }

    // Case 2: Executing a drafted Machine Die action
    if (!selectedDie || phase !== 'SELECT_DIE') return;
    const totalCost =
      getDieCost(selectedDie, activePlayer.trayDiscount) + action.tradeCost;
    if (activePlayer.coins < totalCost) return;

    const { nextSheet, newlyUnlocked, summary } = applyActionToSheet(
      activePlayer,
      action,
      totalCost
    );

    if (action.target.type === 'coins') {
      soundFX.playCoins();
    } else {
      soundFX.playStamp();
    }

    const nextPlayers: [PlayerSheet, PlayerSheet, PlayerSheet] = [...players];
    nextPlayers[activePlayerIdx] = nextSheet;
    advanceAfterHumanUpdate(nextPlayers, newlyUnlocked, summary);
  };

  const handleSelectBonusOption = (bonusId: BonusId) => {
    if (phase !== 'BONUS_PICK') return;
    if (activePlayer.usedBonuses.includes(bonusId)) return;

    if (bonusId === 'coin-burst' || bonusId === 'double-speed') {
      const nextSheet = applyImmediateBonus(activePlayer, bonusId);
      if (bonusId === 'coin-burst') {
        soundFX.playCoins();
      } else {
        soundFX.playStamp();
      }
      const nextPlayers: [PlayerSheet, PlayerSheet, PlayerSheet] = [...players];
      nextPlayers[activePlayerIdx] = nextSheet;
      advanceAfterHumanUpdate(
        nextPlayers,
        [],
        nextSheet.lastActionSummary ?? 'پاداش زنجیره‌ای'
      );
    } else {
      setActiveSubBonus(bonusId);
      soundFX.playSelectDie();
    }
  };

  const handlePassTurn = () => {
    if (phase !== 'SELECT_DIE' || gameOver) return;
    soundFX.playCoins();
    const nextPlayers: [PlayerSheet, PlayerSheet, PlayerSheet] = [...players];
    nextPlayers[activePlayerIdx] = passTurn(activePlayer);
    advanceAfterHumanUpdate(
      nextPlayers,
      [],
      `${activePlayer.name} پاس داد (+۳ سکه)`
    );
  };

  // Live Score Breakdowns for all 3 players
  const scores = useMemo(
    () => [
      calculateScoreBreakdown(players[0], players[1], players[2]),
      calculateScoreBreakdown(players[1], players[2], players[0]),
      calculateScoreBreakdown(players[2], players[0], players[1]),
    ],
    [players]
  );

  const activeScore = scores[activePlayerIdx];

  const inspectedIdx = useMemo(
    () =>
      inspectPlayerId
        ? players.findIndex((p) => p.id === inspectPlayerId)
        : -1,
    [inspectPlayerId, players]
  );

  // Step Hint Copy
  const stepHint = useMemo(() => {
    if (gameOver)
      return 'بازی به پایان رسید — کارنامه نهایی چاپخانه آماده است.';
    if (phase === 'NEED_SHAKE')
      return 'دکمه «تکان دادن سینی» را بزنید تا ۷ تاس ماشین‌آلات برای دور جدید پخش شوند.';
    if (phase === 'BONUS_PICK')
      return 'تبریک! یک بخش کامل کردید — پاداش زنجیره‌ای خود را از نوار طلایی انتخاب کنید.';
    if (phase === 'HANDOFF')
      return `دستگاه را به ${activePlayer.name} تحویل دهید و دکمه «شروع نوبت» را بزنید.`;
    if (phase === 'RESOLVING')
      return 'در حال ثبت حرکت هم‌زمان چاپخانه‌های رقیب...';
    if (!selectedDie)
      return `نوبت ${activePlayer.name}: روی یک تاس در سینی کلیک کنید (یا برای +۳ سکه پاس بدهید).`;
    return 'عالی! روی یکی از خانه‌های روشن‌شده برگه یا دکمه‌های بالای برگه کلیک کنید.';
  }, [gameOver, phase, selectedDie, activePlayer.name]);

  const bestScore = useMemo(
    () => history.reduce((max, h) => Math.max(max, h.score), 0),
    [history]
  );
  const winsCount = useMemo(
    () => history.filter((h) => h.won).length,
    [history]
  );

  const activeSetupWonder = getWonderById(playerWonders[setupSlotIdx]);

  return (
    <FirebaseErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F4F2EC] proof-paper-grid text-[#18222D]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#F4F2EC]/95 backdrop-blur-xs border-b border-[#DCD7CB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView('HOME')}
            className="text-lg font-extrabold tracking-tight text-[#18222D] hover:text-[#0077A8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            هفت شاهکار چاپ
          </button>

          {/* Zone 2: Clean Single-Line Text Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A5563]">
            <button
              type="button"
              onClick={() => setView('HOME')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 ${
                view === 'HOME'
                  ? 'text-[#18222D] font-bold border-b-2 border-[#18222D]'
                  : 'hover:text-[#18222D]'
              }`}
            >
              خانه
            </button>
            <button
              type="button"
              onClick={() => setView('ONLINE')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 inline-flex items-center gap-1.5 ${
                view === 'ONLINE'
                  ? 'text-[#0077A8] font-bold border-b-2 border-[#0077A8]'
                  : 'hover:text-[#0077A8]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              بازی آنلاین
            </button>
            <button
              type="button"
              onClick={() => {
                setView('HOME');
                window.setTimeout(() => {
                  document
                    .getElementById('wonders-catalog')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }, 40);
              }}
              className="whitespace-nowrap shrink-0 hover:text-[#18222D] transition-colors cursor-pointer pb-0.5"
            >
              شاهکارها
            </button>
            <button
              type="button"
              onClick={() => setView('RULES')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 ${
                view === 'RULES'
                  ? 'text-[#18222D] font-bold border-b-2 border-[#18222D]'
                  : 'hover:text-[#18222D]'
              }`}
            >
              راهنمای بازی
            </button>
            <button
              type="button"
              onClick={() => setView('HISTORY')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 ${
                view === 'HISTORY'
                  ? 'text-[#18222D] font-bold border-b-2 border-[#18222D]'
                  : 'hover:text-[#18222D]'
              }`}
            >
              سوابق
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => startNewGame()}
              className="px-4 py-2 min-h-[40px] rounded-lg bg-[#18222D] hover:bg-[#0077A8] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {view === 'PLAYING' ? 'بازی جدید' : 'شروع بازی'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Views */}
      <main className="flex-1">
        {view === 'HOME' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12 space-y-14">
            {/* Hero Section */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-between bg-white border border-[#DCD7CB] rounded-2xl p-6 sm:p-8 shadow-xs">
                <div className="space-y-4">
                  <p className="text-xs font-semibold text-[#0077A8]">
                    نسخه کامل 7 Wonders Dice با تم چاپخانه افست
                  </p>
                  <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#18222D] leading-tight text-balance">
                    سینی ماشین‌آلات را تکان دهید و شاهکار چاپی خود را بسازید
                  </h1>
                  <p className="text-sm sm:text-base text-[#4A5563] leading-relaxed">
                    با کمبوهای زنجیره‌ای، جایگزینی تاس‌های ویژه، گالری
                    استادکاران چاپ، انجمن صنفی رقابتی، رقابت دوطرفه راست و چپ،
                    تجارت مواد با همسایه و قابلیت بازی ۱ تا ۳ نفره کنار هم!
                  </p>
                </div>

                {/* Game Mode Selector (Solo / 2P / 3P) */}
                <div className="pt-5 mt-5 border-t border-[#ECE8DE] space-y-4">
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[#4A5563]">
                      حالت بازی را انتخاب کنید:
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F0EDE5] rounded-xl border border-[#DFDBD0]">
                      {(
                        [
                          { id: 'solo', label: 'تک‌نفره (با ۲ رقیب)', Icon: User },
                          { id: '2p', label: '۲ نفره کنار هم', Icon: Users },
                          { id: '3p', label: '۳ نفره کنار هم', Icon: Users },
                        ] as const
                      ).map(({ id, label, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handleModeChange(id)}
                          className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                            gameMode === id
                              ? 'bg-white text-[#18222D] shadow-2xs'
                              : 'text-[#54616E] hover:text-[#18222D]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => startNewGame()}
                      className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-[#18222D] hover:bg-[#0077A8] text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Dices className="w-4 h-4" />
                      {gameMode === 'solo'
                        ? 'شروع بازی تک‌نفره'
                        : gameMode === '2p'
                          ? 'شروع بازی ۲ نفره محلی'
                          : 'شروع بازی ۳ نفره محلی'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setView('ONLINE')}
                      className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-lg bg-[#0077A8] hover:bg-[#00648F] text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Globe className="w-4 h-4" />
                      بازی آنلاین همزمان
                    </button>
                    <button
                      type="button"
                      onClick={() => setView('RULES')}
                      className="inline-flex items-center gap-2 px-3.5 py-3 min-h-[44px] rounded-lg border border-[#CFCAC0] bg-[#FAF9F5] hover:bg-[#EFECE4] text-[#18222D] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4" />
                      قوانین
                    </button>
                  </div>

                  {/* Quiet Unboxed Proof Metadata */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B] tabular-nums">
                    <span>۷ شاهکار چاپی</span>
                    <span aria-hidden="true">·</span>
                    <span>کمبوهای زنجیره‌ای</span>
                    <span aria-hidden="true">·</span>
                    <span>تجارت با همسایه</span>
                    {history.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>رکورد: {toFa(bestScore)} امتیاز</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-[#DCD7CB] min-h-[300px] lg:min-h-[420px] bg-[#16222E]">
                <Image
                  src={HERO_TABLE_IMAGE}
                  alt="میز کار چاپخانه افست با سینی تاس ماشین‌آلات و غلتک‌های مرکب CMYK"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#101923]/90 via-[#101923]/45 to-transparent p-6 pt-16 text-white">
                  <div className="text-xs text-[#CBD5E1]">
                    شاهکار انتخابی برای {playerNames[setupSlotIdx]}:
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-1">
                    <div className="text-lg font-bold">
                      {activeSetupWonder.name}
                    </div>
                    <div className="text-xs text-[#F2C166] font-semibold">
                      ماده شروع رایگان:{' '}
                      {RESOURCE_META[activeSetupWonder.startingResource].name}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 7 Print Wonders Selector (Supports 1-3 Human Players!) */}
            <section id="wonders-catalog" className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-[#18222D]">
                    ۱. شاهکار چاپی{' '}
                    {humanCount > 1 ? 'هر بازیکن' : 'چاپخانه خود'} را انتخاب
                    کنید
                  </h2>
                  <p className="text-sm text-[#54616E] mt-1">
                    هر محصول چاپی ماده اولیه شروع، قدرت ویژه و مسیر ساخت
                    منحصربه‌فرد خودش را دارد.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRandomWonder}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg border border-[#CFCAC0] bg-white hover:bg-[#FAF9F5] text-xs font-semibold text-[#18222D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  انتخاب تصادفی
                </button>
              </div>

              {/* Custom Workshop Name Bar (Available in Solo, 2P, and 3P modes!) */}
              <div className="bg-white border border-[#DCD7CB] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                {humanCount > 1 ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {Array.from({ length: humanCount }).map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSetupSlotIdx(idx)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          setupSlotIdx === idx
                            ? 'bg-[#18222D] text-white'
                            : 'bg-[#F0EDE5] text-[#4A5563] hover:text-[#18222D]'
                        }`}
                      >
                        بازیکن {toFa(idx + 1)}:{' '}
                        {playerNames[idx].trim() || DEFAULT_HUMAN_NAMES[idx]} (
                        {getWonderById(playerWonders[idx]).name})
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-[#54616E]">
                    نام دلخواه چاپخانه خودتان را بنویسید تا روی برگه بازی و جدول
                    امتیازها نمایش داده شود.
                  </div>
                )}

                <div className="flex items-center gap-2.5 shrink-0">
                  <label
                    htmlFor="workshop-name-input"
                    className="text-xs font-bold text-[#18222D] whitespace-nowrap"
                  >
                    نام چاپخانه{humanCount > 1 ? ` بازیکن ${toFa(setupSlotIdx + 1)}` : ''}:
                  </label>
                  <input
                    id="workshop-name-input"
                    type="text"
                    value={playerNames[setupSlotIdx]}
                    onChange={(e) =>
                      updatePlayerName(setupSlotIdx, e.target.value)
                    }
                    placeholder="مثلاً: چاپخانه افست مهر"
                    maxLength={WORKSHOP_NAME_MAX_LENGTH}
                    className="px-3 py-2 rounded-lg border border-[#CFCAC0] bg-[#FAF9F5] text-sm font-semibold text-[#18222D] w-52 sm:w-56 focus:outline-2 focus:outline-[#0077A8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {PRINT_WONDERS.map((wonder) => {
                  const isSelectedForActive =
                    playerWonders[setupSlotIdx] === wonder.id;
                  const takenByOtherHuman =
                    humanCount > 1 &&
                    playerWonders
                      .slice(0, humanCount)
                      .some((wId, idx) => idx !== setupSlotIdx && wId === wonder.id);
                  const totalWonderVp = wonder.stages.reduce(
                    (s, st) => s + st.vp,
                    0
                  );

                  return (
                    <button
                      key={wonder.id}
                      type="button"
                      disabled={takenByOtherHuman}
                      onClick={() => {
                        setPlayerWonders((prev) => {
                          const next: [string, string, string] = [...prev];
                          next[setupSlotIdx] = wonder.id;
                          return next;
                        });
                        soundFX.playSelectDie();
                      }}
                      className={`group text-right rounded-2xl overflow-hidden border transition-all flex flex-col bg-white ${
                        isSelectedForActive
                          ? 'border-[#0077A8] ring-2 ring-[#0077A8]/30 shadow-sm cursor-pointer'
                          : takenByOtherHuman
                            ? 'border-[#E5E1D8] opacity-55 cursor-not-allowed'
                            : 'border-[#DCD7CB] hover:border-[#A8A397] cursor-pointer'
                      }`}
                    >
                      <WonderVisual
                        wonder={wonder}
                        className="w-full aspect-4/3"
                      />
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base font-bold text-[#18222D]">
                              {wonder.name}
                            </h3>
                            {isSelectedForActive && (
                              <span className="w-5 h-5 rounded-full bg-[#0077A8] text-white flex items-center justify-center shrink-0">
                                <Check className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#54616E]">
                            {takenByOtherHuman
                              ? 'انتخاب‌شده توسط بازیکن دیگر'
                              : wonder.subtitle}
                          </p>
                        </div>

                        <div className="pt-2.5 border-t border-[#EFECE4] flex items-center justify-between text-xs text-[#4A5563] tabular-nums">
                          <span>
                            شروع:{' '}
                            {RESOURCE_META[wonder.startingResource].shortName}
                          </span>
                          <span aria-hidden="true" className="text-[#CBC6BA]">
                            ·
                          </span>
                          <span className="font-semibold text-[#18222D]">
                            تا {toFa(totalWonderVp)} امتیاز
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {view === 'ONLINE' && (
          <OnlineMultiplayerView
            defaultWorkshopName={playerNames[0]}
            onDefaultWorkshopNameChange={(name) => updatePlayerName(0, name)}
            initialRoomCode={initialOnlineRoomCode}
            onBackHome={() => setView('HOME')}
            onSaveOnlineHistory={(rec) => {
              const updated = saveGameRecord({
                id: `${Date.now()}`,
                dateIso: new Date().toISOString(),
                wonderId: rec.wonderId,
                wonderName: rec.wonderName,
                score: rec.score,
                won: rec.won,
                rounds: rec.rounds,
                completedSections: rec.completedSections,
                mode: rec.maxHumans === 2 ? '2p' : '3p',
              });
              setHistory(updated);
            }}
          />
        )}

        {view === 'PLAYING' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
            {/* Workspace Status & Controls Strip */}
            <div className="bg-white border border-[#DCD7CB] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="font-bold text-[#18222D] tabular-nums">
                  دور {toFa(round)}
                </span>
                {humanCount > 1 && (
                  <>
                    <span aria-hidden="true" className="text-[#CBC6BA]">
                      ·
                    </span>
                    <span className="font-bold text-[#0077A8]">
                      نوبت: {activePlayer.name}
                    </span>
                  </>
                )}
                <span aria-hidden="true" className="text-[#CBC6BA]">
                  ·
                </span>
                <span className="text-[#3F4B57] text-xs sm:text-sm">
                  {stepHint}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowRulesModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg border border-[#DCD7CB] hover:bg-[#FAF9F5] text-xs font-semibold text-[#18222D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  راهنما
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'روشن کردن صدا' : 'بی‌صدا کردن'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg border border-[#DCD7CB] hover:bg-[#FAF9F5] text-xs font-semibold text-[#18222D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">
                    {muted ? 'بی‌صدا' : 'صدا'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => startNewGame()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg border border-[#DCD7CB] hover:bg-[#FAF9F5] text-xs font-semibold text-[#18222D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  از اول
                </button>
              </div>
            </div>

            {/* Event / Final-Turn Alert Notice */}
            {bannerNotice && (
              <div
                className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-center gap-2.5 ${
                  isFinalTurnActive
                    ? 'bg-[#FDF0F3] border-[#E5AEBE] text-[#7A1432] font-semibold'
                    : 'bg-[#FAF9F5] border-[#DCD7CB] text-[#3F4B57]'
                }`}
              >
                {isFinalTurnActive ? (
                  <AlertCircle className="w-4 h-4 shrink-0 text-[#BD224E]" />
                ) : (
                  <Sparkles className="w-4 h-4 shrink-0 text-[#B7791F]" />
                )}
                <span>{bannerNotice}</span>
              </div>
            )}

            {/* Pass-and-Play Handoff Gate (Only in 2P/3P Mode) */}
            {phase === 'HANDOFF' ? (
              <div className="bg-white border border-[#DCD7CB] rounded-2xl p-8 md:p-12 text-center space-y-4">
                <Users className="w-10 h-10 text-[#0077A8] mx-auto" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#54616E]">
                    دور {toFa(round)} · انتخاب هم‌زمان از همان سینی ماشین‌آلات
                  </p>
                  <h2 className="text-2xl font-extrabold text-[#18222D]">
                    نوبت {activePlayer.name} است
                  </h2>
                  <p className="text-sm text-[#4A5563]">
                    دستگاه را در اختیار {activePlayer.name} قرار دهید تا برگه
                    خودش باز شود.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPhase('SELECT_DIE');
                    soundFX.playSelectDie();
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-lg bg-[#18222D] hover:bg-[#0077A8] text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  نمایش برگه {activePlayer.name}
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5">
                <ForumTray
                  forumDice={forumDice}
                  globalUnlockedSpecials={globalUnlockedSpecials}
                  activePlayer={activePlayer}
                  selectedDieId={selectedDieId}
                  phase={phase}
                  shakeCount={shakeCount}
                  onShake={handleShakeForum}
                  onSelectDie={handleSelectDie}
                  onPass={handlePassTurn}
                />

                <NeighborsStrip
                  activePlayer={activePlayer}
                  rightNeighbor={rightNeighbor}
                  leftNeighbor={leftNeighbor}
                  onInspectPlayer={(id) => setInspectPlayerId(id)}
                />

                <WorkshopSheet
                  sheet={activePlayer}
                  rightNeighbor={rightNeighbor}
                  leftNeighbor={leftNeighbor}
                  score={activeScore}
                  selectedDie={selectedDie}
                  availableActions={availableActions}
                  pendingBonusCount={phase === 'BONUS_PICK' ? pendingBonusCount : 0}
                  activeSubBonus={activeSubBonus}
                  onExecuteAction={handleExecuteAction}
                  onSelectBonusOption={handleSelectBonusOption}
                  onCancelSubBonus={() => setActiveSubBonus(null)}
                />
              </div>
            )}
          </div>
        )}

        {view === 'RULES' && <RulesGuide onStartGame={() => startNewGame()} />}

        {view === 'HISTORY' && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DCD7CB] pb-5">
              <div>
                <h2 className="text-2xl font-bold text-[#18222D]">
                  سوابق و کارنامه چاپخانه شما
                </h2>
                <p className="text-sm text-[#54616E] mt-1">
                  تمام نتایج بازی‌های شما به‌صورت محلی در مرورگر ذخیره می‌شود.
                </p>
              </div>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearGameHistory();
                    setHistory([]);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-[#DCD7CB] bg-white hover:bg-[#FDF0F3] hover:text-[#BD224E] text-xs font-semibold text-[#4A5563] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  پاک کردن سوابق
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
              <div className="bg-white border border-[#DCD7CB] rounded-xl p-5">
                <div className="text-xs text-[#54616E]">تعداد بازی‌ها</div>
                <div className="text-2xl font-extrabold text-[#18222D] mt-1">
                  {toFa(history.length)} دست
                </div>
              </div>
              <div className="bg-white border border-[#DCD7CB] rounded-xl p-5">
                <div className="text-xs text-[#54616E]">قهرمانی جشنواره</div>
                <div className="text-2xl font-extrabold text-[#157A56] mt-1">
                  {toFa(winsCount)} برد
                </div>
              </div>
              <div className="bg-white border border-[#DCD7CB] rounded-xl p-5">
                <div className="text-xs text-[#54616E]">بهترین امتیاز</div>
                <div className="text-2xl font-extrabold text-[#0077A8] mt-1">
                  {toFa(bestScore)} امتیاز
                </div>
              </div>
            </div>

            {history.length === 0 ? (
              <div className="bg-white border border-[#DCD7CB] rounded-2xl p-10 text-center space-y-3">
                <History className="w-8 h-8 text-[#94A3B8] mx-auto" />
                <div className="text-base font-bold text-[#18222D]">
                  هنوز بازی تمام‌شده‌ای ثبت نشده است
                </div>
                <p className="text-sm text-[#54616E]">
                  اولین دست بازی را در چاپخانه افست شروع کنید تا رکوردتان اینجا
                  ثبت شود.
                </p>
                <button
                  type="button"
                  onClick={() => startNewGame()}
                  className="mt-2 px-5 py-2.5 min-h-[42px] rounded-lg bg-[#18222D] hover:bg-[#0077A8] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  شروع اولین بازی
                </button>
              </div>
            ) : (
              <div className="bg-white border border-[#DCD7CB] rounded-xl overflow-x-auto">
                <table className="w-full text-sm text-right border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-[#E5E1D8] bg-[#FAF9F5] text-xs text-[#54616E]">
                      <th className="py-3 px-4 font-bold">شاهکار چاپی</th>
                      <th className="py-3 px-4 font-bold text-center">امتیاز</th>
                      <th className="py-3 px-4 font-bold text-center">بخش کامل</th>
                      <th className="py-3 px-4 font-bold text-center">تعداد دور</th>
                      <th className="py-3 px-4 font-bold text-center">نتیجه</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4]">
                    {history.map((rec) => (
                      <tr key={rec.id} className="hover:bg-[#FAF9F5]/60">
                        <td className="py-3 px-4 font-semibold text-[#18222D]">
                          {rec.wonderName}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-[#0077A8]">
                          {toFa(rec.score)}
                        </td>
                        <td className="py-3 px-4 text-center text-[#4A5563]">
                          {toFa(rec.completedSections)} از ۷
                        </td>
                        <td className="py-3 px-4 text-center text-[#4A5563]">
                          {toFa(rec.rounds)} دور
                        </td>
                        <td className="py-3 px-4 text-center font-semibold">
                          {rec.won ? (
                            <span className="inline-flex items-center gap-1 text-[#157A56]">
                              <Trophy className="w-3.5 h-3.5" />
                              برنده
                            </span>
                          ) : (
                            <span className="text-[#64748B]">رتبه دوم/سوم</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="border-t border-[#DCD7CB] bg-[#EFECE4]/60 py-5 px-4 sm:px-6 mt-10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[#54616E]">
          <span>هفت شاهکار چاپ · طراحی‌شده برای علاقه‌مندان صنعت چاپ افست</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setView('RULES')}
              className="hover:text-[#18222D] transition-colors cursor-pointer"
            >
              راهنمای قوانین
            </button>
            <button
              type="button"
              onClick={() => setView('HISTORY')}
              className="hover:text-[#18222D] transition-colors cursor-pointer"
            >
              سوابق بازی‌ها
            </button>
          </div>
        </div>
      </footer>

      {/* In-Game Rules Modal */}
      <AnimatePresence>
        {showRulesModal && (
          <RulesGuide isModal onClose={() => setShowRulesModal(false)} />
        )}
      </AnimatePresence>

      {/* Full Rival Sheet Inspector Modal */}
      <AnimatePresence>
        {inspectedIdx !== -1 && (
          <RivalInspectorModal
            sheet={players[inspectedIdx]}
            score={scores[inspectedIdx]}
            onClose={() => setInspectPlayerId(null)}
          />
        )}
      </AnimatePresence>

      {/* End-Game Scoring Modal */}
      {gameOver && (
        <FinalScoreModal
          players={[
            { sheet: players[0], breakdown: scores[0] },
            { sheet: players[1], breakdown: scores[1] },
            { sheet: players[2], breakdown: scores[2] },
          ]}
          rounds={round}
          mode={gameMode}
          onPlayAgain={() => startNewGame()}
          onBackHome={() => {
            setGameOver(false);
            setView('HOME');
          }}
        />
      )}
    </div>
    </FirebaseErrorBoundary>
  );
}
