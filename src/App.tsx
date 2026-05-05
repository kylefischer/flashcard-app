import { useState } from 'react';
import { View } from './types';
import HomeView from './components/HomeView';
import StudyView from './components/StudyView';
import DeckView from './components/DeckView';
import ImportView from './components/ImportView';

export default function App() {
  const [view, setView] = useState<View>({ name: 'home' });

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {view.name === 'home' && <HomeView setView={setView} />}
      {view.name === 'study' && (
        <StudyView deckId={view.deckId} setView={setView} />
      )}
      {view.name === 'deck' && (
        <DeckView deckId={view.deckId} setView={setView} />
      )}
      {view.name === 'import' && <ImportView setView={setView} />}
    </div>
  );
}
