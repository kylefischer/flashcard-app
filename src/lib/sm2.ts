import { Card, Rating } from '../types';

const MIN_EASE = 1.3;

function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

function addDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(1, Math.round(days)));
  return d.toISOString().split('T')[0];
}

export function scheduleCard(card: Card, rating: Rating): Card {
  const updated = { ...card };

  switch (rating) {
    case 0: // Again
      updated.interval = 1;
      updated.repetitions = 0;
      updated.easeFactor = Math.max(MIN_EASE, card.easeFactor - 0.2);
      updated.lapses = card.lapses + 1;
      updated.dueDate = addDays(1);
      break;

    case 1: // Hard
      updated.interval = Math.max(1, card.interval * 1.2);
      updated.easeFactor = Math.max(MIN_EASE, card.easeFactor - 0.15);
      updated.repetitions = card.repetitions + 1;
      updated.dueDate = addDays(updated.interval);
      break;

    case 2: // Good
      if (card.repetitions === 0) {
        updated.interval = 1;
      } else if (card.repetitions === 1) {
        updated.interval = 6;
      } else {
        updated.interval = Math.max(1, card.interval * card.easeFactor);
      }
      updated.repetitions = card.repetitions + 1;
      updated.dueDate = addDays(updated.interval);
      break;

    case 3: // Easy
      if (card.repetitions === 0) {
        updated.interval = 4;
      } else if (card.repetitions === 1) {
        updated.interval = 6;
      } else {
        updated.interval = Math.max(1, card.interval * card.easeFactor);
      }
      updated.interval = updated.interval * 1.3;
      updated.easeFactor = card.easeFactor + 0.15;
      updated.repetitions = card.repetitions + 1;
      updated.dueDate = addDays(updated.interval);
      break;
  }

  return updated;
}

export function previewInterval(card: Card, rating: Rating): string {
  const updated = scheduleCard(card, rating);
  if (rating === 0) return '< 1d';
  const days = Math.round(updated.interval);
  if (days < 1) return '< 1d';
  if (days === 1) return '1d';
  if (days < 30) return `${days}d`;
  if (days < 365) return `${Math.round(days / 30)}mo`;
  return `${(days / 365).toFixed(1)}y`;
}

export function isDue(card: Card): boolean {
  const today = todayISO();
  return card.dueDate <= today;
}

export function isNew(card: Card): boolean {
  return card.interval === 0 && card.repetitions === 0;
}

export interface DeckStats {
  total: number;
  newCount: number;
  dueCount: number;
  learnedCount: number;
}

export function getStats(cards: Card[]): DeckStats {
  const total = cards.length;
  const newCount = cards.filter(isNew).length;
  const dueCount = cards.filter((c) => !isNew(c) && isDue(c)).length;
  const learnedCount = cards.filter((c) => !isNew(c) && !isDue(c)).length;
  return { total, newCount, dueCount, learnedCount };
}
