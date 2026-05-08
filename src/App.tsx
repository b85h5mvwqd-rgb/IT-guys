import { BrowserRouter, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { Home } from './pages/Home';
import { AdminDashboard } from './pages/AdminDashboard';
import { TournamentAdmin } from './pages/TournamentAdmin';
import { PublicView } from './pages/PublicView';
import { AccessPage } from './pages/AccessPage';
import { SearchPage } from './pages/SearchPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SupabaseSetupBanner } from './components/SupabaseSetupBanner';
import { Trophy, LayoutDashboard, Languages, Search, LogOut } from 'lucide-react';
import { Toaster } from 'sonner';
import { useTranslation } from 'react-i18next';
import './i18n';

function Header() {
  const { t, i18n } = useTranslation();
  const { user, signOut, isConfigured } = useAuth();
  const navigate = useNavigate();

  const toggleLanguage = () => {
    const langs = ['en', 'ru', 'tr'];
    const currentIdx = langs.indexOf(i18n.language.split('-')[0]);
    const nextIdx = (currentIdx + 1) % langs.length;
    i18n.changeLanguage(langs[nextIdx]);
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <header className="bg-brand-primary text-white shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold italic group">
          <div className="bg-brand-secondary p-1.5 rounded-lg group-hover:rotate-12 transition-transform">
            <Trophy className="text-brand-primary w-5 h-5" />
          </div>
          <span>{t('common.appName')}</span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-4">
          <Link to="/search" className="p-2 hover:bg-white/10 rounded-full transition-colors hidden sm:flex">
            <Search size={18} />
          </Link>
          <button 
            onClick={toggleLanguage}
            className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-white/10 rounded-full transition-colors text-xs font-bold uppercase tracking-wider"
          >
            <Languages size={18} />
            <span className="hidden xs:inline">{i18n.language.split('-')[0]}</span>
          </button>
          
          <Link to="/access" className="p-2 hover:bg-white/10 rounded-full transition-colors flex items-center gap-1.5 text-xs font-bold uppercase">
             <Search size={18} />
             <span className="hidden sm:inline">Access</span>
          </Link>

          <Link to="/admin" className="hover:text-brand-secondary transition-colors flex items-center gap-1.5 font-bold text-sm">
            <LayoutDashboard size={18} />
            <span className="hidden sm:inline">{t('admin.dashboardTitle')}</span>
          </Link>

          {isConfigured && user && (
            <button 
              onClick={handleLogout}
              className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/60 hover:text-white"
            >
              <LogOut size={18} />
            </button>
          )}
          
          {isConfigured && !user && (
            <Link to="/login" className="btn-secondary py-2 px-4 text-xs font-black uppercase">
              Login
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export default function App() {
  const { t } = useTranslation();
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-brand-light">
          <Toaster position="top-center" expand={false} richColors />
          <SupabaseSetupBanner />
          <Header />
          <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/access" element={<AccessPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/admin" element={
                <ProtectedRoute>
                  <AdminDashboard />
                </ProtectedRoute>
              } />
              <Route path="/admin/tournament/:id" element={
                <ProtectedRoute>
                  <TournamentAdmin />
                </ProtectedRoute>
              } />
              <Route path="/tournament/:id" element={<PublicView />} />
            </Routes>
          </main>
          <footer className="bg-white border-t border-slate-200 py-6 sm:py-8">
            <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
              <p>&copy; {new Date().getFullYear()} SwissMate — {t('home.subtitle')}</p>
            </div>
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
