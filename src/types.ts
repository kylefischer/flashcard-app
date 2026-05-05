export type Rating = 0 | 1 | 2 | 3; // Again, Hard, Good, Easy

export interface Card {
  id: string;
  deckId: string;
  front: string;
  back: string;
  interval: number;      // days until next review (0 = new card)
  easeFactor: number;    // starts at 2.5
  repetitions: number;   // successful reviews streak
  dueDate: string;       // ISO date string
  createdAt: string;
  lapses: number;        // times rated Again after learning
}

export interface Deck {
  id: string;
  name: string;
  createdAt: string;
  newCardsPerDay: number; // default 20
}

export type View =
  | { name: 'home' }
  | { name: 'study'; deckId: string }
  | { name: 'deck'; deckId: string }
  | { name: 'import' };
