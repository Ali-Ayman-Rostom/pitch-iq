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
  const [openUpward, setOpenUpward] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (autoFocus && !disabled) {
      inputRef.current?.focus();
    }
  }, [autoFocus, disabled]);

  const updateDirection = () => {
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect) return;
    const spaceBelow = window.innerHeight - rect.bottom;
    setOpenUpward(spaceBelow < 240 && rect.top > spaceBelow);
  };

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
    <div ref={wrapperRef} className="relative">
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
              updateDirection();
              setOpen(true);
              setHighlightIdx(0);
            }}
            onFocus={() => {
              updateDirection();
              setOpen(true);
            }}
            onBlur={() => window.setTimeout(() => setOpen(false), 160)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            autoComplete="off"
            className="min-h-[44px] w-full rounded-lg border border-white/15 bg-[#0b150f] py-2.5 pr-4 pl-10 text-sm font-medium text-white placeholder-slate-500 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-50"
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
          className={`absolute right-0 left-0 z-50 max-h-56 overflow-y-auto rounded-lg border border-emerald-500/45 bg-[#0d1a12] shadow-2xl ${
            openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          }`}
        >
          {suggestions.map((name, idx) => (
            <li key={name}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  submitValue(name);
                }}
                className={`flex min-h-[44px] w-full items-center justify-between px-3.5 py-2.5 text-left text-sm font-medium transition cursor-pointer ${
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
