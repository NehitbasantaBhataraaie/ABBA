import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { ArrowLeft, CheckCircle2, Printer, X } from 'lucide-react';
import {
  AuthState,
  Language,
  LedgerView,
  LocalAssets,
  ResultSheet,
  SchoolMeta,
  StudentRecord,
  Subject,
  SyncQueueItem,
  SyncStatus,
  TabId,
} from './types';
import { t } from './lib/i18n';
import {
  DEFAULT_LOGO_PATH,
  DEFAULT_PRODUCER_PATH,
  LOCKED_PRODUCER_NAME,
  resolveAssetUrl,
} from './lib/assets';
import {
  buildDirectResultHash,
  computeSheet,
  getResultPortalUrl,
  inflateDirectResultHash,
  sanitizeId,
} from './lib/grading';
import {
  buildDefaultSchoolMeta,
  buildDefaultSheet,
  buildEmptyAssets,
  clearSyncQueue,
  deleteSheetLocal,
  enqueueSyncItem,
  getSyncQueue,
  loadInitialData,
  loadLanguagePref,
  normalizeStudent,
  saveAllSheetsLocal,
  saveAssetsLocal,
  saveLanguagePref,
  saveSchoolLocal,
  saveSheetLocal,
} from './lib/indexedDb';
import { auth, checkIsAdmin, signInWithGoogle, signOutUser, testConnection } from './lib/firebase';
import { processSyncQueue, pullCloudData, pushAllDataToCloud } from './lib/syncEngine';
import {
  downloadCompleteProjectZip,
  downloadPortalOnlyHtmlFile,
  downloadSingleHtmlFile,
  exportExcelWorkbook,
  exportIndividualCsv,
  exportJsonBackup,
  exportSheetCsv,
  parseJsonBackup,
  parseStudentsExcelOrCsv,
} from './lib/exporters';
import { useOnlineStatus, usePWAInstall } from './lib/usePWA';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { SheetBar } from './components/SheetBar';
import { HomeTab } from './components/HomeTab';
import { LedgerTab } from './components/LedgerTab';
import { IndividualLedgerTab } from './components/IndividualLedgerTab';
import { GradeSheetTab } from './components/GradeSheetTab';
import { PortalTab } from './components/PortalTab';
import { ImagesTab } from './components/ImagesTab';
import { CloudBackupTab } from './components/CloudBackupTab';
import { GuideTab } from './components/GuideTab';
import { GradeSheetCard } from './components/GradeSheetCard';
import { PublicResultView } from './components/PublicResultView';
import {
  ExcelImportModal,
  NewSheetModal,
  StudentEditModal,
  SubjectsModal,
} from './components/Modals';

interface ConfirmDialogState {
  title: string;
  message: string;
  onConfirm: () => void;
}

interface RenameDialogState {
  value: string;
  onConfirm: (nextLabel: string) => void;
}

export default function App() {
  const [lang, setLang] = useState<Language>('ne');
  const [booted, setBooted] = useState(false);
  const [school, setSchool] = useState<SchoolMeta>(() => buildDefaultSchoolMeta());
  const [sheets, setSheets] = useState<ResultSheet[]>(() => [buildDefaultSheet()]);
  const [activeSheetId, setActiveSheetId] = useState<string>('sheet_class5_2081');
  const [assets, setAssets] = useState<LocalAssets>(() => buildEmptyAssets());
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [syncQueue, setSyncQueue] = useState<SyncQueueItem[]>([]);
  const [syncState, setSyncState] = useState<SyncStatus['state']>('auth_required');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [authState, setAuthState] = useState<AuthState>({
    ready: false,
    user: null,
    isAdmin: false,
    isBootstrappedAdmin: false,
  });

  // Direct #r= link view & isolated Facebook shared class/portal result view
  const [directView, setDirectView] = useState<ReturnType<typeof inflateDirectResultHash>>(null);
  const [publicResultMode, setPublicResultMode] = useState<{ active: boolean; sheetId: string }>({
    active: false,
    sheetId: '',
  });

  // Modals
  const [showSubjectsModal, setShowSubjectsModal] = useState(false);
  const [showNewSheetModal, setShowNewSheetModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [importedStudents, setImportedStudents] = useState<StudentRecord[] | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [renameDialog, setRenameDialog] = useState<RenameDialogState | null>(null);

  const excelInputRef = useRef<HTMLInputElement | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const schoolRef = useRef(school);
  const sheetsRef = useRef(sheets);
  const authRef = useRef(authState);

  schoolRef.current = school;
  sheetsRef.current = sheets;
  authRef.current = authState;

  const isOnline = useOnlineStatus();
  const { canInstall, promptInstall } = usePWAInstall();

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout((window as unknown as { __aadrashToast?: number }).__aadrashToast);
    (window as unknown as { __aadrashToast?: number }).__aadrashToast = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  // Derive active sheet & computed metrics
  const activeSheet = useMemo(
    () => sheets.find((s) => s.id === activeSheetId) || sheets[0],
    [sheets, activeSheetId]
  );

  const computedActive = useMemo(() => computeSheet(activeSheet), [activeSheet]);

  const logoSrc = assets.schoolLogo || resolveAssetUrl(school.defaultLogoUrl, DEFAULT_LOGO_PATH);
  // Producer/technician photo is permanently locked to the built-in official image
  const producerSrc = resolveAssetUrl(DEFAULT_PRODUCER_PATH);

  // Cloud/record editing requires verified Admin sign-in; local signature image upload also works before sign-in
  const canEdit = authState.isAdmin;
  const canUploadSignatures = !authState.user || authState.isAdmin;

  const syncStatus: SyncStatus = useMemo(() => {
    let st: SyncStatus['state'] = syncState;
    if (!isOnline) st = 'offline';
    else if (syncState === 'syncing') st = 'syncing';
    else if (!authState.isAdmin) st = 'auth_required';
    else if (syncError) st = 'error';
    else if (syncQueue.length > 0) st = 'pending';
    else st = 'synced';
    return {
      state: st,
      pendingCount: syncQueue.length,
      lastSyncedAt,
      errorMessage: syncError,
    };
  }, [isOnline, syncState, authState.isAdmin, syncError, syncQueue.length, lastSyncedAt]);

  // Run pending sync queue
  const flushQueue = useCallback(async () => {
    if (!navigator.onLine || !authRef.current.isAdmin) return;
    const pending = await getSyncQueue();
    if (pending.length === 0) {
      setSyncQueue([]);
      setSyncState('synced');
      return;
    }
    setSyncState('syncing');
    setSyncError(null);
    const res = await processSyncQueue(schoolRef.current, sheetsRef.current);
    const updatedQ = await getSyncQueue();
    setSyncQueue(updatedQ);
    if (res.lastError) {
      setSyncError(res.lastError);
      setSyncState('error');
    } else {
      if (res.processed > 0) {
        setLastSyncedAt(new Date().toISOString());
      }
      setSyncState(updatedQ.length > 0 ? 'pending' : 'synced');
    }
  }, []);

  const scheduleSync = useCallback(() => {
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      flushQueue();
    }, 1800);
  }, [flushQueue]);

  // Boot IndexedDB + legacy migration + connection test + hash route
  useEffect(() => {
    const handleHash = () => {
      const h = window.location.hash || '';
      const params = new URLSearchParams(window.location.search || '');
      const resultOnlyParam = params.get('mode') === 'result' || params.get('portal') === '1';

      if (h.startsWith('#r=')) {
        const inflated = inflateDirectResultHash(h);
        if (inflated) {
          setDirectView(inflated);
          setPublicResultMode({ active: false, sheetId: '' });
          return;
        }
      }
      setDirectView(null);
      if (h.startsWith('#class=')) {
        const id = decodeURIComponent(h.slice(7));
        setActiveSheetId(id);
        setPublicResultMode({ active: true, sheetId: id });
      } else if (h === '#portal' || resultOnlyParam) {
        setPublicResultMode({ active: true, sheetId: params.get('class') || '' });
      } else {
        setPublicResultMode({ active: false, sheetId: '' });
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);

    (async () => {
      try {
        const [prefLang, init] = await Promise.all([loadLanguagePref(), loadInitialData()]);
        setLang(prefLang);
        setSchool(init.school);
        setSheets(init.sheets);
        setAssets(init.assets);
        setSyncQueue(init.queue);
        setLastSyncedAt(init.lastSyncedAt);
        const initialActive =
          init.sheets.find((s) => s.id === init.school.activeSheetId)?.id || init.sheets[0].id;
        setActiveSheetId(initialActive);
        setSelectedStudentId(init.sheets[0]?.students[0]?.id || null);
        if (init.migratedFromLegacy) {
          notify(t(prefLang, 'migratedFromLegacy'));
        }
      } catch (err) {
        console.error('Boot error (falling back to defaults):', err);
      } finally {
        setBooted(true);
      }
      try {
        await testConnection();
      } catch {
        // Offline or unreachable Firestore is expected offline
      }
    })();

    return () => window.removeEventListener('hashchange', handleHash);
  }, [notify]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setAuthState({
          ready: true,
          user: null,
          isAdmin: false,
          isBootstrappedAdmin: false,
        });
        return;
      }
      const { isAdmin, isBootstrappedAdmin } = await checkIsAdmin(user);
      setAuthState({
        ready: true,
        user: {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || '',
          photoURL: user.photoURL || '',
          emailVerified: user.emailVerified,
        },
        isAdmin,
        isBootstrappedAdmin,
      });
    });
    return () => unsub();
  }, []);

  // Auto-sync when coming online or becoming admin
  useEffect(() => {
    if (booted && isOnline && authState.isAdmin && syncQueue.length > 0) {
      flushQueue();
    }
  }, [booted, isOnline, authState.isAdmin, flushQueue, syncQueue.length]);

  // Helpers to update & persist locally + queue cloud sync
  const persistSchool = useCallback(
    async (next: SchoolMeta) => {
      setSchool(next);
      await saveSchoolLocal(next);
      await enqueueSyncItem({ entityType: 'school', schoolId: next.schoolId });
      setSyncQueue(await getSyncQueue());
      scheduleSync();
    },
    [scheduleSync]
  );

  const persistSheet = useCallback(
    async (nextSheet: ResultSheet, studentOnlyId?: string) => {
      setSheets((prev) => prev.map((s) => (s.id === nextSheet.id ? nextSheet : s)));
      await saveSheetLocal(nextSheet);
      if (studentOnlyId) {
        await enqueueSyncItem({
          entityType: 'student',
          schoolId: schoolRef.current.schoolId,
          sheetId: nextSheet.id,
          studentId: studentOnlyId,
        });
      } else {
        await enqueueSyncItem({
          entityType: 'sheet',
          schoolId: schoolRef.current.schoolId,
          sheetId: nextSheet.id,
        });
      }
      setSyncQueue(await getSyncQueue());
      scheduleSync();
    },
    [scheduleSync]
  );

  const handleToggleLang = async () => {
    const next: Language = lang === 'ne' ? 'en' : 'ne';
    setLang(next);
    await saveLanguagePref(next);
  };

  const handleSignIn = async () => {
    try {
      const user = await signInWithGoogle();
      const { isAdmin } = await checkIsAdmin(user);
      notify(
        isAdmin
          ? lang === 'ne'
            ? 'Admin लगइन सफल भयो!'
            : 'Signed in as Admin!'
          : lang === 'ne'
            ? 'लगइन भयो (Read-Only पहुँच)।'
            : 'Signed in (Read-Only access).'
      );
      if (isAdmin && isOnline) {
        // Attempt gentle pull if user hasn't synced yet and local matches only default
        try {
          const cloud = await pullCloudData(school.schoolId, true);
          if (cloud.sheets.length > 0 && syncQueue.length === 0) {
            setSheets(cloud.sheets);
            await saveAllSheetsLocal(cloud.sheets);
            if (cloud.school) {
              setSchool(cloud.school);
              await saveSchoolLocal(cloud.school);
            }
          }
        } catch {
          // Ignore initial pull issues if empty
        }
        flushQueue();
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Sign-in cancelled');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    notify(lang === 'ne' ? 'लगआउट भयो।' : 'Signed out.');
  };

  const handleSyncNow = async () => {
    if (!authState.user) {
      handleSignIn();
      return;
    }
    if (!isOnline) {
      notify(t(lang, 'sync_offline'));
      return;
    }
    if (!authState.isAdmin) {
      notify(t(lang, 'adminOnlyAction'));
      return;
    }
    if (syncQueue.length > 0) {
      await flushQueue();
      notify(t(lang, 'sync_synced'));
    } else {
      await handleFullPushCloud();
    }
  };

  const handleFullPushCloud = async () => {
    if (!authState.isAdmin) {
      notify(t(lang, 'adminOnlyAction'));
      return;
    }
    if (!isOnline) {
      notify(t(lang, 'sync_offline'));
      return;
    }
    setSyncState('syncing');
    setSyncError(null);
    try {
      const iso = await pushAllDataToCloud(school, sheets, 'manual-cloud');
      await clearSyncQueue();
      setSyncQueue([]);
      setLastSyncedAt(iso);
      setSyncState('synced');
      notify(t(lang, 'sync_synced'));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setSyncError(msg);
      setSyncState('error');
      notify(t(lang, 'sync_error'));
    }
  };

  const handlePullFromCloud = async () => {
    if (!isOnline) {
      notify(t(lang, 'sync_offline'));
      return;
    }
    try {
      const cloud = await pullCloudData(school.schoolId, authState.isAdmin);
      if (cloud.sheets.length === 0) {
        notify(lang === 'ne' ? 'क्लाउडमा कुनै सिट भेटिएन।' : 'No sheets found in cloud yet.');
        return;
      }
      setSheets(cloud.sheets);
      await saveAllSheetsLocal(cloud.sheets);
      if (cloud.school) {
        setSchool(cloud.school);
        await saveSchoolLocal(cloud.school);
      }
      if (!cloud.sheets.some((s) => s.id === activeSheetId)) {
        setActiveSheetId(cloud.sheets[0].id);
      }
      setLastSyncedAt(new Date().toISOString());
      notify(lang === 'ne' ? 'क्लाउड डाटा सुरक्षित रूपमा लोड भयो!' : 'Cloud data loaded!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Cloud pull failed');
    }
  };

  // Sheet actions
  const handleSwitchSheet = async (id: string) => {
    setActiveSheetId(id);
    const target = sheets.find((s) => s.id === id);
    setSelectedStudentId(target?.students[0]?.id || null);
    const nextSchool = { ...school, activeSheetId: id };
    setSchool(nextSchool);
    await saveSchoolLocal(nextSchool);
  };

  const handleCreateSheet = async (opts: {
    gradeClass: string;
    academicYear: string;
    examination: string;
    studentCount: number;
  }) => {
    const id = sanitizeId(`sheet_c${opts.gradeClass}_${opts.academicYear}_${Date.now()}`, 'sheet');
    const blankStudents: StudentRecord[] = Array.from({ length: opts.studentCount }, (_, i) =>
      normalizeStudent(
        {
          id: sanitizeId(`stu_${Date.now()}_${i + 1}`, 'stu'),
          sn: i + 1,
          name: `Student ${i + 1}`,
          schoolName: school.name,
          section: activeSheet.settings.defaultSection ?? '',
          marks: {},
        },
        i
      )
    );
    const nextSheet: ResultSheet = {
      id,
      schoolId: school.schoolId,
      label: `Class ${opts.gradeClass} — ${opts.examination} ${opts.academicYear}`,
      savedAt: new Date().toISOString().slice(0, 10),
      isPublished: false,
      settings: {
        ...activeSheet.settings,
        gradeClass: opts.gradeClass,
        academicYear: opts.academicYear,
        examination: opts.examination,
      },
      subjects: activeSheet.subjects.map((s) => ({ ...s })),
      students: blankStudents,
    };
    const nextList = [...sheets, nextSheet];
    setSheets(nextList);
    setActiveSheetId(id);
    setSelectedStudentId(blankStudents[0]?.id || null);
    await saveSheetLocal(nextSheet);
    await enqueueSyncItem({ entityType: 'sheet', schoolId: school.schoolId, sheetId: id });
    setSyncQueue(await getSyncQueue());
    scheduleSync();
    notify(lang === 'ne' ? 'नयाँ सिट बन्यो।' : 'New sheet created.');
  };

  const handleDuplicateSheet = async () => {
    const id = sanitizeId(`sheet_copy_${Date.now()}`, 'sheet');
    const copy: ResultSheet = {
      ...activeSheet,
      id,
      label: `${activeSheet.label} (Copy)`,
      savedAt: new Date().toISOString().slice(0, 10),
      settings: { ...activeSheet.settings },
      subjects: activeSheet.subjects.map((s) => ({ ...s })),
      students: activeSheet.students.map((st, idx) => ({
        ...st,
        id: sanitizeId(`stu_${idx + 1}_${Date.now()}`, 'stu'),
        marks: JSON.parse(JSON.stringify(st.marks || {})),
      })),
    };
    setSheets((prev) => [...prev, copy]);
    setActiveSheetId(id);
    await saveSheetLocal(copy);
    await enqueueSyncItem({ entityType: 'sheet', schoolId: school.schoolId, sheetId: id });
    setSyncQueue(await getSyncQueue());
    scheduleSync();
    notify(lang === 'ne' ? 'सिट नक्कल भयो।' : 'Sheet duplicated.');
  };

  const handleRenameSheet = () => {
    setRenameDialog({
      value: activeSheet.label,
      onConfirm: (nextLabel) => {
        const trimmed = nextLabel.trim();
        if (!trimmed) return;
        persistSheet({ ...activeSheet, label: trimmed, savedAt: new Date().toISOString().slice(0, 10) });
      },
    });
  };

  const handleDeleteSheet = () => {
    if (sheets.length <= 1) return;
    setConfirmDialog({
      title: t(lang, 'deleteSheet'),
      message: t(lang, 'confirmDeleteSheet'),
      onConfirm: async () => {
        const idToDelete = activeSheet.id;
        const remaining = sheets.filter((s) => s.id !== idToDelete);
        setSheets(remaining);
        setActiveSheetId(remaining[0].id);
        await deleteSheetLocal(idToDelete);
        await enqueueSyncItem({
          entityType: 'delete_sheet',
          schoolId: school.schoolId,
          sheetId: idToDelete,
        });
        setSyncQueue(await getSyncQueue());
        scheduleSync();
        notify(lang === 'ne' ? 'सिट हटाइयो।' : 'Sheet deleted.');
      },
    });
  };

  // Student & mark updates
  const handleUpdateMark = (studentId: string, subjectId: string, field: 'th' | 'pr', value: string) => {
    const cleanVal: string | number =
      value.trim() === ''
        ? ''
        : !Number.isNaN(Number(value)) && !value.endsWith('.')
          ? Number(value)
          : value;
    const nextStudents = activeSheet.students.map((st) => {
      if (st.id !== studentId) return st;
      const curMark = st.marks?.[subjectId] || { th: '', pr: '' };
      return {
        ...st,
        marks: {
          ...st.marks,
          [subjectId]: { ...curMark, [field]: cleanVal },
        },
      };
    });
    persistSheet({ ...activeSheet, students: nextStudents }, studentId);
  };

  const handleUpdateStudentField = (studentId: string, patch: Partial<StudentRecord>) => {
    const nextStudents = activeSheet.students.map((st) =>
      st.id === studentId ? { ...st, ...patch } : st
    );
    persistSheet({ ...activeSheet, students: nextStudents }, studentId);
  };

  const handleAddStudent = () => {
    const maxSn = activeSheet.students.reduce((m, s) => Math.max(m, s.sn || 0), 0);
    const newStu = normalizeStudent(
      {
        id: sanitizeId(`stu_${Date.now()}`, 'stu'),
        sn: maxSn + 1,
        name: `New Student ${maxSn + 1}`,
        schoolName: activeSheet.settings.schoolName,
        schoolCode: activeSheet.students[0]?.schoolCode || '',
        section: activeSheet.settings.defaultSection ?? '',
        marks: {},
      },
      activeSheet.students.length
    );
    persistSheet({ ...activeSheet, students: [...activeSheet.students, newStu] }, newStu.id);
    setEditingStudent(newStu);
  };

  const handleSaveStudentModal = (updated: StudentRecord) => {
    const exists = activeSheet.students.some((s) => s.id === updated.id);
    const nextStudents = exists
      ? activeSheet.students.map((s) => (s.id === updated.id ? updated : s))
      : [...activeSheet.students, updated];
    persistSheet({ ...activeSheet, students: nextStudents }, updated.id);
    notify(t(lang, 'savedLocally'));
  };

  const handleDeleteStudent = (studentId: string) => {
    setConfirmDialog({
      title: t(lang, 'delete'),
      message: t(lang, 'confirmDeleteStudent'),
      onConfirm: async () => {
        const nextStudents = activeSheet.students.filter((s) => s.id !== studentId);
        const nextSheet = { ...activeSheet, students: nextStudents };
        setSheets((prev) => prev.map((s) => (s.id === nextSheet.id ? nextSheet : s)));
        await saveSheetLocal(nextSheet);
        await enqueueSyncItem({
          entityType: 'delete_student',
          schoolId: school.schoolId,
          sheetId: activeSheet.id,
          studentId,
        });
        setSyncQueue(await getSyncQueue());
        scheduleSync();
        notify(lang === 'ne' ? 'विद्यार्थी हटाइयो।' : 'Student removed.');
      },
    });
  };

  const handleAutoResetResults = () => {
    const nextStudents = activeSheet.students.map((s) => ({ ...s, resultOverride: '' }));
    persistSheet({ ...activeSheet, students: nextStudents });
    notify(lang === 'ne' ? 'सबै नतिजा पुनः गणना भयो।' : 'Results recalculated.');
  };

  const handleCopyStudentLink = async (studentId: string) => {
    const row = computedActive.rows.find((r) => r.student.id === studentId);
    if (!row) return;
    const base = getResultPortalUrl(activeSheet.settings.portalUrl, school.publicPortalUrl);
    const url = `${base}${buildDirectResultHash(activeSheet, row)}`;
    try {
      await navigator.clipboard.writeText(url);
      notify(t(lang, 'copied'));
    } catch {
      notify(url);
    }
  };

  const handleSaveSubjects = (nextSubjects: Subject[]) => {
    persistSheet({
      ...activeSheet,
      subjects: nextSubjects,
      settings: {
        ...activeSheet.settings,
        subjectCount: nextSubjects.filter((s) => s.active).length,
      },
    });
    notify(t(lang, 'savedLocally'));
  };

  // Excel import
  const handleExcelFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = await parseStudentsExcelOrCsv(file, activeSheet);
      setImportedStudents(parsed);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Excel/CSV import failed');
    }
  };

  const handleConfirmExcelImport = (mode: 'append' | 'replace') => {
    if (!importedStudents) return;
    const nextStudents =
      mode === 'replace' ? importedStudents : [...activeSheet.students, ...importedStudents];
    persistSheet({ ...activeSheet, students: nextStudents });
    notify(`${importedStudents.length} ${t(lang, 'studentsCount')} imported.`);
    setImportedStudents(null);
  };

  // JSON restore
  const handleRestoreJsonFile = async (file: File) => {
    try {
      const text = await file.text();
      const restored = parseJsonBackup(text);
      const nextSchool: SchoolMeta = {
        ...school,
        ...(restored.school || {}),
        defaultProducerUrl: DEFAULT_PRODUCER_PATH,
        producerName: LOCKED_PRODUCER_NAME,
        producerPosition: restored.school?.producerPosition === 'left' ? 'left' : 'right',
        activeSheetId: restored.sheets[0].id,
      };
      setSchool(nextSchool);
      setSheets(restored.sheets);
      setActiveSheetId(restored.sheets[0].id);
      await saveSchoolLocal(nextSchool);
      await saveAllSheetsLocal(restored.sheets);
      if (restored.assets && Object.keys(restored.assets).length > 0) {
        const nextAssets: LocalAssets = {
          ...assets,
          ...restored.assets,
          producerPhoto: undefined,
          studentPhotos: { ...assets.studentPhotos, ...(restored.assets.studentPhotos || {}) },
          signatureImages: {
            ...(assets.signatureImages || {}),
            ...(restored.assets.signatureImages || {}),
          },
        };
        setAssets(nextAssets);
        await saveAssetsLocal(nextAssets);
      }
      await enqueueSyncItem({ entityType: 'school', schoolId: nextSchool.schoolId });
      for (const sh of restored.sheets) {
        await enqueueSyncItem({ entityType: 'sheet', schoolId: nextSchool.schoolId, sheetId: sh.id });
      }
      setSyncQueue(await getSyncQueue());
      scheduleSync();
      notify(lang === 'ne' ? 'JSON ब्याकअप रिस्टोर भयो!' : 'JSON backup restored!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Invalid JSON backup');
    }
  };

  const handleResetOriginal = () => {
    setConfirmDialog({
      title: t(lang, 'resetOriginal'),
      message: t(lang, 'confirmReset'),
      onConfirm: async () => {
        const defSchool = buildDefaultSchoolMeta();
        const defSheet = buildDefaultSheet();
        setSchool(defSchool);
        setSheets([defSheet]);
        setActiveSheetId(defSheet.id);
        setSelectedStudentId(defSheet.students[0]?.id || null);
        await saveSchoolLocal(defSchool);
        await saveAllSheetsLocal([defSheet]);
        await enqueueSyncItem({ entityType: 'school', schoolId: defSchool.schoolId });
        await enqueueSyncItem({ entityType: 'sheet', schoolId: defSchool.schoolId, sheetId: defSheet.id });
        setSyncQueue(await getSyncQueue());
        scheduleSync();
        notify(lang === 'ne' ? 'मूल डाटा पुनःस्थापना भयो।' : 'Original dataset restored.');
      },
    });
  };

  const handleClearCurrentSheet = () => {
    setConfirmDialog({
      title: t(lang, 'clearSheet'),
      message: lang === 'ne' ? 'के यो सिटका सबै विद्यार्थीहरू हटाउन निश्चित हुनुहुन्छ?' : 'Remove all students from this sheet?',
      onConfirm: () => {
        persistSheet({ ...activeSheet, students: [] });
        notify(lang === 'ne' ? 'सिट खाली गरियो।' : 'Sheet cleared.');
      },
    });
  };

  // Assets handlers
  const handleSetSchoolLogo = async (dataUrl: string | undefined) => {
    const next = { ...assets, schoolLogo: dataUrl };
    setAssets(next);
    await saveAssetsLocal(next);
    notify(t(lang, 'savedLocally'));
  };

  const handleSetSignatureImage = async (index: number, dataUrl: string | undefined) => {
    const key = String(index);
    const nextSigs = { ...(assets.signatureImages || {}) };
    if (dataUrl) nextSigs[key] = dataUrl;
    else delete nextSigs[key];
    const next = { ...assets, signatureImages: nextSigs };
    setAssets(next);
    await saveAssetsLocal(next);
    notify(
      dataUrl
        ? lang === 'ne'
          ? 'हस्ताक्षर सुरक्षित भयो!'
          : 'Signature saved!'
        : lang === 'ne'
          ? 'हस्ताक्षर हटाइयो!'
          : 'Signature removed!'
    );
  };

  const handleSetStudentPhoto = async (studentId: string, dataUrl: string) => {
    const key = `${activeSheet.id}::${studentId}`;
    const nextPhotos = { ...assets.studentPhotos };
    if (dataUrl) nextPhotos[key] = dataUrl;
    else delete nextPhotos[key];
    const next = { ...assets, studentPhotos: nextPhotos };
    setAssets(next);
    await saveAssetsLocal(next);
    notify(t(lang, 'savedLocally'));
  };

  // Isolated direct #r= result sheet view for Facebook shared links (NO access to homepage/admin portal)
  if (directView) {
    return (
      <ErrorBoundary>
        <div className="min-h-screen flex flex-col bg-[#F3F6FA]">
          <header className="no-print bg-[#0B2545] text-white border-b-2 border-[#B88322]">
            <div className="max-w-[840px] mx-auto px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={logoSrc}
                  alt={directView.sheet.settings.schoolName}
                  className="w-10 h-10 rounded-lg object-cover bg-white p-0.5 shrink-0"
                />
                <div className="min-w-0">
                  <h1 className="text-sm font-bold truncate leading-tight">
                    {directView.sheet.settings.schoolName}
                  </h1>
                  <p className="text-[11px] text-slate-200 truncate">
                    {directView.sheet.settings.examination} — {directView.sheet.settings.academicYear}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0d655e] text-white text-xs font-semibold cursor-pointer shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                {t(lang, 'pdf')}
              </button>
            </div>
          </header>
          <main className="flex-1 py-5 px-3">
            <GradeSheetCard
              sheet={directView.sheet}
              computed={directView.computed}
              activeSubjects={directView.sheet.subjects.filter((s) => s.active)}
              format="A"
              logoSrc={logoSrc}
              signatureImages={assets.signatureImages}
            />
          </main>
          <footer className="no-print border-t border-[#CBD5E1] bg-white py-2.5 px-4 text-center text-[11px] text-[#64748B]">
            {directView.sheet.settings.schoolName} • {directView.sheet.settings.address}
          </footer>
        </div>
      </ErrorBoundary>
    );
  }

  if (!booted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F3F6FA] text-[#0B2545] text-sm font-semibold">
        {t(lang, 'loading')}
      </div>
    );
  }

  // Isolated student-only result lookup view for Facebook shared #class= / #portal links (NO access to main homepage/admin)
  if (publicResultMode.active) {
    return (
      <ErrorBoundary>
        <PublicResultView
          lang={lang}
          school={school}
          sheets={sheets}
          initialSheetId={publicResultMode.sheetId || activeSheet.id}
          logoSrc={logoSrc}
          assets={assets}
          onToggleLang={handleToggleLang}
        />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F3F6FA]">
        <Header
          lang={lang}
          onToggleLang={handleToggleLang}
          school={school}
          logoSrc={logoSrc}
          activeSheetLabel={activeSheet.label}
          syncStatus={syncStatus}
          onSyncNow={handleSyncNow}
          authState={authState}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          canInstall={canInstall}
          onInstallApp={promptInstall}
          onPrint={() => window.print()}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          isOnline={isOnline}
        />

        <SheetBar
          lang={lang}
          sheets={sheets}
          activeSheet={activeSheet}
          canEdit={canEdit}
          onSwitchSheet={handleSwitchSheet}
          onNewSheet={() => setShowNewSheetModal(true)}
          onDuplicateSheet={handleDuplicateSheet}
          onRenameSheet={handleRenameSheet}
          onDeleteSheet={handleDeleteSheet}
          onTogglePublish={() =>
            persistSheet({ ...activeSheet, isPublished: !activeSheet.isPublished })
          }
        />

        <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-5 py-4">
          {activeTab === 'home' && (
            <HomeTab
              lang={lang}
              school={school}
              sheet={activeSheet}
              computed={computedActive}
              producerSrc={producerSrc}
              signatureImages={assets.signatureImages}
              canEdit={canEdit}
              canUploadSignatures={canUploadSignatures}
              onUpdateSettings={(patch) =>
                persistSheet({
                  ...activeSheet,
                  settings: {
                    ...activeSheet.settings,
                    ...patch,
                    producerName: LOCKED_PRODUCER_NAME,
                  },
                  savedAt: new Date().toISOString().slice(0, 10),
                })
              }
              onUpdateSchool={(patch) =>
                persistSchool({
                  ...school,
                  ...patch,
                  defaultProducerUrl: DEFAULT_PRODUCER_PATH,
                  producerName: LOCKED_PRODUCER_NAME,
                })
              }
              onApplySectionToAll={(sec) => {
                const cleanSec = sec.trim();
                const nextStudents = activeSheet.students.map((st) => ({
                  ...st,
                  section: cleanSec,
                }));
                persistSheet({
                  ...activeSheet,
                  settings: {
                    ...activeSheet.settings,
                    defaultSection: cleanSec,
                    producerName: LOCKED_PRODUCER_NAME,
                  },
                  students: nextStudents,
                  savedAt: new Date().toISOString().slice(0, 10),
                });
                notify(
                  cleanSec
                    ? lang === 'ne'
                      ? `सबै विद्यार्थीमा सेक्सन "${cleanSec}" लागू गरियो।`
                      : `Applied section "${cleanSec}" to all students.`
                    : lang === 'ne'
                      ? 'सबै विद्यार्थीलाई "सेक्सन छैन" मा सेट गरियो।'
                      : 'Set all students to No Section.'
                );
              }}
              onSetSignatureImage={handleSetSignatureImage}
              onOpenSubjects={() => setShowSubjectsModal(true)}
              onNavigateTab={setActiveTab}
              onExportExcel={() => exportExcelWorkbook(school, sheets)}
              onDownloadSingleHtml={() => {
                notify(lang === 'ne' ? 'index.html डाउनलोड लक गरिएको छ।' : 'index.html download is locked.');
              }}
              onDownloadProjectZip={() => {
                notify(lang === 'ne' ? 'ZIP फाइल डाउनलोड लक गरिएको छ।' : 'Project ZIP download is locked.');
              }}
              onSyncNow={handleSyncNow}
              onSignIn={handleSignIn}
            />
          )}

          {activeTab === 'ledger' && (
            <LedgerTab
              lang={lang}
              sheet={activeSheet}
              computed={computedActive}
              sections={school.sections || ['A', 'B', 'C']}
              canEdit={canEdit}
              onUpdateMark={handleUpdateMark}
              onUpdateStudentField={handleUpdateStudentField}
              onAddStudent={handleAddStudent}
              onEditStudent={(st) => setEditingStudent(st)}
              onDeleteStudent={handleDeleteStudent}
              onAutoResetResults={handleAutoResetResults}
              onOpenGradeSheet={(stId) => {
                setSelectedStudentId(stId);
                setActiveTab('gradesheet');
              }}
              onCopyStudentLink={handleCopyStudentLink}
              onExportCsv={() => exportSheetCsv(activeSheet, computedActive)}
              onExportExcel={() => exportExcelWorkbook(school, [activeSheet])}
              onImportExcelClick={() => excelInputRef.current?.click()}
            />
          )}

          {activeTab === 'individual' && (
            <IndividualLedgerTab
              lang={lang}
              sheet={activeSheet}
              computed={computedActive}
              onExportCsv={(view: LedgerView) => exportIndividualCsv(activeSheet, computedActive, view)}
            />
          )}

          {activeTab === 'gradesheet' && (
            <GradeSheetTab
              lang={lang}
              sheet={activeSheet}
              computed={computedActive}
              logoSrc={logoSrc}
              assets={assets}
              selectedStudentId={selectedStudentId}
              canEdit={canEdit}
              onSelectStudent={setSelectedStudentId}
              onCopyStudentLink={handleCopyStudentLink}
            />
          )}

          {activeTab === 'portal' && (
            <PortalTab
              lang={lang}
              school={school}
              sheets={sheets}
              activeSheet={activeSheet}
              activeComputed={computedActive}
              logoSrc={logoSrc}
              assets={assets}
              canEdit={canEdit}
              onUpdateSchool={(patch) => persistSchool({ ...school, ...patch })}
              onDownloadPortalHtml={async () => {
                await downloadPortalOnlyHtmlFile(school, sheets, assets);
                notify('Student-Only Portal HTML downloaded!');
              }}
              onNotify={notify}
            />
          )}

          {activeTab === 'images' && (
            <ImagesTab
              lang={lang}
              sheet={activeSheet}
              assets={assets}
              logoSrc={logoSrc}
              producerSrc={producerSrc}
              canEdit={canEdit}
              canUploadSignatures={canUploadSignatures}
              onSetSchoolLogo={handleSetSchoolLogo}
              onSetStudentPhoto={handleSetStudentPhoto}
              onSetSignatureImage={handleSetSignatureImage}
              onUpdateSettings={(patch) =>
                persistSheet({
                  ...activeSheet,
                  settings: { ...activeSheet.settings, ...patch },
                })
              }
            />
          )}

          {activeTab === 'cloud' && (
            <CloudBackupTab
              lang={lang}
              school={school}
              sheets={sheets}
              authState={authState}
              syncStatus={syncStatus}
              syncQueue={syncQueue}
              onSignIn={handleSignIn}
              onSyncNow={handleSyncNow}
              onFullPushCloud={handleFullPushCloud}
              onPullFromCloud={handlePullFromCloud}
              onDownloadJson={() => {
                exportJsonBackup(school, sheets, assets);
                notify('JSON backup downloaded!');
              }}
              onRestoreJsonFile={handleRestoreJsonFile}
              onDownloadExcel={() => {
                exportExcelWorkbook(school, sheets);
                notify('Excel workbook downloaded!');
              }}
              onDownloadSingleHtml={() => {
                notify(lang === 'ne' ? 'index.html डाउनलोड लक गरिएको छ।' : 'index.html download is locked.');
              }}
              onDownloadPortalHtml={async () => {
                await downloadPortalOnlyHtmlFile(school, sheets, assets);
                notify('Student-Only Portal HTML downloaded!');
              }}
              onDownloadProjectZip={() => {
                notify(lang === 'ne' ? 'ZIP फाइल डाउनलोड लक गरिएको छ।' : 'Project ZIP download is locked.');
              }}
              onResetOriginal={handleResetOriginal}
              onClearCurrentSheet={handleClearCurrentSheet}
              onNotify={notify}
            />
          )}

          {activeTab === 'guide' && <GuideTab lang={lang} />}
        </main>

        <footer className="no-print border-t border-[#CBD5E1] bg-white py-3 px-4 text-center text-xs text-[#64748B]">
          {school.name} • {t(lang, 'appSubtitle')}
        </footer>

        {/* Hidden Excel/CSV file input */}
        <input
          ref={excelInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={handleExcelFilePicked}
        />

        {/* Modals */}
        {showSubjectsModal && (
          <SubjectsModal
            lang={lang}
            subjects={activeSheet.subjects}
            canEdit={canEdit}
            onSave={handleSaveSubjects}
            onClose={() => setShowSubjectsModal(false)}
          />
        )}

        {showNewSheetModal && (
          <NewSheetModal
            lang={lang}
            defaultYear={activeSheet.settings.academicYear}
            onCreate={handleCreateSheet}
            onClose={() => setShowNewSheetModal(false)}
          />
        )}

        {editingStudent && (
          <StudentEditModal
            lang={lang}
            student={editingStudent}
            sections={school.sections || ['A', 'B', 'C']}
            onSave={handleSaveStudentModal}
            onClose={() => setEditingStudent(null)}
          />
        )}

        {importedStudents && (
          <ExcelImportModal
            lang={lang}
            students={importedStudents}
            onConfirm={handleConfirmExcelImport}
            onClose={() => setImportedStudents(null)}
          />
        )}

        {confirmDialog && (
          <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl border border-[#CBD5E1] shadow-xl max-w-sm w-full p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-[#0B2545] text-sm">{confirmDialog.title}</h3>
                <button
                  type="button"
                  onClick={() => setConfirmDialog(null)}
                  className="p-1 rounded hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600">{confirmDialog.message}</p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDialog(null)}
                  className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold cursor-pointer"
                >
                  {t(lang, 'cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const fn = confirmDialog.onConfirm;
                    setConfirmDialog(null);
                    fn();
                  }}
                  className="px-4 py-1.5 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                >
                  {t(lang, 'confirm')}
                </button>
              </div>
            </div>
          </div>
        )}

        {renameDialog && (
          <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl border border-[#CBD5E1] shadow-xl max-w-sm w-full p-5 space-y-3">
              <h3 className="font-bold text-[#0B2545] text-sm">{t(lang, 'renameSheet')}</h3>
              <input
                type="text"
                autoFocus
                value={renameDialog.value}
                onChange={(e) => setRenameDialog({ ...renameDialog, value: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenameDialog(null)}
                  className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold cursor-pointer"
                >
                  {t(lang, 'cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const { value, onConfirm } = renameDialog;
                    setRenameDialog(null);
                    onConfirm(value);
                  }}
                  className="px-4 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold cursor-pointer"
                >
                  {t(lang, 'save')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Toast */}
        {toast && (
          <div className="no-print fixed bottom-5 right-5 z-50 bg-[#0B2545] text-white px-4 py-2.5 rounded-xl shadow-lg text-xs sm:text-sm font-medium flex items-center gap-2 max-w-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toast}</span>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
