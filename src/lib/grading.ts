import {
  ComputedSheet,
  ComputedStudentResult,
  ComputedSubjectScore,
  DirectLinkPayload,
  GradingMode,
  RemarkRule,
  ResultSheet,
  SheetSettings,
  StudentRecord,
  Subject,
} from '../types';

export const EXCEL_SCALE = [
  { min: 90, grade: 'A+', gp: 4.0, label: 'Outstanding' },
  { min: 80, grade: 'A', gp: 3.6, label: 'Excellent' },
  { min: 70, grade: 'B+', gp: 3.2, label: 'Very Good' },
  { min: 60, grade: 'B', gp: 2.8, label: 'Good' },
  { min: 50, grade: 'C+', gp: 2.4, label: 'Satisfactory' },
  { min: 40, grade: 'C', gp: 2.0, label: 'Acceptable' },
  { min: 30, grade: 'D+', gp: 1.6, label: 'Partially Acceptable' },
  { min: 20, grade: 'D', gp: 1.2, label: 'Insufficient' },
  { min: 0, grade: 'E', gp: 0.8, label: 'Very Insufficient' },
];

export const SEE_DEFAULT_REMARKS: RemarkRule[] = [
  { minGpa: 3.6, grade: 'A+', standard: 'Outstanding', editable: 'Excellent ! keep it up' },
  { minGpa: 3.2, grade: 'A', standard: 'Excellent', editable: 'Outstanding! keep it up' },
  { minGpa: 2.8, grade: 'B+', standard: 'Very Good', editable: 'Well done, keep improving' },
  { minGpa: 2.4, grade: 'B', standard: 'Good', editable: 'Very good, stay focused' },
  { minGpa: 2.0, grade: 'C+', standard: 'Satisfactory', editable: 'Good effort, need more practice' },
  { minGpa: 1.6, grade: 'C', standard: 'Acceptable', editable: 'Work harder for better result' },
  { minGpa: 0.01, grade: 'D', standard: 'Basic', editable: 'Needs regular study and guidance' },
  { minGpa: 0, grade: 'NG', standard: 'Not Graded', editable: 'Not Graded — needs extra effort' },
];

export function formatGP(gp: number, grade?: string, decimals = 1): string {
  const g = String(grade || '').trim().toUpperCase();
  if (g === 'NG' || g === 'AB' || g === '') return '-';
  if (!Number.isFinite(gp)) return '-';
  return gp.toFixed(decimals);
}

export function formatResultLabel(result?: string): string {
  const raw = String(result || '').trim();
  const lower = raw.toLowerCase();
  if (lower === 'pass' || lower === 'passed') return 'PASSED';
  if (lower === 'fail' || lower === 'failed') return 'FAILED';
  return raw;
}

export function getCDCScale(passPercent = 30) {
  const pp = Number.isFinite(passPercent) ? passPercent : 30;
  return [
    { min: 90, max: 100, range: '90 to 100', grade: 'A+', gp: 4.0, label: 'Outstanding' },
    { min: 80, max: 90, range: '80 to 90', grade: 'A', gp: 3.6, label: 'Excellent' },
    { min: 70, max: 80, range: '70 to 80', grade: 'B+', gp: 3.2, label: 'Very Good' },
    { min: 60, max: 70, range: '60 to 70', grade: 'B', gp: 2.8, label: 'Good' },
    { min: 50, max: 60, range: '50 to 60', grade: 'C+', gp: 2.4, label: 'Satisfactory' },
    { min: 40, max: 50, range: '40 to 50', grade: 'C', gp: 2.0, label: 'Acceptable' },
    { min: pp, max: 40, range: `${pp} to 40`, grade: 'D', gp: 1.6, label: 'Basic' },
    { min: 0, max: pp, range: `Below ${pp}`, grade: 'NG', gp: 0.0, label: 'Not Graded' },
  ];
}

export function getActiveScale(mode: GradingMode, passPercent = 30) {
  if (mode === 'cdc35') return getCDCScale(passPercent);
  return EXCEL_SCALE.map((r, i) => ({
    ...r,
    max: i === 0 ? 100 : EXCEL_SCALE[i - 1].min,
    range: i === 0 ? `${r.min} to 100` : i === EXCEL_SCALE.length - 1 ? `Below ${EXCEL_SCALE[i - 1].min}` : `${r.min} to ${EXCEL_SCALE[i - 1].min}`,
  }));
}

export function isAbsentToken(raw: unknown): boolean {
  if (raw === null || raw === undefined) return false;
  const s = String(raw).trim().toLowerCase();
  return s === 'ab' || s === 'abs' || s === 'absent' || s === 'a';
}

export function parseMark(raw: unknown): { value: number | null; absent: boolean; empty: boolean } {
  if (raw === null || raw === undefined) return { value: null, absent: false, empty: true };
  const s = String(raw).trim();
  if (s === '') return { value: null, absent: false, empty: true };
  if (isAbsentToken(s)) return { value: null, absent: true, empty: false };
  const n = Number(s);
  if (Number.isNaN(n)) return { value: null, absent: false, empty: true };
  return { value: n, absent: false, empty: false };
}

export function gradeFromPercent(
  pct: number | null,
  mode: GradingMode = 'cdc35',
  passPercent = 30
): { grade: string; gp: number; label: string } {
  if (pct === null || Number.isNaN(pct)) return { grade: '', gp: 0, label: '' };
  const clamped = Math.max(0, Math.min(100, pct));
  const scale = getActiveScale(mode, passPercent);
  for (const row of scale) {
    if (clamped >= row.min - 1e-9) {
      return { grade: row.grade, gp: row.gp, label: row.label };
    }
  }
  const last = scale[scale.length - 1];
  return { grade: last.grade, gp: last.gp, label: last.label };
}

export function gradeFromGpa(gpa: number, mode: GradingMode = 'cdc35'): { grade: string; label: string } {
  if (!gpa && mode === 'cdc35') return { grade: 'NG', label: 'Not Graded' };
  const table =
    mode === 'cdc35'
      ? [
          { min: 3.6, grade: 'A+', label: 'Outstanding' },
          { min: 3.2, grade: 'A', label: 'Excellent' },
          { min: 2.8, grade: 'B+', label: 'Very Good' },
          { min: 2.4, grade: 'B', label: 'Good' },
          { min: 2.0, grade: 'C+', label: 'Satisfactory' },
          { min: 1.6, grade: 'C', label: 'Acceptable' },
          { min: 0.01, grade: 'D', label: 'Basic' },
          { min: 0, grade: 'NG', label: 'Not Graded' },
        ]
      : [
          { min: 3.6, grade: 'A+', label: 'Outstanding' },
          { min: 3.2, grade: 'A', label: 'Excellent' },
          { min: 2.8, grade: 'B+', label: 'Very Good' },
          { min: 2.4, grade: 'B', label: 'Good' },
          { min: 2.0, grade: 'C+', label: 'Satisfactory' },
          { min: 1.6, grade: 'C', label: 'Acceptable' },
          { min: 1.2, grade: 'D+', label: 'Partially Acceptable' },
          { min: 0.8, grade: 'D', label: 'Insufficient' },
          { min: 0, grade: 'E', label: 'Very Insufficient' },
        ];
  for (const r of table) {
    if (gpa >= r.min - 1e-9) return { grade: r.grade, label: r.label };
  }
  return table[table.length - 1];
}

export function getOrdinal(n: number | null): string {
  if (!n || n <= 0) return '';
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function getRemarkForGpa(
  gpa: number,
  remarks: RemarkRule[],
  feedbackMode: 1 | 2 | 3,
  isFailed: boolean
): string {
  if (feedbackMode === 3) return '';
  if (isFailed) {
    const ngRule = remarks.find((r) => String(r.grade).toUpperCase() === 'NG');
    if (ngRule) return feedbackMode === 2 ? ngRule.editable || ngRule.standard : ngRule.standard;
    return feedbackMode === 2 ? 'Not Graded — needs extra effort' : 'Not Graded';
  }
  const sorted = [...remarks].sort((a, b) => b.minGpa - a.minGpa);
  for (const rule of sorted) {
    if (gpa >= Number(rule.minGpa) - 1e-9) {
      return feedbackMode === 2 ? rule.editable || rule.standard : rule.standard;
    }
  }
  const last = sorted[sorted.length - 1];
  return last ? (feedbackMode === 2 ? last.editable || last.standard : last.standard) : '';
}

export function sanitizeId(input: string, fallbackPrefix = 'id'): string {
  const clean = String(input || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 120);
  return clean || `${fallbackPrefix}_${Date.now()}`;
}

export function computeSheet(sheet: ResultSheet): ComputedSheet {
  const settings = sheet.settings;
  const mode: GradingMode = settings.gradingMode || 'cdc35';
  const passPct = Number(settings.passPercent ?? 30);
  const cdcSeparate = Boolean(settings.cdcSeparateCheck);
  const activeSubjects: Subject[] = (sheet.subjects || []).filter((s) => s.active);

  const subjectStats: ComputedSheet['stats']['subjectStats'] = {};
  for (const sub of activeSubjects) {
    subjectStats[sub.id] = { highest: null, lowest: null, avg: null, passCount: 0, failCount: 0 };
  }
  const subSums: Record<string, { sum: number; count: number }> = {};
  for (const sub of activeSubjects) subSums[sub.id] = { sum: 0, count: 0 };

  const gradeCounts: Record<string, number> = {};
  const preliminary: ComputedStudentResult[] = [];

  for (const student of sheet.students || []) {
    const subScores: Record<string, ComputedSubjectScore> = {};
    let totalObtained = 0;
    let totalFM = 0;
    let totalWtp = 0;
    let weightedGpSum = 0;
    let failedSubjects = 0;
    let absentCount = 0;
    let hasAnyMarks = false;
    let allSubjectsAbsent = activeSubjects.length > 0;

    for (const sub of activeSubjects) {
      const entry = student.marks?.[sub.id] || { th: '', pr: '' };
      const thParsed = parseMark(entry.th);
      const prParsed = sub.hasPr && sub.prFM > 0 ? parseMark(entry.pr) : { value: null, absent: false, empty: true };
      const subTotalFM = Number(sub.thFM || 0) + (sub.hasPr ? Number(sub.prFM || 0) : 0);
      totalFM += subTotalFM;

      const thPct = thParsed.value !== null && sub.thFM > 0 ? (thParsed.value / sub.thFM) * 100 : null;
      const prPct = prParsed.value !== null && sub.hasPr && sub.prFM > 0 ? (prParsed.value / sub.prFM) * 100 : null;

      const thG = thParsed.absent
        ? { grade: 'Ab', gp: 0 }
        : gradeFromPercent(thPct, mode, passPct);
      const prG = prParsed.absent
        ? { grade: 'Ab', gp: 0 }
        : gradeFromPercent(prPct, mode, passPct);

      const hasSubMark = !thParsed.empty || (!prParsed.empty && sub.hasPr && sub.prFM > 0);
      if (hasSubMark) hasAnyMarks = true;

      const subAbsent = thParsed.absent && (!sub.hasPr || sub.prFM === 0 || prParsed.absent || prParsed.empty);
      if (subAbsent) {
        absentCount++;
      } else {
        allSubjectsAbsent = false;
      }

      let totalVal: number | null = null;
      if (thParsed.value !== null || prParsed.value !== null) {
        totalVal = (thParsed.value ?? 0) + (sub.hasPr ? prParsed.value ?? 0 : 0);
      }

      const totalPct = totalVal !== null && subTotalFM > 0 ? (totalVal / subTotalFM) * 100 : null;
      let failed = false;

      if (hasSubMark) {
        if (subAbsent) {
          failed = true;
        } else if (mode === 'cdc35' && cdcSeparate) {
          const thFail = thParsed.absent || (thPct !== null && thPct < passPct);
          const prFail = sub.hasPr && sub.prFM > 0 && (prParsed.absent || (prPct !== null && prPct < passPct));
          failed = thFail || prFail || (totalPct !== null && totalPct < passPct);
        } else {
          failed = totalPct !== null && totalPct < passPct;
        }
      }

      let finalGrade = '';
      let finalGP = 0;
      if (subAbsent) {
        finalGrade = 'Ab';
        finalGP = 0;
      } else if (totalPct !== null) {
        const g = gradeFromPercent(totalPct, mode, passPct);
        finalGrade = mode === 'cdc35' && failed ? 'NG' : g.grade;
        finalGP = mode === 'cdc35' && failed ? 0 : g.gp;
      }

      if (failed) failedSubjects++;
      if (totalVal !== null) {
        totalObtained += totalVal;
        const st = subjectStats[sub.id];
        st.highest = st.highest === null ? totalVal : Math.max(st.highest, totalVal);
        st.lowest = st.lowest === null ? totalVal : Math.min(st.lowest, totalVal);
        subSums[sub.id].sum += totalVal;
        subSums[sub.id].count += 1;
        if (failed) st.failCount += 1;
        else st.passCount += 1;
      }

      const wtp = Number(sub.wtp || 0);
      if (wtp > 0 && hasSubMark) {
        totalWtp += wtp;
        weightedGpSum += finalGP * wtp;
      }

      subScores[sub.id] = {
        subject: sub,
        thRaw: entry.th ?? '',
        prRaw: entry.pr ?? '',
        thVal: thParsed.value,
        prVal: prParsed.value,
        thAb: thParsed.absent,
        prAb: prParsed.absent,
        thPct,
        prPct,
        thGrade: thG.grade,
        thGP: thG.gp,
        prGrade: prG.grade,
        prGP: prG.gp,
        totalVal,
        totalFM: subTotalFM,
        totalPct,
        finalGrade,
        finalGP,
        weightedGP: finalGP * wtp,
        failed,
        absent: subAbsent,
        hasAnyMark: hasSubMark,
      };
    }

    const percent = totalFM > 0 && hasAnyMarks ? (totalObtained / totalFM) * 100 : 0;
    let gpa = 0;
    if (totalWtp > 0 && hasAnyMarks) {
      gpa = Number((weightedGpSum / totalWtp).toFixed(2));
    }

    let autoResult = '';
    if (!hasAnyMarks) {
      autoResult = '';
    } else if (allSubjectsAbsent) {
      autoResult = 'Absent';
    } else if (failedSubjects > 0) {
      autoResult = mode === 'cdc35' ? 'NG' : 'FAILED';
    } else {
      autoResult = mode === 'excel35' ? (percent >= passPct ? 'PASSED' : 'C. P.') : 'PASSED';
    }

    const override = String(student.resultOverride || '').trim();
    const finalResult = formatResultLabel(override || autoResult);
    const lowerRes = finalResult.toLowerCase();
    const isFailed =
      lowerRes === 'fail' || lowerRes === 'ng' || lowerRes === 'failed' || lowerRes === 'absent' || lowerRes === 'ab';
    const isPassed = hasAnyMarks && !isFailed && finalResult !== '';

    const overallGrade =
      !hasAnyMarks
        ? ''
        : mode === 'cdc35' && failedSubjects > 0
          ? 'NG'
          : gradeFromGpa(gpa, mode).grade;

    if (overallGrade) {
      gradeCounts[overallGrade] = (gradeCounts[overallGrade] || 0) + 1;
    }

    preliminary.push({
      student,
      subScores,
      totalObtained: Number(totalObtained.toFixed(2)),
      totalFM,
      percent: Number(percent.toFixed(2)),
      gpa,
      grade: overallGrade,
      failedSubjects,
      absentCount,
      hasAnyMarks,
      autoResult,
      result: finalResult,
      isPassed,
      isFailed,
      rank: null,
      rankLabel: '',
      remark: getRemarkForGpa(gpa, settings.remarks || [], settings.feedbackMode || 2, isFailed),
    });
  }

  for (const sub of activeSubjects) {
    const s = subSums[sub.id];
    subjectStats[sub.id].avg = s.count > 0 ? Number((s.sum / s.count).toFixed(1)) : null;
  }

  // Rank passed students by totalObtained desc, then GPA desc (competition ranking 1,2,2,4)
  const rankable = preliminary
    .filter((r) => r.isPassed)
    .sort((a, b) => b.totalObtained - a.totalObtained || b.gpa - a.gpa);

  let currentRank = 0;
  let lastScore: number | null = null;
  for (let i = 0; i < rankable.length; i++) {
    const row = rankable[i];
    if (lastScore === null || Math.abs(row.totalObtained - lastScore) > 1e-6) {
      currentRank = i + 1;
      lastScore = row.totalObtained;
    }
    row.rank = currentRank;
    row.rankLabel = getOrdinal(currentRank);
  }

  const appearedRows = preliminary.filter((r) => r.hasAnyMarks);
  const passed = preliminary.filter((r) => r.isPassed).length;
  const absent = preliminary.filter((r) => r.result.toLowerCase() === 'absent').length;
  const failed = preliminary.filter((r) => r.isFailed && r.result.toLowerCase() !== 'absent').length;
  const avgGpa =
    appearedRows.length > 0
      ? Number((appearedRows.reduce((acc, r) => acc + r.gpa, 0) / appearedRows.length).toFixed(2))
      : 0;
  const avgPercent =
    appearedRows.length > 0
      ? Number((appearedRows.reduce((acc, r) => acc + r.percent, 0) / appearedRows.length).toFixed(2))
      : 0;
  const highestGpa = appearedRows.length > 0 ? Math.max(...appearedRows.map((r) => r.gpa)) : 0;
  const highestPercent = appearedRows.length > 0 ? Math.max(...appearedRows.map((r) => r.percent)) : 0;

  return {
    activeSubjects,
    rows: preliminary,
    stats: {
      totalStudents: preliminary.length,
      appeared: appearedRows.length,
      passed,
      failed,
      absent,
      passRate: appearedRows.length > 0 ? Number(((passed / appearedRows.length) * 100).toFixed(1)) : 0,
      avgGpa,
      avgPercent,
      highestGpa,
      highestPercent,
      gradeCounts,
      subjectStats,
    },
  };
}

// ==================== UTF-8 URL-SAFE BASE64 FOR #r= LINKS ====================
export function b64uEncode(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64uDecode(b64u: string): string {
  let b64 = b64u.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function buildDirectResultHash(
  sheet: ResultSheet,
  computed: ComputedStudentResult
): string {
  const sc = sheet.settings;
  const st = computed.student;
  const mk: Record<string, [number | string, number | string]> = {};
  for (const sub of sheet.subjects) {
    if (!sub.active) continue;
    const entry = st.marks?.[sub.id] || { th: '', pr: '' };
    mk[sub.id] = [entry.th ?? '', entry.pr ?? ''];
  }
  const payload: DirectLinkPayload = {
    v: 1,
    sc: {
      n: sc.schoolName,
      m: sc.motto,
      a: sc.address,
      p: sc.phone,
      e: sc.email,
      y: sc.academicYear,
      x: sc.examination,
      c: sc.gradeClass,
      d: String(sc.schoolDays),
      rd: sc.resultDate,
      gm: sc.gradingMode,
      pp: sc.passPercent,
      fm: sc.feedbackMode,
      pn: sc.producerName,
      sl: sc.showLogo,
      si: sc.showStudentImage,
      sg: sc.signatures.map((s) => [s.name, s.designation]),
      rm: sc.remarks.map((r) => [r.minGpa, r.grade, r.standard, r.editable]),
    },
    sb: sheet.subjects
      .filter((s) => s.active)
      .map((s) => [s.id, s.name, s.shortName, s.wtp, s.thFM, s.prFM, s.hasPr ? 1 : 0]),
    st: {
      sn: st.sn,
      nm: st.name,
      sy: st.symbolNo,
      sec: st.section || '',
      cd: st.schoolCode,
      sx: st.sex,
      db: st.dob,
      fn: st.fatherName,
      mn: st.motherName,
      ad: st.address,
      at: st.attendance,
      ro: st.resultOverride,
      rk: computed.rankLabel,
      gp: computed.gpa,
      gr: computed.grade,
      pc: computed.percent,
      to: computed.totalObtained,
      tf: computed.totalFM,
      rs: computed.result,
      mk,
    },
  };
  return `#r=${b64uEncode(JSON.stringify(payload))}`;
}

export function inflateDirectResultHash(hash: string): { sheet: ResultSheet; computed: ComputedStudentResult } | null {
  try {
    if (!hash.startsWith('#r=')) return null;
    const raw = hash.slice(3).trim();
    if (!raw) return null;
    const payload = JSON.parse(b64uDecode(raw)) as DirectLinkPayload;
    if (!payload || payload.v !== 1 || !payload.sc || !payload.st) return null;
    const settings: SheetSettings = {
      schoolName: payload.sc.n,
      motto: payload.sc.m,
      address: payload.sc.a,
      phone: payload.sc.p || '',
      email: payload.sc.e || '',
      academicYear: payload.sc.y,
      examination: payload.sc.x,
      gradeClass: payload.sc.c,
      schoolDays: Number(payload.sc.d) || 220,
      resultDate: payload.sc.rd,
      gradingMode: payload.sc.gm || 'cdc35',
      passPercent: Number(payload.sc.pp) || 35,
      feedbackMode: payload.sc.fm || 2,
      producerName: payload.sc.pn || '',
      producerPosition: 'hide',
      cdcSeparateCheck: false,
      showLogo: payload.sc.sl !== false,
      showStudentImage: false,
      portalUrl: '',
      lookupMode: 'easy',
      subjectCount: payload.sb.length,
      signatures: (payload.sc.sg || []).map(([name, designation]) => ({ name, designation })),
      remarks: (payload.sc.rm || []).map(([minGpa, grade, standard, editable]) => ({
        minGpa,
        grade,
        standard,
        editable,
      })),
    };
    const subjects: Subject[] = (payload.sb || []).map(([id, name, shortName, wtp, thFM, prFM, hasPr]) => ({
      id,
      name,
      shortName,
      wtp,
      thFM,
      prFM,
      hasPr: Boolean(hasPr),
      active: true,
    }));
    const marks: StudentRecord['marks'] = {};
    for (const [subId, pair] of Object.entries(payload.st.mk || {})) {
      marks[subId] = { th: pair[0], pr: pair[1] };
    }
    const student: StudentRecord = {
      id: `direct_${payload.st.sn}`,
      sn: payload.st.sn,
      name: payload.st.nm,
      symbolNo: payload.st.sy || '',
      section: payload.st.sec || '',
      schoolCode: payload.st.cd || '',
      schoolName: settings.schoolName,
      sex: (payload.st.sx || '') as '' | '1' | '2' | '3',
      dob: payload.st.db || '',
      fatherName: payload.st.fn || '',
      motherName: payload.st.mn || '',
      localSubject: '',
      address: payload.st.ad || '',
      attendance: payload.st.at ?? '',
      resultOverride: payload.st.ro || '',
      marks,
    };
    const sheet: ResultSheet = {
      id: 'direct_view',
      label: `Class ${settings.gradeClass} — ${settings.examination} ${settings.academicYear}`,
      savedAt: new Date().toISOString().slice(0, 10),
      isPublished: true,
      settings,
      subjects,
      students: [student],
    };
    const comp = computeSheet(sheet);
    const row = comp.rows[0];
    if (payload.st.rk) row.rankLabel = payload.st.rk;
    return { sheet, computed: row };
  } catch {
    return null;
  }
}

export function getEffectivePortalUrl(sheetPortalUrl?: string, globalPortalUrl?: string): string {
  const candidate = (globalPortalUrl || '').trim();
  if (candidate && candidate.startsWith('http')) return candidate.replace(/\/+$/, '');
  const sheetUrl = (sheetPortalUrl || '').trim();
  if (sheetUrl && sheetUrl.startsWith('http') && !sheetUrl.includes('ais-dev-k6xlvnozvsvl22mnmbznir')) {
    return sheetUrl.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined') return window.location.origin + window.location.pathname;
  return '';
}

/**
 * Returns true if the URL is a private local/dev preview host that returns 403
 * to external visitors (Facebook, WhatsApp, Messenger, or students' phones).
 */
export function isPrivatePreviewUrl(url?: string): boolean {
  const val = (url || '').trim().toLowerCase();
  if (!val) return true;
  return (
    val.includes('ais-dev-') ||
    val.includes('localhost') ||
    val.includes('127.0.0.1') ||
    val.includes('0.0.0.0')
  );
}

/**
 * Returns true if the URL points to an AI Studio preview/shared host (which can
 * return 403 unless the app has been published / made publicly accessible).
 */
export function isAiStudioHostUrl(url?: string): boolean {
  const val = (url || '').trim().toLowerCase();
  return val.includes('ais-dev-') || val.includes('ais-pre-');
}

/**
 * Builds the URL of the completely separate, read-only `result.html` portal
 * so shared Facebook/WhatsApp/Messenger/student links NEVER open the main
 * school management system and never leak the private `ais-dev-` dev URL.
 */
export function getResultPortalUrl(sheetPortalUrl?: string, globalPortalUrl?: string): string {
  const cleanCustom = (raw?: string): string => {
    const val = (raw || '').trim();
    if (!val || !val.startsWith('http')) return '';
    if (isPrivatePreviewUrl(val)) return '';
    const withoutHashOrQuery = val.split('#')[0].split('?')[0].replace(/\/+$/, '');
    if (/\/result\.html$/i.test(withoutHashOrQuery)) return withoutHashOrQuery;
    if (/\.html$/i.test(withoutHashOrQuery)) {
      // Replace index.html (or any management html file) with result.html in the same folder
      return withoutHashOrQuery.replace(/\/[^/]+\.html$/i, '/result.html');
    }
    return `${withoutHashOrQuery}/result.html`;
  };

  const fromGlobal = cleanCustom(globalPortalUrl);
  if (fromGlobal) return fromGlobal;
  const fromSheet = cleanCustom(sheetPortalUrl);
  if (fromSheet) return fromSheet;

  if (typeof window !== 'undefined') {
    // Never share the private ais-dev- dev server URL (causes Google 403 for others)
    const origin = window.location.origin.replace(/^https:\/\/ais-dev-/i, 'https://ais-pre-');
    const dir = window.location.pathname
      .replace(/\/index\.html$/i, '/')
      .replace(/\/result\.html$/i, '/')
      .replace(/\/+$/, '');
    return `${origin}${dir}/result.html`;
  }
  return '';
}
