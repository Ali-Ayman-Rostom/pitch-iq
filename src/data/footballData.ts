import { DifficultyConfig } from '../types/game';
import { CAREER_PLAYERS as WORLD_CAREER_PLAYERS } from './careerPlayers';
import {
  EGYPT_CAREER_PLAYERS,
  EGYPT_HIGHER_LOWER,
  EGYPT_PLAYERDLE_PLAYERS,
  EGYPT_STARTING_XI_SQUADS,
  EGYPT_TOP_10_LISTS,
  EGYPT_TRIVIA_QUESTIONS,
  EGYPT_WHO_AM_I_ENTRIES,
} from './egyptianData';
import {
  PLAYERDLE_PLAYERS as WORLD_PLAYERDLE_PLAYERS,
  STARTING_XI_SQUADS as WORLD_STARTING_XI_SQUADS,
  TOP_10_LISTS as WORLD_TOP_10_LISTS,
  WHO_AM_I_ENTRIES as WORLD_WHO_AM_I_ENTRIES,
} from './extraModesData';
import { HIGHER_LOWER_ENTITIES as WORLD_HIGHER_LOWER } from './higherLowerData';
import { TRIVIA_QUESTIONS as WORLD_TRIVIA_QUESTIONS } from './triviaQuestions';

export const DIFFICULTY_CONFIGS: Record<'casual' | 'pundit' | 'legend', DifficultyConfig> = {
  casual: {
    id: 'casual',
    label: 'Casual',
    subtitle: 'Generous timer · Iconic stars',
    careerTimer: 22,
    higherLowerTimer: 16,
    suddenDeathTimer: 12,
    top10Timer: 150,
    startingXITimer: 180,
    pointsMultiplier: 1,
    accent: 'emerald',
  },
  pundit: {
    id: 'pundit',
    label: 'Pundit',
    subtitle: 'Standard timer · Mixed pool',
    careerTimer: 16,
    higherLowerTimer: 12,
    suddenDeathTimer: 10,
    top10Timer: 120,
    startingXITimer: 150,
    pointsMultiplier: 1.5,
    accent: 'amber',
  },
  legend: {
    id: 'legend',
    label: 'Legend',
    subtitle: 'Fast timer · Deep cuts & icons',
    careerTimer: 12,
    higherLowerTimer: 9,
    suddenDeathTimer: 8,
    top10Timer: 90,
    startingXITimer: 120,
    pointsMultiplier: 2,
    accent: 'rose',
  },
};

export const CAREER_PLAYERS = [...WORLD_CAREER_PLAYERS, ...EGYPT_CAREER_PLAYERS];
export const HIGHER_LOWER_ENTITIES = [...WORLD_HIGHER_LOWER, ...EGYPT_HIGHER_LOWER];
export const TRIVIA_QUESTIONS = [...WORLD_TRIVIA_QUESTIONS, ...EGYPT_TRIVIA_QUESTIONS];
export const TOP_10_LISTS = [...WORLD_TOP_10_LISTS, ...EGYPT_TOP_10_LISTS];
export const STARTING_XI_SQUADS = [...WORLD_STARTING_XI_SQUADS, ...EGYPT_STARTING_XI_SQUADS];
export const PLAYERDLE_PLAYERS = [...WORLD_PLAYERDLE_PLAYERS, ...EGYPT_PLAYERDLE_PLAYERS];
export const WHO_AM_I_ENTRIES = [...WORLD_WHO_AM_I_ENTRIES, ...EGYPT_WHO_AM_I_ENTRIES];

/**
 * Deduplicated searchable directory of famous footballers (World + Egyptian League)
 * for smart autocomplete in Club Trail and Who Am I? modes.
 */
const extraDirectoryNames = [
  'Lamine Yamal',
  'Gavi',
  'Phil Foden',
  'Bukayo Saka',
  'Declan Rice',
  'Rodrygo',
  'Carles Puyol',
  'Paolo Maldini',
  'Francesco Totti',
  'Alessandro Del Piero',
  'Roberto Baggio',
  'Gerd Müller',
  'Miroslav Klose',
  'Thomas Müller',
  'Marco Reus',
  'Pelé',
  'Franz Beckenbauer',
  'Michel Platini',
  'Marco van Basten',
  'Ruud Gullit',
  'Alfredo Di Stéfano',
  'Raúl González',
  'Alan Shearer',
  'Ryan Giggs',
  'Paul Scholes',
  'Roy Keane',
  'Patrick Vieira',
  'Marcelo',
  'Casemiro',
  'Dani Carvajal',
  'Jordi Alba',
  'Javier Mascherano',
  'Marc-André ter Stegen',
  'Alisson Becker',
  'Ederson',
  'Trent Alexander-Arnold',
  'Andy Robertson',
  'Roberto Firmino',
  'Rúben Dias',
  'John Stones',
  'Jack Grealish',
  "N'Golo Kanté",
  'Paul Pogba',
  'Olivier Giroud',
  'Hugo Lloris',
  'Emiliano Martínez',
  'Enzo Fernández',
  'Alexis Mac Allister',
  'Rodrigo De Paul',
  'Romário',
  'Cafu',
  'Roberto Carlos',
  'George Weah',
  'Fabio Cannavaro',
  'Lev Yashin',
  'Mohamed Barakat',
  'Emad Meteb',
  'Hossam Ashour',
  'Mohamed Zidan',
  'Trézéguet',
  'Mohamed El-Shenawy',
  'Ahmed Hegazy',
  'Tarek Hamed',
  'Hossam Ghaly',
  'Ali Maâloul',
  'Mohamed Magdy Afsha',
  'Mahmoud El-Khatib',
  'Hassan El-Shazly',
  'Hazem Emam',
];

export const SEARCHABLE_PLAYERS: string[] = Array.from(
  new Set([
    ...CAREER_PLAYERS.map((p) => p.name),
    ...WHO_AM_I_ENTRIES.map((p) => p.name),
    ...PLAYERDLE_PLAYERS.map((p) => p.fullName),
    ...STARTING_XI_SQUADS.flatMap((s) => s.players.map((p) => p.name)),
    ...TOP_10_LISTS.filter(
      (l) => l.id !== 'top10-ucl-clubs' && l.id !== 'top10-world-cup-winners'
    ).flatMap((l) => l.entries.map((e) => e.name)),
    ...extraDirectoryNames,
  ])
).sort((a, b) => a.localeCompare(b));

export const SEARCHABLE_ALL_ENTITIES: string[] = Array.from(
  new Set([
    ...SEARCHABLE_PLAYERS,
    ...TOP_10_LISTS.flatMap((l) => l.entries.map((e) => e.name)),
    ...HIGHER_LOWER_ENTITIES.map((e) => e.name),
  ])
).sort((a, b) => a.localeCompare(b));
