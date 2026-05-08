import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UnifiedStorage } from '../services/unifiedStorage';
import { Trophy, Key, ArrowRight, Search, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';

export function AccessPage() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) return;

    setLoading(true);
    try {
      const tournamentId = await UnifiedStorage.getTournamentByCode(code);

      if (tournamentId) {
        navigate(`/tournament/${tournamentId}`);
      } else {
        toast.error("Invalid access code", { description: "Please check your code and try again." });
      }
    } catch (error) {
      toast.error("Error", { description: "Something went wrong. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white p-8 sm:p-12 rounded-[40px] shadow-2xl border border-slate-100 text-center space-y-8"
      >
        <div className="inline-block p-4 bg-brand-primary/5 rounded-3xl mb-2">
          <Trophy className="text-brand-secondary w-12 h-12" />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-3xl font-black text-brand-primary tracking-tight">Enter Tournament</h1>
          <p className="text-slate-400">Enter the access code provided by the organizer</p>
        </div>

        <form onSubmit={handleAccess} className="space-y-4">
          <div className="relative group">
            <Key className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-brand-primary transition-colors" size={24} />
            <input 
              required
              disabled={loading}
              type="text" 
              placeholder="e.g. SWM-9284"
              className="w-full pl-14 pr-6 py-5 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-brand-primary/20 focus:bg-white focus:outline-none transition-all text-xl font-black tracking-widest text-slate-700 placeholder:text-slate-200 placeholder:font-normal uppercase disabled:opacity-50"
              value={code}
              onChange={e => setCode(e.target.value)}
            />
          </div>
          
          <button 
            disabled={loading}
            type="submit"
            className="w-full btn-primary py-5 text-lg shadow-xl shadow-brand-primary/20 flex items-center justify-center gap-3 disabled:opacity-50 h-[64px]"
          >
            {loading ? <Loader2 className="animate-spin" /> : <>Enter Tournament <ArrowRight size={20} /></>}
          </button>
        </form>

        <div className="pt-8 border-t border-slate-50">
          <button 
            onClick={() => navigate('/search')}
            className="text-sm font-bold text-slate-400 hover:text-brand-primary flex items-center justify-center gap-2 transition-all mx-auto"
          >
            <Search size={16} /> 
            Or find public tournaments
          </button>
        </div>
      </motion.div>
    </div>
  );
}
