import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Trophy, Mail, Lock, User, Eye, EyeOff, ArrowRight, ChevronLeft, AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';

export function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase) {
      toast.error("Supabase not configured", { description: "Auth is disabled in Developer Preview." });
      return;
    }

    setLoading(true);

    try {
      console.log('[Register] Attempting signup for:', email);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) throw error;
      
      console.log('[Register] Signup response data:', data);

      if (data.session) {
        console.log('[Register] Auto-logged in after signup');
        toast.success("Welcome aboard!", { description: "Your account is ready." });
        navigate('/admin');
      } else {
        console.log('[Register] Signup successful, but needs confirmation or manual login');
        toast.success("Account created!", { description: "Please check your email to confirm registration or try logging in." });
        navigate('/login');
      }
    } catch (error: any) {
      console.error('[Register] Error:', error);
      toast.error("Registration failed", { description: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#0a0a0a]">
      {/* Visual Side */}
      <div className="hidden md:flex md:w-1/2 bg-brand-primary relative overflow-hidden items-center justify-center p-12">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:40px_40px]" />
        </div>
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 text-center space-y-8"
        >
          <div className="inline-block p-6 bg-white/10 backdrop-blur-xl rounded-[40px] border border-white/20">
            <Trophy className="w-24 h-24 text-brand-secondary" />
          </div>
          <div className="space-y-4">
            <h1 className="text-6xl font-black text-white tracking-tight leading-tight">Join the<br /><span className="text-brand-secondary">Federation.</span></h1>
            <p className="text-white/60 text-lg max-w-md mx-auto font-medium">Create your professional organizer profile and start building your first Swiss tournament legacy.</p>
          </div>
        </motion.div>
      </div>

      {/* Form Side */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 relative">
        <Link to="/login" className="absolute top-8 left-8 text-white/40 hover:text-white flex items-center gap-2 text-sm font-bold transition-colors">
          <ChevronLeft size={20} /> Back to login
        </Link>

        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="w-full max-w-md space-y-10"
        >
          {!isSupabaseConfigured && (
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex gap-4 text-amber-200/80">
               <AlertTriangle className="shrink-0 text-amber-500" />
               <div className="text-xs space-y-1">
                 <p className="font-black text-amber-500 uppercase">Supabase Required</p>
                 <p>User registration requires Supabase. The app is currently running in local Developer Preview mode.</p>
               </div>
            </div>
          )}

          <div className="space-y-2">
            <h2 className="text-4xl font-black text-white tracking-tight">Register</h2>
            <p className="text-white/40 font-medium">Be part of the global chess ecosystem.</p>
          </div>

          <form onSubmit={handleRegister} className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] ml-1">Full Name</label>
                <div className="relative group">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-brand-secondary transition-colors" size={20} />
                  <input 
                    required
                    disabled={!isSupabaseConfigured}
                    type="text" 
                    placeholder="Aronian Levon"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-brand-secondary/20 focus:border-brand-secondary/40 transition-all placeholder:text-white/10 disabled:opacity-20"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] ml-1">Email Address</label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-brand-secondary transition-colors" size={20} />
                  <input 
                    required
                    disabled={!isSupabaseConfigured}
                    type="email" 
                    placeholder="name@example.com"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-brand-secondary/20 focus:border-brand-secondary/40 transition-all placeholder:text-white/10 disabled:opacity-20"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] ml-1">Password</label>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-brand-secondary transition-colors" size={20} />
                  <input 
                    required
                    disabled={!isSupabaseConfigured}
                    type={showPassword ? "text" : "password"} 
                    placeholder="••••••••"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-12 text-white focus:outline-none focus:ring-2 focus:ring-brand-secondary/20 focus:border-brand-secondary/40 transition-all placeholder:text-white/10 disabled:opacity-20"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20 hover:text-white/60 transition-colors"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                <p className="text-[10px] text-white/20 mt-2 px-1">Must be at least 8 characters long.</p>
              </div>
            </div>

            <button 
              disabled={loading || !isSupabaseConfigured}
              type="submit"
              className="w-full py-5 bg-brand-secondary text-brand-primary rounded-2xl font-black text-lg shadow-xl shadow-brand-secondary/10 hover:shadow-brand-secondary/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Creating Account..." : (
                <>Register <ArrowRight size={20} /></>
              )}
            </button>
          </form>

          <p className="text-center text-white/40 font-medium pt-4">
            Already have an account?{" "}
            <Link to="/login" className="text-brand-secondary font-black hover:underline underline-offset-4">Sign In</Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
