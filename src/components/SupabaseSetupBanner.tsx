import React from 'react';
import { AlertCircle, Terminal, Database } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function SupabaseSetupBanner() {
  const { isConfigured } = useAuth();
  
  if (isConfigured) return null;

  return (
    <div className="bg-amber-50 border-b border-amber-200 py-3 px-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-amber-800">
          <div className="bg-amber-100 p-2 rounded-lg">
            <AlertCircle size={18} className="text-amber-600" />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-widest">Developer Preview Mode</p>
            <p className="text-[10px] font-medium opacity-80">Supabase is not configured. Using Local Storage for this session.</p>
          </div>
        </div>
        
        <div className="hidden md:flex items-center gap-6">
          <div className="flex items-center gap-2">
            <Database size={14} className="text-amber-400" />
            <span className="text-[10px] font-bold text-amber-700/50">Storage: Local</span>
          </div>
          <div className="flex items-center gap-2">
            <Terminal size={14} className="text-amber-400" />
            <span className="text-[10px] font-bold text-amber-700/50">Auth: Disabled</span>
          </div>
        </div>
      </div>
    </div>
  );
}
