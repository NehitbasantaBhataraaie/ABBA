export type Language = 'ne' | 'en';

export type GradingMode = 'excel35' | 'cdc35';
export type ProducerPosition = 'left' | 'right' | 'hide';
export type FeedbackMode = 1 | 2 | 3; // 1=standard, 2=editable, 3=empty
export type LookupMode = 'easy' | 'strict';
export type LedgerView = 'th' | 'thGrade' | 'pr' | 'prGrade' | 'total' | 'grade' | 'gp';
export type GradeSheetFormat = 'A' | 'B' | 'C';
export type TabId = 'home' | 'ledger' | 'individual' | 'gradesheet' | 'portal' | 'images' | 'cloud' | 'guide';

export type SyncState = 'synced' | 'syncing' | 'pending' | 'offline' | 'auth_required' | 'error';

export interface SignatureItem {
  name: string;
  designation: string;
}

export interface RemarkRule {
  minGpa: number;
  grade: string;
  standard: string;
  editable: string;
}

export interface Subject {
  id: string;
  name: string;
  shortName: string;
  wtp: number;
  thFM: number;
  prFM: number;
  hasPr: boolean;
  active: boolean;
}

export interface MarkEntry {
  th: number | string;
  pr: number | string;
}

export interface StudentRecord {
  id: string;
  sn: number;
  schoolCode: string;
  schoolName: string;
  address: string;
  symbolNo: string;
  section?: string;
  name: string;
  sex: '' | '1' | '2' | '3';
  dob: string;
  fatherName: string;
  motherName: string;
  localSubject: string;
  attendance: number | string;
  marks: Record<string, MarkEntry>;
  resultOverride: string;
  photo?: string; // Stored locally in IndexedDB, never pushed as base64 to Firestore
  isPublished?: boolean;
  ownerId?: string;
  updatedAt?: string;
  createdAt?: string;
}

export interface SheetSettings {
  schoolName: string;
  motto: string;
  address: string;
  phone: string;
  email: string;
  academicYear: string;
  examination: string;
  schoolDays: number;
  presentDays?: number | string;
  gradeClass: string;
  defaultSection?: string;
  subjectCount: number;
  passPercent: number;
  resultDate: string;
  showLogo: boolean;
  showStudentImage: boolean;
  feedbackMode: FeedbackMode;
  producerName: string;
  producerPosition: ProducerPosition;
  gradingMode: GradingMode;
  cdcSeparateCheck: boolean;
  portalUrl: string;
  lookupMode: LookupMode;
  signatures: SignatureItem[];
  remarks: RemarkRule[];
}

export interface ResultSheet {
  id: string;
  schoolId?: string;
  label: string;
  savedAt: string;
  isPublished: boolean;
  settings: SheetSettings;
  subjects: Subject[];
  students: StudentRecord[];
  ownerId?: string;
  updatedAt?: string;
  createdAt?: string;
}

export interface SchoolMeta {
  schoolId: string;
  name: string;
  motto: string;
  address: string;
  phone: string;
  email: string;
  activeSheetId: string;
  publicPortalUrl: string;
  defaultLogoUrl: string;
  defaultProducerUrl: string;
  producerName: string;
  producerPosition: ProducerPosition;
  academicYears: string[];
  sections: string[];
  ownerId?: string;
  updatedAt?: string;
  createdAt?: string;
}

export interface LocalAssets {
  schoolLogo?: string;
  producerPhoto?: string;
  studentPhotos: Record<string, string>; // key: `${sheetId}::${studentId}`
  signatureImages?: Record<string, string>; // key: '0' | '1' | '2' (Class Teacher, Exam Head, Principal)
}

export interface SyncQueueItem {
  id: string;
  entityType: 'school' | 'sheet' | 'student' | 'delete_sheet' | 'delete_student';
  schoolId: string;
  sheetId?: string;
  studentId?: string;
  timestamp: number;
  retries: number;
  lastError?: string;
}

export interface SyncStatus {
  state: SyncState;
  pendingCount: number;
  lastSyncedAt: string | null;
  errorMessage: string | null;
}

export interface BackupLogItem {
  id: string;
  schoolId: string;
  label: string;
  sheetCount: number;
  studentCount: number;
  source: 'auto-sync' | 'manual-cloud' | 'json-export' | 'excel-export' | 'html-export';
  createdBy: string;
  createdAt: string;
}

export interface AdminUserItem {
  uid: string;
  email: string;
  displayName?: string;
  role: 'superadmin' | 'admin' | 'teacher';
  createdAt: string;
}

export interface ComputedSubjectScore {
  subject: Subject;
  thRaw: number | string;
  prRaw: number | string;
  thVal: number | null;
  prVal: number | null;
  thAb: boolean;
  prAb: boolean;
  thPct: number | null;
  prPct: number | null;
  thGrade: string;
  thGP: number;
  prGrade: string;
  prGP: number;
  totalVal: number | null;
  totalFM: number;
  totalPct: number | null;
  finalGrade: string;
  finalGP: number;
  weightedGP: number;
  failed: boolean;
  absent: boolean;
  hasAnyMark: boolean;
}

export interface ComputedStudentResult {
  student: StudentRecord;
  subScores: Record<string, ComputedSubjectScore>;
  totalObtained: number;
  totalFM: number;
  percent: number;
  gpa: number;
  grade: string;
  failedSubjects: number;
  absentCount: number;
  hasAnyMarks: boolean;
  autoResult: string;
  result: string; // 'Pass' | 'C. P.' | 'NG' | 'Fail' | 'Absent' | '' or override
  isPassed: boolean;
  isFailed: boolean;
  rank: number | null;
  rankLabel: string;
  remark: string;
}

export interface SheetSummaryStats {
  totalStudents: number;
  appeared: number;
  passed: number;
  failed: number;
  absent: number;
  passRate: number;
  avgGpa: number;
  avgPercent: number;
  highestGpa: number;
  highestPercent: number;
  gradeCounts: Record<string, number>;
  subjectStats: Record<
    string,
    {
      highest: number | null;
      lowest: number | null;
      avg: number | null;
      passCount: number;
      failCount: number;
    }
  >;
}

export interface ComputedSheet {
  activeSubjects: Subject[];
  rows: ComputedStudentResult[];
  stats: SheetSummaryStats;
}

export interface FullBackupPayload {
  appName: string;
  version: number;
  exportedAt: string;
  school: SchoolMeta;
  sheets: ResultSheet[];
  assets?: Partial<LocalAssets>;
}

export interface AuthState {
  ready: boolean;
  user: {
    uid: string;
    email: string;
    displayName: string;
    photoURL: string;
    emailVerified: boolean;
  } | null;
  isAdmin: boolean;
  isBootstrappedAdmin: boolean;
}

export interface DirectLinkPayload {
  v: 1;
  sc: {
    n: string;
    m: string;
    a: string;
    p: string;
    e: string;
    y: string;
    x: string;
    c: string;
    d: string;
    rd: string;
    gm: GradingMode;
    pp: number;
    fm: FeedbackMode;
    pn: string;
    sl: boolean;
    si: boolean;
    sg: Array<[string, string]>;
    rm: Array<[number, string, string, string]>;
  };
  sb: Array<[string, string, string, number, number, number, number]>;
  st: {
    sn: number;
    nm: string;
    sy: string;
    sec: string;
    cd: string;
    sx: string;
    db: string;
    fn: string;
    mn: string;
    ad: string;
    at: string | number;
    ro: string;
    rk: string;
    gp: number;
    gr: string;
    pc: number;
    to: number;
    tf: number;
    rs: string;
    mk: Record<string, [number | string, number | string]>;
  };
}
