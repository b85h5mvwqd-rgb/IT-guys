import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { StorageService } from '../storage';
import { Tournament } from '../types';

export const UnifiedStorage = {
  getTournaments: async (userId?: string) => {
    if (isSupabaseConfigured && supabase) {
      if (!userId) return []; // Authenticated data requires userId
      
      const { data, error } = await supabase
        .from('tournaments')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase fetch failed, falling back to local storage:', error);
        return StorageService.getTournaments();
      }
      return (data || []).map(mapDbToTournament);
    }
    return StorageService.getTournaments();
  },

  getTournament: async (id: string) => {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('tournaments')
          .select('*')
          .eq('id', id)
          .single();

        if (!error && data) {
          return mapDbToTournament(data);
        }
        if (error && error.code !== 'PGRST116') {
          console.error('[Storage] Supabase getTournament error:', error);
        }
      } catch (err) {
        console.error('[Storage] Fatal getTournament error:', err);
      }
    }
    return StorageService.getTournament(id);
  },

  saveTournament: async (tournament: Tournament, userId?: string) => {
    if (isSupabaseConfigured && supabase) {
      if (!userId) {
        console.warn('Cannot save to Supabase: No userId provided');
        StorageService.saveTournament(tournament);
        return;
      }
      
      const dbData = mapTournamentToDb(tournament, userId);
      const { error } = await supabase
        .from('tournaments')
        .upsert(dbData);

      if (error) {
        console.error('Supabase save failed, falling back to local storage:', error);
        StorageService.saveTournament(tournament);
        throw error;
      }
    } else {
      StorageService.saveTournament(tournament);
    }
  },

  deleteTournament: async (id: string, userId?: string) => {
    if (isSupabaseConfigured && supabase && userId) {
      const { error } = await supabase
        .from('tournaments')
        .delete()
        .eq('id', id);

      if (error) throw error;
    }
    StorageService.deleteTournament(id);
  },

  getTournamentByCode: async (code: string) => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('tournaments')
        .select('id')
        .ilike('access_code', code)
        .single();

      if (!error && data) return data.id;
    }
    
    // Local fallback
    const tournaments = StorageService.getTournaments();
    const found = tournaments.find(t => t.accessCode.toUpperCase() === code.toUpperCase());
    return found ? found.id : null;
  },

  getPublicTournaments: async () => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('tournaments')
        .select('*')
        .eq('visibility', 'public')
        .eq('allow_search', true)
        .order('created_at', { ascending: false });

      if (!error && data) return data.map(mapDbToTournament);
    }
    return StorageService.getTournaments().filter(t => t.allowSearch && t.visibility === 'public');
  },

  testConnection: async () => {
    if (!isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase.from('tournaments').select('id').limit(1);
      return !error;
    } catch {
      return false;
    }
  }
};

function mapDbToTournament(db: any): Tournament {
  return {
    id: db.id,
    name: db.name,
    date: db.date,
    location: db.location,
    numRounds: db.num_rounds,
    players: db.players,
    rounds: db.rounds,
    status: db.status,
    createdAt: new Date(db.created_at).getTime(),
    visibility: db.visibility,
    accessCode: db.access_code,
    allowSearch: db.allow_search,
    slug: db.slug,
    ownerId: db.owner_id,
    timeControl: '10+5', 
    tieBreakSystem: 'Buchholz'
  };
}

function mapTournamentToDb(t: Tournament, userId: string) {
  return {
    id: t.id,
    name: t.name,
    date: t.date,
    location: t.location,
    num_rounds: t.numRounds,
    players: t.players,
    rounds: t.rounds,
    status: t.status,
    created_at: new Date(t.createdAt).toISOString(),
    visibility: t.visibility,
    access_code: t.accessCode,
    allow_search: t.allowSearch,
    slug: t.slug,
    owner_id: userId
  };
}
