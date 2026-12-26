import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import {
  AdminUserItem,
  BackupLogItem,
  ResultSheet,
  SchoolMeta,
  StudentRecord,
  SyncQueueItem,
} from '../types';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_SCHOOL_ID,
  getSyncQueue,
  normalizeSheet,
  normalizeStudent,
  removeSyncQueueItem,
  saveLastSyncedAt,
  saveSchoolLocal,
  saveSheetLocal,
  updateSyncQueueItem,
} from './indexedDb';
import { sanitizeId } from './grading';

function safeUrl(val: string | undefined, fallback: string): string {
  const s = String(val || '').trim();
  if (!s || s.startsWith('data:')) return fallback;
  return s.slice(0, 500);
}

function serializeTimestamp(ts: unknown): string {
  if (!ts) return new Date().toISOString();
  if (ts instanceof Timestamp) return ts.toDate().toISOString();
  if (typeof ts === 'string') return ts;
  return new Date().toISOString();
}

function buildSchoolPayload(school: SchoolMeta, ownerId: string, isUpdate: boolean) {
  const base = {
    name: String(school.name || 'School').slice(0, 200),
    motto: String(school.motto || '').slice(0, 250),
    address: String(school.address || '').slice(0, 250),
    phone: String(school.phone || '').slice(0, 50),
    email: String(school.email || '').slice(0, 150),
    activeSheetId: sanitizeId(school.activeSheetId || 'sheet_class5_2081', 'sheet'),
    publicPortalUrl: safeUrl(school.publicPortalUrl, ''),
    defaultLogoUrl: safeUrl(school.defaultLogoUrl, '/assets/school-logo.jpg'),
    defaultProducerUrl: safeUrl(school.defaultProducerUrl, '/assets/producer-photo.jpg'),
    producerName: String(school.producerName || '').slice(0, 120),
    producerPosition:
      school.producerPosition === 'left' || school.producerPosition === 'hide'
        ? school.producerPosition
        : 'right',
    academicYears: (school.academicYears || []).slice(0, 30).map((y) => String(y).slice(0, 20)),
    sections: (school.sections || []).slice(0, 30).map((s) => String(s).slice(0, 20)),
    updatedAt: serverTimestamp(),
  };
  if (isUpdate) return base;
  return {
    schoolId: sanitizeId(school.schoolId || DEFAULT_SCHOOL_ID, 'school'),
    ...base,
    ownerId,
    createdAt: serverTimestamp(),
  };
}

function buildSheetPayload(sheet: ResultSheet, schoolId: string, ownerId: string, isUpdate: boolean) {
  const cleanSubjects = (sheet.subjects || []).slice(0, 30).map((s) => ({
    id: sanitizeId(s.id, 'sub'),
    name: String(s.name || '').slice(0, 80),
    shortName: String(s.shortName || s.name || '').slice(0, 30),
    wtp: Number(s.wtp ?? 4),
    thFM: Number(s.thFM ?? 50),
    prFM: Number(s.prFM ?? 0),
    hasPr: Boolean(s.hasPr),
    active: s.active !== false,
  }));
  const base = {
    label: String(sheet.label || 'Result Sheet').slice(0, 200),
    savedAt: String(sheet.savedAt || new Date().toISOString().slice(0, 10)).slice(0, 40),
    isPublished: sheet.isPublished !== false,
    settings: { ...sheet.settings },
    subjects: cleanSubjects,
    studentCount: Math.min(5000, (sheet.students || []).length),
    updatedAt: serverTimestamp(),
  };
  if (isUpdate) return base;
  return {
    id: sanitizeId(sheet.id, 'sheet'),
    schoolId: sanitizeId(schoolId, 'school'),
    ...base,
    ownerId,
    createdAt: serverTimestamp(),
  };
}

function buildStudentPayload(student: StudentRecord, ownerId: string, isUpdate: boolean) {
  const cleanMarks: Record<string, { th: string | number; pr: string | number }> = {};
  for (const [k, v] of Object.entries(student.marks || {})) {
    const sk = sanitizeId(k, 'sub');
    cleanMarks[sk] = {
      th: v?.th === null || v?.th === undefined ? '' : typeof v.th === 'number' ? v.th : String(v.th).slice(0, 12),
      pr: v?.pr === null || v?.pr === undefined ? '' : typeof v.pr === 'number' ? v.pr : String(v.pr).slice(0, 12),
    };
  }
  const sexVal = String(student.sex ?? '');
  const base = {
    sn: Math.max(0, Math.min(10000, Number(student.sn) || 0)),
    schoolCode: String(student.schoolCode || '').slice(0, 60),
    schoolName: String(student.schoolName || '').slice(0, 200),
    address: String(student.address || '').slice(0, 250),
    symbolNo: String(student.symbolNo || '').slice(0, 60),
    section: String(student.section || '').slice(0, 30),
    name: String(student.name || 'Student').slice(0, 150),
    sex: sexVal === '1' || sexVal === '2' || sexVal === '3' ? sexVal : '',
    dob: String(student.dob || '').slice(0, 40),
    fatherName: String(student.fatherName || '').slice(0, 150),
    motherName: String(student.motherName || '').slice(0, 150),
    localSubject: String(student.localSubject || '').slice(0, 120),
    attendance: String(student.attendance ?? '').slice(0, 20),
    marks: cleanMarks,
    resultOverride: String(student.resultOverride || '').slice(0, 20),
    isPublished: student.isPublished !== false,
    updatedAt: serverTimestamp(),
  };
  if (isUpdate) return base;
  return {
    id: sanitizeId(student.id, 'stu'),
    ...base,
    ownerId,
    createdAt: serverTimestamp(),
  };
}

export async function pushSchoolToCloud(school: SchoolMeta): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Not signed in');
  const schoolId = sanitizeId(school.schoolId || DEFAULT_SCHOOL_ID, 'school');
  const path = `schools/${schoolId}`;
  const ref = doc(db, 'schools', schoolId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, buildSchoolPayload(school, uid, true));
    } else {
      await setDoc(ref, buildSchoolPayload(school, uid, false));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function pushSheetToCloud(
  school: SchoolMeta,
  sheet: ResultSheet,
  includeStudents = true
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Not signed in');
  const schoolId = sanitizeId(school.schoolId || DEFAULT_SCHOOL_ID, 'school');
  const sheetId = sanitizeId(sheet.id, 'sheet');

  // Ensure parent school doc exists first (Firestore create rules check exists())
  await pushSchoolToCloud(school);

  const sheetPath = `schools/${schoolId}/sheets/${sheetId}`;
  const sheetRef = doc(db, 'schools', schoolId, 'sheets', sheetId);
  try {
    const snap = await getDoc(sheetRef);
    if (snap.exists()) {
      await updateDoc(sheetRef, buildSheetPayload(sheet, schoolId, uid, true));
    } else {
      await setDoc(sheetRef, buildSheetPayload(sheet, schoolId, uid, false));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, sheetPath);
  }

  if (!includeStudents) return;

  const studentsColPath = `${sheetPath}/students`;
  try {
    // Check existing IDs in batches so creates vs updates follow strict rules
    const existingSnap = await getDocs(
      query(collection(db, 'schools', schoolId, 'sheets', sheetId, 'students'), limit(1000))
    );
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));

    const chunkSize = 400;
    const students = sheet.students || [];
    for (let i = 0; i < students.length; i += chunkSize) {
      const batch = writeBatch(db);
      const chunk = students.slice(i, i + chunkSize);
      for (const st of chunk) {
        const sid = sanitizeId(st.id, 'stu');
        const stRef = doc(db, 'schools', schoolId, 'sheets', sheetId, 'students', sid);
        if (existingIds.has(sid)) {
          batch.update(stRef, buildStudentPayload({ ...st, id: sid }, uid, true));
        } else {
          batch.set(stRef, buildStudentPayload({ ...st, id: sid }, uid, false));
        }
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, studentsColPath);
  }
}

export async function pushStudentToCloud(
  school: SchoolMeta,
  sheet: ResultSheet,
  student: StudentRecord
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Not signed in');
  const schoolId = sanitizeId(school.schoolId || DEFAULT_SCHOOL_ID, 'school');
  const sheetId = sanitizeId(sheet.id, 'sheet');
  const sid = sanitizeId(student.id, 'stu');
  const path = `schools/${schoolId}/sheets/${sheetId}/students/${sid}`;
  const sheetRef = doc(db, 'schools', schoolId, 'sheets', sheetId);
  const sheetSnap = await getDoc(sheetRef);
  if (!sheetSnap.exists()) {
    await pushSheetToCloud(school, sheet, true);
    return;
  }
  const ref = doc(db, 'schools', schoolId, 'sheets', sheetId, 'students', sid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, buildStudentPayload({ ...student, id: sid }, uid, true));
    } else {
      await setDoc(ref, buildStudentPayload({ ...student, id: sid }, uid, false));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSheetFromCloud(schoolId: string, sheetId: string): Promise<void> {
  const scId = sanitizeId(schoolId || DEFAULT_SCHOOL_ID, 'school');
  const shId = sanitizeId(sheetId, 'sheet');
  const path = `schools/${scId}/sheets/${shId}`;
  try {
    const existingSnap = await getDocs(
      query(collection(db, 'schools', scId, 'sheets', shId, 'students'), limit(1000))
    );
    const docs = existingSnap.docs;
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    await deleteDoc(doc(db, 'schools', scId, 'sheets', shId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteStudentFromCloud(
  schoolId: string,
  sheetId: string,
  studentId: string
): Promise<void> {
  const scId = sanitizeId(schoolId || DEFAULT_SCHOOL_ID, 'school');
  const shId = sanitizeId(sheetId, 'sheet');
  const stId = sanitizeId(studentId, 'stu');
  const path = `schools/${scId}/sheets/${shId}/students/${stId}`;
  try {
    await deleteDoc(doc(db, 'schools', scId, 'sheets', shId, 'students', stId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createBackupLog(
  schoolId: string,
  label: string,
  sheetCount: number,
  studentCount: number,
  source: BackupLogItem['source']
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const scId = sanitizeId(schoolId || DEFAULT_SCHOOL_ID, 'school');
  const id = sanitizeId(`bkp_${Date.now()}`, 'bkp');
  const path = `schools/${scId}/backups/${id}`;
  try {
    const schoolSnap = await getDoc(doc(db, 'schools', scId));
    if (!schoolSnap.exists()) return;
    await setDoc(doc(db, 'schools', scId, 'backups', id), {
      id,
      schoolId: scId,
      label: label.slice(0, 200),
      sheetCount: Math.max(0, Math.min(1000, sheetCount)),
      studentCount: Math.max(0, Math.min(100000, studentCount)),
      source,
      createdBy: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchBackupLogs(schoolId: string): Promise<BackupLogItem[]> {
  const scId = sanitizeId(schoolId || DEFAULT_SCHOOL_ID, 'school');
  const path = `schools/${scId}/backups`;
  try {
    const snap = await getDocs(query(collection(db, 'schools', scId, 'backups'), limit(50)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          schoolId: String(data.schoolId || scId),
          label: String(data.label || ''),
          sheetCount: Number(data.sheetCount || 0),
          studentCount: Number(data.studentCount || 0),
          source: (data.source || 'manual-cloud') as BackupLogItem['source'],
          createdBy: String(data.createdBy || ''),
          createdAt: serializeTimestamp(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdmins(): Promise<AdminUserItem[]> {
  const path = 'admins';
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        email: String(data.email || ''),
        displayName: String(data.displayName || ''),
        role: (data.role || 'admin') as AdminUserItem['role'],
        createdAt: serializeTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminUser(input: {
  uid: string;
  email: string;
  displayName?: string;
  role: 'admin' | 'teacher' | 'superadmin';
}): Promise<void> {
  const uid = sanitizeId(input.uid, 'uid');
  const path = `admins/${uid}`;
  try {
    await setDoc(doc(db, 'admins', uid), {
      uid,
      email: input.email.trim().slice(0, 200),
      displayName: (input.displayName || '').trim().slice(0, 120),
      role: input.role,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminUser(uid: string): Promise<void> {
  const id = sanitizeId(uid, 'uid');
  const path = `admins/${id}`;
  try {
    await deleteDoc(doc(db, 'admins', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function pullCloudData(
  schoolId: string,
  isAdmin: boolean
): Promise<{ school: SchoolMeta | null; sheets: ResultSheet[] }> {
  const scId = sanitizeId(schoolId || DEFAULT_SCHOOL_ID, 'school');
  let school: SchoolMeta | null = null;
  try {
    const sSnap = await getDoc(doc(db, 'schools', scId));
    if (sSnap.exists()) {
      const d = sSnap.data();
      school = {
        schoolId: String(d.schoolId || scId),
        name: String(d.name || 'School'),
        motto: String(d.motto || ''),
        address: String(d.address || ''),
        phone: String(d.phone || ''),
        email: String(d.email || ''),
        activeSheetId: String(d.activeSheetId || ''),
        publicPortalUrl: String(d.publicPortalUrl || ''),
        defaultLogoUrl: String(d.defaultLogoUrl || '/assets/school-logo.jpg'),
        defaultProducerUrl: String(d.defaultProducerUrl || '/assets/producer-photo.jpg'),
        producerName: String(d.producerName || ''),
        producerPosition:
          d.producerPosition === 'left' || d.producerPosition === 'hide'
            ? d.producerPosition
            : 'right',
        academicYears: Array.isArray(d.academicYears) ? d.academicYears.map(String) : ['2081', '2082'],
        sections: Array.isArray(d.sections) ? d.sections.map(String) : ['A', 'B', 'C'],
        ownerId: String(d.ownerId || ''),
        createdAt: serializeTimestamp(d.createdAt),
        updatedAt: serializeTimestamp(d.updatedAt),
      };
    }
  } catch {
    return { school: null, sheets: [] };
  }

  const sheetsRef = collection(db, 'schools', scId, 'sheets');
  const sheetsQuery = isAdmin
    ? query(sheetsRef, limit(100))
    : query(sheetsRef, where('isPublished', '==', true), limit(100));

  let sheetDocs;
  try {
    const snap = await getDocs(sheetsQuery);
    sheetDocs = snap.docs;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `schools/${scId}/sheets`);
  }

  const sheets: ResultSheet[] = [];
  for (const sDoc of sheetDocs) {
    const sData = sDoc.data();
    const stCol = collection(db, 'schools', scId, 'sheets', sDoc.id, 'students');
    const stQuery = isAdmin
      ? query(stCol, limit(1000))
      : query(stCol, where('isPublished', '==', true), limit(1000));
    try {
      const stSnap = await getDocs(stQuery);
      const students = stSnap.docs
        .map((sd, idx) => normalizeStudent({ ...(sd.data() as Partial<StudentRecord>), id: sd.id }, idx))
        .sort((a, b) => a.sn - b.sn);
      sheets.push(
        normalizeSheet({
          id: sDoc.id,
          schoolId: scId,
          label: sData.label,
          savedAt: sData.savedAt,
          isPublished: sData.isPublished,
          settings: sData.settings,
          subjects: sData.subjects,
          students,
          ownerId: sData.ownerId,
          createdAt: serializeTimestamp(sData.createdAt),
          updatedAt: serializeTimestamp(sData.updatedAt),
        })
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `schools/${scId}/sheets/${sDoc.id}/students`);
    }
  }

  return { school, sheets };
}

export async function processSyncQueue(
  school: SchoolMeta,
  sheets: ResultSheet[]
): Promise<{ processed: number; remaining: number; lastError: string | null }> {
  const queue = await getSyncQueue();
  if (queue.length === 0) return { processed: 0, remaining: 0, lastError: null };

  let processed = 0;
  let lastError: string | null = null;
  const sheetMap = new Map(sheets.map((s) => [s.id, s]));

  // Sort so school goes first, then sheets, then students, then deletes
  const priority: Record<SyncQueueItem['entityType'], number> = {
    school: 1,
    sheet: 2,
    student: 3,
    delete_student: 4,
    delete_sheet: 5,
  };
  const ordered = [...queue].sort((a, b) => priority[a.entityType] - priority[b.entityType]);

  for (const item of ordered) {
    try {
      if (item.entityType === 'school') {
        await pushSchoolToCloud(school);
      } else if (item.entityType === 'sheet' && item.sheetId) {
        const sh = sheetMap.get(item.sheetId);
        if (sh) await pushSheetToCloud(school, sh, true);
      } else if (item.entityType === 'student' && item.sheetId && item.studentId) {
        const sh = sheetMap.get(item.sheetId);
        const st = sh?.students.find((x) => x.id === item.studentId);
        if (sh && st) await pushStudentToCloud(school, sh, st);
      } else if (item.entityType === 'delete_student' && item.sheetId && item.studentId) {
        await deleteStudentFromCloud(item.schoolId, item.sheetId, item.studentId);
      } else if (item.entityType === 'delete_sheet' && item.sheetId) {
        await deleteSheetFromCloud(item.schoolId, item.sheetId);
      }
      await removeSyncQueueItem(item.id);
      processed++;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      await updateSyncQueueItem({
        ...item,
        retries: (item.retries || 0) + 1,
        lastError,
      });
    }
  }

  const remaining = (await getSyncQueue()).length;
  if (remaining === 0 && processed > 0) {
    await saveLastSyncedAt(new Date().toISOString());
  }
  return { processed, remaining, lastError };
}

export async function pushAllDataToCloud(
  school: SchoolMeta,
  sheets: ResultSheet[],
  source: BackupLogItem['source'] = 'manual-cloud'
): Promise<string> {
  await pushSchoolToCloud(school);
  let totalStudents = 0;
  for (const sh of sheets) {
    await pushSheetToCloud(school, sh, true);
    totalStudents += sh.students.length;
  }
  await createBackupLog(
    school.schoolId,
    `Full Sync (${sheets.length} sheets, ${totalStudents} students)`,
    sheets.length,
    totalStudents,
    source
  );
  const nowIso = new Date().toISOString();
  await saveLastSyncedAt(nowIso);
  await saveSchoolLocal(school);
  for (const sh of sheets) await saveSheetLocal(sh);
  return nowIso;
}
