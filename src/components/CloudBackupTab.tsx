import React, { useEffect, useState } from 'react';
import {
  Cloud,
  Database,
  Download,
  FileCode2,
  FileJson,
  FileSpreadsheet,
  FolderArchive,
  KeyRound,
  Lock,
  LogIn,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import {
  AdminUserItem,
  AuthState,
  BackupLogItem,
  Language,
  ResultSheet,
  SchoolMeta,
  SyncQueueItem,
  SyncStatus,
} from '../types';
import { t } from '../lib/i18n';
import firebaseConfig from '../../firebase-applet-config.json';
import { addAdminUser, fetchAdmins, fetchBackupLogs, removeAdminUser } from '../lib/syncEngine';

interface CloudBackupTabProps {
  lang: Language;
  school: SchoolMeta;
  sheets: ResultSheet[];
  authState: AuthState;
  syncStatus: SyncStatus;
  syncQueue: SyncQueueItem[];
  onSignIn: () => void;
  onSyncNow: () => void;
  onFullPushCloud: () => void;
  onPullFromCloud: () => void;
  onDownloadJson: () => void;
  onRestoreJsonFile: (file: File) => void;
  onDownloadExcel: () => void;
  onDownloadSingleHtml: () => void;
  onDownloadPortalHtml: () => void;
  onDownloadProjectZip: () => void;
  onResetOriginal: () => void;
  onClearCurrentSheet: () => void;
  onNotify: (msg: string) => void;
}

export const CloudBackupTab: React.FC<CloudBackupTabProps> = ({
  lang,
  school,
  sheets,
  authState,
  syncStatus,
  syncQueue,
  onSignIn,
  onSyncNow,
  onFullPushCloud,
  onPullFromCloud,
  onDownloadJson,
  onRestoreJsonFile,
  onDownloadExcel,
  onDownloadSingleHtml,
  onDownloadPortalHtml,
  onDownloadProjectZip,
  onResetOriginal,
  onClearCurrentSheet,
  onNotify,
}) => {
  const [logs, setLogs] = useState<BackupLogItem[]>([]);
  const [admins, setAdmins] = useState<AdminUserItem[]>([]);
  const [adminUid, setAdminUid] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminName, setAdminName] = useState('');

  const loadAdminExtras = async () => {
    if (!authState.isAdmin) return;
    try {
      const [bLogs, adm] = await Promise.all([
        fetchBackupLogs(school.schoolId),
        fetchAdmins(),
      ]);
      setLogs(bLogs);
      setAdmins(adm);
    } catch {
      // Quietly ignore when offline
    }
  };

  useEffect(() => {
    loadAdminExtras();
  }, [authState.isAdmin, school.schoolId, syncStatus.lastSyncedAt]);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUid.trim() || !adminEmail.trim()) return;
    await addAdminUser({
      uid: adminUid.trim(),
      email: adminEmail.trim(),
      displayName: adminName.trim(),
      role: 'admin',
    });
    setAdminUid('');
    setAdminEmail('');
    setAdminName('');
    onNotify('Admin account added.');
    loadAdminExtras();
  };

  const handleRemoveAdmin = async (uid: string) => {
    await removeAdminUser(uid);
    onNotify('Admin removed.');
    loadAdminExtras();
  };

  const totalStudents = sheets.reduce((acc, s) => acc + s.students.length, 0);

  return (
    <div className="space-y-4">
      {/* Cloud Sync & Auth Status */}
      <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
        <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
          <div>
            <h2 className="text-base font-bold text-[#0B2545] flex items-center gap-2">
              <Cloud className="w-4 h-4 text-[#0F766E]" />
              {t(lang, 'cloudAndBackup')}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              IndexedDB ({sheets.length} sheets, {totalStudents} students) • Pending Sync: <b>{syncQueue.length}</b> •{' '}
              {syncStatus.lastSyncedAt
                ? `${t(lang, 'lastSynced')}: ${new Date(syncStatus.lastSyncedAt).toLocaleString()}`
                : t(lang, 'neverSynced')}
            </p>
          </div>

          {!authState.user ? (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#B88322] text-white text-xs font-semibold hover:bg-[#9c6f1c] cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              {t(lang, 'signInAdmin')}
            </button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onSyncNow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold cursor-pointer hover:bg-[#0d655e]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {t(lang, 'syncNow')}
              </button>
              {authState.isAdmin && (
                <button
                  type="button"
                  onClick={onFullPushCloud}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold cursor-pointer hover:bg-[#133B6B]"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Push All to Cloud
                </button>
              )}
              <button
                type="button"
                onClick={onPullFromCloud}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0B2545] text-xs font-semibold cursor-pointer hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" />
                Pull from Cloud
              </button>
            </div>
          )}
        </div>

        {syncStatus.errorMessage && (
          <div className="mb-3 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-[#B91C1C]">
            {syncStatus.errorMessage}
          </div>
        )}

        {/* Download Deliverables Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="p-3.5 rounded-xl border border-slate-200 bg-slate-100/80 text-left cursor-not-allowed opacity-80"
          >
            <div className="flex items-center justify-between mb-1.5">
              <FolderArchive className="w-5 h-5 text-slate-400" />
              <Lock className="w-4 h-4 text-[#B88322]" />
            </div>
            <div className="text-xs font-bold text-slate-600">{t(lang, 'downloadProjectZip')}</div>
            <div className="text-[11px] text-[#92400E] mt-0.5 font-medium">
              {lang === 'ne' ? 'डाउनलोड स्थायी रूपमा लक गरिएको छ' : 'Download permanently locked'}
            </div>
          </button>

          <button
            type="button"
            disabled
            aria-disabled="true"
            className="p-3.5 rounded-xl border border-slate-200 bg-slate-100/80 text-left cursor-not-allowed opacity-80"
          >
            <div className="flex items-center justify-between mb-1.5">
              <FileCode2 className="w-5 h-5 text-slate-400" />
              <Lock className="w-4 h-4 text-[#B88322]" />
            </div>
            <div className="text-xs font-bold text-slate-600">{t(lang, 'downloadSingleHtml')}</div>
            <div className="text-[11px] text-[#92400E] mt-0.5 font-medium">
              {lang === 'ne' ? 'डाउनलोड स्थायी रूपमा लक गरिएको छ' : 'Download permanently locked'}
            </div>
          </button>

          <button
            type="button"
            onClick={onDownloadPortalHtml}
            className="p-3.5 rounded-xl border border-teal-200 bg-teal-50/50 hover:bg-teal-50 text-left transition cursor-pointer"
          >
            <Download className="w-5 h-5 text-[#0F766E] mb-1.5" />
            <div className="text-xs font-bold text-[#0B2545]">{t(lang, 'downloadPortalHtml')}</div>
            <div className="text-[11px] text-[#64748B] mt-0.5">
              Ready for Netlify Drop / GitHub Pages
            </div>
          </button>

          <button
            type="button"
            onClick={onDownloadExcel}
            className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50 text-left transition cursor-pointer"
          >
            <FileSpreadsheet className="w-5 h-5 text-[#047857] mb-1.5" />
            <div className="text-xs font-bold text-[#0B2545]">{t(lang, 'downloadExcelWorkbook')}</div>
            <div className="text-[11px] text-[#64748B] mt-0.5">
              Multi-sheet Summary & Class Marksheets (.xlsx)
            </div>
          </button>

          <button
            type="button"
            onClick={onDownloadJson}
            className="p-3.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-slate-50 text-left transition cursor-pointer"
          >
            <FileJson className="w-5 h-5 text-[#0B2545] mb-1.5" />
            <div className="text-xs font-bold text-[#0B2545]">{t(lang, 'downloadJsonBackup')}</div>
            <div className="text-[11px] text-[#64748B] mt-0.5">
              Full database snapshot including photos
            </div>
          </button>

          <label
            className={`p-3.5 rounded-xl border border-[#CBD5E1] bg-white text-left transition block ${
              authState.isAdmin ? 'hover:bg-slate-50 cursor-pointer' : 'opacity-50 cursor-not-allowed'
            }`}
          >
            <Upload className="w-5 h-5 text-[#0F766E] mb-1.5" />
            <div className="text-xs font-bold text-[#0B2545]">{t(lang, 'restoreJsonBackup')}</div>
            <div className="text-[11px] text-[#64748B] mt-0.5">
              {authState.isAdmin ? 'Restore v1 / v2 / v3 JSON backup files' : t(lang, 'adminOnlyAction')}
            </div>
            <input
              type="file"
              accept=".json,application/json"
              disabled={!authState.isAdmin}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onRestoreJsonFile(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {/* Danger Zone */}
        {authState.isAdmin && (
          <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onResetOriginal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 text-[#B45309] bg-amber-50 text-xs font-semibold cursor-pointer hover:bg-amber-100"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t(lang, 'resetOriginal')}
            </button>
            <button
              type="button"
              onClick={onClearCurrentSheet}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-[#B91C1C] bg-red-50 text-xs font-semibold cursor-pointer hover:bg-red-100"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t(lang, 'clearSheet')}
            </button>
          </div>
        )}
      </div>

      {/* Firebase Config Explanation (Public Fields Only) */}
      <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
        <div className="flex items-center gap-2 text-[#0B2545] mb-2">
          <KeyRound className="w-4 h-4 text-[#B88322]" />
          <h3 className="text-sm font-bold">{t(lang, 'firebaseSetupTitle')}</h3>
        </div>
        <p className="text-xs text-[#64748B] mb-3">
          {lang === 'ne'
            ? 'तलका public Firebase client fields मात्र प्रयोग गरिएका छन्। कुनै पनि Private Key वा Password Code मा राखिएको छैन।'
            : 'Only public Firebase client identifiers are used below. No private keys or passwords are stored in code.'}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs font-mono">
          {[
            ['projectId', firebaseConfig.projectId],
            ['authDomain', firebaseConfig.authDomain],
            ['firestoreDatabaseId', firebaseConfig.firestoreDatabaseId],
            ['storageBucket', firebaseConfig.storageBucket],
            ['messagingSenderId', firebaseConfig.messagingSenderId],
            ['appId', firebaseConfig.appId],
          ].map(([k, v]) => (
            <div key={k} className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-2">
              <div className="text-[10px] text-[#64748B] font-sans font-semibold">{k}</div>
              <div className="text-[#0B2545] truncate" title={v}>
                {v}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Admin Management & Backup Logs */}
      {authState.isAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
            <h3 className="text-sm font-bold text-[#0B2545] flex items-center gap-2 mb-3">
              <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
              {t(lang, 'adminList')}
            </h3>
            <form onSubmit={handleAddAdmin} className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
              <input
                type="text"
                required
                placeholder="Firebase Auth UID"
                value={adminUid}
                onChange={(e) => setAdminUid(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-[#CBD5E1]"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-[#CBD5E1]"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Add Admin
              </button>
            </form>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {admins.map((a) => (
                <div key={a.uid} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-[#E2E8F0] text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#0B2545] truncate">{a.email}</div>
                    <div className="text-[10px] text-[#64748B] truncate font-mono">{a.uid}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveAdmin(a.uid)}
                    className="p-1 text-[#B91C1C] hover:bg-red-50 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {admins.length === 0 && (
                <div className="text-xs text-[#64748B] py-2">
                  Primary bootstrapped admin is active. Add teacher/co-admin UIDs above if needed.
                </div>
              )}
            </div>
          </div>

          <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
            <h3 className="text-sm font-bold text-[#0B2545] flex items-center gap-2 mb-3">
              <Database className="w-4 h-4 text-[#B88322]" />
              {t(lang, 'backupLogs')}
            </h3>
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {logs.map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-[#E2E8F0] text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#0B2545] truncate">{l.label}</div>
                    <div className="text-[10px] text-[#64748B]">
                      {l.source} • {new Date(l.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-teal-50 text-[#0F766E] whitespace-nowrap">
                    {l.studentCount} st
                  </span>
                </div>
              ))}
              {logs.length === 0 && (
                <div className="text-xs text-[#64748B] py-2">
                  No cloud backup logs yet. Click “Push All to Cloud” to create your first snapshot.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
