import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import {
  ComputedSheet,
  FullBackupPayload,
  LedgerView,
  LocalAssets,
  ResultSheet,
  SchoolMeta,
  StudentRecord,
} from '../types';
import { computeSheet, sanitizeId } from './grading';
import { normalizeSheet, normalizeStudent } from './indexedDb';
import firebaseConfig from '../../firebase-applet-config.json';
import firestoreRulesRaw from '../../firestore.rules?raw';
import blueprintRaw from '../../firebase-blueprint.json?raw';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1500);
}

async function urlToDataUrl(url?: string): Promise<string> {
  if (!url) return '';
  if (url.startsWith('data:')) return url;
  try {
    const res = await fetch(url);
    if (!res.ok) return '';
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    });
  } catch {
    return '';
  }
}

export function exportJsonBackup(
  school: SchoolMeta,
  sheets: ResultSheet[],
  assets?: LocalAssets
): void {
  const payload: FullBackupPayload = {
    appName: 'Aadrash Result Management System',
    version: 3,
    exportedAt: new Date().toISOString(),
    school,
    sheets,
    assets: assets
      ? {
          schoolLogo: assets.schoolLogo,
          producerPhoto: assets.producerPhoto,
          studentPhotos: assets.studentPhotos,
        }
      : undefined,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const dateStr = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `Aadrash_Result_Backup_${dateStr}.json`);
}

export function parseJsonBackup(text: string): {
  school?: Partial<SchoolMeta>;
  sheets: ResultSheet[];
  assets?: Partial<LocalAssets>;
} {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON backup file');
  let sheets: ResultSheet[] = [];
  if (Array.isArray(parsed.sheets) && parsed.sheets.length > 0) {
    sheets = parsed.sheets.map((s: Partial<ResultSheet>) => normalizeSheet(s));
  } else if (parsed.sheets && typeof parsed.sheets === 'object') {
    sheets = Object.values(parsed.sheets).map((s) => normalizeSheet(s as Partial<ResultSheet>));
  } else if (parsed.settings && Array.isArray(parsed.students)) {
    sheets = [normalizeSheet(parsed as Partial<ResultSheet>)];
  } else {
    throw new Error('No result sheets found in JSON backup');
  }
  const assets: Partial<LocalAssets> = {};
  if (parsed.assets?.schoolLogo) assets.schoolLogo = String(parsed.assets.schoolLogo);
  else if (parsed.schoolLogo) assets.schoolLogo = String(parsed.schoolLogo);
  if (parsed.assets?.producerPhoto) assets.producerPhoto = String(parsed.assets.producerPhoto);
  else if (parsed.producerPhoto) assets.producerPhoto = String(parsed.producerPhoto);
  if (parsed.assets?.studentPhotos && typeof parsed.assets.studentPhotos === 'object') {
    assets.studentPhotos = parsed.assets.studentPhotos;
  }
  return {
    school: parsed.school && typeof parsed.school === 'object' ? parsed.school : undefined,
    sheets,
    assets,
  };
}

function buildWorkbookObject(school: SchoolMeta, sheets: ResultSheet[]): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const summaryRows = sheets.map((sh) => {
    const comp = computeSheet(sh);
    return {
      'Sheet ID': sh.id,
      Label: sh.label,
      Class: sh.settings.gradeClass,
      Exam: sh.settings.examination,
      Year: sh.settings.academicYear,
      Students: comp.stats.totalStudents,
      Appeared: comp.stats.appeared,
      Passed: comp.stats.passed,
      Failed: comp.stats.failed,
      Absent: comp.stats.absent,
      'Pass Rate %': comp.stats.passRate,
      'Avg GPA': comp.stats.avgGpa,
      'Highest GPA': comp.stats.highestGpa,
      Published: sh.isPublished ? 'Yes' : 'Draft',
    };
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Summary');

  const usedNames = new Set<string>(['Summary']);
  for (const sh of sheets) {
    const comp = computeSheet(sh);
    const rows = comp.rows.map((r) => {
      const st = r.student;
      const obj: Record<string, string | number> = {
        SN: st.sn,
        SymbolNo: st.symbolNo,
        Section: st.section || '',
        Name: st.name,
        Sex: st.sex,
        DOB: st.dob,
        FatherName: st.fatherName,
        MotherName: st.motherName,
        Address: st.address,
        SchoolCode: st.schoolCode,
        Attendance: st.attendance,
      };
      for (const sub of comp.activeSubjects) {
        const sc = r.subScores[sub.id];
        obj[`${sub.shortName}_Th`] = sc.thRaw;
        if (sub.hasPr && sub.prFM > 0) obj[`${sub.shortName}_Pr`] = sc.prRaw;
        obj[`${sub.shortName}_Tot`] = sc.totalVal ?? '';
        obj[`${sub.shortName}_Gr`] = sc.finalGrade;
      }
      obj.Total = r.totalObtained;
      obj.FullMarks = r.totalFM;
      obj.Percent = r.percent;
      obj.GPA = r.gpa;
      obj.Grade = r.grade;
      obj.Rank = r.rankLabel;
      obj.Result = r.result;
      obj.Remarks = r.remark;
      return obj;
    });
    let sheetName = `Class_${sh.settings.gradeClass}_${sh.settings.academicYear}`.replace(/[:\\/?*\[\]]/g, '_').slice(0, 28);
    let idx = 2;
    while (usedNames.has(sheetName)) {
      sheetName = `${sheetName.slice(0, 25)}_${idx++}`;
    }
    usedNames.add(sheetName);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), sheetName);
  }

  // School Meta tab
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      { Key: 'School Name', Value: school.name },
      { Key: 'Motto', Value: school.motto },
      { Key: 'Address', Value: school.address },
      { Key: 'Phone', Value: school.phone },
      { Key: 'Email', Value: school.email },
      { Key: 'Portal URL', Value: school.publicPortalUrl },
      { Key: 'Exported At', Value: new Date().toISOString() },
    ]),
    'School_Info'
  );
  return wb;
}

export function exportExcelWorkbook(school: SchoolMeta, sheets: ResultSheet[], filename?: string): void {
  const wb = buildWorkbookObject(school, sheets);
  const dateStr = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, filename || `Aadrash_Results_${dateStr}.xlsx`);
}

export function exportSheetCsv(sheet: ResultSheet, computed: ComputedSheet): void {
  const headers: string[] = ['S.N.', 'Symbol No', 'Section', 'Name', 'Sex', 'DOB', 'Attendance'];
  for (const sub of computed.activeSubjects) {
    headers.push(`${sub.shortName} Th`);
    if (sub.hasPr && sub.prFM > 0) headers.push(`${sub.shortName} Pr`);
    headers.push(`${sub.shortName} Total`);
    headers.push(`${sub.shortName} Grade`);
  }
  headers.push('Total', 'Full Marks', 'Percent', 'GPA', 'Grade', 'Rank', 'Result', 'Remarks');

  const esc = (v: unknown) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const lines = [headers.map(esc).join(',')];
  for (const r of computed.rows) {
    const row: Array<string | number> = [
      r.student.sn,
      r.student.symbolNo,
      r.student.section || '',
      r.student.name,
      r.student.sex,
      r.student.dob,
      r.student.attendance,
    ];
    for (const sub of computed.activeSubjects) {
      const sc = r.subScores[sub.id];
      row.push(sc.thRaw);
      if (sub.hasPr && sub.prFM > 0) row.push(sc.prRaw);
      row.push(sc.totalVal ?? '');
      row.push(sc.finalGrade);
    }
    row.push(r.totalObtained, r.totalFM, r.percent, r.gpa, r.grade, r.rankLabel, r.result, r.remark);
    lines.push(row.map(esc).join(','));
  }
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, `${sanitizeId(sheet.label, 'ledger')}_main_ledger.csv`);
}

export function exportIndividualCsv(sheet: ResultSheet, computed: ComputedSheet, view: LedgerView): void {
  const headers = ['S.N.', 'Name', ...computed.activeSubjects.map((s) => s.shortName), 'Total', 'Percent', 'GPA', 'Grade', 'Result'];
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.map(esc).join(',')];
  for (const r of computed.rows) {
    const vals: Array<string | number> = [r.student.sn, r.student.name];
    for (const sub of computed.activeSubjects) {
      const sc = r.subScores[sub.id];
      if (view === 'th') vals.push(sc.thRaw);
      else if (view === 'thGrade') vals.push(sc.thGrade);
      else if (view === 'pr') vals.push(sub.hasPr && sub.prFM > 0 ? sc.prRaw : '-');
      else if (view === 'prGrade') vals.push(sub.hasPr && sub.prFM > 0 ? sc.prGrade : '-');
      else if (view === 'total') vals.push(sc.totalVal ?? '');
      else if (view === 'grade') vals.push(sc.finalGrade);
      else vals.push(sc.hasAnyMark ? sc.finalGP.toFixed(1) : '');
    }
    vals.push(r.totalObtained, r.percent, r.gpa, r.grade, r.result);
    lines.push(vals.map(esc).join(','));
  }
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, `${sanitizeId(sheet.label, 'ledger')}_${view}.csv`);
}

export async function parseStudentsExcelOrCsv(
  file: File,
  sheet: ResultSheet
): Promise<StudentRecord[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const wsName = wb.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wsName], { defval: '' });
  if (!rows.length) throw new Error('The uploaded file is empty.');

  const getVal = (row: Record<string, unknown>, keys: string[]) => {
    for (const key of Object.keys(row)) {
      const low = key.trim().toLowerCase();
      if (keys.some((k) => low === k.toLowerCase())) return row[key];
    }
    return '';
  };

  return rows.map((row, i) => {
    const marks: StudentRecord['marks'] = {};
    for (const sub of sheet.subjects) {
      const thKeyCandidates = [`${sub.shortName}_Th`, `${sub.name}_Th`, `${sub.shortName} Th`, sub.shortName, sub.name];
      const prKeyCandidates = [`${sub.shortName}_Pr`, `${sub.name}_Pr`, `${sub.shortName} Pr`];
      const th = getVal(row, thKeyCandidates);
      const pr = sub.hasPr && sub.prFM > 0 ? getVal(row, prKeyCandidates) : '';
      marks[sub.id] = {
        th: th === '' ? '' : (th as string | number),
        pr: pr === '' ? '' : (pr as string | number),
      };
    }
    const snVal = Number(getVal(row, ['SN', 'S.N.', 'Roll', 'RollNo', 'Roll No'])) || i + 1;
    const name = String(getVal(row, ['Name', 'Student Name', 'StudentName', 'नाम']) || `Student ${snVal}`).trim();
    return normalizeStudent(
      {
        sn: snVal,
        name,
        symbolNo: String(getVal(row, ['SymbolNo', 'Symbol No', 'Symbol', 'सिम्बल']) || ''),
        section: String(getVal(row, ['Section', 'Sec', 'सेक्सन']) || 'A'),
        schoolCode: String(getVal(row, ['SchoolCode', 'School Code', 'Code']) || ''),
        schoolName: String(getVal(row, ['SchoolName', 'School Name']) || sheet.settings.schoolName),
        sex: String(getVal(row, ['Sex', 'Gender', 'लिङ्ग']) || '') as '' | '1' | '2' | '3',
        dob: String(getVal(row, ['DOB', 'Date of Birth', 'जन्म मिति']) || ''),
        fatherName: String(getVal(row, ['FatherName', 'Father Name', 'बुवाको नाम']) || ''),
        motherName: String(getVal(row, ['MotherName', 'Mother Name', 'आमाको नाम']) || ''),
        address: String(getVal(row, ['Address', 'ठेगाना']) || ''),
        attendance: String(getVal(row, ['Attendance', 'Att', 'उपस्थिति']) || ''),
        resultOverride: String(getVal(row, ['ResultOverride', 'Override']) || ''),
        marks,
      },
      i
    );
  });
}

function escapeScriptJson(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

export async function generatePortalOnlyHtml(
  school: SchoolMeta,
  sheets: ResultSheet[],
  assets: LocalAssets
): Promise<string> {
  const logoData = assets.schoolLogo || (await urlToDataUrl(school.defaultLogoUrl));
  const publishedSheets = sheets.filter((s) => s.isPublished !== false);
  const bakedData = {
    school: {
      name: school.name,
      motto: school.motto,
      address: school.address,
      phone: school.phone,
      email: school.email,
      logo: logoData,
    },
    sheets: publishedSheets.map((sh) => {
      const comp = computeSheet(sh);
      return {
        id: sh.id,
        label: sh.label,
        settings: sh.settings,
        subjects: comp.activeSubjects,
        rows: comp.rows.map((r) => ({
          sn: r.student.sn,
          name: r.student.name,
          symbolNo: r.student.symbolNo,
          section: r.student.section || '',
          schoolCode: r.student.schoolCode,
          sex: r.student.sex,
          dob: r.student.dob,
          fatherName: r.student.fatherName,
          motherName: r.student.motherName,
          address: r.student.address,
          attendance: r.student.attendance,
          totalObtained: r.totalObtained,
          totalFM: r.totalFM,
          percent: r.percent,
          gpa: r.gpa,
          grade: r.grade,
          rankLabel: r.rankLabel,
          result: r.result,
          remark: r.remark,
          scores: comp.activeSubjects.map((sub) => {
            const sc = r.subScores[sub.id];
            return {
              id: sub.id,
              name: sub.name,
              wtp: sub.wtp,
              thFM: sub.thFM,
              prFM: sub.prFM,
              hasPr: sub.hasPr,
              th: sc.thRaw,
              pr: sc.prRaw,
              thGrade: sc.thGrade,
              prGrade: sc.prGrade,
              total: sc.totalVal ?? '',
              grade: sc.finalGrade,
              gp: sc.hasAnyMark ? sc.finalGP.toFixed(1) : '',
            };
          }),
        })),
      };
    }),
  };

  return `<!doctype html>
<html lang="ne">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${school.name} — Student Result Portal</title>
  <meta name="description" content="Official Student Result Portal for ${school.name}. Check your gradesheet online and print/save as PDF." />
  <style>
    :root{--navy:#0B2545;--teal:#0F766E;--gold:#B88322;--bg:#F3F6FA;--border:#CBD5E1;--pass:#047857;--fail:#B91C1C}
    *{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,"Noto Sans Devanagari",sans-serif;background:var(--bg);color:#1E293B}
    header{background:var(--navy);color:#fff;padding:18px 16px;text-align:center}
    header img{width:64px;height:64px;border-radius:10px;background:#fff;object-fit:cover;padding:2px;margin-bottom:6px}
    .wrap{max-width:860px;margin:20px auto;padding:0 14px}
    .card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:18px;box-shadow:0 2px 10px rgba(11,37,69,.06);margin-bottom:16px}
    label{display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px}
    input,select{width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:8px;font-size:14px;margin-bottom:10px}
    button{background:var(--navy);color:#fff;border:0;border-radius:8px;padding:10px 16px;font-weight:700;cursor:pointer;font-size:14px}
    button.sec{background:#fff;color:var(--navy);border:1px solid var(--navy)}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px}
    .sheet{background:#fff;border:3px double var(--navy);outline:1px solid var(--gold);outline-offset:-7px;padding:22px;margin-top:12px}
    .sheet h2,.sheet p{margin:2px 0;text-align:center}
    table{width:100%;border-collapse:collapse;font-size:12px;margin-top:10px}
    th,td{border:1px solid #94A3B8;padding:6px 5px;text-align:center}th{background:#EAF0F7;color:var(--navy)}td.left{text-align:left}
    .badge{display:inline-block;padding:3px 10px;border-radius:999px;font-weight:700;font-size:12px}
    .pass{background:#ECFDF5;color:var(--pass)}.fail{background:#FEF2F2;color:var(--fail)}
    @media print{.no-print{display:none!important}body{background:#fff}.wrap{margin:0;padding:0;max-width:none}.sheet{border:3px double #0B2545}}
  </style>
</head>
<body>
  <header class="no-print">
    ${logoData ? `<img src="${logoData}" alt="logo" />` : ''}
    <h1 style="margin:0;font-size:20px">${school.name}</h1>
    <div style="font-size:12px;opacity:.85">${school.motto} • ${school.address}</div>
  </header>
  <div class="wrap">
    <div class="card no-print">
      <h3 style="margin:0 0 10px;color:#0B2545">विद्यार्थी नतिजा खोज्नुहोस् / Find Your Result</h3>
      <div class="grid">
        <div><label>Class / कक्षा</label><select id="cls"></select></div>
        <div><label>Student Name / नाम</label><input id="nm" placeholder="e.g. Anil Jaishi" /></div>
        <div><label>Roll / Symbol No.</label><input id="rl" placeholder="e.g. 1" /></div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button onclick="lookup()">नतिजा हेर्नुहोस् / View Result</button>
        <button class="sec" onclick="window.print()">Print / Save PDF</button>
      </div>
      <div id="msg" style="margin-top:8px;font-size:13px;color:#B91C1C"></div>
    </div>
    <div id="out"></div>
  </div>
  <script>
    const DATA = ${escapeScriptJson(bakedData)};
    const clsSel = document.getElementById('cls');
    DATA.sheets.forEach(s => { const o = document.createElement('option'); o.value = s.id; o.textContent = s.label; clsSel.appendChild(o); });
    function esc(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
    function render(sh, r){
      const pass = !['fail','ng','absent'].includes(String(r.result||'').toLowerCase());
      const rows = r.scores.map((sc,i)=>\`<tr><td>\${i+1}</td><td class="left">\${esc(sc.name)}</td><td>\${esc(sc.wtp)}</td><td>\${esc(sc.th)}</td><td>\${sc.hasPr?esc(sc.pr):'-'}</td><td>\${esc(sc.total)}</td><td><b>\${esc(sc.grade)}</b></td><td>\${esc(sc.gp)}</td></tr>\`).join('');
      const sigs = (sh.settings.signatures||[]).map(s=>\`<div style="text-align:center;min-width:120px;border-top:1px solid #475569;padding-top:4px;font-size:11px"><b>\${esc(s.name)}</b><br>\${esc(s.designation)}</div>\`).join('');
      document.getElementById('out').innerHTML = \`<div class="sheet">
        <div style="display:flex;align-items:center;justify-content:center;gap:12px">
          \${DATA.school.logo?\`<img src="\${DATA.school.logo}" style="width:56px;height:56px;object-fit:cover;border-radius:8px"/>\`:''}
          <div><h2 style="color:#0B2545">\${esc(sh.settings.schoolName)}</h2><p style="font-size:12px">\${esc(sh.settings.motto)}</p><p style="font-size:11px">\${esc(sh.settings.address)}</p></div>
        </div>
        <h3 style="text-align:center;margin:10px 0 4px;color:#B88322">\${esc(sh.settings.examination)} — \${esc(sh.settings.academicYear)} • GRADE SHEET</h3>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;font-size:12px;background:#F8FAFC;border:1px solid #CBD5E1;padding:8px;margin-top:8px">
          <div><b>Name:</b> \${esc(r.name)}</div><div><b>Class:</b> \${esc(sh.settings.gradeClass)} \${esc(r.section)}</div><div><b>Roll/S.N.:</b> \${esc(r.sn)}</div>
          <div><b>Symbol:</b> \${esc(r.symbolNo||'-')}</div><div><b>DOB:</b> \${esc(r.dob||'-')}</div><div><b>Attendance:</b> \${esc(r.attendance||'-')} / \${esc(sh.settings.schoolDays)}</div>
        </div>
        <table><thead><tr><th>SN</th><th>Subject</th><th>Credit/WTP</th><th>Th</th><th>Pr</th><th>Total</th><th>Grade</th><th>GP</th></tr></thead><tbody>\${rows}</tbody></table>
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-top:12px;font-size:13px;padding:8px;background:#F8FAFC;border:1px solid #CBD5E1">
          <span><b>Total:</b> \${r.totalObtained} / \${r.totalFM}</span>
          <span><b>Percent:</b> \${r.percent}%</span>
          <span><b>GPA:</b> \${r.gpa.toFixed(2)} (\${esc(r.grade)})</span>
          <span><b>Rank:</b> \${esc(r.rankLabel||'-')}</span>
          <span class="badge \${pass?'pass':'fail'}">\${esc(r.result)}</span>
        </div>
        <div style="margin-top:8px;font-size:12px"><b>Remarks:</b> \${esc(r.remark)}</div>
        <div style="display:flex;justify-content:space-between;gap:12px;margin-top:34px;flex-wrap:wrap">\${sigs}</div>
      </div>\`;
    }
    function lookup(){
      const sh = DATA.sheets.find(x=>x.id===clsSel.value) || DATA.sheets[0];
      const nm = document.getElementById('nm').value.trim().toLowerCase();
      const rl = document.getElementById('rl').value.trim().toLowerCase();
      const msg = document.getElementById('msg');
      msg.textContent = '';
      if(!sh){msg.textContent='No published results.';return;}
      const match = sh.rows.find(r=>{
        const nameOk = !nm || r.name.toLowerCase().includes(nm);
        const rollOk = !rl || String(r.sn).toLowerCase()===rl || String(r.symbolNo||'').toLowerCase()===rl;
        return sh.settings.lookupMode==='strict' ? (nm && rl && nameOk && rollOk) : ((nm || rl) && nameOk && rollOk);
      });
      if(!match){msg.textContent='कुनै नतिजा फेला परेन / No result found.';document.getElementById('out').innerHTML='';return;}
      render(sh, match);
    }
  </script>
</body>
</html>`;
}

export async function generateFullSingleHtml(
  school: SchoolMeta,
  sheets: ResultSheet[],
  assets: LocalAssets
): Promise<string> {
  const logoData = assets.schoolLogo || (await urlToDataUrl(school.defaultLogoUrl));
  const prodData = assets.producerPhoto || (await urlToDataUrl(school.defaultProducerUrl));
  const payload = {
    version: 3,
    school,
    sheets,
    logo: logoData,
    producerPhoto: prodData,
  };
  return `<!doctype html>
<html lang="ne">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${school.name} — Aadrash Result Management System (Standalone HTML)</title>
  <style>
    :root{--navy:#0B2545;--teal:#0F766E;--gold:#B88322;--bg:#F3F6FA;--border:#CBD5E1;--pass:#047857;--fail:#B91C1C}
    *{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,"Noto Sans Devanagari",sans-serif;background:var(--bg);color:#1E293B}
    header{background:var(--navy);color:#fff;padding:12px 18px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}
    .brand{display:flex;align-items:center;gap:10px}.brand img{width:42px;height:42px;border-radius:8px;background:#fff;object-fit:cover}
    nav{background:#fff;border-bottom:1px solid var(--border);display:flex;gap:6px;padding:8px 16px;overflow-x:auto}
    nav button{border:1px solid transparent;background:transparent;padding:7px 14px;border-radius:8px;font-weight:600;color:#334155;cursor:pointer;white-space:nowrap}
    nav button.active{background:var(--navy);color:#fff}
    .wrap{max-width:1280px;margin:16px auto;padding:0 14px}
    .card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:16px;margin-bottom:14px}
    .btn{background:var(--navy);color:#fff;border:0;border-radius:7px;padding:7px 12px;font-weight:600;cursor:pointer;font-size:13px}
    .btn.teal{background:var(--teal)}.btn.sec{background:#fff;color:var(--navy);border:1px solid var(--border)}
    .btn.red{background:var(--fail)}
    input,select{padding:6px 8px;border:1px solid var(--border);border-radius:6px;font-size:13px}
    table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #CBD5E1;padding:5px;text-align:center}th{background:#EAF0F7;color:var(--navy)}
    td input{width:54px;text-align:center;padding:3px}
    .sheet{background:#fff;border:3px double var(--navy);outline:1px solid var(--gold);outline-offset:-7px;padding:24px;margin:10px auto;max-width:820px}
    .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:14px}
    .kpi{background:#fff;border:1px solid var(--border);border-radius:10px;padding:12px}
    .kpi b{font-size:22px;color:var(--navy);display:block}
    @media print{.no-print{display:none!important}body{background:#fff}.sheet{border:3px double #0B2545}}
  </style>
</head>
<body>
  <header class="no-print">
    <div class="brand">
      ${logoData ? `<img src="${logoData}" alt="logo"/>` : ''}
      <div><div style="font-weight:800;font-size:16px" id="hdrName"></div><div style="font-size:11px;opacity:.85" id="hdrSub"></div></div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <select id="sheetSel" onchange="switchSheet(this.value)"></select>
      <button class="btn teal" onclick="saveSelfHtml()">Save HTML</button>
      <button class="btn sec" onclick="exportJson()">Export JSON</button>
      <button class="btn sec" onclick="window.print()">Print</button>
    </div>
  </header>
  <nav class="no-print">
    <button class="active" data-t="ledger" onclick="setTab('ledger')">Mark Ledger</button>
    <button data-t="gradesheet" onclick="setTab('gradesheet')">Grade Sheet</button>
    <button data-t="portal" onclick="setTab('portal')">Student Portal</button>
  </nav>
  <div class="wrap" id="app"></div>
  <script>
    const INITIAL = ${escapeScriptJson(payload)};
    const LS_KEY = 'aadrash_standalone_v3';
    let STATE = (()=>{try{const r=localStorage.getItem(LS_KEY);if(r)return JSON.parse(r);}catch(e){}return INITIAL;})();
    let CUR = STATE.sheets[0]?.id || '';
    let TAB = 'ledger';
    let ST_IDX = 0;
    function save(){try{localStorage.setItem(LS_KEY,JSON.stringify(STATE));}catch(e){}}
    function esc(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
    function curSheet(){return STATE.sheets.find(s=>s.id===CUR)||STATE.sheets[0];}
    function gpFromPct(p,mode,pp){
      if(p===null)return{g:'',gp:0};
      const rows=mode==='cdc35'?[[90,'A+',4],[80,'A',3.6],[70,'B+',3.2],[60,'B',2.8],[50,'C+',2.4],[40,'C',2],[pp,'D',1.6],[0,'NG',0]]:[[90,'A+',4],[80,'A',3.6],[70,'B+',3.2],[60,'B',2.8],[50,'C+',2.4],[40,'C',2],[30,'D+',1.6],[20,'D',1.2],[0,'E',0.8]];
      for(const [m,g,gp] of rows)if(p>=m-1e-9)return{g,gp};return{g:'E',gp:0.8};
    }
    function compute(sh){
      const subs=sh.subjects.filter(s=>s.active);
      const pp=Number(sh.settings.passPercent||35);
      const mode=sh.settings.gradingMode||'excel35';
      const rows=sh.students.map(st=>{
        let tot=0,fm=0,wSum=0,wTot=0,fails=0;
        const sc={};
        subs.forEach(s=>{
          const m=(st.marks&&st.marks[s.id])||{th:'',pr:''};
          const thN=m.th===''||String(m.th).toLowerCase()==='ab'?null:Number(m.th);
          const prN=(!s.hasPr||m.pr===''||String(m.pr).toLowerCase()==='ab')?null:Number(m.pr);
          const sfm=Number(s.thFM)+Number(s.hasPr?s.prFM:0);fm+=sfm;
          const stot=(thN!==null||prN!==null)?((thN||0)+(prN||0)):null;
          const pct=stot!==null&&sfm>0?stot/sfm*100:null;
          const g=gpFromPct(pct,mode,pp);
          const fail=pct!==null&&pct<pp;if(fail)fails++;
          if(stot!==null){tot+=stot;wTot+=Number(s.wtp||0);wSum+=(mode==='cdc35'&&fail?0:g.gp)*Number(s.wtp||0);}
          sc[s.id]={th:m.th,pr:m.pr,tot,stot,g:mode==='cdc35'&&fail?'NG':g.g,gp:mode==='cdc35'&&fail?0:g.gp,fail};
        });
        const percent=fm>0?tot/fm*100:0;
        const gpa=wTot>0?Number((wSum/wTot).toFixed(2)):0;
        const res=st.resultOverride||(fails>0?(mode==='cdc35'?'NG':'Fail'):'Pass');
        return{st,sc,tot,fm,percent:Number(percent.toFixed(2)),gpa,res,rank:''};
      });
      const passRows=rows.filter(r=>r.res==='Pass').sort((a,b)=>b.tot-a.tot);
      passRows.forEach((r,i)=>{r.rank=i+1;});
      return{subs,rows};
    }
    function setTab(t){TAB=t;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.t===t));render();}
    function switchSheet(id){CUR=id;ST_IDX=0;render();}
    function updMark(si,subId,k,val){const sh=curSheet();const st=sh.students[si];st.marks[subId]=st.marks[subId]||{th:'',pr:''};st.marks[subId][k]=val===''?'':isNaN(Number(val))?val:Number(val);save();render();}
    function addStu(){const sh=curSheet();const sn=sh.students.length+1;sh.students.push({id:'stu_'+Date.now(),sn,name:'New Student '+sn,symbolNo:'',section:'A',marks:{},attendance:'',resultOverride:''});save();render();}
    function delStu(si){if(!confirm('Delete student?'))return;curSheet().students.splice(si,1);save();render();}
    function exportJson(){const b=new Blob([JSON.stringify(STATE,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='aadrash_backup.json';a.click();}
    function saveSelfHtml(){STATE.savedAt=new Date().toISOString();const html=document.documentElement.outerHTML.replace(/const INITIAL = [\\s\\S]*?;\\n/, 'const INITIAL = '+JSON.stringify(STATE)+';\\n');const b=new Blob(['<!doctype html>\\n'+html],{type:'text/html;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='Aadrash_Result_Single.html';a.click();}
    function render(){
      const sh=curSheet();if(!sh)return;
      document.getElementById('hdrName').textContent=STATE.school.name;
      document.getElementById('hdrSub').textContent=sh.label+' • Offline Single HTML';
      const sel=document.getElementById('sheetSel');
      sel.innerHTML=STATE.sheets.map(s=>\`<option value="\${esc(s.id)}" \${s.id===sh.id?'selected':''}>\${esc(s.label)}</option>\`).join('');
      const comp=compute(sh);
      const app=document.getElementById('app');
      if(TAB==='ledger'){
        const pass=comp.rows.filter(r=>r.res==='Pass').length;
        const head=comp.subs.map(s=>\`<th colspan="\${s.hasPr?2:1}">\${esc(s.shortName)}</th>\`).join('');
        const subh=comp.subs.map(s=>s.hasPr?'<th>Th</th><th>Pr</th>':'<th>Th</th>').join('');
        const body=comp.rows.map((r,i)=>{
          const cells=comp.subs.map(s=>{
            const m=r.st.marks[s.id]||{th:'',pr:''};
            return \`<td><input value="\${esc(m.th)}" onchange="updMark(\${i},'\${s.id}','th',this.value)"/></td>\${s.hasPr?\`<td><input value="\${esc(m.pr)}" onchange="updMark(\${i},'\${s.id}','pr',this.value)"/></td>\`:''}\`;
          }).join('');
          return \`<tr><td>\${r.st.sn}</td><td style="text-align:left">\${esc(r.st.name)}</td>\${cells}<td><b>\${r.tot}</b></td><td>\${r.percent}%</td><td><b>\${r.gpa.toFixed(2)}</b></td><td>\${r.rank}</td><td>\${esc(r.res)}</td><td><button class="btn red" onclick="delStu(\${i})">×</button></td></tr>\`;
        }).join('');
        app.innerHTML=\`<div class="kpis"><div class="kpi">Students<b>\${comp.rows.length}</b></div><div class="kpi">Passed<b>\${pass}</b></div><div class="kpi">Failed<b>\${comp.rows.length-pass}</b></div></div>
        <div class="card" style="overflow-x:auto"><div style="margin-bottom:8px;display:flex;justify-content:space-between"><b>\${esc(sh.label)}</b><button class="btn" onclick="addStu()">+ Add Student</button></div>
        <table><thead><tr><th rowspan="2">SN</th><th rowspan="2">Name</th>\${head}<th rowspan="2">Total</th><th rowspan="2">%</th><th rowspan="2">GPA</th><th rowspan="2">Rank</th><th rowspan="2">Result</th><th rowspan="2">Del</th></tr><tr>\${subh}</tr></thead><tbody>\${body}</tbody></table></div>\`;
      } else if(TAB==='gradesheet'){
        const r=comp.rows[ST_IDX]||comp.rows[0];if(!r){app.innerHTML='<div class="card">No students.</div>';return;}
        const sRows=comp.subs.map((s,i)=>{const c=r.sc[s.id];return \`<tr><td>\${i+1}</td><td style="text-align:left">\${esc(s.name)}</td><td>\${s.wtp}</td><td>\${esc(c.th)}</td><td>\${s.hasPr?esc(c.pr):'-'}</td><td>\${c.stot??''}</td><td><b>\${c.g}</b></td><td>\${c.gp.toFixed(1)}</td></tr>\`;}).join('');
        app.innerHTML=\`<div class="card no-print" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <button class="btn sec" onclick="ST_IDX=Math.max(0,ST_IDX-1);render()">Prev</button>
          <select onchange="ST_IDX=Number(this.value);render()">\${comp.rows.map((x,i)=>\`<option value="\${i}" \${i===ST_IDX?'selected':''}>\${x.st.sn}. \${esc(x.st.name)}</option>\`).join('')}</select>
          <button class="btn sec" onclick="ST_IDX=Math.min(\${comp.rows.length-1},ST_IDX+1);render()">Next</button>
          <button class="btn" onclick="window.print()">Print A4</button>
        </div>
        <div class="sheet">
          <h2 style="text-align:center;color:#0B2545;margin:0">\${esc(sh.settings.schoolName)}</h2>
          <p style="text-align:center;margin:2px 0;font-size:12px">\${esc(sh.settings.motto)} • \${esc(sh.settings.address)}</p>
          <h3 style="text-align:center;color:#B88322;margin:8px 0">\${esc(sh.settings.examination)} — \${esc(sh.settings.academicYear)}</h3>
          <div style="display:flex;justify-content:space-between;font-size:13px;background:#F8FAFC;border:1px solid #CBD5E1;padding:8px;margin-bottom:8px">
            <span><b>Name:</b> \${esc(r.st.name)}</span><span><b>Class:</b> \${esc(sh.settings.gradeClass)}</span><span><b>Roll:</b> \${r.st.sn}</span>
          </div>
          <table><thead><tr><th>SN</th><th>Subject</th><th>WTP</th><th>Th</th><th>Pr</th><th>Total</th><th>Grade</th><th>GP</th></tr></thead><tbody>\${sRows}</tbody></table>
          <div style="display:flex;justify-content:space-between;margin-top:12px;font-size:13px;padding:8px;background:#F8FAFC;border:1px solid #CBD5E1">
            <span><b>Total:</b> \${r.tot} / \${r.fm}</span><span><b>Percent:</b> \${r.percent}%</span><span><b>GPA:</b> \${r.gpa.toFixed(2)}</span><span><b>Rank:</b> \${r.rank||'-'}</span><span><b>Result:</b> \${r.res}</span>
          </div>
        </div>\`;
      } else {
        app.innerHTML=\`<div class="card"><h3>Student Portal Search</h3><input id="q" placeholder="Enter name or roll no..." style="max-width:300px" oninput="searchP(this.value)"/><div id="pr" style="margin-top:10px"></div></div>\`;
      }
    }
    function searchP(q){
      const comp=compute(curSheet());const ql=q.trim().toLowerCase();
      const hits=comp.rows.filter(r=>!ql||r.st.name.toLowerCase().includes(ql)||String(r.st.sn)===ql);
      document.getElementById('pr').innerHTML=hits.map(r=>\`<div style="padding:8px;border-bottom:1px solid #E2E8F0;display:flex;justify-content:space-between"><span><b>\${r.st.sn}. \${esc(r.st.name)}</b> — GPA: \${r.gpa.toFixed(2)} (\${r.res})</span><button class="btn sec" onclick="ST_IDX=\${comp.rows.indexOf(r)};setTab('gradesheet')">View</button></div>\`).join('')||'No match';
    }
    render();
  </script>
</body>
</html>`;
}

export async function downloadSingleHtmlFile(school: SchoolMeta, sheets: ResultSheet[], assets: LocalAssets): Promise<void> {
  const html = await generateFullSingleHtml(school, sheets, assets);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerDownload(blob, 'Aadrash_Result_Full_Single.html');
}

export async function downloadPortalOnlyHtmlFile(school: SchoolMeta, sheets: ResultSheet[], assets: LocalAssets): Promise<void> {
  const html = await generatePortalOnlyHtml(school, sheets, assets);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerDownload(blob, 'Student_Result_Portal_index.html');
}

export async function downloadCompleteProjectZip(
  school: SchoolMeta,
  sheets: ResultSheet[],
  assets: LocalAssets
): Promise<void> {
  const zip = new JSZip();
  const singleHtml = await generateFullSingleHtml(school, sheets, assets);
  const portalHtml = await generatePortalOnlyHtml(school, sheets, assets);
  const wb = buildWorkbookObject(school, sheets);
  const xlsxBuf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });

  const sanitizedConfig = {
    projectId: firebaseConfig.projectId,
    appId: firebaseConfig.appId,
    apiKey: firebaseConfig.apiKey,
    authDomain: firebaseConfig.authDomain,
    firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
    storageBucket: firebaseConfig.storageBucket,
    messagingSenderId: firebaseConfig.messagingSenderId,
  };

  const readme = `# Aadrash Result Management System (Upgraded v3)

## Included Files
- \`Aadrash_Result_Full_Single.html\` — Offline standalone full app (open directly in Chrome/Edge/mobile browser)
- \`Student_Result_Portal_index.html\` — Student-only public portal (upload directly to Netlify Drop or GitHub Pages)
- \`aadrash_backup_data.json\` — Complete JSON backup (school, all sheets, subjects, students)
- \`aadrash_results_workbook.xlsx\` — Complete Excel workbook with Summary & Class sheets
- \`firestore.rules\` — Hardened Firebase Firestore Security Rules (deploy to your Firebase project)
- \`firebase-blueprint.json\` — Firestore schema documentation
- \`firebase-config-template.json\` — Public Firebase web config fields (DO NOT add private keys or passwords!)

## Firebase Configuration Fields (Public Client Config Only)
Your Firebase web app connects using public client identifiers in \`firebase-applet-config.json\`:
- \`apiKey\` (public browser key restricted by domain & rules — NOT a secret admin key)
- \`authDomain\`
- \`projectId\`
- \`firestoreDatabaseId\`
- \`storageBucket\`
- \`messagingSenderId\`
- \`appId\`

## Security Note
- Always enable **Google Sign-In** in Firebase Authentication.
- Never put private service-account keys or passwords in frontend code.
- Review and harden \`firestore.rules\` before wide public deployment.
`;

  zip.file('README_SETUP.md', readme);
  zip.file('Aadrash_Result_Full_Single.html', singleHtml);
  zip.file('Student_Result_Portal_index.html', portalHtml);
  zip.file('aadrash_backup_data.json', JSON.stringify({ appName: 'Aadrash Result Management System', version: 3, exportedAt: new Date().toISOString(), school, sheets }, null, 2));
  zip.file('aadrash_results_workbook.xlsx', xlsxBuf);
  zip.file('firestore.rules', firestoreRulesRaw);
  zip.file('firebase-blueprint.json', blueprintRaw);
  zip.file('firebase-config-template.json', JSON.stringify(sanitizedConfig, null, 2));

  const blob = await zip.generateAsync({ type: 'blob' });
  const dateStr = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `Aadrash_Result_Project_Package_${dateStr}.zip`);
}
