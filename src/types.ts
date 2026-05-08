
export type Result = '1-0' | '0-1' | '0.5-0.5' | '1-0b' | null; // 1-0b is Bye

export interface Player {
  id: string;
  name: string;
  rating?: number;
  club?: string;
  score: number;
  buchholz: number;
  wins: number;
  gamesPlayed: number;
  opponents: string[]; // Player IDs
  colorHistory: ('white' | 'black')[];
  byes: number;
}

export interface Game {
  id: string;
  round: number;
  whiteId: string | 'BYE';
  blackId: string | 'BYE';
  result: Result;
}

export type RoundStatus = 'active' | 'completed' | 'locked';

export interface Round {
  id: string;
  number: number;
  status: RoundStatus;
  games: Game[];
  pairingsGenerated: boolean;
  resultsLocked: boolean;
  createdAt: number;
  lockedAt?: number;
}

export interface Tournament {
  id: string;
  name: string;
  location: string;
  date: string;
  numRounds: number;
  timeControl: string;
  tieBreakSystem: 'Buchholz' | 'Sonneborn-Berger';
  players: Player[];
  rounds: Round[];
  status: 'draft' | 'ongoing' | 'finished';
  createdAt: number;
  visibility: 'public' | 'protected';
  accessCode: string;
  allowSearch: boolean;
  slug?: string;
  ownerId?: string;
}
