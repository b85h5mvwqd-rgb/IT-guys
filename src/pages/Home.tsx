import { Link } from 'react-router-dom';
import { Trophy, Users, Calendar, Target, PlusCircle, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

export function Home() {
  const { t } = useTranslation();

  return (
    <div className="space-y-12 sm:space-y-16 py-4 sm:py-12">
      {/* Hero Section */}
      <section className="text-center space-y-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-block p-3 bg-brand-primary/5 rounded-2xl mb-2 sm:mb-4"
        >
          <Trophy className="w-10 h-10 sm:w-12 sm:h-12 text-brand-secondary mx-auto" />
        </motion.div>
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-4xl sm:text-5xl md:text-7xl font-extrabold text-brand-primary leading-[1.1]"
        >
          {t('home.heroTitle').split(',')[0]},<br />
          <span className="text-brand-secondary">{t('home.heroTitle').split(',')[1]}</span>
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto px-4"
        >
          {t('home.heroDesc')}
        </motion.p>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center pt-4 px-6"
        >
          <Link 
            to="/admin" 
            className="px-6 sm:px-8 py-3.5 sm:py-4 bg-brand-primary text-white rounded-xl font-bold shadow-lg shadow-brand-primary/20 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <PlusCircle size={20} />
            {t('common.createTournament')}
          </Link>
          <Link 
            to="/admin" 
            className="px-6 sm:px-8 py-3.5 sm:py-4 bg-white text-brand-primary border-2 border-brand-primary rounded-xl font-bold hover:bg-brand-primary/5 transition-all flex items-center justify-center gap-2"
          >
            <Search size={20} />
            {t('common.viewPublic').split(' ')[0] === 'View' ? 'My Tournaments' : t('admin.dashboardTitle')}
          </Link>
        </motion.div>
      </section>

      {/* Features Grid */}
      <section className="grid sm:grid-cols-3 gap-6 sm:gap-8 pt-8">
        {[
          { icon: Users, color: 'bg-emerald-50 text-brand-primary', title: t('home.feat1Title'), desc: t('home.feat1Desc') },
          { icon: Target, color: 'bg-amber-50 text-brand-secondary', title: t('home.feat2Title'), desc: t('home.feat2Desc') },
          { icon: Calendar, color: 'bg-slate-50 text-slate-600', title: t('home.feat3Title'), desc: t('home.feat3Desc') }
        ].map((feat, idx) => (
          <div key={idx} className="p-6 sm:p-8 bg-white rounded-3xl shadow-sm border border-slate-100 space-y-4">
            <div className={`w-12 h-12 ${feat.color} flex items-center justify-center rounded-xl`}>
              <feat.icon size={24} />
            </div>
            <h3 className="text-xl font-bold">{feat.title}</h3>
            <p className="text-slate-500 text-sm sm:text-base">{feat.desc}</p>
          </div>
        ))}
      </section>

      {/* Explanation Section */}
      <section className="bg-brand-primary rounded-[2rem] sm:rounded-[3rem] p-8 sm:p-16 text-white chess-pattern">
        <div className="max-w-3xl space-y-8">
          <h2 className="text-2xl sm:text-4xl font-bold leading-tight">{t('home.promoTitle')}</h2>
          <div className="grid sm:grid-cols-2 gap-6 sm:gap-8">
            {[
              { title: t('home.promo1Title'), desc: t('home.promo1Desc') },
              { title: t('home.promo2Title'), desc: t('home.promo2Desc') },
              { title: t('home.promo3Title'), desc: t('home.promo3Desc') },
              { title: t('home.promo4Title'), desc: t('home.promo4Desc') }
            ].map((promo, idx) => (
              <div key={idx} className="space-y-2">
                <h4 className="font-bold text-brand-secondary">{promo.title}</h4>
                <p className="text-brand-light/70 text-sm">{promo.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

