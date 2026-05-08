import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { UnifiedStorage } from '../services/unifiedStorage';
import { Tournament } from '../types';
import { Search, Trophy, Calendar, MapPin, ChevronRight, Filter, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';

export function SearchPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPublic = async () => {
      try {
        const data = await UnifiedStorage.getPublicTournaments();
        setTournaments(data);
      } catch (error) {
        console.error('Failed to fetch public tournaments:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchPublic();
  }, []);

  const filtered = tournaments.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 max-w-5xl mx-auto py-8 px-4">
      <div className="text-center space-y-4">
        <h1 className="text-4xl sm:text-5xl font-black text-brand-primary tracking-tight">Find Tournaments</h1>
        <p className="text-slate-500 max-w-xl mx-auto">Discover and follow live chess tournaments from around the world.</p>
      </div>

      <div className="relative max-w-2xl mx-auto">
        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={24} />
        <input 
          type="text" 
          placeholder="Search by name or city..."
          className="w-full pl-16 pr-6 py-5 bg-white rounded-[30px] border border-slate-100 shadow-xl focus:outline-none focus:ring-4 focus:ring-brand-primary/5 transition-all text-lg"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid gap-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-12 h-12 text-brand-primary animate-spin mb-4" />
            <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Searching Global Events...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-slate-50 rounded-[40px] border-2 border-dashed border-slate-200">
             <Filter className="mx-auto w-12 h-12 text-slate-300 mb-4" />
             <h3 className="text-xl font-bold text-slate-400">No tournaments found</h3>
             <p className="text-slate-400">Try a different search term or check back later.</p>
          </div>
        ) : (
          filtered.map((t, idx) => (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              key={t.id}
            >
              <Link 
                to={`/tournament/${t.id}`}
                className="group flex flex-col md:flex-row items-center gap-6 bg-white p-6 sm:p-8 rounded-[30px] border border-slate-100 shadow-sm hover:shadow-xl hover:border-brand-primary transition-all overflow-hidden relative"
              >
                <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                  <Trophy size={120} />
                </div>

                <div className="w-16 h-16 bg-brand-primary/5 rounded-2xl flex items-center justify-center text-brand-primary group-hover:scale-110 transition-transform">
                  <Trophy size={32} />
                </div>

                <div className="flex-1 space-y-2 text-center md:text-left z-10">
                   <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                      <h2 className="text-2xl font-black text-brand-primary group-hover:text-brand-dark transition-colors">{t.name}</h2>
                      <span className={cn(
                        "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest",
                        t.status === 'ongoing' ? "bg-emerald-100 text-emerald-700" :
                        t.status === 'finished' ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-500"
                      )}>
                        {t.status === 'ongoing' ? "● Live Now" : t.status}
                      </span>
                   </div>
                   <div className="flex flex-wrap justify-center md:justify-start items-center gap-x-5 gap-y-1 text-slate-400 font-medium sm:text-sm text-xs">
                      <span className="flex items-center gap-1.5"><Calendar size={16} /> {t.date}</span>
                      <span className="flex items-center gap-1.5"><MapPin size={16} /> {t.location}</span>
                   </div>
                </div>

                <div className="flex items-center gap-2 group-hover:translate-x-2 transition-transform">
                   <span className="text-sm font-bold text-brand-primary group-hover:underline">View Live</span>
                   <ChevronRight className="text-brand-primary" size={20} />
                </div>
              </Link>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}

const cn = (...classes: any[]) => classes.filter(Boolean).join(' ');
