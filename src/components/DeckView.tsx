import { useState, useEffect } from 'react';
import { View, Card, Deck } from '../types';
import {
  getCards,
  getDeck,
  saveDeck,
  saveCards,
  updateCard,
  deleteCard,
} from '../lib/storage';
import { getStats } from '../lib/sm2';

interface Props {
  deckId: string;
  setView: (v: View) => void;
}

function generateId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

export default function DeckView({ deckId, setView }: Props) {
  const [deck, setDeck] = useState<Deck | undefined>(getDeck(deckId));
  const [cards, setCards] = useState<Card[]>([]);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(deck?.name ?? '');
  const [addingCard, setAddingCard] = useState(false);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [editFront, setEditFront] = useState('');
  const [editBack, setEditBack] = useState('');
  const [deleteCardId, setDeleteCardId] = useState<string | null>(null);

  function load() {
    setDeck(getDeck(deckId));
    setCards(getCards(deckId));
  }

  useEffect(() => {
    load();
  }, [deckId]);

  const stats = getStats(cards);

  function handleSaveName() {
    if (!deck) return;
    const updated = { ...deck, name: nameInput.trim() || deck.name };
    saveDeck(updated);
    setDeck(updated);
    setEditingName(false);
  }

  function handleAddCard() {
    const front = newFront.trim();
    const back = newBack.trim();
    if (!front || !back) return;

    const card: Card = {
      id: generateId(),
      deckId,
      front,
      back,
      interval: 0,
      easeFactor: 2.5,
      repetitions: 0,
      dueDate: todayISO(),
      createdAt: new Date().toISOString(),
      lapses: 0,
    };
    saveCards([card]);
    setNewFront('');
    setNewBack('');
    setAddingCard(false);
    load();
  }

  function handleEditCard() {
    if (!editingCardId) return;
    const card = cards.find((c) => c.id === editingCardId);
    if (!card) return;
    const updated = { ...card, front: editFront.trim() || card.front, back: editBack.trim() || card.back };
    updateCard(updated);
    setEditingCardId(null);
    load();
  }

  function handleDeleteCard(id: string) {
    deleteCard(id);
    setDeleteCardId(null);
    load();
  }

  function startEdit(card: Card) {
    setEditingCardId(card.id);
    setEditFront(card.front);
    setEditBack(card.back);
  }

  if (!deck) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <p className="text-gray-400">Deck not found.</p>
        <button onClick={() => setView({ name: 'home' })} className="mt-4 text-indigo-400">
          ← Back
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Back button */}
      <button
        onClick={() => setView({ name: 'home' })}
        className="text-gray-400 hover:text-white transition-colors text-sm mb-6 inline-block"
      >
        ← Back to Home
      </button>

      {/* Deck name header */}
      <div className="flex items-center gap-3 mb-6">
        {editingName ? (
          <div className="flex items-center gap-2 flex-1">
            <input
              autoFocus
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveName();
                if (e.key === 'Escape') { setEditingName(false); setNameInput(deck.name); }
              }}
              className="flex-1 px-3 py-2 bg-gray-700 rounded-lg text-white text-xl font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button onClick={handleSaveName} className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-colors">Save</button>
            <button onClick={() => { setEditingName(false); setNameInput(deck.name); }} className="px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm transition-colors">Cancel</button>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold">{deck.name}</h1>
            <button
              onClick={() => { setEditingName(true); setNameInput(deck.name); }}
              className="text-gray-500 hover:text-indigo-400 text-sm transition-colors"
            >
              ✏️
            </button>
          </>
        )}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-4 gap-3 mb-8">
        {[
          { label: 'Total', value: stats.total, color: 'text-white' },
          { label: 'New', value: stats.newCount, color: 'text-blue-400' },
          { label: 'Due', value: stats.dueCount, color: 'text-red-400' },
          { label: 'Learned', value: stats.learnedCount, color: 'text-green-400' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-gray-800 rounded-xl p-4 text-center border border-gray-700">
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
            <p className="text-xs text-gray-500 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Add card button */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-300">Cards</h2>
        <button
          onClick={() => setAddingCard(true)}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-colors"
        >
          + Add Card
        </button>
      </div>

      {/* Add card form */}
      {addingCard && (
        <div className="mb-4 p-4 bg-gray-800 rounded-xl border border-gray-700">
          <p className="text-sm font-medium text-gray-300 mb-3">New Card</p>
          <div className="flex flex-col gap-2 mb-3">
            <textarea
              autoFocus
              rows={2}
              value={newFront}
              onChange={(e) => setNewFront(e.target.value)}
              placeholder="Front (question)"
              className="w-full px-3 py-2 bg-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
            <textarea
              rows={2}
              value={newBack}
              onChange={(e) => setNewBack(e.target.value)}
              placeholder="Back (answer)"
              className="w-full px-3 py-2 bg-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>
          <div className="flex gap-2">
            <button onClick={handleAddCard} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-colors">
              Add
            </button>
            <button onClick={() => { setAddingCard(false); setNewFront(''); setNewBack(''); }} className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm transition-colors">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Card list */}
      {cards.length === 0 ? (
        <p className="text-center text-gray-500 py-12">No cards yet. Add one above or import a CSV.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {cards.map((card) => (
            <div key={card.id} className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
              {editingCardId === card.id ? (
                <div className="p-4">
                  <div className="flex flex-col gap-2 mb-3">
                    <textarea
                      autoFocus
                      rows={2}
                      value={editFront}
                      onChange={(e) => setEditFront(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                    />
                    <textarea
                      rows={2}
                      value={editBack}
                      onChange={(e) => setEditBack(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={handleEditCard} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-colors">Save</button>
                    <button onClick={() => setEditingCardId(null)} className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm transition-colors">Cancel</button>
                  </div>
                </div>
              ) : deleteCardId === card.id ? (
                <div className="p-4 flex items-center gap-3">
                  <span className="text-sm text-red-300 flex-1">Delete this card?</span>
                  <button onClick={() => handleDeleteCard(card.id)} className="px-3 py-1 bg-red-600 hover:bg-red-500 rounded text-sm font-medium transition-colors">Delete</button>
                  <button onClick={() => setDeleteCardId(null)} className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-sm transition-colors">Cancel</button>
                </div>
              ) : (
                <div className="p-4">
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Front</p>
                      <p className="text-sm text-gray-200 line-clamp-2">{card.front}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Back</p>
                      <p className="text-sm text-gray-200 line-clamp-2">{card.back}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex gap-2 text-xs text-gray-500">
                      {card.repetitions === 0 && card.interval === 0 ? (
                        <span className="text-blue-400">new</span>
                      ) : (
                        <>
                          <span>interval: {Math.round(card.interval)}d</span>
                          <span>ease: {card.easeFactor.toFixed(2)}</span>
                          {card.lapses > 0 && <span className="text-red-400">lapses: {card.lapses}</span>}
                        </>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => startEdit(card)} className="text-gray-500 hover:text-indigo-400 text-xs transition-colors">Edit</button>
                      <button onClick={() => setDeleteCardId(card.id)} className="text-gray-500 hover:text-red-400 text-xs transition-colors">Delete</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
