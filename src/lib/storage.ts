import { Card, Deck } from '../types';

const DECKS_KEY = 'fc_decks';
const CARDS_KEY = 'fc_cards';

// ── Decks ────────────────────────────────────────────────────────────────────

export function getDecks(): Deck[] {
  try {
    const raw = localStorage.getItem(DECKS_KEY);
    return raw ? (JSON.parse(raw) as Deck[]) : [];
  } catch {
    return [];
  }
}

export function getDeck(id: string): Deck | undefined {
  return getDecks().find((d) => d.id === id);
}

export function saveDeck(deck: Deck): void {
  const decks = getDecks();
  const idx = decks.findIndex((d) => d.id === deck.id);
  if (idx >= 0) {
    decks[idx] = deck;
  } else {
    decks.push(deck);
  }
  localStorage.setItem(DECKS_KEY, JSON.stringify(decks));
}

export function deleteDeck(deckId: string): void {
  const decks = getDecks().filter((d) => d.id !== deckId);
  localStorage.setItem(DECKS_KEY, JSON.stringify(decks));

  const cards = getAllCards().filter((c) => c.deckId !== deckId);
  localStorage.setItem(CARDS_KEY, JSON.stringify(cards));
}

// ── Cards ────────────────────────────────────────────────────────────────────

function getAllCards(): Card[] {
  try {
    const raw = localStorage.getItem(CARDS_KEY);
    return raw ? (JSON.parse(raw) as Card[]) : [];
  } catch {
    return [];
  }
}

export function getCards(deckId?: string): Card[] {
  const all = getAllCards();
  return deckId ? all.filter((c) => c.deckId === deckId) : all;
}

export function saveCards(cards: Card[]): void {
  const existing = getAllCards();
  const map = new Map(existing.map((c) => [c.id, c]));
  for (const card of cards) {
    map.set(card.id, card);
  }
  localStorage.setItem(CARDS_KEY, JSON.stringify(Array.from(map.values())));
}

export function updateCard(card: Card): void {
  saveCards([card]);
}

export function deleteCard(id: string): void {
  const cards = getAllCards().filter((c) => c.id !== id);
  localStorage.setItem(CARDS_KEY, JSON.stringify(cards));
}

// ── Export ───────────────────────────────────────────────────────────────────

export function exportDeckCSV(deckId: string): string {
  const cards = getCards(deckId);
  const escape = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const rows = cards.map((c) => `${escape(c.front)},${escape(c.back)}`);
  return ['front,back', ...rows].join('\n');
}
