import { openDB, DBSchema, IDBPDatabase } from 'idb';
import originalData from '../data/originalData.json';
import {
  LocalAssets,
  ResultSheet,
  SchoolMeta,
  SheetSettings,
  StudentRecord,
  Subject,
  SyncQueueItem,
} from '../types';
import { sanitizeId, SEE_DEFAULT_REMARKS } from './grading';
import { DEFAULT_LOGO_PATH, DEFAULT_PRODUCER_PATH, LOCKED_PRODUCER_NAME } from './assets';

const DB_NAME = 'aadrash_rms_db_v3';
const DB_VERSION = 1;
const LEGACY_KEYS = ['aadrash_result_35_sheet_v2', 'aadrash_result_35_sheet_v1'];
export const DEFAULT_SCHOOL_ID = 'aadarsh_balbikash';

interface AadrashDB extends DBSchema {
  meta: {
    key: string;
    value: unknown;
  };
  sheets: {
    key: string;
    value: ResultSheet;
  };
  assets: {
    key: string;
    value: LocalAssets;
  };
  syncQueue: {
    key: string;
    value: SyncQueueItem;
  };
}

let dbPromise: Promise<IDBPDatabase<AadrashDB>> | null = null;

function getDB(): Promise<IDBPDatabase<AadrashDB>> {
  if (!dbPromise) {
    dbPromise = openDB<AadrashDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
        if (!db.objectStoreNames.contains('sheets')) db.createObjectStore('sheets', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('assets')) db.createObjectStore('assets');
        if (!db.objectStoreNames.contains('syncQueue')) db.createObjectStore('syncQueue', { keyPath: 'id' });
      },
    });
  }
  return dbPromise;
}

export function normalizeStudent(raw: Partial<StudentRecord>, index: number): StudentRecord {
  const sn = Number(raw.sn ?? index + 1);
  const id = raw.id ? sanitizeId(raw.id, 'stu') : sanitizeId(`stu_${sn}_${(raw.symbolNo || raw.name || '').slice(0, 12)}`, 'stu');
  const sexVal = String(raw.sex ?? '');
  const sex: '' | '1' | '2' | '3' =
    sexVal === '1' || sexVal === '2' || sexVal === '3' ? sexVal : '';
  return {
    id,
    sn: Number.isFinite(sn) ? sn : index + 1,
    schoolCode: String(raw.schoolCode ?? ''),
    schoolName: String(raw.schoolName ?? ''),
    address: String(raw.address ?? ''),
    symbolNo: String(raw.symbolNo ?? ''),
    section: raw.section === undefined || raw.section === null ? '' : String(raw.section).trim(),
    name: String(raw.name ?? 'Unnamed Student'),
    sex,
    dob: String(raw.dob ?? ''),
    fatherName: String(raw.fatherName ?? ''),
    motherName: String(raw.motherName ?? ''),
    localSubject: String(raw.localSubject ?? ''),
    attendance: raw.attendance ?? '',
    marks: raw.marks && typeof raw.marks === 'object' ? raw.marks : {},
    resultOverride: String(raw.resultOverride ?? ''),
    photo: raw.photo ? String(raw.photo) : '',
    isPublished: raw.isPublished !== false,
    ownerId: raw.ownerId,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export function normalizeSheet(raw: Partial<ResultSheet>, fallbackSettings?: SheetSettings): ResultSheet {
  const defaultSheet = originalData.originalSheet as unknown as ResultSheet;
  const baseSettings = fallbackSettings || defaultSheet.settings;
  const mergedSettings: SheetSettings = {
    ...baseSettings,
    ...(raw.settings || {}),
    presentDays: raw.settings?.presentDays ?? baseSettings.presentDays ?? '',
    defaultSection:
      raw.settings?.defaultSection === undefined || raw.settings?.defaultSection === null
        ? ''
        : String(raw.settings.defaultSection).trim(),
    phone: String(raw.settings?.phone ?? baseSettings.phone ?? ''),
    email: String(raw.settings?.email ?? baseSettings.email ?? ''),
    producerName: LOCKED_PRODUCER_NAME,
    portalUrl: String(raw.settings?.portalUrl ?? baseSettings.portalUrl ?? ''),
    lookupMode: raw.settings?.lookupMode === 'strict' ? 'strict' : 'easy',
    gradingMode: raw.settings?.gradingMode === 'excel35' ? 'excel35' : 'cdc35',
    cdcSeparateCheck: Boolean(raw.settings?.cdcSeparateCheck),
    feedbackMode: (raw.settings?.feedbackMode === 1 || raw.settings?.feedbackMode === 3
      ? raw.settings.feedbackMode
      : 2) as 1 | 2 | 3,
    producerPosition: raw.settings?.producerPosition === 'left' ? 'left' : 'right',
    signatures:
      Array.isArray(raw.settings?.signatures) && raw.settings.signatures.length > 0
        ? raw.settings.signatures
        : baseSettings.signatures,
    remarks:
      Array.isArray(raw.settings?.remarks) && raw.settings.remarks.length > 0
        ? raw.settings.remarks
        : baseSettings.remarks,
  };
  const subjects: Subject[] = Array.isArray(raw.subjects)
    ? raw.subjects.map((sub, i) => ({
        id: sanitizeId(sub.id || `sub${i + 1}`, 'sub'),
        name: String(sub.name || `Subject ${i + 1}`),
        shortName: String(sub.shortName || sub.name || `Sub ${i + 1}`),
        wtp: Number(sub.wtp ?? 4),
        thFM: Number(sub.thFM ?? 50),
        prFM: Number(sub.prFM ?? 0),
        hasPr: Boolean(sub.hasPr),
        active: sub.active !== false,
      }))
    : defaultSheet.subjects;

  const students: StudentRecord[] = Array.isArray(raw.students)
    ? raw.students.map((st, idx) => normalizeStudent(st, idx))
    : [];

  return {
    id: sanitizeId(raw.id || `sheet_${Date.now()}`, 'sheet'),
    schoolId: DEFAULT_SCHOOL_ID,
    label:
      String(raw.label || '').trim() ||
      `Class ${mergedSettings.gradeClass} — ${mergedSettings.examination} ${mergedSettings.academicYear}`,
    savedAt: String(raw.savedAt || new Date().toISOString().slice(0, 10)),
    isPublished: raw.isPublished !== false,
    settings: mergedSettings,
    subjects,
    students,
    ownerId: raw.ownerId,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export function buildDefaultSchoolMeta(): SchoolMeta {
  const ds = originalData.originalSheet.settings;
  return {
    schoolId: DEFAULT_SCHOOL_ID,
    name: ds.schoolName,
    motto: ds.motto,
    address: ds.address,
    phone: ds.phone || '',
    email: ds.email || '',
    activeSheetId: originalData.activeSheetId,
    publicPortalUrl: '',
    defaultLogoUrl: originalData.defaultLogoUrl || DEFAULT_LOGO_PATH,
    defaultProducerUrl: DEFAULT_PRODUCER_PATH,
    producerName: LOCKED_PRODUCER_NAME,
    producerPosition: (ds.producerPosition as SchoolMeta['producerPosition']) || 'right',
    academicYears: ['2080', '2081', '2082', '2083'],
    sections: ['A', 'B', 'C'],
  };
}

export function buildDefaultSheet(): ResultSheet {
  return normalizeSheet(originalData.originalSheet as unknown as Partial<ResultSheet>);
}

export function buildEmptyAssets(): LocalAssets {
  return {
    schoolLogo: undefined,
    producerPhoto: undefined,
    studentPhotos: {},
    signatureImages: {},
  };
}

export async function loadInitialData(): Promise<{
  school: SchoolMeta;
  sheets: ResultSheet[];
  assets: LocalAssets;
  queue: SyncQueueItem[];
  lastSyncedAt: string | null;
  migratedFromLegacy: boolean;
}> {
  const db = await getDB();
  const existingSheets = await db.getAll('sheets');
  const existingMeta = (await db.get('meta', 'school')) as SchoolMeta | undefined;
  const existingAssets = (await db.get('assets', 'localAssets')) as LocalAssets | undefined;
  const existingQueue = await db.getAll('syncQueue');
  const lastSyncedAt = ((await db.get('meta', 'lastSyncedAt')) as string | undefined) || null;

  if (existingSheets.length > 0 && existingMeta) {
    const gradingVer = Number((await db.get('meta', 'gradingSchemaVersion')) || 1);
    let finalSheets = existingSheets;
    if (gradingVer < 2) {
      finalSheets = existingSheets.map((sh) => ({
        ...sh,
        settings: {
          ...sh.settings,
          gradingMode: 'cdc35' as const,
          passPercent: 30,
          remarks: SEE_DEFAULT_REMARKS,
        },
      }));
      const tx = db.transaction(['meta', 'sheets'], 'readwrite');
      for (const sh of finalSheets) await tx.objectStore('sheets').put(sh);
      await tx.objectStore('meta').put(2, 'gradingSchemaVersion');
      await tx.done;
    }
    const cleanedAssets: LocalAssets = {
      ...(existingAssets || buildEmptyAssets()),
      producerPhoto: undefined,
      signatureImages: existingAssets?.signatureImages || {},
    };
    const cleanedSchool: SchoolMeta = {
      ...existingMeta,
      defaultProducerUrl: DEFAULT_PRODUCER_PATH,
      producerName: LOCKED_PRODUCER_NAME,
      producerPosition: existingMeta.producerPosition === 'left' ? 'left' : 'right',
    };
    return {
      school: cleanedSchool,
      sheets: finalSheets.sort((a, b) => a.label.localeCompare(b.label)),
      assets: cleanedAssets,
      queue: existingQueue || [],
      lastSyncedAt,
      migratedFromLegacy: false,
    };
  }

  // Attempt one-time safe migration from legacy localStorage keys
  let migratedFromLegacy = false;
  let migratedSheets: ResultSheet[] = [];
  let migratedAssets: LocalAssets = buildEmptyAssets();
  const school = buildDefaultSchoolMeta();

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      for (const key of LEGACY_KEYS) {
        const raw = window.localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (!parsed) continue;
        if (parsed.schoolLogo && typeof parsed.schoolLogo === 'string') {
          migratedAssets.schoolLogo = parsed.schoolLogo;
        }
        if (Array.isArray(parsed.sheets) && parsed.sheets.length > 0) {
          migratedSheets = parsed.sheets.map((s: Partial<ResultSheet>) => normalizeSheet(s));
          if (parsed.activeSheetId) school.activeSheetId = sanitizeId(parsed.activeSheetId, 'sheet');
          if (parsed.publicPortalUrl) school.publicPortalUrl = String(parsed.publicPortalUrl);
        } else if (parsed.sheets && typeof parsed.sheets === 'object') {
          const vals = Object.values(parsed.sheets) as Partial<ResultSheet>[];
          if (vals.length > 0) {
            migratedSheets = vals.map((s) => normalizeSheet(s));
            if (parsed.activeSheetId) school.activeSheetId = sanitizeId(parsed.activeSheetId, 'sheet');
          }
        } else if (parsed.settings && Array.isArray(parsed.students)) {
          migratedSheets = [normalizeSheet(parsed as Partial<ResultSheet>)];
          school.activeSheetId = migratedSheets[0].id;
        }

        if (migratedSheets.length > 0) {
          for (const sh of migratedSheets) {
            for (const st of sh.students) {
              if (st.photo && st.photo.startsWith('data:')) {
                migratedAssets.studentPhotos[`${sh.id}::${st.id}`] = st.photo;
              }
            }
          }
          migratedFromLegacy = true;
          break;
        }
      }
    }
  } catch {
    migratedFromLegacy = false;
  }

  if (migratedSheets.length === 0) {
    const defSheet = buildDefaultSheet();
    migratedSheets = [defSheet];
    school.activeSheetId = defSheet.id;
  } else {
    const ds = migratedSheets[0].settings;
    school.name = ds.schoolName || school.name;
    school.motto = ds.motto || school.motto;
    school.address = ds.address || school.address;
    school.phone = ds.phone || school.phone;
    school.email = ds.email || school.email;
    school.producerName = ds.producerName || school.producerName;
    school.producerPosition = ds.producerPosition || school.producerPosition;
    if (!migratedSheets.some((s) => s.id === school.activeSheetId)) {
      school.activeSheetId = migratedSheets[0].id;
    }
  }

  const tx = db.transaction(['meta', 'sheets', 'assets'], 'readwrite');
  await tx.objectStore('meta').put(school, 'school');
  await tx.objectStore('assets').put(migratedAssets, 'localAssets');
  for (const sh of migratedSheets) {
    await tx.objectStore('sheets').put(sh);
  }
  await tx.done;

  return {
    school,
    sheets: migratedSheets,
    assets: migratedAssets,
    queue: [],
    lastSyncedAt: null,
    migratedFromLegacy,
  };
}

export async function saveSchoolLocal(school: SchoolMeta): Promise<void> {
  const db = await getDB();
  await db.put('meta', school, 'school');
}

export async function saveSheetLocal(sheet: ResultSheet): Promise<void> {
  const db = await getDB();
  await db.put('sheets', sheet);
}

export async function saveAllSheetsLocal(sheets: ResultSheet[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('sheets', 'readwrite');
  await tx.store.clear();
  for (const sh of sheets) {
    await tx.store.put(sh);
  }
  await tx.done;
}

export async function deleteSheetLocal(sheetId: string): Promise<void> {
  const db = await getDB();
  await db.delete('sheets', sheetId);
}

export async function saveAssetsLocal(assets: LocalAssets): Promise<void> {
  const db = await getDB();
  await db.put('assets', assets, 'localAssets');
}

export async function saveLastSyncedAt(iso: string | null): Promise<void> {
  const db = await getDB();
  if (iso) await db.put('meta', iso, 'lastSyncedAt');
  else await db.delete('meta', 'lastSyncedAt');
}

export async function enqueueSyncItem(item: Omit<SyncQueueItem, 'id' | 'timestamp' | 'retries'>): Promise<SyncQueueItem> {
  const db = await getDB();
  // Deduplicate by entity key so repeated edits to same student/sheet collapse cleanly
  const key =
    item.entityType === 'school'
      ? `school::${item.schoolId}`
      : item.entityType === 'sheet' || item.entityType === 'delete_sheet'
        ? `${item.entityType}::${item.sheetId}`
        : `${item.entityType}::${item.sheetId}::${item.studentId}`;
  const fullItem: SyncQueueItem = {
    ...item,
    id: key,
    timestamp: Date.now(),
    retries: 0,
  };
  await db.put('syncQueue', fullItem);
  return fullItem;
}

export async function getSyncQueue(): Promise<SyncQueueItem[]> {
  const db = await getDB();
  const items = await db.getAll('syncQueue');
  return items.sort((a, b) => a.timestamp - b.timestamp);
}

export async function removeSyncQueueItem(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('syncQueue', id);
}

export async function updateSyncQueueItem(item: SyncQueueItem): Promise<void> {
  const db = await getDB();
  await db.put('syncQueue', item);
}

export async function clearSyncQueue(): Promise<void> {
  const db = await getDB();
  await db.clear('syncQueue');
}

export async function saveLanguagePref(lang: 'ne' | 'en'): Promise<void> {
  const db = await getDB();
  await db.put('meta', lang, 'language');
}

export async function loadLanguagePref(): Promise<'ne' | 'en'> {
  const db = await getDB();
  const val = await db.get('meta', 'language');
  return val === 'en' ? 'en' : 'ne';
}
