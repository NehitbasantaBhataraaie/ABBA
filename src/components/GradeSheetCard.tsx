import React from 'react';
import {
  ComputedStudentResult,
  GradeSheetFormat,
  ResultSheet,
  Subject,
} from '../types';
import { formatGP, formatResultLabel, getActiveScale } from '../lib/grading';

interface GradeSheetCardProps {
  sheet: ResultSheet;
  computed: ComputedStudentResult;
  activeSubjects: Subject[];
  format: GradeSheetFormat;
  logoSrc: string;
  studentPhotoSrc?: string;
  signatureImages?: Record<string, string>;
  directEdit?: boolean;
  pageBreak?: boolean;
}

function sexLabel(val: string): string {
  if (val === '1') return 'Male';
  if (val === '2') return 'Female';
  if (val === '3') return 'Other';
  return '-';
}

export const GradeSheetCard: React.FC<GradeSheetCardProps> = ({
  sheet,
  computed,
  activeSubjects,
  format,
  logoSrc,
  studentPhotoSrc,
  signatureImages,
  directEdit = false,
  pageBreak = false,
}) => {
  const { settings } = sheet;
  const st = computed.student;
  const scale = getActiveScale(settings.gradingMode, settings.passPercent);
  const compact = format === 'C';
  const gradeOnly = format === 'B';

  const editAttr = directEdit ? { contentEditable: true, suppressContentEditableWarning: true } : {};

  return (
    <div
      className={`grade-sheet-frame rounded-sm mx-auto text-[#0F172A] ${
        compact ? 'p-4 max-w-[780px] text-[11px]' : 'p-6 sm:p-8 max-w-[820px] text-xs'
      } ${pageBreak ? 'print-page-break mb-6 print:mb-0' : ''}`}
      style={{ fontFamily: '"Merriweather", "Noto Sans Devanagari", Georgia, serif' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b-2 border-[#0B2545] pb-3 mb-3">
        <div className="w-16 sm:w-20 shrink-0 flex justify-start">
          {settings.showLogo && logoSrc && (
            <img
              src={logoSrc}
              alt="School Logo"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
              className={`${compact ? 'w-14 h-14' : 'w-16 h-16 sm:w-20 sm:h-20'} object-cover rounded-md border border-[#CBD5E1]`}
            />
          )}
        </div>

        <div className="text-center flex-1 min-w-0">
          <h2
            {...editAttr}
            className={`${compact ? 'text-lg' : 'text-xl sm:text-2xl'} font-bold text-[#0B2545] leading-tight uppercase tracking-wide`}
          >
            {settings.schoolName}
          </h2>
          {settings.motto && (
            <p {...editAttr} className="text-[10px] sm:text-[11px] italic text-[#475569] mt-0.5">
              “{settings.motto}”
            </p>
          )}
          <p {...editAttr} className="text-[10px] sm:text-[11px] text-[#334155] mt-0.5 font-sans">
            {settings.address}
            {settings.phone ? ` • Tel: ${settings.phone}` : ''}
            {settings.email ? ` • ${settings.email}` : ''}
          </p>
          <div className="inline-block mt-2 px-4 py-0.5 bg-[#0B2545] text-white text-[11px] sm:text-xs font-bold tracking-wider uppercase font-sans rounded-sm">
            {settings.examination} — {settings.academicYear}
          </div>
          <div className="mt-1 text-xs sm:text-sm font-bold text-[#B88322] tracking-widest uppercase">
            {gradeOnly ? 'GRADE SHEET' : 'MARK & GRADE SHEET'}
          </div>
        </div>

        <div className="w-16 sm:w-20 shrink-0 flex justify-end">
          {settings.showStudentImage && studentPhotoSrc ? (
            <img
              src={studentPhotoSrc}
              alt={st.name}
              className={`${compact ? 'w-14 h-16' : 'w-16 h-20'} object-cover border border-[#0B2545] rounded-sm`}
            />
          ) : (
            <div className="w-14 h-14" />
          )}
        </div>
      </div>

      {/* Student Metadata Grid */}
      <div
        className={`grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-sm font-sans ${
          compact ? 'px-3 py-2 mb-2.5 text-[10.5px]' : 'px-4 py-2.5 mb-4 text-[11.5px]'
        }`}
      >
        <div className="col-span-2 sm:col-span-2">
          <span className="text-[#64748B] font-medium">Student Name: </span>
          <b {...editAttr} className="text-[#0B2545] uppercase">
            {st.name}
          </b>
        </div>
        <div>
          <span className="text-[#64748B] font-medium">Roll / S.N.: </span>
          <b {...editAttr} className="tabular-nums">
            {st.sn}
          </b>
        </div>
        <div>
          {(() => {
            const rawSec = String(st.section || '').trim();
            const hasSec = rawSec !== '' && rawSec.toLowerCase() !== 'none' && rawSec !== '-';
            return (
              <>
                <span className="text-[#64748B] font-medium">
                  {hasSec ? 'Class / Section: ' : 'Class: '}
                </span>
                <b {...editAttr}>
                  {settings.gradeClass}
                  {hasSec ? ` - ${rawSec}` : ''}
                </b>
              </>
            );
          })()}
        </div>
        <div>
          <span className="text-[#64748B] font-medium">Symbol No.: </span>
          <b {...editAttr} className="tabular-nums">
            {st.symbolNo || '-'}
          </b>
        </div>
        <div>
          <span className="text-[#64748B] font-medium">School Code: </span>
          <b {...editAttr} className="tabular-nums">
            {st.schoolCode || '-'}
          </b>
        </div>
        <div>
          <span className="text-[#64748B] font-medium">DOB: </span>
          <b {...editAttr}>{st.dob || '-'}</b>
        </div>
        <div>
          <span className="text-[#64748B] font-medium">Sex: </span>
          <b {...editAttr}>{sexLabel(st.sex)}</b>
        </div>
        <div>
          <span className="text-[#64748B] font-medium">School Days: </span>
          <b {...editAttr} className="tabular-nums">
            {settings.schoolDays || '-'}
          </b>
        </div>
        <div>
          <span className="text-[#64748B] font-medium">Present Days: </span>
          <b {...editAttr} className="tabular-nums">
            {st.attendance !== '' && st.attendance !== undefined && st.attendance !== null
              ? st.attendance
              : settings.presentDays !== '' && settings.presentDays !== undefined && settings.presentDays !== null
                ? settings.presentDays
                : '-'}
          </b>
        </div>
        {(st.fatherName || st.motherName) && (
          <>
            <div>
              <span className="text-[#64748B] font-medium">Father: </span>
              <b {...editAttr}>{st.fatherName || '-'}</b>
            </div>
            <div>
              <span className="text-[#64748B] font-medium">Mother: </span>
              <b {...editAttr}>{st.motherName || '-'}</b>
            </div>
          </>
        )}
      </div>

      {/* Marks & Grades Table */}
      <table className={`w-full border-collapse font-sans ${compact ? 'text-[10.5px]' : 'text-[11.5px]'}`}>
        <thead>
          <tr className="bg-[#EAF0F7] text-[#0B2545]">
            <th className="border border-[#64748B] px-1.5 py-1.5 w-8">S.N.</th>
            <th className="border border-[#64748B] px-2 py-1.5 text-left">Subjects</th>
            <th className="border border-[#64748B] px-1.5 py-1.5 w-14">Credit / WTP</th>
            {!gradeOnly && (
              <>
                <th className="border border-[#64748B] px-1.5 py-1.5 w-12">F.M.</th>
                <th className="border border-[#64748B] px-1.5 py-1.5 w-12">Th</th>
                <th className="border border-[#64748B] px-1.5 py-1.5 w-12">Pr</th>
                <th className="border border-[#64748B] px-1.5 py-1.5 w-14">Total</th>
              </>
            )}
            {gradeOnly && (
              <>
                <th className="border border-[#64748B] px-1.5 py-1.5 w-14">Th Grade</th>
                <th className="border border-[#64748B] px-1.5 py-1.5 w-14">Pr Grade</th>
              </>
            )}
            <th className="border border-[#64748B] px-1.5 py-1.5 w-14">Final Grade</th>
            <th className="border border-[#64748B] px-1.5 py-1.5 w-12">GP</th>
          </tr>
        </thead>
        <tbody>
          {activeSubjects.map((sub, i) => {
            const sc = computed.subScores[sub.id];
            return (
              <tr key={sub.id} className={sc?.failed ? 'bg-red-50/60' : i % 2 === 1 ? 'bg-slate-50/40' : ''}>
                <td className="border border-[#94A3B8] px-1.5 py-1 text-center tabular-nums">{i + 1}</td>
                <td {...editAttr} className="border border-[#94A3B8] px-2 py-1 font-medium text-left">
                  {sub.name}
                </td>
                <td className="border border-[#94A3B8] px-1.5 py-1 text-center tabular-nums">{sub.wtp}</td>
                {!gradeOnly && (
                  <>
                    <td className="border border-[#94A3B8] px-1.5 py-1 text-center tabular-nums">{sc.totalFM}</td>
                    <td {...editAttr} className="border border-[#94A3B8] px-1.5 py-1 text-center tabular-nums">
                      {sc.thRaw !== '' ? sc.thRaw : '-'}
                    </td>
                    <td {...editAttr} className="border border-[#94A3B8] px-1.5 py-1 text-center tabular-nums">
                      {sub.hasPr && sub.prFM > 0 ? (sc.prRaw !== '' ? sc.prRaw : '-') : '-'}
                    </td>
                    <td className="border border-[#94A3B8] px-1.5 py-1 text-center font-semibold tabular-nums">
                      {sc.totalVal !== null ? sc.totalVal : '-'}
                    </td>
                  </>
                )}
                {gradeOnly && (
                  <>
                    <td className="border border-[#94A3B8] px-1.5 py-1 text-center">{sc.thGrade || '-'}</td>
                    <td className="border border-[#94A3B8] px-1.5 py-1 text-center">
                      {sub.hasPr && sub.prFM > 0 ? sc.prGrade || '-' : '-'}
                    </td>
                  </>
                )}
                <td
                  className={`border border-[#94A3B8] px-1.5 py-1 text-center font-bold ${
                    sc.failed ? 'text-[#B91C1C]' : 'text-[#0B2545]'
                  }`}
                >
                  {sc.finalGrade || '-'}
                </td>
                <td className="border border-[#94A3B8] px-1.5 py-1 text-center tabular-nums">
                  {sc.hasAnyMark ? formatGP(sc.finalGP, sc.finalGrade, 1) : '-'}
                </td>
              </tr>
            );
          })}
        </tbody>
        {!gradeOnly && (
          <tfoot>
            <tr className="bg-[#F1F5F9] font-bold text-[#0B2545]">
              <td colSpan={3} className="border border-[#64748B] px-2 py-1.5 text-right">
                GRAND TOTAL
              </td>
              <td className="border border-[#64748B] px-1.5 py-1.5 text-center tabular-nums">
                {computed.totalFM}
              </td>
              <td colSpan={2} className="border border-[#64748B] px-1.5 py-1.5 text-center">
                {computed.percent.toFixed(2)}%
              </td>
              <td className="border border-[#64748B] px-1.5 py-1.5 text-center tabular-nums">
                {computed.totalObtained}
              </td>
              <td className="border border-[#64748B] px-1.5 py-1.5 text-center">{computed.grade}</td>
              <td className="border border-[#64748B] px-1.5 py-1.5 text-center tabular-nums">
                {formatGP(computed.gpa, computed.grade, 2)}
              </td>
            </tr>
          </tfoot>
        )}
      </table>

      {/* Summary Strip */}
      <div
        className={`grid grid-cols-2 sm:grid-cols-5 gap-2 border border-[#0B2545] bg-[#F8FAFC] font-sans ${
          compact ? 'p-2 mt-2.5 text-[10.5px]' : 'p-3 mt-3.5 text-xs'
        }`}
      >
        <div>
          <div className="text-[10px] text-[#64748B] uppercase">GPA</div>
          <div className="font-bold text-[#0B2545] text-sm tabular-nums">
            {formatGP(computed.gpa, computed.grade, 2)}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-[#64748B] uppercase">Final Grade</div>
          <div className="font-bold text-[#0B2545] text-sm">{computed.grade || '-'}</div>
        </div>
        {!gradeOnly && (
          <div>
            <div className="text-[10px] text-[#64748B] uppercase">Percentage</div>
            <div className="font-bold text-[#0B2545] text-sm tabular-nums">{computed.percent.toFixed(2)}%</div>
          </div>
        )}
        <div>
          <div className="text-[10px] text-[#64748B] uppercase">Rank</div>
          <div {...editAttr} className="font-bold text-[#0B2545] text-sm">
            {computed.rankLabel || '-'}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-[#64748B] uppercase">Result</div>
          <div
            {...editAttr}
            className={`font-bold text-sm ${
              computed.isPassed ? 'text-[#047857]' : computed.isFailed ? 'text-[#B91C1C]' : 'text-slate-600'
            }`}
          >
            {formatResultLabel(computed.result) || '-'}
          </div>
        </div>
      </div>

      {/* Remarks & Date */}
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-sans ${compact ? 'mt-2 text-[10.5px]' : 'mt-3 text-xs'}`}>
        <div>
          <span className="font-semibold text-[#334155]">Remarks: </span>
          <span {...editAttr} className="italic text-[#0B2545]">
            {computed.remark || '__________________________________'}
          </span>
        </div>
        <div className="whitespace-nowrap">
          <span className="font-semibold text-[#334155]">Date of Issue: </span>
          <b {...editAttr}>{settings.resultDate || '-'}</b>
        </div>
      </div>

      {/* Signatures */}
      <div className={`grid grid-cols-3 gap-4 text-center font-sans ${compact ? 'mt-4 text-[10.5px]' : 'mt-6 text-xs'}`}>
        {[0, 1, 2].map((i) => {
          const fallbackTitles = ['Class Teacher', 'Exam Head', 'Principal'];
          const sig = {
            name: settings.signatures?.[i]?.name || '',
            designation: settings.signatures?.[i]?.designation || fallbackTitles[i],
          };
          const sigImg = signatureImages?.[String(i)];
          return (
            <div key={i} className="flex flex-col justify-end">
              <div
                className={`flex items-end justify-center px-2 ${
                  compact ? 'h-9 mb-0.5' : 'h-12 sm:h-14 mb-1'
                }`}
              >
                {sigImg && (
                  <img
                    src={sigImg}
                    alt={`${sig.designation} signature`}
                    className={`max-w-full object-contain mix-blend-multiply print:mix-blend-normal ${
                      compact ? 'max-h-8' : 'max-h-11 sm:max-h-12'
                    }`}
                  />
                )}
              </div>
              <div className="border-t border-[#475569] pt-1.5 mx-1 sm:mx-3">
                <div {...editAttr} className="font-bold text-[#0B2545]">
                  {sig.name || '________________'}
                </div>
                <div {...editAttr} className="text-[#64748B] text-[10px]">
                  {sig.designation}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mini Grading Scale Reference */}
      {!compact && (
        <div className="mt-5 pt-2.5 border-t border-[#CBD5E1] font-sans">
          <div className="text-[9.5px] font-bold text-[#64748B] uppercase mb-1">
            Grading Scale ({settings.gradingMode === 'cdc35' ? 'SEE / CDC Grading System (with NG)' : 'Legacy Excel Grading Scale'})
          </div>
          <div className={`grid gap-1 text-[9px] text-center ${scale.length === 8 ? 'grid-cols-4 sm:grid-cols-8' : 'grid-cols-3 sm:grid-cols-9'}`}>
            {scale.map((row) => (
              <div
                key={row.grade}
                className={`border rounded px-1 py-0.5 ${
                  row.grade === 'NG' ? 'border-red-200 bg-red-50/70' : 'border-[#E2E8F0] bg-slate-50'
                }`}
              >
                <div className={`font-bold ${row.grade === 'NG' ? 'text-[#B91C1C]' : 'text-[#0B2545]'}`}>
                  {row.grade} ({row.grade === 'NG' ? '-' : row.gp.toFixed(1)})
                </div>
                <div className="text-[#64748B] tabular-nums">{row.range}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
