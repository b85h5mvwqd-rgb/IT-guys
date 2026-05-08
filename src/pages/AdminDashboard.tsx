import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trophy, Calendar, MapPin, Trash2, ChevronRight, Loader2 } from 'lucide-react';
import { UnifiedStorage } from '../services/unifiedStorage';
import { useAuth } from '../contexts/AuthContext';
import { Tournament } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

export function AdminDashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    date: new Date().toISOString().split('T')[0],
    numRounds: 5,
    timeControl: '15+10',
    tieBreakSystem: 'Buchholz' as const
  });

  useEffect(() => {
    const fetchTournaments = async () => {
      try {
        const data = await UnifiedStorage.getTournaments(user?.id);
        setTournaments(data);
      } catch (error) {
        console.error('Failed to fetch tournaments:', error);
        toast.error('Error', { description: 'Could not load your tournaments.' });
      } finally {
        setLoading(false);
      }
    };
    fetchTournaments();
  }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const newTournament: Tournament = {
      id: crypto.randomUUID(),
      ...formData,
      players: [],
      rounds: [],
      status: 'draft',
      createdAt: Date.now(),
      visibility: 'public',
      accessCode: Math.random().toString(36).substring(2, 6).toUpperCase(),
      allowSearch: true,
      ownerId: user?.id
    };

    try {
      await UnifiedStorage.saveTournament(newTournament, user?.id);
      setTournaments([newTournament, ...tournaments]);
      setShowCreateModal(false);
      toast.success(t('common.appName'), { description: t('admin.createForm.submit') });
    } catch (error: any) {
      toast.error('Failed to create tournament', { description: error.message });
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm(t('admin.deleteConfirm'))) {
      try {
        await UnifiedStorage.deleteTournament(id, user?.id);
        setTournaments(tournaments.filter(t => t.id !== id));
        toast.error(t('common.delete'), { description: 'Tournament removed' });
      } catch (error: any) {
        toast.error('Delete failed', { description: error.message });
      }
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-primary">{t('admin.dashboardTitle')}</h1>
          <p className="text-slate-500">{t('admin.dashboardDesc')}</p>
        </div>
        <button 
          onClick={() => setShowCreateModal(true)}
          className="btn-primary w-full sm:w-auto py-3.5"
        >
          <Plus size={20} />
          {t('common.createTournament')}
        </button>
      </div>

      <div className="grid gap-3 sm:gap-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 animate-pulse">
            <Loader2 className="w-10 h-10 text-brand-primary animate-spin mb-4" />
            <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Loading Tournaments</p>
          </div>
        ) : tournaments.length === 0 ? (
          <div className="text-center py-16 sm:py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
            <Trophy className="mx-auto w-12 h-12 text-slate-300 mb-4" />
            <h3 className="text-xl font-bold text-slate-400">{t('admin.noTournaments')}</h3>
            <p className="text-slate-400">{t('admin.startFirst')}</p>
          </div>
        ) : (
          tournaments.map((t_item) => (
            <Link 
              key={t_item.id} 
              to={`/admin/tournament/${t_item.id}`}
              className="group bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100 hover:border-brand-primary hover:shadow-md transition-all flex items-center justify-between"
            >
              <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-emerald-50 text-brand-primary rounded-xl flex items-center justify-center shrink-0">
                  <Trophy size={18} className="sm:w-6 sm:h-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg sm:text-xl font-bold group-hover:text-brand-primary transition-colors truncate">{t_item.name}</h3>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] sm:text-sm text-slate-400 mt-0.5">
                    <span className="flex items-center gap-1 shrink-0"><Calendar size={14} /> {t_item.date}</span>
                    <span className="flex items-center gap-1 shrink-0"><MapPin size={14} /> {t_item.location}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 sm:gap-6 pl-4">
                <div className="text-right hidden tiny:block">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    t_item.status === 'draft' ? 'bg-slate-100 text-slate-600' :
                    t_item.status === 'ongoing' ? 'bg-emerald-100 text-emerald-700' :
                    'bg-slate-800 text-white'
                  }`}>
                    {t(`common.${t_item.status}`)}
                  </span>
                  <p className="text-[10px] text-slate-400 mt-1">{t('admin.playerCount', { count: t_item.players.length })}</p>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 text-slate-300 group-hover:text-brand-primary transition-colors pr-2 sm:pr-0">
                  <button 
                    onClick={(e) => handleDelete(t_item.id, e)}
                    className="p-1.5 sm:p-2 hover:bg-red-50 hover:text-red-600 rounded-lg transition-all"
                  >
                    <Trash2 size={18} className="sm:w-5 sm:h-5" />
                  </button>
                  <ChevronRight size={20} className="sm:w-6 sm:h-6" />
                </div>
              </div>
            </Link>
          ))
        )}
      </div>

      {/* Create Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCreateModal(false)}
              className="absolute inset-0 bg-brand-dark/30 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="relative w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-extrabold text-brand-primary">{t('admin.createForm.title')}</h2>
                <button onClick={() => setShowCreateModal(false)} className="text-slate-400 p-2 text-2xl leading-none">&times;</button>
              </div>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-600">{t('admin.createForm.name')}</label>
                  <input 
                    required 
                    type="text" 
                    placeholder="e.g. City Open 2024"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all text-base"
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-600">{t('admin.createForm.location')}</label>
                    <input 
                      required 
                      type="text" 
                      placeholder="Address or Town"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all text-base"
                      value={formData.location}
                      onChange={e => setFormData({...formData, location: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-600">{t('admin.createForm.date')}</label>
                    <input 
                      required 
                      type="date" 
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all text-base"
                      value={formData.date}
                      onChange={e => setFormData({...formData, date: e.target.value})}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-600">{t('admin.createForm.rounds')}</label>
                    <input 
                      required 
                      type="number" min="1" max="20"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all text-base"
                      value={formData.numRounds}
                      onChange={e => setFormData({...formData, numRounds: parseInt(e.target.value)})}
                    />
                  </div>
                   <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-600">{t('admin.createForm.timeControl')}</label>
                    <input 
                      required 
                      type="text" placeholder="e.g. 15+10"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all text-base"
                      value={formData.timeControl}
                      onChange={e => setFormData({...formData, timeControl: e.target.value})}
                    />
                  </div>
                </div>
                <div className="flex gap-3 sm:gap-4 pt-4 pb-4">
                  <button 
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 px-6 py-3.5 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all"
                  >
                    {t('common.cancel')}
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 px-6 py-3.5 bg-brand-primary text-white rounded-xl font-bold shadow-lg hover:shadow-xl transition-all"
                  >
                    {t('admin.createForm.submit')}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
