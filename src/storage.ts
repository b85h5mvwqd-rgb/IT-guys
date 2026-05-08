import { Tournament } from './types';

const STORAGE_KEY = 'swissmate_tournaments';

export const StorageService = {
  getTournaments: (): Tournament[] => {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  },

  getTournament: (id: string): Tournament | undefined => {
    const tournaments = StorageService.getTournaments();
    return tournaments.find(t => t.id === id);
  },

  saveTournament: (tournament: Tournament) => {
    const tournaments = StorageService.getTournaments();
    const index = tournaments.findIndex(t => t.id === tournament.id);
    if (index !== -1) {
      tournaments[index] = tournament;
    } else {
      tournaments.push(tournament);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tournaments));
  },

  deleteTournament: (id: string) => {
    const tournaments = StorageService.getTournaments().filter(t => t.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tournaments));
  }
};
