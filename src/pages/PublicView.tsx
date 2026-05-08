import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { UnifiedStorage } from '../services/unifiedStorage';
import { Tournament } from '../types';
import { calculateStandings } from '../logic';
import { Sword, Table as TableIcon, Users, Trophy, Search, ChevronRight, Hash, Clock, ArrowLeft, AlertCircle, Loader2, Download } from 'lucide-react';
import { cn } from '../utils';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { exportRoundResultsPDF } from '../utils/reportGenerator';

export function PublicView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'pairings' | 'standings' | 'players'>('pairings');
  const [searchPlayer, setSearchPlayer] = useState('');
  const [highlightPlayer, setHighlightPlayer] = useState<string | null>(null);

  useEffect(() => {
    const loadTournament = async () => {
      if (!id) return;
      try {
        const data = await UnifiedStorage.getTournament(id);
        if (data) setTournament(data);
      } catch (error) {
        console.error('Error loading tournament:', error);
      } finally {
        setLoading(false);
      }
    };

    loadTournament();
    
    // Fallback for real-time local updates
    window.addEventListener('storage', loadTournament);
    return () => window.removeEventListener('storage', loadTournament);
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-4 text-center space-y-4">
        <Loader2 className="w-12 h-12 text-brand-primary animate-spin" />
        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Live Sync in Progress...</p>
      </div>
    );
  }

  if (!tournament) return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-4 text-center space-y-6">
      <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center text-slate-300">
        <Trophy size={40} />
      </div>
      <div className="space-y-2">
        <h2 className="text-2xl font-black text-slate-800">{t('common.errorNotFound')}</h2>
        <p className="text-slate-400">The tournament might have been deleted or the link is expired.</p>
      </div>
      <button onClick={() => navigate('/search')} className="btn-primary px-8">Find Other Tournaments</button>
    </div>
  );

  const standings = calculateStandings(tournament.players, tournament.rounds);
  
  const handleFindPairing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchPlayer) return;
    
    const term = searchPlayer.toLowerCase();
    const found = tournament.players.find(p => p.name.toLowerCase().includes(term));
    
    if (found) {
      setHighlightPlayer(found.id);
      setActiveTab('pairings');
    }
  };

  return (
    <div className="space-y-6 sm:space-y-10 max-w-5xl mx-auto pb-20">
      {/* Live Header */}
      <div className="relative overflow-hidden bg-brand-primary text-white p-6 sm:p-12 rounded-[40px] shadow-2xl space-y-6">
        <div className="absolute top-0 right-0 p-12 opacity-10 pointer-events-none">
          <Trophy size={200} />
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 relative z-10">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
               <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                  <ArrowLeft size={20} />
               </button>
               <span className="px-3 py-1 bg-brand-secondary text-brand-primary rounded-full text-[10px] font-black uppercase tracking-widest">
                  {tournament.status === 'ongoing' ? 'Live Tournament' : tournament.status === 'finished' ? 'Final Standings' : 'Upcoming Event'}
               </span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight max-w-2xl">{tournament.name}</h1>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-white/60">
                <span className="flex items-center gap-2"><Clock size={16} /> {tournament.date}</span>
                <span className="flex items-center gap-2"><TableIcon size={16} /> {tournament.location}</span>
                <span className="flex items-center gap-2"><Users size={16} /> {tournament.players.length} Players</span>
            </div>
          </div>

          <div className="bg-white/5 backdrop-blur-md p-6 rounded-3xl border border-white/10 space-y-4 w-full sm:w-auto min-w-[200px]">
             <div className="flex justify-between items-center text-xs font-bold uppercase tracking-widest text-white/40">
                <span>Total Rounds</span>
                <span>{tournament.numRounds}</span>
             </div>
             <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-brand-secondary transition-all duration-1000"
                  style={{ width: `${(tournament.rounds.length / tournament.numRounds) * 100}%` }}
                />
             </div>
             <div className="text-right">
                <span className="text-3xl font-black text-brand-secondary">{tournament.rounds.length}</span>
                <span className="text-white/40 font-bold ml-1">/ {tournament.numRounds}</span>
             </div>
          </div>
        </div>
      </div>

      {/* Find My Pairing Toolbar */}
      {tournament.status === 'ongoing' && activeTab === 'pairings' && (
        <div className="bg-brand-primary/5 p-4 sm:p-6 rounded-[30px] border border-brand-primary/10 flex flex-col sm:flex-row items-center gap-4">
          <div className="flex-1 w-full relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-primary/40" size={20} />
            <input 
              type="text" 
              placeholder="Find my board (Enter name)..."
              className="w-full pl-12 pr-4 py-3 bg-white rounded-2xl border-none focus:ring-2 focus:ring-brand-primary/20 text-sm font-bold"
              value={searchPlayer}
              onChange={e => setSearchPlayer(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleFindPairing(e)}
            />
          </div>
          <button 
            onClick={handleFindPairing}
            className="w-full sm:w-auto px-8 py-3 bg-brand-primary text-white rounded-2xl font-black text-sm shadow-lg hover:shadow-xl hover:bg-brand-dark transition-all"
          >
            Find Board
          </button>
        </div>
      )}

      {/* Navigation */}
      <div className="flex bg-slate-100 p-1.5 rounded-3xl mx-2 xs:mx-0 sticky top-4 z-40 shadow-xl border border-white">
        {[
          { id: 'pairings', label: 'Rounds & Pairings', icon: Sword },
          { id: 'standings', label: 'Live Standings', icon: TableIcon },
          { id: 'players', label: 'Player List', icon: Users },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id as any);
              setHighlightPlayer(null);
            }}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl font-black transition-all text-sm",
              activeTab === tab.id ? "bg-brand-primary text-white shadow-lg" : "text-slate-500 hover:text-slate-700"
            )}
          >
            <tab.icon size={18} />
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="pt-4 px-2 xs:px-0">
        {activeTab === 'players' && (
             <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                <div className="flex items-center justify-between px-4">
                   <h2 className="text-xl font-black text-brand-primary">Confirmed Players</h2>
                   <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{tournament.players.length} registered</span>
                </div>
                <div className="table-container bg-white shadow-xl rounded-[30px] border border-slate-100">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-slate-50/50 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                                <th className="px-6 py-4">Player Name</th>
                                <th className="px-6 py-4">Club / Team</th>
                                <th className="px-6 py-4 text-right">Rating</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {tournament.players.sort((a,b) => (b.rating || 0) - (a.rating || 0)).map(p => (
                                <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                                    <td className="px-6 py-5">
                                        <span className="font-black text-slate-800 text-base">{p.name}</span>
                                    </td>
                                    <td className="px-6 py-5">
                                        <span className="text-xs font-bold text-slate-400 uppercase leading-none">{p.club || '—'}</span>
                                    </td>
                                    <td className="px-6 py-5 text-right font-mono text-brand-primary font-bold">{p.rating || '—'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </motion.div>
        )}

        {activeTab === 'pairings' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-12">
                {tournament.rounds.length === 0 ? (
                    <div className="text-center py-20 bg-slate-50 rounded-[40px] border-2 border-dashed border-slate-200">
                        <Sword size={48} className="mx-auto text-slate-200 mb-4" />
                        <p className="text-slate-400 font-bold">No pairings generated yet.</p>
                    </div>
                ) : (
                    tournament.rounds.slice().reverse().map(round => (
                        <div key={round.id || round.number} className="space-y-6">
                            <div className="flex items-center justify-between px-4">
                                <div className="flex items-center gap-3">
                                  <h3 className="text-2xl font-black text-brand-primary">
                                      Round {round.number}
                                  </h3>
                                  <span className={cn(
                                      "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                                      round.status === 'active' ? "bg-emerald-100 text-emerald-700" :
                                      round.status === 'completed' ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-500"
                                  )}>
                                      {round.status || 'active'}
                                  </span>
                                </div>
                                <button 
                                  onClick={() => exportRoundResultsPDF(tournament, round, t)}
                                  className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl text-xs font-black transition-all shadow-sm"
                                >
                                  <Download size={14} /> 
                                  <span className="hidden xs:inline">{t('reports.exportPdf')}</span>
                                </button>
                              </div>
                            
                            <div className="grid gap-3">
                                {round.games.map((game, idx) => {
                                    const white = tournament.players.find(p => p.id === game.whiteId);
                                    const black = tournament.players.find(p => p.id === game.blackId);
                                    const isBye = game.blackId === 'BYE';
                                    const isHighlighted = highlightPlayer && (game.whiteId === highlightPlayer || game.blackId === highlightPlayer);

                                    return (
                                        <div 
                                          key={game.id} 
                                          className={cn(
                                            "group bg-white p-6 rounded-[30px] border transition-all flex flex-col md:flex-row items-center gap-6",
                                            isHighlighted ? "border-brand-secondary ring-4 ring-brand-secondary/20 shadow-2xl scale-[1.02]" : "border-slate-100 shadow-sm hover:shadow-md"
                                          )}
                                        >
                                            <div className="flex items-center gap-4 text-xs font-black text-slate-300 md:w-16">
                                               <Hash size={14} /> Board {idx + 1}
                                            </div>

                                            <div className="flex-1 w-full grid grid-cols-[1fr,auto,1fr] items-center gap-4 sm:gap-8 text-center">
                                                <div className="space-y-1">
                                                    <p className={cn(
                                                      "font-black text-slate-800 text-base sm:text-xl",
                                                      highlightPlayer === white?.id && "text-brand-primary text-2xl scale-110 duration-500"
                                                    )}>{white?.name}</p>
                                                    <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">White {white?.rating ? `• ${white.rating}` : ""}</p>
                                                </div>

                                                <div className="flex flex-col items-center gap-1.5">
                                                   <div className="px-4 py-2 bg-slate-800 text-white rounded-2xl text-xs font-black min-w-[70px] text-center shadow-lg group-hover:scale-110 transition-transform">
                                                      {game.result || "VS"}
                                                   </div>
                                                </div>

                                                <div className="space-y-1">
                                                    <p className={cn(
                                                      "font-black text-slate-800 text-base sm:text-xl",
                                                      isBye && "text-slate-300 italic",
                                                      highlightPlayer === black?.id && "text-brand-primary text-2xl scale-110 duration-500"
                                                    )}>
                                                        {isBye ? "BYE" : black?.name}
                                                    </p>
                                                    {!isBye && <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Black {black?.rating ? `• ${black.rating}` : ""}</p>}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))
                )}
            </motion.div>
        )}

        {activeTab === 'standings' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                <div className="flex items-center justify-between px-4">
                   <h2 className="text-xl font-black text-brand-primary">Live Standings</h2>
                   <div className="flex items-center gap-2">
                       <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                       <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-emerald-600">Auto-updating</span>
                   </div>
                </div>
                
                <div className="table-container bg-white shadow-xl rounded-[40px] border border-slate-100 overflow-hidden">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/50 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                                <th className="px-6 py-5">#</th>
                                <th className="px-6 py-5">Player</th>
                                <th className="px-6 py-5 text-center">Score</th>
                                <th className="px-4 py-5 text-center">BH</th>
                                <th className="px-4 py-5 text-center hidden sm:table-cell text-slate-300">Wins</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {standings.map((p, i) => (
                                <tr key={p.id} className={cn(
                                  "hover:bg-slate-50/50 transition-all",
                                  i === 0 && "bg-brand-secondary/10"
                                )}>
                                    <td className="px-6 py-5">
                                        <div className={cn(
                                          "w-10 h-10 rounded-2xl flex items-center justify-center font-black text-base shadow-sm ring-1 ring-inset",
                                          i === 0 ? "bg-brand-secondary text-brand-primary ring-brand-secondary/20" : 
                                          i === 1 ? "bg-slate-100 text-slate-600 ring-slate-200" :
                                          i === 2 ? "bg-amber-100 text-amber-700 ring-amber-200" :
                                          "bg-white text-slate-400 ring-slate-100"
                                        )}>
                                           {i + 1}
                                        </div>
                                    </td>
                                    <td className="px-6 py-5">
                                        <div className="flex flex-col">
                                            <div className="flex items-center gap-2">
                                                <span className="text-base font-black text-slate-700">{p.name}</span>
                                                {i < 3 && <Trophy size={14} className={cn(
                                                  i === 0 ? "text-brand-secondary" : 
                                                  i === 1 ? "text-slate-400" : "text-amber-600"
                                                )} />}
                                            </div>
                                            <div className="flex gap-2 items-center mt-1">
                                               {p.club && <span className="text-[9px] font-black uppercase text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded">{p.club}</span>}
                                               {p.rating && <span className="text-[9px] font-mono text-slate-400">ELO {p.rating}</span>}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-5 text-center">
                                        <span className="text-xl font-black text-brand-primary">{p.score}</span>
                                    </td>
                                    <td className="px-4 py-5 text-center">
                                        <span className="text-sm font-bold text-slate-500">{p.buchholz.toFixed(1)}</span>
                                    </td>
                                    <td className="px-4 py-5 text-center hidden sm:table-cell">
                                        <span className="text-sm font-medium text-slate-400">{p.wins}</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </motion.div>
        )}
      </div>
      
      <div className="text-center py-20 opacity-30">
         <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.3em] flex items-center justify-center gap-2">
            <AlertCircle size={12} /> Live Tournament Results — Powered by SwissMate
         </p>
      </div>
    </div>
  );
}
