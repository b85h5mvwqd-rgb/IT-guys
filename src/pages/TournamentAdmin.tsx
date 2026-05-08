import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { UnifiedStorage } from '../services/unifiedStorage';
import { useAuth } from '../contexts/AuthContext';
import { Tournament, Player, Round, Result } from '../types';
import { generatePairings, calculateStandings } from '../logic';
import { 
  Users, Sword, Table as TableIcon, Settings, Plus, Trash2, 
  ChevronLeft, Share2, Play, CheckCircle2, AlertCircle, Download, Trophy,
  Lock, Unlock, ChevronDown, ChevronUp, Search as Search2, Loader2
} from 'lucide-react';
import { motion } from 'motion/react';
import { jsPDF } from 'jspdf';
import { exportRoundResultsPDF } from '../utils/reportGenerator';
import { cn } from '../utils';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { QRCodeSVG } from 'qrcode.react';

export function TournamentAdmin() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuth();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'info' | 'players' | 'pairings' | 'standings' | 'share'>('info');
  const [showPrevious, setShowPrevious] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerRating, setNewPlayerRating] = useState('');
  const [newPlayerClub, setNewPlayerClub] = useState('');

  useEffect(() => {
    const fetchTournament = async () => {
      if (!id) return;
      try {
        const data = await UnifiedStorage.getTournament(id);
        if (data) {
          // Check ownership if user is logged in
          if (user && data.ownerId && data.ownerId !== user.id) {
            toast.error("Access Denied", { description: "You do not own this tournament." });
            navigate('/admin');
            return;
          }
          setTournament(data);
        } else {
          navigate('/admin');
        }
      } catch (error) {
        console.error('Error fetching tournament:', error);
        navigate('/admin');
      } finally {
        setLoading(false);
      }
    };
    fetchTournament();
  }, [id, navigate, user]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 animate-pulse">
        <Loader2 className="w-12 h-12 text-brand-primary animate-spin mb-4" />
        <p className="text-slate-400 font-bold uppercase tracking-widest text-sm">Loading tournament data...</p>
      </div>
    );
  }

  if (!tournament) return null;

  const save = async (updated: Tournament) => {
    setTournament(updated);
    try {
      await UnifiedStorage.saveTournament(updated, user?.id);
    } catch (error: any) {
      toast.error('Sync failed', { description: error.message });
    }
  };

  const addPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerName) return;
    const player: Player = {
      id: crypto.randomUUID(),
      name: newPlayerName,
      rating: newPlayerRating ? parseInt(newPlayerRating) : undefined,
      club: newPlayerClub || undefined,
      score: 0,
      buchholz: 0,
      wins: 0,
      gamesPlayed: 0,
      opponents: [],
      colorHistory: [],
      byes: 0
    };
    save({ ...tournament, players: [...tournament.players, player] });
    setNewPlayerName('');
    setNewPlayerRating('');
    setNewPlayerClub('');
    toast.success(t('tournament.players.addBtn'), { description: player.name });
  };

  const removePlayer = (playerId: string) => {
    if (tournament.status !== 'draft') {
        toast.error(t('tournament.players.removeConfirm'));
        return;
    }
    if (confirm(t('tournament.players.deletePlayerConfirm'))) {
        save({ ...tournament, players: tournament.players.filter(p => p.id !== playerId) });
        toast.info(t('common.delete'));
    }
  };

  const startTournament = () => {
    if (tournament.players.length < 2) {
      toast.warning('Need at least 2 players');
      return;
    }
    const firstRoundPairings = generatePairings(tournament, 1);
    const firstRound: Round = {
      id: crypto.randomUUID(),
      number: 1,
      status: 'active',
      games: firstRoundPairings,
      pairingsGenerated: true,
      resultsLocked: false,
      createdAt: Date.now()
    };
    save({ ...tournament, status: 'ongoing', rounds: [firstRound] });
    setActiveTab('pairings');
    toast.success(t('tournament.rounds.roundTitle', { number: 1 }), { description: 'Pairings generated' });
  };

  const updateResult = (roundNum: number, gameId: string, result: Result) => {
    const roundIndex = tournament.rounds.findIndex(r => r.number === roundNum);
    const updatedRounds = [...tournament.rounds];
    const gameIndex = updatedRounds[roundIndex].games.findIndex(g => g.id === gameId);
    updatedRounds[roundIndex].games[gameIndex].result = result;
    
    // Auto-update status between active and completed
    const allResultsEntered = updatedRounds[roundIndex].games.every(g => g.result !== null);
    if (updatedRounds[roundIndex].status !== 'locked') {
        updatedRounds[roundIndex].status = allResultsEntered ? 'completed' : 'active';
    }

    save({ ...tournament, rounds: updatedRounds });
    toast.success(t('common.save'));
  };

  const nextRound = () => {
    const currentRound = tournament.rounds[tournament.rounds.length - 1];
    const allResultsEntered = currentRound.games.every(g => g.result !== null);
    
    if (!allResultsEntered) {
      toast.warning(t('tournament.rounds.resultsMissing'));
      return;
    }

    const updatedRounds = tournament.rounds.map((r, idx) => {
      if (idx === tournament.rounds.length - 1) {
          return { ...r, status: 'locked' as const, lockedAt: Date.now(), resultsLocked: true };
      }
      return r;
    });

    if (tournament.rounds.length >= tournament.numRounds) {
        save({ ...tournament, status: 'finished', rounds: updatedRounds });
        setActiveTab('standings');
        toast.success(t('common.finished'));
        return;
    }

    const nextRoundNumber = tournament.rounds.length + 1;
    const updatedTournament = { ...tournament, rounds: updatedRounds };
    const nextPairings = generatePairings(updatedTournament, nextRoundNumber);
    const newRound: Round = {
      id: crypto.randomUUID(),
      number: nextRoundNumber,
      status: 'active',
      games: nextPairings,
      pairingsGenerated: true,
      resultsLocked: false,
      createdAt: Date.now()
    };
    save({ ...updatedTournament, rounds: [...updatedRounds, newRound] });
    toast.success(t('tournament.rounds.roundTitle', { number: nextRoundNumber }));
  };

  const unlockRound = (roundNum: number) => {
    if (confirm(t('tournament.rounds.unlockConfirm'))) {
        const updatedRounds = tournament.rounds.map(r => {
            if (r.number === roundNum) {
                return { ...r, status: 'active' as const, resultsLocked: false };
            }
            return r;
        });
        save({ ...tournament, rounds: updatedRounds });
        toast.info(t('tournament.rounds.unlock'));
    }
  };

  const exportStandingsPDF = () => {
    const doc = new jsPDF();
    const standings = calculateStandings(tournament.players, tournament.rounds);
    
    doc.setFontSize(20);
    doc.text(`Standings: ${tournament.name}`, 14, 22);
    doc.setFontSize(10);
    doc.text(`Date: ${tournament.date} | Location: ${tournament.location}`, 14, 30);
    
    let y = 40;
    doc.setFont('helvetica', 'bold');
    doc.text(t('tournament.standings.rank'), 14, y);
    doc.text(t('tournament.standings.player'), 30, y);
    doc.text(t('tournament.standings.rating'), 80, y);
    doc.text(t('tournament.standings.score'), 110, y);
    doc.text(t('tournament.standings.bh'), 140, y);
    doc.setFont('helvetica', 'normal');
    
    standings.forEach((p, i) => {
      y += 10;
      if (y > 280) { doc.addPage(); y = 20; }
      doc.text(`${i + 1}`, 14, y);
      doc.text(`${p.name}`, 30, y);
      doc.text(`${p.rating || '-'}`, 80, y);
      doc.text(`${p.score}`, 110, y);
      doc.text(`${p.buchholz.toFixed(1)}`, 140, y);
    });
    
    doc.save(`${tournament.name.replace(/\s+/g, '_')}_standings.pdf`);
    toast.success(t('tournament.standings.exportPdf'));
  };

  const exportStandingsCSV = () => {
    const standings = calculateStandings(tournament.players, tournament.rounds);
    const headers = [
        t('tournament.standings.rank'), 
        t('tournament.standings.player'), 
        t('tournament.standings.rating'), 
        'Club', 
        t('tournament.standings.score'), 
        t('tournament.standings.bh'), 
        t('tournament.standings.wins'), 
        t('tournament.standings.gp')
    ];
    const rows = standings.map((p, i) => [
      i + 1,
      p.name,
      p.rating || '',
      p.club || '',
      p.score,
      p.buchholz.toFixed(1),
      p.wins,
      p.gamesPlayed
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${tournament.name.replace(/\s+/g, '_')}_standings.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(t('tournament.standings.exportCsv'));
  };

  const copyShareLink = () => {
    const url = `${window.location.origin}/tournament/${tournament.id}`;
    navigator.clipboard.writeText(url);
    toast.success(t('common.shareLink'), { description: t('common.linkCopied') });
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link to="/admin" className="text-sm font-bold text-slate-400 hover:text-brand-primary flex items-center gap-1 transition-colors">
            <ChevronLeft size={16} /> {t('common.back')}
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-primary truncate">{tournament.name}</h1>
          <p className="text-sm text-slate-500">{tournament.location} • {tournament.date}</p>
        </div>
        <div className="flex flex-col xs:flex-row items-center gap-2">
          <button 
            onClick={copyShareLink}
            className="w-full xs:w-auto btn-ghost py-2.5 text-sm"
          >
            <Share2 size={16} /> {t('common.shareLink')}
          </button>
          {tournament.status === 'finished' && (
             <div className="flex gap-2 w-full xs:w-auto">
               <button 
                  onClick={exportStandingsPDF}
                  className="flex-1 xs:flex-none btn-primary bg-slate-800 border-none hover:bg-black py-2.5 text-sm"
               >
                 <Download size={16} /> PDF
               </button>
               <button 
                  onClick={exportStandingsCSV}
                  className="flex-1 xs:flex-none btn-ghost py-2.5 text-sm"
               >
                 <TableIcon size={16} /> CSV
               </button>
             </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 scroll-smooth">
        {[
          { id: 'info', label: t('tournament.tabs.info'), icon: Settings },
          { id: 'players', label: t('tournament.tabs.players'), icon: Users },
          { id: 'pairings', label: t('tournament.tabs.rounds'), icon: Sword },
          { id: 'standings', label: t('tournament.tabs.standings'), icon: TableIcon },
          { id: 'share', label: t('common.shareLink'), icon: Share2 },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex items-center gap-2 px-6 py-4 border-b-2 font-bold whitespace-nowrap transition-all text-sm",
              activeTab === tab.id ? "border-brand-primary text-brand-primary bg-brand-primary/5" : "border-transparent text-slate-400 hover:text-slate-600"
            )}
          >
            <tab.icon size={18} />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="pt-2">
        {activeTab === 'info' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            <div className="grid grid-cols-2 gap-6 sm:gap-8">
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t('tournament.info.roundsCount')}</p>
                <p className="text-xl font-bold text-slate-700">{tournament.numRounds}</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t('tournament.info.tc')}</p>
                <p className="text-xl font-bold text-slate-700">{tournament.timeControl}</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t('tournament.info.tiebreak')}</p>
                <p className="text-lg sm:text-xl font-bold text-slate-700">{tournament.tieBreakSystem}</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t('common.status')}</p>
                <span className={cn(
                  "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ring-1 ring-inset",
                  tournament.status === 'draft' ? "bg-slate-50 text-slate-600 ring-slate-200" :
                  tournament.status === 'ongoing' ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-black text-white ring-black"
                )}>
                  {t(`common.${tournament.status}`)}
                </span>
              </div>
            </div>
            
            {tournament.status === 'draft' && (
              <div className="pt-6 border-t border-slate-50">
                <button 
                  onClick={startTournament}
                  className="btn-primary w-full py-4 text-lg rounded-2xl shadow-lg ring-1 ring-brand-primary"
                >
                  <Play size={20} fill="currentColor" />
                  {t('tournament.info.startRound1')}
                </button>
                <p className="text-center text-[10px] text-slate-400 mt-4 flex items-center justify-center gap-1 px-4">
                  <AlertCircle size={12} /> {t('tournament.info.pairingNote')}
                </p>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'players' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            {tournament.status === 'draft' && (
              <form onSubmit={addPlayer} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">{t('tournament.players.nameLabel')}</label>
                  <input 
                    required type="text" placeholder="Full Name" className="w-full px-4 py-3 bg-slate-50 rounded-xl border-none focus:ring-2 focus:ring-brand-primary/20 text-sm"
                    value={newPlayerName} onChange={e => setNewPlayerName(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">{t('tournament.players.ratingLabel')}</label>
                  <input 
                    type="number" placeholder="e.g. 1500" className="w-full px-4 py-3 bg-slate-50 rounded-xl border-none focus:ring-2 focus:ring-brand-primary/20 text-sm"
                    value={newPlayerRating} onChange={e => setNewPlayerRating(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">{t('tournament.players.clubLabel')}</label>
                  <input 
                    type="text" placeholder="Club Name" className="w-full px-4 py-3 bg-slate-50 rounded-xl border-none focus:ring-2 focus:ring-brand-primary/20 text-sm"
                    value={newPlayerClub} onChange={e => setNewPlayerClub(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn-primary py-3">
                  <Plus size={20} /> {t('tournament.players.addBtn')}
                </button>
              </form>
            )}

            <div className="table-container bg-white shadow-sm">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                            <th className="px-5 py-3 border-b border-slate-100">{t('tournament.standings.player')}</th>
                            <th className="px-5 py-3 border-b border-slate-100">{t('tournament.standings.rating')}</th>
                            <th className="px-5 py-3 border-b border-slate-100">Club</th>
                            {tournament.status === 'draft' && <th className="px-5 py-3 border-b border-slate-100 text-right">{t('common.delete')}</th>}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {tournament.players.length === 0 ? (
                            <tr><td colSpan={4} className="px-5 py-10 text-center text-slate-400 italic text-sm">{t('tournament.players.noPlayers')}</td></tr>
                        ) : (
                            tournament.players.sort((a,b) => (b.rating || 0) - (a.rating || 0)).map(p => (
                                <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                                    <td className="px-5 py-3.5 font-bold text-slate-700 text-sm">{p.name}</td>
                                    <td className="px-5 py-3.5 text-slate-500 font-mono text-sm">{p.rating || '-'}</td>
                                    <td className="px-5 py-3.5 text-slate-500 text-sm">{p.club || '-'}</td>
                                    {tournament.status === 'draft' && (
                                        <td className="px-5 py-3.5 text-right">
                                            <button onClick={() => removePlayer(p.id)} className="p-1.5 text-slate-300 hover:text-red-500 transition-colors">
                                                <Trash2 size={18} />
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
            <p className="text-[10px] text-slate-400 text-center uppercase tracking-widest">{t('tournament.players.total', { count: tournament.players.length })}</p>
          </motion.div>
        )}

        {activeTab === 'pairings' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
            {tournament.rounds.length === 0 ? (
                 <div className="text-center py-16 sm:py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
                    <Sword className="mx-auto w-10 h-10 sm:w-12 sm:h-12 text-slate-300 mb-4" />
                    <h3 className="text-xl font-bold text-slate-400">{t('tournament.rounds.notStarted')}</h3>
                    <p className="text-slate-400 text-sm">{t('tournament.rounds.startInstruction')}</p>
                </div>
            ) : (
                <div className="space-y-10">
                    {/* Active Round Section */}
                    {(() => {
                        const activeRound = tournament.rounds[tournament.rounds.length - 1];
                        const allResultsEntered = activeRound.games.every(g => g.result !== null);

                        return (
                            <div key={activeRound.id} className="space-y-6">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <h3 className="text-2xl font-black text-brand-primary">
                                                {t('tournament.rounds.roundTitle', { number: activeRound.number })}
                                            </h3>
                                            <span className={cn(
                                                "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                                                activeRound.status === 'active' ? "bg-emerald-100 text-emerald-700" :
                                                activeRound.status === 'completed' ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"
                                            )}>
                                                {t(`tournament.rounds.status.${activeRound.status}`)}
                                            </span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-3">
                                            <p className="text-sm text-slate-400">
                                                {allResultsEntered ? (
                                                    <span className="flex items-center gap-1 text-emerald-600 font-bold">
                                                        <CheckCircle2 size={16} /> {t('tournament.rounds.resultsComplete')}
                                                    </span>
                                                ) : (
                                                    <span className="flex items-center gap-1 text-amber-600 font-bold">
                                                        <AlertCircle size={16} /> {t('tournament.rounds.resultsMissing')}
                                                    </span>
                                                )}
                                            </p>
                                            <div className="flex gap-2">
                                                <button 
                                                    onClick={() => exportRoundResultsPDF(tournament, activeRound, t)}
                                                    className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-[10px] font-black uppercase transition-all"
                                                >
                                                    <Download size={14} /> {t('reports.exportPdf')}
                                                </button>
                                                <button 
                                                    onClick={() => {
                                                        // Print is often just opening the PDF or a print-ready view
                                                        // For now, let's just trigger the PDF which they can print
                                                        exportRoundResultsPDF(tournament, activeRound, t);
                                                    }}
                                                    className="flex items-center gap-1.5 px-3 py-1 bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary rounded-lg text-[10px] font-black uppercase transition-all"
                                                >
                                                    <TableIcon size={14} /> {t('reports.printRound')}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    {tournament.status === 'ongoing' && (
                                        <button 
                                            onClick={nextRound}
                                            disabled={!allResultsEntered}
                                            className={cn(
                                                "btn-primary py-3 px-8 text-base shadow-lg transition-all",
                                                !allResultsEntered && "opacity-50 cursor-not-allowed grayscale"
                                            )}
                                        >
                                            {activeRound.number < tournament.numRounds ? t('tournament.rounds.nextBtn') : t('tournament.rounds.finishBtn')}
                                        </button>
                                    )}
                                </div>

                                <div className="grid gap-3">
                                    {activeRound.games.map((game) => {
                                        const white = tournament.players.find(p => p.id === game.whiteId);
                                        const black = tournament.players.find(p => p.id === game.blackId);
                                        const isBye = game.blackId === 'BYE';

                                        return (
                                            <div key={game.id} className="card flex flex-col md:flex-row items-center gap-4 bg-white hover:border-brand-primary/30 transition-all">
                                                <div className="flex-1 w-full grid grid-cols-[1fr,auto,1fr] items-center gap-3 sm:gap-6 text-center">
                                                    <div className="text-right min-w-0">
                                                        <p className="font-bold text-slate-800 text-sm sm:text-lg truncate">{white?.name}</p>
                                                        {white?.rating && <p className="text-[10px] text-slate-400 font-mono">ELO: {white.rating}</p>}
                                                    </div>
                                                    <div className="px-2 py-0.5 bg-slate-100 rounded text-[10px] font-bold text-slate-400">VS</div>
                                                    <div className="text-left min-w-0">
                                                        <p className={cn("font-bold text-slate-800 text-sm sm:text-lg truncate", isBye && "text-slate-400 italic font-medium")}>
                                                            {isBye ? t('tournament.rounds.bye') : black?.name}
                                                        </p>
                                                        {!isBye && black?.rating && <p className="text-[10px] text-slate-400 font-mono">ELO: {black.rating}</p>}
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-1 bg-slate-50 p-1.5 rounded-2xl w-full md:w-auto">
                                                    {[
                                                        { label: '1-0', val: '1-0' },
                                                        { label: '½-½', val: '0.5-0.5' },
                                                        { label: '0-1', val: '0-1' },
                                                    ].map(btn => (
                                                        <button
                                                            key={btn.val}
                                                            disabled={isBye || activeRound.status === 'locked' || tournament.status === 'finished'}
                                                            onClick={() => updateResult(activeRound.number, game.id, btn.val as any)}
                                                            className={cn(
                                                                "flex-1 md:flex-none px-4 md:px-6 py-3 rounded-xl text-xs md:text-sm font-black transition-all",
                                                                game.result === btn.val ? "bg-brand-primary text-white shadow-md ring-2 ring-brand-primary/20" : 
                                                                isBye && btn.val === '1-0' ? "invisible" :
                                                                "text-slate-400 hover:bg-white hover:text-brand-primary"
                                                            )}
                                                        >
                                                            {btn.label}
                                                        </button>
                                                    ))}
                                                    {isBye && (
                                                        <span className="w-full text-center py-3 bg-emerald-50 text-emerald-700 rounded-xl text-sm font-black italic">
                                                            {t('tournament.rounds.bye')}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })()}

                    {/* Previous Rounds Toggle */}
                    {tournament.rounds.length > 1 && (
                        <div className="border-t border-slate-200 pt-8 mt-12">
                            <button 
                                onClick={() => setShowPrevious(!showPrevious)}
                                className="flex items-center gap-2 text-slate-400 hover:text-brand-primary font-bold transition-all mx-auto bg-slate-50 px-6 py-3 rounded-full border border-slate-100"
                            >
                                {showPrevious ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                {showPrevious ? t('tournament.rounds.hidePrevious') : t('tournament.rounds.viewPrevious')}
                            </button>
                            
                            {showPrevious && (
                                <motion.div 
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    className="space-y-12 mt-8"
                                >
                                    {tournament.rounds.slice(0, -1).reverse().map((round) => (
                                        <div key={round.id || round.number} className="space-y-4 opacity-80 hover:opacity-100 transition-opacity">
                                            <div className="flex items-center justify-between px-4">
                                                <div className="flex items-center gap-3">
                                                    <h3 className="text-xl font-black text-slate-400">
                                                        {t('tournament.rounds.roundTitle', { number: round.number })}
                                                    </h3>
                                                    <span className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 text-slate-500 rounded-full text-[10px] font-bold uppercase tracking-widest border border-slate-200">
                                                        <Lock size={12} /> {t('tournament.rounds.status.locked')}
                                                    </span>
                                                    <button 
                                                        onClick={() => exportRoundResultsPDF(tournament, round, t)}
                                                        className="flex items-center gap-1.5 px-3 py-1 bg-slate-50 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-full text-[10px] font-bold uppercase tracking-widest border border-slate-100 transition-all"
                                                    >
                                                        <Download size={12} /> {t('reports.exportPdf')}
                                                    </button>
                                                </div>
                                                <button 
                                                    onClick={() => unlockRound(round.number)}
                                                    className="flex items-center gap-1.5 text-[11px] font-bold text-brand-primary hover:bg-brand-primary/10 px-3 py-1.5 rounded-lg transition-all"
                                                >
                                                    <Unlock size={14} /> {t('tournament.rounds.unlock')}
                                                </button>
                                            </div>

                                            <div className="grid gap-2 border-l-4 border-slate-100 ml-4 pl-4">
                                                {round.games.map((game) => {
                                                    const white = tournament.players.find(p => p.id === game.whiteId);
                                                    const black = tournament.players.find(p => p.id === game.blackId);
                                                    const isBye = game.blackId === 'BYE';

                                                    return (
                                                        <div key={game.id} className="flex items-center justify-between bg-slate-50/50 p-3 rounded-xl">
                                                            <div className="flex-1 grid grid-cols-[1fr,auto,1fr] items-center gap-4 text-center">
                                                                <span className="font-bold text-slate-700 text-sm text-right truncate">{white?.name}</span>
                                                                <span className="text-[10px] font-bold text-slate-300">VS</span>
                                                                <span className={cn("font-bold text-slate-700 text-sm text-left truncate", isBye && "text-slate-400 italic")}>
                                                                    {isBye ? t('tournament.rounds.bye') : black?.name}
                                                                </span>
                                                            </div>
                                                            <div className="min-w-[80px] text-center">
                                                                <span className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-black text-brand-primary">
                                                                    {game.result || '-'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                </motion.div>
                            )}
                        </div>
                    )}
                </div>
            )}
          </motion.div>
        )}

        {activeTab === 'standings' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                <div className="table-container bg-white shadow-sm">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                                <th className="px-5 py-4 border-b border-slate-100">{t('tournament.standings.rank')}</th>
                                <th className="px-5 py-4 border-b border-slate-100">{t('tournament.standings.player')}</th>
                                <th className="px-5 py-4 border-b border-slate-100 hidden sm:table-cell">{t('tournament.standings.rating')}</th>
                                <th className="px-5 py-4 border-b border-slate-100">{t('tournament.standings.score')}</th>
                                <th className="px-5 py-4 border-b border-slate-100">{t('tournament.standings.bh')}</th>
                                <th className="px-5 py-4 border-b border-slate-100 hidden sm:table-cell">{t('tournament.standings.wins')}</th>
                                <th className="px-5 py-4 border-b border-slate-100 hidden sm:table-cell">{t('tournament.standings.gp')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {calculateStandings(tournament.players, tournament.rounds).map((p, i) => (
                                <tr key={p.id} className={cn("hover:bg-slate-50/50 transition-colors", i < 3 && "bg-brand-secondary/5 font-medium")}>
                                    <td className="px-5 py-4 font-mono text-slate-400 text-sm">{i + 1}</td>
                                    <td className="px-5 py-4">
                                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 overflow-hidden">
                                            <div className="flex items-center gap-1 min-w-0">
                                                {i === 0 && <Trophy size={14} className="text-brand-secondary shrink-0" />}
                                                <span className="font-bold text-slate-700 text-sm truncate">{p.name}</span>
                                            </div>
                                            {p.club && <span className="text-[10px] px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded uppercase self-start sm:self-center">{p.club}</span>}
                                        </div>
                                    </td>
                                    <td className="px-5 py-4 text-slate-500 font-mono text-sm hidden sm:table-cell">{p.rating || '-'}</td>
                                    <td className="px-5 py-4"><span className="px-2 py-0.5 bg-brand-primary text-white rounded text-xs font-black">{p.score}</span></td>
                                    <td className="px-5 py-4 text-slate-600 font-bold text-sm">{p.buchholz.toFixed(1)}</td>
                                    <td className="px-5 py-4 text-slate-500 text-sm hidden sm:table-cell">{p.wins}</td>
                                    <td className="px-5 py-4 text-slate-500 text-sm hidden sm:table-cell">{p.gamesPlayed}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </motion.div>
        )}
        {activeTab === 'share' && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-4xl mx-auto space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Public Sharing Card */}
              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-brand-primary/10 rounded-2xl text-brand-primary">
                    <Share2 size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-brand-primary">{t('common.shareLink')}</h3>
                    <p className="text-sm text-slate-400">Share with players and spectators</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Public Link</label>
                    <div className="flex gap-2">
                        <input 
                          readOnly
                          className="flex-1 bg-slate-50 px-4 py-3 rounded-xl border border-slate-100 text-sm font-mono text-slate-600"
                          value={`${window.location.origin}/tournament/${tournament.id}`}
                        />
                        <button onClick={copyShareLink} className="p-3 bg-brand-primary text-white rounded-xl hover:bg-brand-dark transition-colors">
                          <Share2 size={20} />
                        </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Access Code</label>
                    <div className="flex items-center justify-between bg-slate-800 text-white p-4 rounded-xl">
                        <span className="text-2xl font-black tracking-widest">{tournament.accessCode}</span>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText(tournament.accessCode);
                            toast.success("Code copied");
                          }}
                          className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                        >
                          <TableIcon size={20} />
                        </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-center gap-4 py-6 border-y border-slate-50">
                   <div className="p-4 bg-white rounded-2xl shadow-inner border border-slate-100">
                      <QRCodeSVG 
                        value={`${window.location.origin}/tournament/${tournament.id}`} 
                        size={160}
                        level="H"
                        includeMargin={true}
                      />
                   </div>
                   <p className="text-[11px] text-slate-400 font-medium text-center px-8">Players can scan this QR code to view live pairings and standings on their phones.</p>
                </div>
              </div>

              {/* Privacy Settings Card */}
              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                 <div className="flex items-center gap-3">
                  <div className="p-3 bg-brand-secondary/10 rounded-2xl text-brand-secondary">
                    <Lock size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-brand-primary">Privacy & Display</h3>
                    <p className="text-sm text-slate-400">Control how the public sees your event</p>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                    <div>
                      <p className="font-bold text-slate-700">Show in Public Search</p>
                      <p className="text-[11px] text-slate-400">Allow players to find this event via name search</p>
                    </div>
                    <button 
                      onClick={() => save({...tournament, allowSearch: !tournament.allowSearch})}
                      className={cn(
                        "w-12 h-6 rounded-full transition-all relative",
                        tournament.allowSearch ? "bg-brand-primary" : "bg-slate-300"
                      )}
                    >
                      <div className={cn(
                        "absolute top-1 w-4 h-4 rounded-full bg-white transition-all",
                        tournament.allowSearch ? "left-7" : "left-1"
                      )} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                    <div>
                      <p className="font-bold text-slate-700">Visibility</p>
                      <p className="text-[11px] text-slate-400">Protected requires access code to view</p>
                    </div>
                    <select 
                      className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-bold"
                      value={tournament.visibility}
                      onChange={(e) => save({...tournament, visibility: e.target.value as any})}
                    >
                      <option value="public">Public</option>
                      <option value="protected">Protected</option>
                    </select>
                  </div>

                  <div className="p-5 bg-amber-50 rounded-2xl border border-amber-100 flex gap-3">
                    <AlertCircle size={20} className="text-amber-600 shrink-0" />
                    <div>
                       <p className="text-xs font-bold text-amber-800">Note for Organizers</p>
                       <p className="text-[11px] text-amber-700 mt-0.5">Even if set to 'Protected', users with the direct link can still view the tournament. The access code is required for discovery or generic access via the /access page.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
