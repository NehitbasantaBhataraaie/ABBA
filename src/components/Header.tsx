import React from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  Globe,
  Loader2,
  LogIn,
  LogOut,
  Printer,
  RefreshCw,
  ShieldCheck,
  WifiOff,
  AlertCircle,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { AuthState, Language, SchoolMeta, SyncStatus, TabId } from '../types';
import { getTabLabel, t } from '../lib/i18n';
import { FALLBACK_ICON_URL } from '../lib/assets';

interface HeaderProps {
  lang: Language;
  onToggleLang: () => void;
  school: SchoolMeta;
  logoSrc: string;
  activeSheetLabel: string;
  syncStatus: SyncStatus;
  onSyncNow: () => void;
  authState: AuthState;
  onSignIn: () => void;
  onSignOut: () => void;
  canInstall: boolean;
  onInstallApp: () => void;
  onPrint: () => void;
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  isOnline: boolean;
}

const TABS: TabId[] = ['home', 'ledger', 'individual', 'gradesheet', 'portal', 'images', 'cloud', 'guide'];

export const Header: React.FC<HeaderProps> = ({
  lang,
  onToggleLang,
  school,
  logoSrc,
  activeSheetLabel,
  syncStatus,
  onSyncNow,
  authState,
  onSignIn,
  onSignOut,
  canInstall,
  onInstallApp,
  onPrint,
  activeTab,
  onSelectTab,
  isOnline,
}) => {
  const renderSyncBadge = () => {
    const map = {
      synced: {
        cls: 'bg-emerald-500/20 text-emerald-100 border-emerald-400/40',
        icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
        label: t(lang, 'sync_synced'),
      },
      syncing: {
        cls: 'bg-sky-500/20 text-sky-100 border-sky-400/40',
        icon: <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />,
        label: t(lang, 'sync_syncing'),
      },
      pending: {
        cls: 'bg-amber-500/25 text-amber-100 border-amber-300/50',
        icon: <Cloud className="w-3.5 h-3.5 shrink-0" />,
        label: `${t(lang, 'sync_pending')} (${syncStatus.pendingCount})`,
      },
      offline: {
        cls: 'bg-slate-600/40 text-slate-100 border-slate-400/40',
        icon: <CloudOff className="w-3.5 h-3.5 shrink-0" />,
        label: syncStatus.pendingCount > 0 ? `${t(lang, 'sync_offline')} (${syncStatus.pendingCount})` : t(lang, 'sync_offline'),
      },
      auth_required: {
        cls: 'bg-amber-500/20 text-amber-100 border-amber-400/40',
        icon: <Lock className="w-3.5 h-3.5 shrink-0" />,
        label: t(lang, 'sync_auth_required'),
      },
      error: {
        cls: 'bg-red-500/25 text-red-100 border-red-400/50',
        icon: <AlertCircle className="w-3.5 h-3.5 shrink-0" />,
        label: t(lang, 'sync_error'),
      },
    }[syncStatus.state];

    return (
      <button
        type="button"
        onClick={onSyncNow}
        title={syncStatus.errorMessage || (syncStatus.lastSyncedAt ? `${t(lang, 'lastSynced')}: ${new Date(syncStatus.lastSyncedAt).toLocaleString()}` : t(lang, 'neverSynced'))}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition hover:opacity-90 cursor-pointer ${map.cls}`}
      >
        {map.icon}
        <span className="whitespace-nowrap">{map.label}</span>
        {syncStatus.state !== 'syncing' && authState.isAdmin && isOnline && (
          <RefreshCw className="w-3 h-3 opacity-80" />
        )}
      </button>
    );
  };

  return (
    <div className="no-print sticky top-0 z-30">
      {!isOnline && (
        <div className="bg-[#B45309] text-white text-xs font-medium px-4 py-1.5 flex items-center justify-center gap-2 text-center">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>{t(lang, 'offlineBanner')}</span>
        </div>
      )}

      <header className="bg-[#0B2545] text-white border-b border-[#133B6B]">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-2.5 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={logoSrc}
              alt={school.name}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = FALLBACK_ICON_URL;
              }}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-white object-cover p-0.5 border border-[#B88322]/60 shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold leading-tight truncate tracking-tight">
                {school.name || t(lang, 'appName')}
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                {activeSheetLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {renderSyncBadge()}

            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold border border-white/15 cursor-pointer"
              title="Switch Language (Nepali / English)"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{t(lang, 'languageLabel')}</span>
            </button>

            {canInstall && (
              <button
                type="button"
                onClick={onInstallApp}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t(lang, 'installApp')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold border border-white/15 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t(lang, 'print')}</span>
            </button>

            {authState.user ? (
              <div className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 rounded-lg px-2 py-1">
                {authState.isAdmin ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                )}
                <span className="text-xs font-medium max-w-[110px] truncate hidden md:inline">
                  {authState.user.displayName || authState.user.email}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="text-xs text-slate-200 hover:text-white p-0.5 cursor-pointer"
                  title={t(lang, 'signOut')}
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B88322] hover:bg-[#a3721b] text-white text-xs font-semibold cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{t(lang, 'signInAdmin')}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <nav className="bg-white border-b border-[#CBD5E1] shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
        <div className="max-w-[1440px] mx-auto px-2 sm:px-5 flex items-center gap-1 overflow-x-auto py-1.5">
          {TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => onSelectTab(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-[13px] font-semibold whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-[#0B2545] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2545]'
                }`}
              >
                {getTabLabel(lang, tab)}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
