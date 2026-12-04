import React, { useEffect, useState } from 'react';
import {
  exportFullBackupJson,
  getAppSettings,
  importFullBackupJson,
  resetUserProgressOnly,
  saveAppSettings,
  buildEmptyConversionTable,
} from '../db/database';
import { AppSettings } from '../types/ege';
import { useAppStore } from '../store/useAppStore';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { usePWAUpdate } from '../hooks/usePWAUpdate';
import {
  Sun,
  Moon,
  Sparkles,
  Download,
  Upload,
  RotateCcw,
  Wifi,
  WifiOff,
  Smartphone,
  RefreshCw,
  Save,
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const { setTheme, setAiEnabled, pushToast } = useAppStore();
  const isOnline = useOnlineStatus();
  const { canInstall, isInstalled, promptInstall } = usePWAInstall();
  const { needRefresh, offlineReady, applyUpdate } = usePWAUpdate();

  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [aiServerConfigured, setAiServerConfigured] = useState<boolean | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    getAppSettings().then((s) => setSettings(s));
    fetch('/api/ai/status')
      .then((r) => r.json())
      .then((d) => setAiServerConfigured(Boolean(d.configured)))
      .catch(() => setAiServerConfigured(false));
  }, []);

  if (!settings) {
    return <div className="p-6 text-sm text-slate-500">Загрузка настроек...</div>;
  }

  const updateAndSave = async (next: AppSettings, toastMsg?: string) => {
    setSettings(next);
    await saveAppSettings(next);
    setTheme(next.theme);
    setAiEnabled(next.aiEnabled);
    if (toastMsg) pushToast(toastMsg, 'success');
  };

  const handleThemeChange = (theme: 'light' | 'dark') => {
    updateAndSave({ ...settings, theme }, `Тема переключена: ${theme === 'dark' ? 'тёмная' : 'светлая'}.`);
  };

  const handleToggleAi = () => {
    const nextVal = !settings.aiEnabled;
    updateAndSave(
      { ...settings, aiEnabled: nextVal },
      nextVal ? 'ИИ-помощник включён в тренажёре и базе знаний.' : 'ИИ-помощник отключён (строго автономный режим).'
    );
  };

  const handleScoreCellChange = (primary: number, raw: string) => {
    const num = raw.trim() === '' ? null : Math.max(0, Math.min(100, Number(raw)));
    const nextTable = settings.scoreConversionTable.map((row) =>
      row.primary === primary ? { ...row, secondary: Number.isNaN(num) ? null : num } : row
    );
    const hasConfigured = nextTable.some((r) => r.secondary !== null);
    setSettings({
      ...settings,
      scoreConversionTable: nextTable,
      scoreScaleConfigured: hasConfigured,
    });
  };

  const handleSaveScale = async () => {
    await saveAppSettings(settings);
    pushToast('Таблица перевода первичных баллов сохранена локально.', 'success');
  };

  const handleClearScale = async () => {
    const next: AppSettings = {
      ...settings,
      scoreScaleConfigured: false,
      scoreConversionTable: buildEmptyConversionTable(),
    };
    await updateAndSave(next, 'Таблица перевода баллов очищена.');
  };

  const handleExportBackup = async () => {
    const json = await exportFullBackupJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ege-history-2027-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Резервная копия JSON выгружена.', 'success');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await importFullBackupJson(text);
      const reloaded = await getAppSettings();
      setSettings(reloaded);
      setTheme(reloaded.theme);
      setAiEnabled(reloaded.aiEnabled);
      pushToast(
        `Импорт выполнен: учеников ${res.importedCounts.students}, попыток ${res.importedCounts.attempts}, карточек ${res.importedCounts.cards}.`,
        'success'
      );
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Некорректный формат JSON резервной копии.');
    } finally {
      e.target.value = '';
    }
  };

  const handleResetProgress = async () => {
    await resetUserProgressOnly();
    const fresh = await getAppSettings();
    setSettings(fresh);
    setTheme(fresh.theme);
    setAiEnabled(fresh.aiEnabled);
    setConfirmReset(false);
    pushToast('Личный прогресс, журнал ошибок и история попыток сброшены.', 'info');
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8C1D18] dark:text-amber-400 mb-1">
          Конфигурация, резервное копирование и PWA
        </p>
        <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-slate-100">
          Настройки приложения
        </h1>
      </header>

      {/* Оформление и профиль */}
      <section className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
        <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
          Интерфейс и профиль преподавателя
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Имя преподавателя / репетитора
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={settings.tutorName}
                onChange={(e) => setSettings({ ...settings, tutorName: e.target.value })}
                className="flex-1 px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
              <button
                type="button"
                onClick={() => updateAndSave(settings, 'Имя сохранено.')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#1E3A5F] text-white text-xs font-medium"
              >
                <Save className="w-3.5 h-3.5" />
                Сохранить
              </button>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Тема оформления
            </span>
            <div className="inline-flex rounded-md border border-slate-300 dark:border-slate-700 overflow-hidden">
              <button
                type="button"
                onClick={() => handleThemeChange('light')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium ${
                  settings.theme === 'light'
                    ? 'bg-[#1E3A5F] text-white'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Sun className="w-4 h-4" />
                Светлая (бумага)
              </button>
              <button
                type="button"
                onClick={() => handleThemeChange('dark')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border-l border-slate-300 dark:border-slate-700 ${
                  settings.theme === 'dark'
                    ? 'bg-[#1E3A5F] text-white'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Moon className="w-4 h-4" />
                Тёмная
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ИИ-помощник */}
      <section className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#8C1D18] dark:text-amber-400" />
              Опциональный ИИ-помощник (серверный прокси)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              По умолчанию отключён. Включает объяснение понятий, разбор ошибок, предварительную проверку части 2 и генерацию черновиков заданий (всегда помечаются как требующие проверки).
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleAi}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              settings.aiEnabled
                ? 'bg-[#8C1D18] text-white'
                : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {settings.aiEnabled ? 'ИИ включён (выключить)' : 'Включить ИИ-помощника'}
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
          Состояние серверного шлюза:{' '}
          {aiServerConfigured === null
            ? 'проверка...'
            : aiServerConfigured
              ? 'ключ настроен на сервере'
              : 'ключ GEMINI_API_KEY не задан на сервере (работают все автономные функции)'}
        </p>
      </section>

      {/* PWA и офлайн */}
      <section className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3">
        <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
          Автономный режим и установка PWA
        </h2>
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
            {isOnline ? <Wifi className="w-4 h-4 text-emerald-600" /> : <WifiOff className="w-4 h-4 text-amber-600" />}
            Сеть: {isOnline ? 'Подключено (онлайн)' : 'Автономный режим (офлайн)'}
          </span>
          <span>·</span>
          <span className="text-slate-600 dark:text-slate-400">
            Кеш Service Worker: {offlineReady ? 'готов к работе без интернета' : 'активен'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {canInstall && (
            <button
              type="button"
              onClick={promptInstall}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1E3A5F] text-white text-sm font-medium"
            >
              <Smartphone className="w-4 h-4" />
              Установить как приложение (PWA)
            </button>
          )}
          {isInstalled && (
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              Приложение установлено на устройство.
            </span>
          )}
          {needRefresh && (
            <button
              type="button"
              onClick={applyUpdate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-700 text-white text-sm font-medium"
            >
              <RefreshCw className="w-4 h-4" />
              Обновить версию приложения
            </button>
          )}
        </div>
      </section>

      {/* Шкала перевода первичных баллов (0–43) */}
      <section className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
              Таблица перевода первичных баллов (0–43) в тестовые (0–100)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              В приложенных документах ФИПИ (Кодификатор, Спецификация, Демоверсия 2027) шкала перевода в 100-балльную систему не приведена (утверждается Рособрнадзором отдельно). Вы можете ввести официальную шкалу после её публикации.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSaveScale}
              className="px-3 py-1.5 rounded bg-[#1E3A5F] text-white text-xs font-medium"
            >
              Сохранить шкалу
            </button>
            <button
              type="button"
              onClick={handleClearScale}
              className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs"
            >
              Очистить
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 md:grid-cols-11 gap-2 max-h-64 overflow-y-auto pr-1">
          {settings.scoreConversionTable.map((row) => (
            <div key={row.primary} className="p-1.5 rounded border border-slate-200 dark:border-slate-800 text-center">
              <label className="block font-mono text-[11px] text-slate-500 mb-0.5">{row.primary} пб.</label>
              <input
                type="number"
                min={0}
                max={100}
                placeholder="—"
                value={row.secondary ?? ''}
                onChange={(e) => handleScoreCellChange(row.primary, e.target.value)}
                className="w-full px-1 py-0.5 text-center rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs tabular-nums"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Экспорт / импорт JSON и сброс */}
      <section className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
        <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
          Резервное копирование и сброс данных
        </h2>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-medium"
          >
            <Download className="w-4 h-4" />
            Экспортировать резервную копию (JSON)
          </button>

          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900">
            <Upload className="w-4 h-4" />
            Восстановить из JSON
            <input type="file" accept="application/json,.json" onChange={handleImportBackup} className="hidden" />
          </label>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 text-sm font-medium ml-auto"
            >
              <RotateCcw className="w-4 h-4" />
              Сбросить личный прогресс
            </button>
          ) : (
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-xs text-rose-700 dark:text-rose-400">Удалить попытки, журнал и сбросить SM-2?</span>
              <button
                type="button"
                onClick={handleResetProgress}
                className="px-3 py-1.5 rounded bg-rose-700 text-white text-xs font-medium"
              >
                Подтвердить сброс
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs"
              >
                Отмена
              </button>
            </div>
          )}
        </div>

        {importError && <p className="text-xs text-rose-600 dark:text-rose-400">{importError}</p>}
      </section>
    </div>
  );
};
