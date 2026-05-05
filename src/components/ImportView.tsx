import { useState, useRef, DragEvent, ChangeEvent } from 'react';
import { View, Card, Deck } from '../types';
import { getDecks, saveDeck, saveCards } from '../lib/storage';

interface Props {
  setView: (v: View) => void;
}

interface ParsedRow {
  front: string;
  back: string;
}

function generateId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

/** Minimal RFC-4180-compliant CSV parser that handles quoted fields and newlines inside quotes */
function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let i = 0;

  // Normalize line endings
  const s = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  while (i < s.length) {
    const ch = s[i];

    if (inQuotes) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          // Escaped quote
          field += '"';
          i += 2;
        } else {
          inQuotes = false;
          i++;
        }
      } else {
        field += ch;
        i++;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
        i++;
      } else if (ch === ',') {
        row.push(field);
        field = '';
        i++;
      } else if (ch === '\n') {
        row.push(field);
        field = '';
        rows.push(row);
        row = [];
        i++;
      } else {
        field += ch;
        i++;
      }
    }
  }

  // Last field / row
  if (field || row.length > 0) {
    row.push(field);
    if (row.some((f) => f.length > 0)) {
      rows.push(row);
    }
  }

  return rows;
}

function detectColumns(headers: string[]): { frontIdx: number; backIdx: number; confident: boolean } {
  const lower = headers.map((h) => h.toLowerCase().trim());

  const frontPatterns = ['front', 'question', 'term', 'word', 'q'];
  const backPatterns = ['back', 'answer', 'definition', 'meaning', 'a'];

  let frontIdx = -1;
  let backIdx = -1;

  for (const pat of frontPatterns) {
    const idx = lower.findIndex((h) => h === pat || h.includes(pat));
    if (idx >= 0) { frontIdx = idx; break; }
  }
  for (const pat of backPatterns) {
    const idx = lower.findIndex((h, i) => i !== frontIdx && (h === pat || h.includes(pat)));
    if (idx >= 0) { backIdx = idx; break; }
  }

  if (frontIdx >= 0 && backIdx >= 0) {
    return { frontIdx, backIdx, confident: true };
  }

  // Fallback: use first two columns
  return { frontIdx: 0, backIdx: 1, confident: false };
}

export default function ImportView({ setView }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [allRows, setAllRows] = useState<string[][]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [hasHeader, setHasHeader] = useState(true);
  const [frontIdx, setFrontIdx] = useState(0);
  const [backIdx, setBackIdx] = useState(1);
  const [confident, setConfident] = useState(false);
  const [fileName, setFileName] = useState('');

  const decks = getDecks();
  const [selectedDeckId, setSelectedDeckId] = useState<string>(decks[0]?.id ?? '__new__');
  const [newDeckName, setNewDeckName] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  function processFile(file: File) {
    if (!file.name.endsWith('.csv') && file.type !== 'text/csv') {
      setStatus({ type: 'error', msg: 'Please upload a .csv file.' });
      return;
    }
    setFileName(file.name);
    setStatus(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const rows = parseCSV(text).filter((r) => r.length >= 2);
      if (rows.length === 0) {
        setStatus({ type: 'error', msg: 'Could not parse any rows from the CSV.' });
        return;
      }

      const firstRow = rows[0];
      const { frontIdx: fi, backIdx: bi, confident: conf } = detectColumns(firstRow);
      setHeaders(firstRow);
      setFrontIdx(fi);
      setBackIdx(bi);
      setConfident(conf);
      setHasHeader(conf); // if we recognized headers, assume first row is header
      setAllRows(rows);
    };
    reader.readAsText(file);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  }

  // Data rows (exclude header row if applicable)
  const dataRows = hasHeader ? allRows.slice(1) : allRows;
  const preview: ParsedRow[] = dataRows
    .map((r) => ({ front: (r[frontIdx] ?? '').trim(), back: (r[backIdx] ?? '').trim() }))
    .filter((r) => r.front && r.back)
    .slice(0, 10);

  const totalValid = dataRows
    .map((r) => ({ front: (r[frontIdx] ?? '').trim(), back: (r[backIdx] ?? '').trim() }))
    .filter((r) => r.front && r.back).length;

  function handleImport() {
    if (totalValid === 0) {
      setStatus({ type: 'error', msg: 'No valid cards to import.' });
      return;
    }

    let deckId: string;

    if (selectedDeckId === '__new__') {
      const name = newDeckName.trim() || fileName.replace(/\.csv$/i, '') || 'Imported Deck';
      const deck: Deck = {
        id: generateId(),
        name,
        createdAt: new Date().toISOString(),
        newCardsPerDay: 20,
      };
      saveDeck(deck);
      deckId = deck.id;
    } else {
      deckId = selectedDeckId;
    }

    const cards: Card[] = dataRows
      .map((r) => ({ front: (r[frontIdx] ?? '').trim(), back: (r[backIdx] ?? '').trim() }))
      .filter((r) => r.front && r.back)
      .map((r) => ({
        id: generateId(),
        deckId,
        front: r.front,
        back: r.back,
        interval: 0,
        easeFactor: 2.5,
        repetitions: 0,
        dueDate: todayISO(),
        createdAt: new Date().toISOString(),
        lapses: 0,
      }));

    saveCards(cards);
    setStatus({ type: 'success', msg: `Successfully imported ${cards.length} cards!` });

    setTimeout(() => setView({ name: 'home' }), 1500);
  }

  const columnOptions = headers.length > 0
    ? headers.map((h, i) => ({ label: h || `Column ${i + 1}`, value: i }))
    : Array.from({ length: Math.max(2, (allRows[0]?.length ?? 2)) }, (_, i) => ({
        label: `Column ${i + 1}`,
        value: i,
      }));

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <button
        onClick={() => setView({ name: 'home' })}
        className="text-gray-400 hover:text-white transition-colors text-sm mb-6 inline-block"
      >
        ← Back to Home
      </button>

      <h1 className="text-2xl font-bold mb-6">Import CSV</h1>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors mb-6
          ${dragging ? 'border-indigo-400 bg-indigo-900/20' : 'border-gray-600 hover:border-gray-500 bg-gray-800/50'}`}
      >
        <p className="text-4xl mb-3">📂</p>
        <p className="text-gray-300 font-medium mb-1">
          {fileName ? `Loaded: ${fileName}` : 'Drop a CSV file here'}
        </p>
        <p className="text-gray-500 text-sm">or click to browse</p>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Column config */}
      {allRows.length > 0 && (
        <div className="bg-gray-800 rounded-xl p-5 mb-6 border border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={hasHeader}
                onChange={(e) => setHasHeader(e.target.checked)}
                className="accent-indigo-500"
              />
              First row is header
            </label>
            {confident && (
              <span className="text-xs text-green-400 bg-green-900/30 px-2 py-1 rounded">
                Columns auto-detected
              </span>
            )}
            {!confident && (
              <span className="text-xs text-yellow-400 bg-yellow-900/30 px-2 py-1 rounded">
                Please verify columns
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Front column</label>
              <select
                value={frontIdx}
                onChange={(e) => setFrontIdx(Number(e.target.value))}
                className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {columnOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Back column</label>
              <select
                value={backIdx}
                onChange={(e) => setBackIdx(Number(e.target.value))}
                className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {columnOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Preview table */}
      {preview.length > 0 && (
        <div className="bg-gray-800 rounded-xl border border-gray-700 mb-6 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-700">
            <p className="text-sm font-medium text-gray-300">
              Preview ({Math.min(10, totalValid)} of {totalValid} cards)
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="px-4 py-2 text-left text-gray-400 font-medium w-1/2">Front</th>
                  <th className="px-4 py-2 text-left text-gray-400 font-medium w-1/2">Back</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((row, i) => (
                  <tr key={i} className="border-b border-gray-700/50 last:border-0">
                    <td className="px-4 py-2 text-gray-200 truncate max-w-0" style={{ maxWidth: '1px' }}>
                      <div className="truncate">{row.front}</div>
                    </td>
                    <td className="px-4 py-2 text-gray-200 truncate max-w-0" style={{ maxWidth: '1px' }}>
                      <div className="truncate">{row.back}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Deck selection */}
      {allRows.length > 0 && (
        <div className="bg-gray-800 rounded-xl p-5 mb-6 border border-gray-700">
          <p className="text-sm font-medium text-gray-300 mb-3">Import into deck</p>
          <select
            value={selectedDeckId}
            onChange={(e) => setSelectedDeckId(e.target.value)}
            className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="__new__">+ Create new deck</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          {selectedDeckId === '__new__' && (
            <input
              type="text"
              value={newDeckName}
              onChange={(e) => setNewDeckName(e.target.value)}
              placeholder={fileName.replace(/\.csv$/i, '') || 'New deck name'}
              className="w-full px-3 py-2 bg-gray-700 rounded-lg text-white placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          )}
        </div>
      )}

      {/* Status message */}
      {status && (
        <div
          className={`rounded-xl p-4 mb-4 text-sm font-medium ${
            status.type === 'success'
              ? 'bg-green-900/40 border border-green-700 text-green-300'
              : 'bg-red-900/40 border border-red-700 text-red-300'
          }`}
        >
          {status.msg}
        </div>
      )}

      {/* Import button */}
      {allRows.length > 0 && (
        <button
          onClick={handleImport}
          disabled={totalValid === 0}
          className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed rounded-xl font-semibold text-lg transition-colors"
        >
          Import {totalValid} card{totalValid !== 1 ? 's' : ''}
        </button>
      )}
    </div>
  );
}
