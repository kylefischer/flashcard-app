import { useState, useEffect } from 'react';
import { View, Deck } from '../types';
import { getDecks, saveDeck, deleteDeck, getCards, exportDeckCSV } from '../lib/storage';
import { getStats } from '../lib/sm2';

interface Props {
  setView: (v: View) => void;
}

function generateId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export default function HomeView({ setView }: Props) {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [creating, setCreating] = useState(false);
  const [newDeckName, setNewDeckName] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  function load() {
    setDecks(getDecks());
  }

  useEffect(() => {
    load();
  }, []);

  function handleCreateDeck() {
    const name = newDeckName.trim();
    if (!name) return;
    const deck: Deck = {
      id: generateId(),
      name,
      createdAt: new Date().toISOString(),
      newCardsPerDay: 20,
    };
    saveDeck(deck);
    setNewDeckName('');
    setCreating(false);
    load();
  }

  function handleDeleteDeck(id: string) {
    deleteDeck(id);
    setDeleteConfirm(null);
    load();
  }

  function handleExport(deckId: string, deckName: string) {
    const csv = exportDeckCSV(deckId);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${deckName.replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-indigo-400">Flashcards</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setView({ name: 'import' })}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm font-medium transition-colors"
          >
            Import CSV
          </button>
          <button
            onClick={() => setCreating(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-colors"
          >
            + New Deck
          </button>
        </div>
      </div>

      {/* Create deck form */}
      {creating && (
        <div className="mb-6 p-4 bg-gray-800 rounded-xl border border-gray-700">
          <p className="text-sm font-medium text-gray-300 mb-2">New Deck Name</p>
          <div className="flex gap-2">
            <input
              autoFocus
              type="text"
              value={newDeckName}
              onChange={(e) => setNewDeckName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateDeck();
                if (e.key === 'Escape') { setCreating(false); setNewDeckName(''); }
              }}
              placeholder="e.g. Spanish Vocabulary"
              className="flex-1 px-3 py-2 bg-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              onClick={handleCreateDeck}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium transition-colors"
            >
              Create
            </button>
            <button
              onClick={() => { setCreating(false); setNewDeckName(''); }}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg font-medium transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Deck list */}
      {decks.length === 0 ? (
        <div className="text-center py-20 text-gray-500">
          <p className="text-5xl mb-4">🃏</p>
          <p className="text-xl font-medium mb-2">No decks yet</p>
          <p className="text-sm">Create a deck or import a CSV to get started.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {decks.map((deck) => {
            const cards = getCards(deck.id);
            const stats = getStats(cards);
            return (
              <div key={deck.id} className="bg-gray-800 rounded-xl p-5 border border-gray-700">
                <div className="flex items-start justify-between mb-3">
                  <h2 className="text-lg font-semibold">{deck.name}</h2>
                  <button
                    onClick={() => setDeleteConfirm(deck.id)}
                    className="text-gray-500 hover:text-red-400 text-lg leading-none transition-colors"
                    title="Delete deck"
                  >
                    ×
                  </button>
                </div>

                {/* Stats row */}
                <div className="flex gap-4 mb-4 text-sm">
                  <span className="text-gray-400">{stats.total} cards</span>
                  {stats.newCount > 0 && (
                    <span className="text-blue-400">{stats.newCount} unseen</span>
                  )}
                  {stats.learnedCount > 0 && (
                    <span className="text-green-400">{stats.learnedCount} seen</span>
                  )}
                </div>

                {/* Delete confirmation */}
                {deleteConfirm === deck.id ? (
                  <div className="flex items-center gap-3 p-3 bg-red-900/30 border border-red-700 rounded-lg">
                    <span className="text-sm text-red-300 flex-1">
                      Delete "{deck.name}" and all its cards?
                    </span>
                    <button
                      onClick={() => handleDeleteDeck(deck.id)}
                      className="px-3 py-1 bg-red-600 hover:bg-red-500 rounded text-sm font-medium transition-colors"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(null)}
                      className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-sm transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setView({ name: 'study', deckId: deck.id })}
                      disabled={stats.total === 0}
                      className="flex-1 min-w-[80px] px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed rounded-lg font-medium transition-colors"
                    >
                      Study {stats.total > 0 ? `(${stats.total})` : ''}
                    </button>
                    <button
                      onClick={() => setView({ name: 'deck', deckId: deck.id })}
                      className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg font-medium transition-colors"
                    >
                      Browse
                    </button>
                    <button
                      onClick={() => handleExport(deck.id, deck.name)}
                      disabled={cards.length === 0}
                      className="px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg font-medium transition-colors"
                    >
                      Export
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
