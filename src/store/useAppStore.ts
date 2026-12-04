import { create } from 'zustand';

export type NavSectionId =
  | 'progress'
  | 'prep_plan'
  | 'trainer'
  | 'knowledge'
  | 'timeline'
  | 'persons'
  | 'culture'
  | 'maps'
  | 'ww2'
  | 'world_history'
  | 'flashcards'
  | 'mock_exam'
  | 'errors'
  | 'tutor_cabinet'
  | 'settings';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface AppStoreState {
  activeSection: NavSectionId;
  mobileMenuOpen: boolean;
  theme: 'light' | 'dark';
  aiEnabled: boolean;
  aiDrawerOpen: boolean;
  aiDrawerContext: {
    mode: 'concept' | 'error' | 'summary' | 'part2_help';
    topic: string;
    context?: string;
    codifierCode?: string;
  } | null;
  filterCodifierCode: string | null;
  filterTaskNo: number | null;
  activeStudentId: string; // 'self' or student.id
  toasts: ToastMessage[];

  setActiveSection: (section: NavSectionId) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setAiEnabled: (enabled: boolean) => void;
  openAiDrawer: (ctx: NonNullable<AppStoreState['aiDrawerContext']>) => void;
  closeAiDrawer: () => void;
  setFilterCodifierCode: (code: string | null) => void;
  setFilterTaskNo: (taskNo: number | null) => void;
  setActiveStudentId: (id: string) => void;
  jumpToSectionWithTopic: (section: NavSectionId, codifierCode: string | null, taskNo?: number | null) => void;
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

export const useAppStore = create<AppStoreState>((set) => ({
  activeSection: 'progress',
  mobileMenuOpen: false,
  theme: 'light',
  aiEnabled: false,
  aiDrawerOpen: false,
  aiDrawerContext: null,
  filterCodifierCode: null,
  filterTaskNo: null,
  activeStudentId: 'self',
  toasts: [],

  setActiveSection: (section) => set({ activeSection: section, mobileMenuOpen: false }),
  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
  setTheme: (theme) => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark');
    }
    set({ theme });
  },
  setAiEnabled: (aiEnabled) => set({ aiEnabled }),
  openAiDrawer: (ctx) => set({ aiDrawerOpen: true, aiDrawerContext: ctx }),
  closeAiDrawer: () => set({ aiDrawerOpen: false }),
  setFilterCodifierCode: (code) => set({ filterCodifierCode: code }),
  setFilterTaskNo: (taskNo) => set({ filterTaskNo: taskNo }),
  setActiveStudentId: (id) => set({ activeStudentId: id }),
  jumpToSectionWithTopic: (section, codifierCode, taskNo = null) =>
    set({
      activeSection: section,
      filterCodifierCode: codifierCode,
      filterTaskNo: taskNo,
      mobileMenuOpen: false,
    }),
  pushToast: (text, tone = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts, { id, text, tone }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4200);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
