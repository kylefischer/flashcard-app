import { useState, useEffect, useCallback } from 'react';
import { View, Card, Rating } from '../types';
import { getCards, updateCard, getDeck } from '../lib/storage';
import { scheduleCard, previewInterval } from '../lib/sm2';

interface Props {
  deckId: string;
  setView: (v: View) => void;
}

interface RatingCount {
  again: number;
  hard: number;
  good: number;
  easy: number;
}

export default function StudyView({ deckId, setView }: Props) {
  const deck = getDeck(deckId);

  const [queue, setQueue] = useState<Card[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(false);
  const [totalStudied, setTotalStudied] = useState(0);
  const [ratingCounts, setRatingCounts] = useState<RatingCount>({ again: 0, hard: 0, good: 0, easy: 0 });

  useEffect(() => {
    const allCards = getCards(deckId);
    if (allCards.length === 0) {
      setDone(true);
    } else {
      setQueue(allCards);
    }
  }, [deckId]);

  const current = queue[currentIdx];

  const handleFlip = useCallback(() => {
    setFlipped((f) => !f);
  }, []);

  const handleRate = useCallback(
    (rating: Rating) => {
      if (!current || !flipped) return;

      const updated = scheduleCard(current, rating);
      updateCard(updated);

      setRatingCounts((prev) => {
        const key = (['again', 'hard', 'good', 'easy'] as const)[rating];
        return { ...prev, [key]: prev[key] + 1 };
      });

      setTotalStudied((n) => n + 1);

      const newQueue = [...queue];
      if (rating === 0) {
        // Again: push to end of queue
        newQueue.splice(currentIdx, 1);
        newQueue.push(updated);
      } else {
        newQueue.splice(currentIdx, 1);
      }

      if (newQueue.length === 0) {
        setDone(true);
      } else {
        const nextIdx = currentIdx >= newQueue.length ? 0 : currentIdx;
        setQueue(newQueue);
        setCurrentIdx(nextIdx);
        setFlipped(false);
      }
    },
    [current, flipped, queue, currentIdx]
  );

  // Keyboard shortcuts
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === ' ') { e.preventDefault(); handleFlip(); }
      if (flipped) {
        if (e.key === '1') handleRate(0);
        if (e.key === '2') handleRate(1);
        if (e.key === '3') handleRate(2);
        if (e.key === '4') handleRate(3);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleFlip, handleRate, flipped]);

  // Session summary
  if (done) {
    const againPct = totalStudied > 0 ? Math.round((ratingCounts.again / totalStudied) * 100) : 0;
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center">
        <div className="text-5xl mb-6">🎉</div>
        <h2 className="text-2xl font-bold mb-2">Session Complete!</h2>
        <p className="text-gray-400 mb-8">
          {totalStudied > 0
            ? `You reviewed ${totalStudied} card${totalStudied !== 1 ? 's' : ''}.`
            : 'No cards in this deck yet.'}
        </p>

        {totalStudied > 0 && (
          <div className="bg-gray-800 rounded-xl p-6 mb-6 text-left">
            <h3 className="font-semibold mb-4 text-gray-300">Breakdown</h3>
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Again" value={ratingCounts.again} color="text-red-400" />
              <Stat label="Hard" value={ratingCounts.hard} color="text-orange-400" />
              <Stat label="Good" value={ratingCounts.good} color="text-green-400" />
              <Stat label="Easy" value={ratingCounts.easy} color="text-blue-400" />
            </div>
            <p className="text-sm text-gray-500 mt-4">Again rate: {againPct}%</p>
          </div>
        )}

        <button
          onClick={() => setView({ name: 'home' })}
          className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-semibold transition-colors"
        >
          Back to Home
        </button>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-400">Loading...</p>
      </div>
    );
  }

  const progress = `${totalStudied + 1} / ${totalStudied + queue.length}`;

  const ratingButtons: { label: string; rating: Rating; color: string; key: string }[] = [
    { label: 'Again', rating: 0, color: 'bg-red-700 hover:bg-red-600', key: '1' },
    { label: 'Hard',  rating: 1, color: 'bg-orange-700 hover:bg-orange-600', key: '2' },
    { label: 'Good',  rating: 2, color: 'bg-green-700 hover:bg-green-600', key: '3' },
    { label: 'Easy',  rating: 3, color: 'bg-blue-700 hover:bg-blue-600', key: '4' },
  ];

  return (
    <div className="max-w-xl mx-auto px-4 py-6 flex flex-col min-h-screen">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setView({ name: 'home' })}
          className="text-gray-400 hover:text-white transition-colors text-sm"
        >
          ← End Session
        </button>
        <span className="text-sm text-gray-400">{deck?.name}</span>
        <span className="text-sm text-gray-400">{progress}</span>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 bg-gray-700 rounded-full mb-6">
        <div
          className="h-1.5 bg-indigo-500 rounded-full transition-all"
          style={{ width: `${Math.round((totalStudied / (totalStudied + queue.length)) * 100)}%` }}
        />
      </div>

      {/* Card */}
      <div className="flex-1 flex flex-col items-center justify-center">
        <div
          className="card-container w-full cursor-pointer select-none"
          style={{ height: '280px' }}
          onClick={handleFlip}
        >
          <div className={`card-inner w-full h-full${flipped ? ' flipped' : ''}`}>
            {/* Front face */}
            <div className="card-face absolute inset-0 bg-gray-800 rounded-2xl border border-gray-700 flex flex-col items-center justify-center p-8 shadow-xl">
              <p className="text-xs uppercase tracking-widest text-gray-500 mb-4">Front</p>
              <p className="text-xl sm:text-2xl text-center leading-relaxed whitespace-pre-wrap">
                {current.front}
              </p>
              {!flipped && (
                <p className="absolute bottom-4 text-xs text-gray-600">
                  tap or press Space to flip
                </p>
              )}
            </div>

            {/* Back face */}
            <div className="card-face card-back-face absolute inset-0 bg-gray-800 rounded-2xl border border-indigo-700 flex flex-col items-center justify-center p-8 shadow-xl">
              <p className="text-xs uppercase tracking-widest text-indigo-500 mb-4">Back</p>
              <p className="text-xl sm:text-2xl text-center leading-relaxed whitespace-pre-wrap">
                {current.back}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Rating buttons */}
      <div className={`mt-6 transition-opacity duration-300 ${flipped ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
        <div className="grid grid-cols-4 gap-2">
          {ratingButtons.map(({ label, rating, color, key }) => (
            <button
              key={label}
              onClick={() => handleRate(rating)}
              className={`${color} rounded-xl py-4 flex flex-col items-center gap-1 transition-colors`}
            >
              <span className="font-semibold text-sm">{label}</span>
              <span className="text-xs text-white/60">{previewInterval(current, rating)}</span>
              <span className="text-xs text-white/40">[{key}]</span>
            </button>
          ))}
        </div>
      </div>

      {!flipped && (
        <div className="mt-6">
          <button
            onClick={handleFlip}
            className="w-full py-4 bg-gray-700 hover:bg-gray-600 rounded-xl font-semibold transition-colors"
          >
            Show Answer
          </button>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-gray-400 text-sm">{label}</span>
      <span className={`font-bold ${color}`}>{value}</span>
    </div>
  );
}
