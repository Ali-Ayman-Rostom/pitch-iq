import { FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Search, Send } from 'lucide-react';
import { SEARCHABLE_PLAYERS } from '../data/footballData';
import { normalizeName } from '../utils/fuzzyMatch';

interface PlayerAutocompleteProps {
  onGuess: (guess: string) => void;
  disabled?: boolean;
  placeholder?: string;
  excludeGuesses?: string[];
  options?: string[];
  autoFocus?: boolean;
  buttonLabel?: string;
}

export function PlayerAutocomplete({
  onGuess,
  disabled = false,
  placeholder = 'Search a player name...',
  excludeGuesses = [],
  options = SEARCHABLE_PLAYERS,
  autoFocus = false,
  buttonLabel = 'Guess',
}: PlayerAutocompleteProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (autoFocus && !disabled) {
      inputRef.current?.focus();
    }
  }, [autoFocus, disabled]);

  const excludedNorm = useMemo(
    () => new Set(excludeGuesses.map((g) => normalizeName(g))),
    [excludeGuesses]
  );

  const suggestions = useMemo(() => {
    const q = normalizeName(query);
    if (q.length < 1) return [];
    const startsWith: string[] = [];
    const contains: string[] = [];

    for (const name of options) {
      const n = normalizeName(name);
      if (excludedNorm.has(n)) continue;
      if (n.startsWith(q)) {
        startsWith.push(name);
      } else if (n.includes(q)) {
        contains.push(name);
      }
    }
    return [...startsWith, ...contains].slice(0, 7);
  }, [query, options, excludedNorm]);

  const submitValue = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed || disabled) return;
    onGuess(trimmed);
    setQuery('');
    setOpen(false);
    setHighlightIdx(0);
    inputRef.current?.focus();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (open && suggestions.length > 0 && suggestions[highlightIdx]) {
      submitValue(suggestions[highlightIdx]);
    } else {
      submitValue(query);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            disabled={disabled}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              setHighlightIdx(0);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => window.setTimeout(() => setOpen(false), 160)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            autoComplete="off"
            className="w-full rounded-lg border border-white/15 bg-[#0b140e] py-2.5 pr-4 pl-10 text-sm font-medium text-white placeholder-slate-500 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-50"
          />
        </div>
        <button
          type="submit"
          disabled={disabled || !query.trim()}
          className="pixel-btn pixel-btn-green inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">{buttonLabel}</span>
        </button>
      </form>

      {open && suggestions.length > 0 && !disabled && (
        <ul
          role="listbox"
          className="absolute right-0 left-0 z-50 mt-1.5 max-h-60 overflow-y-auto rounded-lg border border-emerald-500/40 bg-[#0d1912] shadow-2xl"
        >
          {suggestions.map((name, idx) => (
            <li key={name}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  submitValue(name);
                }}
                className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm font-medium transition cursor-pointer ${
                  idx === highlightIdx
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'text-slate-200 hover:bg-white/[0.05]'
                }`}
              >
                <span>{name}</span>
                <span className="font-mono-num text-[11px] text-slate-500">Enter ↵</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
