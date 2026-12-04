import React, { useEffect, useState } from 'react';
import { ensureDatabaseSeeded, getAppSettings } from './db/database';
import { NavSectionId, useAppStore } from './store/useAppStore';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { usePWAUpdate } from './hooks/usePWAUpdate';
import { ProgressDashboard } from './components/ProgressDashboard';
import { PrepPlanView } from './components/PrepPlanView';
import { TrainerView } from './components/TrainerView';
import { KnowledgeBaseView } from './components/KnowledgeBaseView';
import { TimelineView } from './components/TimelineView';
import {
  PersonsView,
  CultureView,
  MapsView,
  WW2View,
  WorldHistoryView,
} from './components/SpecializedModules';
import { FlashcardsView } from './components/FlashcardsView';
import { MockExamView } from './components/MockExamView';
import { ErrorJournalView } from './components/ErrorJournalView';
import { TutorCabinetView } from './components/TutorCabinetView';
import { SettingsView } from './components/SettingsView';
import { AiAssistantDrawer } from './components/AiAssistantDrawer';
import {
  TrendingUp,
  Target,
  PenTool,
  BookOpen,
  Clock,
  Users,
  Landmark,
  Map as MapIcon,
  Shield,
  Globe2,
  Layers,
  ClipboardCheck,
  AlertCircle,
  GraduationCap,
  Settings,
  Menu,
  X,
  WifiOff,
  Smartphone,
  RefreshCw,
} from 'lucide-react';

interface NavGroup {
  groupTitle: string;
  items: { id: NavSectionId; label: string; icon: React.ReactNode }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    groupTitle: 'Подготовка и экзамен',
    items: [
      { id: 'progress', label: 'Мой прогресс', icon: <TrendingUp className="w-4 h-4" /> },
      { id: 'prep_plan', label: 'Подготовка к ЕГЭ', icon: <Target className="w-4 h-4" /> },
      { id: 'trainer', label: 'Тренажёр 1–22', icon: <PenTool className="w-4 h-4" /> },
      { id: 'mock_exam', label: 'Пробный экзамен', icon: <ClipboardCheck className="w-4 h-4" /> },
      { id: 'errors', label: 'Журнал ошибок', icon: <AlertCircle className="w-4 h-4" /> },
      { id: 'flashcards', label: 'Карточки SM-2', icon: <Layers className="w-4 h-4" /> },
    ],
  },
  {
    groupTitle: 'Системная теория',
    items: [
      { id: 'knowledge', label: 'База знаний', icon: <BookOpen className="w-4 h-4" /> },
      { id: 'timeline', label: 'Хронология', icon: <Clock className="w-4 h-4" /> },
      { id: 'persons', label: 'Исторические личности', icon: <Users className="w-4 h-4" /> },
      { id: 'culture', label: 'Культура', icon: <Landmark className="w-4 h-4" /> },
      { id: 'maps', label: 'Исторические карты', icon: <MapIcon className="w-4 h-4" /> },
      { id: 'ww2', label: 'Великая Отечественная', icon: <Shield className="w-4 h-4" /> },
      { id: 'world_history', label: 'Всеобщая история', icon: <Globe2 className="w-4 h-4" /> },
    ],
  },
  {
    groupTitle: 'Преподавание и система',
    items: [
      { id: 'tutor_cabinet', label: 'Кабинет репетитора', icon: <GraduationCap className="w-4 h-4" /> },
      { id: 'settings', label: 'Настройки', icon: <Settings className="w-4 h-4" /> },
    ],
  },
];

export default function App() {
  const {
    activeSection,
    setActiveSection,
    mobileMenuOpen,
    setMobileMenuOpen,
    setTheme,
    setAiEnabled,
    toasts,
    dismissToast,
  } = useAppStore();

  const isOnline = useOnlineStatus();
  const { canInstall, promptInstall } = usePWAInstall();
  const { needRefresh, applyUpdate } = usePWAUpdate();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await ensureDatabaseSeeded();
      const settings = await getAppSettings();
      if (!mounted) return;
      setTheme(settings.theme);
      setAiEnabled(settings.aiEnabled);
      setReady(true);
    })();
    return () => {
      mounted = false;
    };
  }, [setTheme, setAiEnabled]);

  const renderSection = () => {
    switch (activeSection) {
      case 'progress':
        return <ProgressDashboard />;
      case 'prep_plan':
        return <PrepPlanView />;
      case 'trainer':
        return <TrainerView />;
      case 'knowledge':
        return <KnowledgeBaseView />;
      case 'timeline':
        return <TimelineView />;
      case 'persons':
        return <PersonsView />;
      case 'culture':
        return <CultureView />;
      case 'maps':
        return <MapsView />;
      case 'ww2':
        return <WW2View />;
      case 'world_history':
        return <WorldHistoryView />;
      case 'flashcards':
        return <FlashcardsView />;
      case 'mock_exam':
        return <MockExamView />;
      case 'errors':
        return <ErrorJournalView />;
      case 'tutor_cabinet':
        return <TutorCabinetView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <ProgressDashboard />;
    }
  };

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#FBF9F5] dark:bg-[#0F141B] text-slate-800 dark:text-slate-200 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-serif text-2xl font-semibold">ЕГЭ по истории 2027</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Подготовка локальной базы кодификатора и карточек SM-2...
          </p>
        </div>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#F5F1E8] dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800">
      <div className="px-5 py-5 border-b border-slate-200 dark:border-slate-800">
        <p className="text-[11px] font-mono uppercase tracking-widest text-[#8C1D18] dark:text-amber-400 font-semibold">
          ФИПИ · КИМ 2027
        </p>
        <p className="font-serif text-xl font-bold text-slate-900 dark:text-slate-100 leading-tight mt-0.5">
          История ЕГЭ
        </p>
        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">Тренажёр репетитора</p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.groupTitle} className="space-y-1">
            <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              {group.groupTitle}
            </p>
            {group.items.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm text-left transition-colors ${
                    active
                      ? 'bg-[#1E3A5F] text-white font-medium'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-900'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {canInstall && (
        <div className="p-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={promptInstall}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-[#1E3A5F] text-[#1E3A5F] dark:text-sky-400 dark:border-sky-700 text-xs font-medium hover:bg-[#1E3A5F]/5"
          >
            <Smartphone className="w-3.5 h-3.5" />
            Установить на устройство
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FBF9F5] dark:bg-[#0F141B] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-slate-950/50">
          <div className="w-72 max-w-[85vw] h-full relative">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Закрыть меню"
              className="absolute top-4 right-3 p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#F5F1E8]/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 no-print">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Открыть навигацию"
            className="p-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-serif text-lg font-bold">ЕГЭ по истории 2027</span>
          <span className="font-mono text-xs text-slate-500">ФИПИ</span>
        </header>

        {/* Offline / Update Banners */}
        {(!isOnline || needRefresh) && (
          <div className="px-4 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 text-xs flex flex-wrap items-center justify-between gap-2 no-print">
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 text-amber-900 dark:text-amber-200 font-medium">
                <WifiOff className="w-3.5 h-3.5" />
                Автономный режим: тренажёр, база знаний, карточки SM-2 и проверка части 1 работают офлайн.
              </span>
            )}
            {needRefresh && (
              <button
                type="button"
                onClick={applyUpdate}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#1E3A5F] text-white font-medium ml-auto"
              >
                <RefreshCw className="w-3 h-3" />
                Доступна новая версия — обновить
              </button>
            )}
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {renderSection()}
        </main>
      </div>

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm w-full px-4 sm:px-0 no-print">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`p-3.5 rounded-md border shadow-lg text-sm flex items-start justify-between gap-3 ${
                t.tone === 'success'
                  ? 'bg-emerald-900 text-white border-emerald-700'
                  : t.tone === 'error'
                    ? 'bg-rose-900 text-white border-rose-700'
                    : 'bg-slate-900 text-white border-slate-700'
              }`}
            >
              <span>{t.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-white/80 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Optional AI Drawer */}
      <AiAssistantDrawer />
    </div>
  );
}
