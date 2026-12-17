'use client';

import { GameHistoryRecord } from './game-data';

const STORAGE_KEY = 'haft_shahkar_chap_history_v1';

export function loadGameHistory(): GameHistoryRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGameRecord(record: GameHistoryRecord): GameHistoryRecord[] {
  if (typeof window === 'undefined') return [];
  const current = loadGameHistory();
  const next = [record, ...current].slice(0, 24);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export function clearGameHistory(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore errors
  }
}
