import React, { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { ComputedSheet, Language, LedgerView, ResultSheet } from '../types';
import { t } from '../lib/i18n';
import { formatGP } from '../lib/grading';

interface IndividualLedgerTabProps {
  lang: Language;
  sheet: ResultSheet;
  computed: ComputedSheet;
  onExportCsv: (view: LedgerView) => void;
}

const VIEWS: LedgerView[] = ['th', 'thGrade', 'pr', 'prGrade', 'total', 'grade', 'gp'];

export const IndividualLedgerTab: React.FC<IndividualLedgerTabProps> = ({
  lang,
  sheet,
  computed,
  onExportCsv,
}) => {
  const [view, setView] = useState<LedgerView>('total');

  const getCell = (row: ComputedSheet['rows'][number], subId: string) => {
    const sc = row.subScores[subId];
    if (!sc) return { text: '-', cls: '' };
    if (view === 'th') return { text: sc.thRaw !== '' ? String(sc.thRaw) : '-', cls: sc.thAb ? 'text-[#B45309] font-semibold' : '' };
    if (view === 'thGrade') return { text: sc.thGrade || '-', cls: sc.thGrade === 'NG' || sc.thGrade === 'E' ? 'text-[#B91C1C] font-bold' : '' };
    if (view === 'pr')
      return {
        text: sc.subject.hasPr && sc.subject.prFM > 0 ? (sc.prRaw !== '' ? String(sc.prRaw) : '-') : '—',
        cls: sc.prAb ? 'text-[#B45309] font-semibold' : '',
      };
    if (view === 'prGrade')
      return {
        text: sc.subject.hasPr && sc.subject.prFM > 0 ? sc.prGrade || '-' : '—',
        cls: '',
      };
    if (view === 'total') {
      const highest = computed.stats.subjectStats[subId]?.highest;
      const isTop = highest !== null && sc.totalVal !== null && sc.totalVal === highest;
      return {
        text: sc.totalVal !== null ? String(sc.totalVal) : '-',
        cls: sc.failed
          ? 'text-[#B91C1C] bg-red-50/70 font-semibold'
          : isTop
            ? 'text-[#047857] bg-emerald-50/70 font-bold'
            : '',
      };
    }
    if (view === 'grade')
      return {
        text: sc.finalGrade || '-',
        cls: sc.failed ? 'text-[#B91C1C] bg-red-50/70 font-bold' : 'text-[#0B2545] font-semibold',
      };
    return {
      text: sc.hasAnyMark ? formatGP(sc.finalGP, sc.finalGrade, 1) : '-',
      cls: sc.failed ? 'text-[#B91C1C]' : '',
    };
  };

  return (
    <div className="space-y-3">
      <div className="no-print bg-white border border-[#CBD5E1] rounded-xl p-3 flex items-center justify-between gap-2 flex-wrap shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
        <div className="flex flex-wrap gap-1.5">
          {VIEWS.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                view === v
                  ? 'bg-[#0B2545] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t(lang, `view_${v}` as const)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onExportCsv(view)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white text-slate-700 border border-[#CBD5E1] text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#133B6B] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {t(lang, 'print')}
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#CBD5E1] rounded-xl overflow-x-auto p-3 sm:p-4 shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
        <div className="text-center mb-3">
          <h2 className="text-base font-bold text-[#0B2545]">{sheet.settings.schoolName}</h2>
          <p className="text-xs text-[#64748B]">
            {sheet.label} — {t(lang, `view_${view}` as const)}
          </p>
        </div>

        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-[#EAF0F7] text-[#0B2545]">
              <th className="border border-[#CBD5E1] px-2 py-2 w-10">{t(lang, 'rollNo')}</th>
              <th className="border border-[#CBD5E1] px-2 py-2 text-left min-w-[160px]">{t(lang, 'studentName')}</th>
              {computed.activeSubjects.map((sub) => (
                <th key={sub.id} className="border border-[#CBD5E1] px-2 py-2 text-center">
                  {sub.shortName}
                </th>
              ))}
              <th className="border border-[#CBD5E1] px-2 py-2 bg-[#DCE6F2]">{t(lang, 'total')}</th>
              <th className="border border-[#CBD5E1] px-2 py-2 bg-[#DCE6F2]">%</th>
              <th className="border border-[#CBD5E1] px-2 py-2 bg-[#DCE6F2]">{t(lang, 'gpa')}</th>
              <th className="border border-[#CBD5E1] px-2 py-2 bg-[#DCE6F2]">{t(lang, 'result')}</th>
            </tr>
          </thead>
          <tbody>
            {computed.rows.map((row) => (
              <tr key={row.student.id} className="hover:bg-slate-50">
                <td className="border border-[#E2E8F0] px-2 py-1.5 text-center tabular-nums font-medium">
                  {row.student.sn}
                </td>
                <td className="border border-[#E2E8F0] px-2 py-1.5 font-medium text-[#0B2545]">
                  {row.student.name}
                </td>
                {computed.activeSubjects.map((sub) => {
                  const cell = getCell(row, sub.id);
                  return (
                    <td
                      key={sub.id}
                      className={`border border-[#E2E8F0] px-2 py-1.5 text-center tabular-nums ${cell.cls}`}
                    >
                      {cell.text}
                    </td>
                  );
                })}
                <td className="border border-[#CBD5E1] px-2 py-1.5 text-center font-bold tabular-nums bg-slate-50">
                  {row.hasAnyMarks ? row.totalObtained : '-'}
                </td>
                <td className="border border-[#CBD5E1] px-2 py-1.5 text-center tabular-nums bg-slate-50">
                  {row.hasAnyMarks ? `${row.percent.toFixed(1)}%` : '-'}
                </td>
                <td className="border border-[#CBD5E1] px-2 py-1.5 text-center font-bold tabular-nums bg-slate-50">
                  {row.hasAnyMarks ? row.gpa.toFixed(2) : '-'}
                </td>
                <td
                  className={`border border-[#CBD5E1] px-2 py-1.5 text-center font-bold ${
                    row.isPassed ? 'text-[#047857]' : row.isFailed ? 'text-[#B91C1C]' : ''
                  }`}
                >
                  {row.result || '-'}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-[#F8FAFC] font-semibold text-[#0B2545]">
              <td colSpan={2} className="border border-[#CBD5E1] px-2 py-1.5 text-right">
                Highest / Avg (Total):
              </td>
              {computed.activeSubjects.map((sub) => {
                const st = computed.stats.subjectStats[sub.id];
                return (
                  <td key={sub.id} className="border border-[#CBD5E1] px-2 py-1.5 text-center tabular-nums text-[11px]">
                    {st?.highest !== null ? st.highest : '-'} / {st?.avg !== null ? st.avg : '-'}
                  </td>
                );
              })}
              <td colSpan={4} className="border border-[#CBD5E1] px-2 py-1.5 text-center text-[11px] tabular-nums">
                Avg GPA: {computed.stats.avgGpa.toFixed(2)} • Pass: {computed.stats.passRate}%
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};
