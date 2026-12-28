import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Link2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { ComputedSheet, Language, ResultSheet, StudentRecord } from '../types';
import { t } from '../lib/i18n';
import { formatGP } from '../lib/grading';

interface LedgerTabProps {
  lang: Language;
  sheet: ResultSheet;
  computed: ComputedSheet;
  sections: string[];
  canEdit: boolean;
  onUpdateMark: (studentId: string, subjectId: string, field: 'th' | 'pr', value: string) => void;
  onUpdateStudentField: (studentId: string, patch: Partial<StudentRecord>) => void;
  onAddStudent: () => void;
  onEditStudent: (student: StudentRecord) => void;
  onDeleteStudent: (studentId: string) => void;
  onAutoResetResults: () => void;
  onOpenGradeSheet: (studentId: string) => void;
  onCopyStudentLink: (studentId: string) => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onImportExcelClick: () => void;
}

export const LedgerTab: React.FC<LedgerTabProps> = ({
  lang,
  sheet,
  computed,
  sections,
  canEdit,
  onUpdateMark,
  onUpdateStudentField,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onAutoResetResults,
  onOpenGradeSheet,
  onCopyStudentLink,
  onExportCsv,
  onExportExcel,
  onImportExcelClick,
}) => {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pass' | 'fail'>('all');
  const [filterSection, setFilterSection] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'sn' | 'name' | 'rank' | 'total'>('sn');
  const [showPersonal, setShowPersonal] = useState(false);
  const [showGrades, setShowGrades] = useState(true);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = computed.rows.filter((r) => {
      if (filterStatus === 'pass' && !r.isPassed) return false;
      if (filterStatus === 'fail' && !r.isFailed) return false;
      const stuSec = String(r.student.section || '').trim();
      if (filterSection === '__none__' && stuSec !== '') return false;
      if (filterSection !== 'all' && filterSection !== '__none__' && stuSec !== filterSection) return false;
      if (!q) return true;
      return (
        r.student.name.toLowerCase().includes(q) ||
        String(r.student.sn).toLowerCase().includes(q) ||
        String(r.student.symbolNo || '').toLowerCase().includes(q) ||
        String(r.student.section || '').toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.student.name.localeCompare(b.student.name);
      if (sortBy === 'rank') return (a.rank ?? 9999) - (b.rank ?? 9999) || b.totalObtained - a.totalObtained;
      if (sortBy === 'total') return b.totalObtained - a.totalObtained;
      return a.student.sn - b.student.sn;
    });
  }, [computed.rows, search, filterStatus, filterSection, sortBy]);

  const handleKeyNav = (e: React.KeyboardEvent<HTMLInputElement>, rowIdx: number, colIdx: number) => {
    let targetRow = rowIdx;
    let targetCol = colIdx;
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      targetRow = rowIdx + 1;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      targetRow = rowIdx - 1;
    } else if (e.key === 'ArrowRight' && e.currentTarget.selectionStart === e.currentTarget.value.length) {
      targetCol = colIdx + 1;
    } else if (e.key === 'ArrowLeft' && e.currentTarget.selectionStart === 0) {
      targetCol = colIdx - 1;
    } else {
      return;
    }
    const nextEl = document.querySelector<HTMLInputElement>(
      `input[data-ledger-r="${targetRow}"][data-ledger-c="${targetCol}"]`
    );
    if (nextEl) {
      nextEl.focus();
      nextEl.select();
    }
  };

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="no-print bg-white border border-[#CBD5E1] rounded-xl p-3 flex flex-col gap-2.5 shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
        <div className="flex flex-wrap items-center gap-2 justify-between">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'searchPlaceholder')}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={onAddStudent}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#133B6B] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t(lang, 'addStudent')}
                </button>
                <button
                  type="button"
                  onClick={onImportExcelClick}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#0d655e] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {t(lang, 'importExcel')}
                </button>
                <button
                  type="button"
                  onClick={onAutoResetResults}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white text-[#B45309] border border-amber-200 text-xs font-semibold hover:bg-amber-50 cursor-pointer"
                  title="Clear manual overrides and recalculate all results"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t(lang, 'autoResult')}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onExportExcel}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white text-emerald-700 border border-emerald-200 text-xs font-semibold hover:bg-emerald-50 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t(lang, 'exportExcel')}</span>
            </button>
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white text-slate-700 border border-[#CBD5E1] text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">CSV</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex rounded-lg border border-[#CBD5E1] overflow-hidden">
            {(['all', 'pass', 'fail'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`px-2.5 py-1 font-semibold cursor-pointer ${
                  filterStatus === st ? 'bg-[#0B2545] text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {t(lang, st)}
              </button>
            ))}
          </div>

          <select
            value={filterSection}
            onChange={(e) => setFilterSection(e.target.value)}
            className="px-2 py-1 rounded-lg border border-[#CBD5E1] bg-white font-medium"
          >
            <option value="all">{t(lang, 'section')}: {t(lang, 'all')}</option>
            <option value="__none__">{t(lang, 'noSection')}</option>
            {Array.from(
              new Set(
                [...sections, ...sheet.students.map((s) => String(s.section || '').trim())].filter(
                  (sec) => sec !== ''
                )
              )
            ).map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#64748B]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-2 py-1 rounded-lg border border-[#CBD5E1] bg-white font-medium"
            >
              <option value="sn">{t(lang, 'sortSn')}</option>
              <option value="name">{t(lang, 'sortName')}</option>
              <option value="rank">{t(lang, 'sortRank')}</option>
              <option value="total">{t(lang, 'sortTotal')}</option>
            </select>
          </div>

          <label className="inline-flex items-center gap-1.5 ml-1 cursor-pointer text-slate-700 font-medium">
            <input
              type="checkbox"
              checked={showPersonal}
              onChange={(e) => setShowPersonal(e.target.checked)}
              className="rounded border-slate-300"
            />
            {t(lang, 'showPersonalCols')}
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-medium">
            <input
              type="checkbox"
              checked={showGrades}
              onChange={(e) => setShowGrades(e.target.checked)}
              className="rounded border-slate-300"
            />
            {t(lang, 'showGradeCols')}
          </label>

          <span className="ml-auto text-[#64748B] tabular-nums font-medium">
            {filteredRows.length} / {computed.rows.length} {t(lang, 'studentsCount')}
          </span>
        </div>
      </div>

      {/* Main Editable Table */}
      <div className="bg-white border border-[#CBD5E1] rounded-xl overflow-x-auto shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
        <table className="w-full text-[11.5px] border-collapse">
          <thead>
            <tr className="bg-[#EAF0F7] text-[#0B2545]">
              <th rowSpan={2} className="sticky-col-sn border border-[#CBD5E1] px-1.5 py-2 w-[44px]">
                {t(lang, 'rollNo')}
              </th>
              <th rowSpan={2} className="sticky-col-name border border-[#CBD5E1] px-2 py-2 min-w-[165px] text-left">
                {t(lang, 'studentName')}
              </th>
              {showPersonal && (
                <>
                  <th rowSpan={2} className="border border-[#CBD5E1] px-2 py-2 min-w-[85px]">{t(lang, 'symbolNo')}</th>
                  <th rowSpan={2} className="border border-[#CBD5E1] px-1.5 py-2 w-[56px]">{t(lang, 'section')}</th>
                  <th rowSpan={2} className="border border-[#CBD5E1] px-2 py-2 min-w-[85px]">{t(lang, 'dob')}</th>
                  <th rowSpan={2} className="border border-[#CBD5E1] px-1.5 py-2 w-[56px]">{t(lang, 'attendance')}</th>
                </>
              )}
              {computed.activeSubjects.map((sub) => (
                <th
                  key={sub.id}
                  colSpan={sub.hasPr && sub.prFM > 0 ? (showGrades ? 4 : 2) : showGrades ? 2 : 1}
                  className="border border-[#CBD5E1] px-1.5 py-1.5 text-center whitespace-nowrap"
                >
                  <div className="font-bold">{sub.shortName}</div>
                  <div className="text-[9.5px] font-normal text-[#64748B] tabular-nums">
                    FM:{sub.thFM + (sub.hasPr ? sub.prFM : 0)} • W:{sub.wtp}
                  </div>
                </th>
              ))}
              <th rowSpan={2} className="border border-[#CBD5E1] px-2 py-2 bg-[#DCE6F2] tabular-nums">{t(lang, 'total')}</th>
              <th rowSpan={2} className="border border-[#CBD5E1] px-2 py-2 bg-[#DCE6F2] tabular-nums">%</th>
              <th rowSpan={2} className="border border-[#CBD5E1] px-2 py-2 bg-[#DCE6F2] tabular-nums">{t(lang, 'gpa')}</th>
              <th rowSpan={2} className="border border-[#CBD5E1] px-2 py-2 bg-[#DCE6F2]">{t(lang, 'grade')}</th>
              <th rowSpan={2} className="border border-[#CBD5E1] px-2 py-2 bg-[#DCE6F2]">{t(lang, 'rank')}</th>
              <th rowSpan={2} className="border border-[#CBD5E1] px-2 py-2 bg-[#DCE6F2] min-w-[78px]">{t(lang, 'result')}</th>
              <th rowSpan={2} className="no-print border border-[#CBD5E1] px-2 py-2 min-w-[100px]">{t(lang, 'actions')}</th>
            </tr>
            <tr className="bg-[#F1F5F9] text-[10px] text-[#334155]">
              {computed.activeSubjects.map((sub) => (
                <React.Fragment key={sub.id}>
                  <th className="border border-[#CBD5E1] px-1 py-1 min-w-[46px]">Th ({sub.thFM})</th>
                  {sub.hasPr && sub.prFM > 0 && (
                    <th className="border border-[#CBD5E1] px-1 py-1 min-w-[46px]">Pr ({sub.prFM})</th>
                  )}
                  {showGrades && (
                    <>
                      <th className="border border-[#CBD5E1] px-1 py-1 min-w-[34px] text-[#0F766E]">Gr</th>
                      {sub.hasPr && sub.prFM > 0 && (
                        <th className="border border-[#CBD5E1] px-1 py-1 min-w-[34px] text-[#0F766E]">GP</th>
                      )}
                    </>
                  )}
                </React.Fragment>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((row, rowIdx) => {
              const st = row.student;
              let colCursor = 0;
              return (
                <tr key={st.id} className="hover:bg-slate-50/90 group">
                  <td className="sticky-col-sn border border-[#E2E8F0] px-1.5 py-1 text-center font-semibold tabular-nums">
                    {st.sn}
                  </td>
                  <td className="sticky-col-name border border-[#E2E8F0] px-2 py-1 font-medium text-[#0B2545] whitespace-nowrap">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate max-w-[150px]">{st.name}</span>
                      {st.section && !showPersonal && (
                        <span className="text-[9.5px] px-1 rounded bg-slate-100 text-slate-500 font-semibold">
                          {st.section}
                        </span>
                      )}
                    </div>
                  </td>

                  {showPersonal && (
                    <>
                      <td className="border border-[#E2E8F0] p-0.5">
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={st.symbolNo}
                          onChange={(e) => onUpdateStudentField(st.id, { symbolNo: e.target.value })}
                          className="w-full px-1 py-0.5 text-center text-[11px] rounded border border-transparent focus:border-[#0B2545]/40 focus:outline-none disabled:opacity-75"
                        />
                      </td>
                      <td className="border border-[#E2E8F0] p-0.5">
                        <select
                          disabled={!canEdit}
                          value={String(st.section || '').trim()}
                          onChange={(e) => onUpdateStudentField(st.id, { section: e.target.value })}
                          className="w-full px-0.5 py-0.5 text-center text-[11px] bg-transparent rounded border border-transparent focus:border-[#0B2545]/40 focus:outline-none disabled:opacity-75"
                        >
                          <option value="">—</option>
                          {Array.from(
                            new Set([...sections, String(st.section || '').trim()].filter(Boolean))
                          ).map((sec) => (
                            <option key={sec} value={sec}>
                              {sec}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="border border-[#E2E8F0] p-0.5">
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={st.dob}
                          onChange={(e) => onUpdateStudentField(st.id, { dob: e.target.value })}
                          className="w-full px-1 py-0.5 text-center text-[11px] rounded border border-transparent focus:border-[#0B2545]/40 focus:outline-none disabled:opacity-75"
                        />
                      </td>
                      <td className="border border-[#E2E8F0] p-0.5">
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={st.attendance}
                          onChange={(e) => onUpdateStudentField(st.id, { attendance: e.target.value })}
                          className="w-full px-1 py-0.5 text-center text-[11px] tabular-nums rounded border border-transparent focus:border-[#0B2545]/40 focus:outline-none disabled:opacity-75"
                        />
                      </td>
                    </>
                  )}

                  {computed.activeSubjects.map((sub) => {
                    const sc = row.subScores[sub.id];
                    const thCol = colCursor++;
                    const prCol = sub.hasPr && sub.prFM > 0 ? colCursor++ : -1;
                    return (
                      <React.Fragment key={sub.id}>
                        <td className={`border border-[#E2E8F0] p-0.5 ${sc.failed ? 'bg-red-50/70' : ''}`}>
                          <input
                            type="text"
                            disabled={!canEdit}
                            data-ledger-r={rowIdx}
                            data-ledger-c={thCol}
                            value={sc.thRaw}
                            onKeyDown={(e) => handleKeyNav(e, rowIdx, thCol)}
                            onChange={(e) => onUpdateMark(st.id, sub.id, 'th', e.target.value)}
                            className={`w-full min-w-[42px] px-1 py-0.5 text-center tabular-nums rounded border border-transparent focus:border-[#0B2545]/50 focus:bg-sky-50 focus:outline-none disabled:opacity-80 ${
                              sc.thAb ? 'text-[#B45309] font-semibold' : sc.failed ? 'text-[#B91C1C] font-semibold' : ''
                            }`}
                          />
                        </td>
                        {sub.hasPr && sub.prFM > 0 && (
                          <td className={`border border-[#E2E8F0] p-0.5 ${sc.failed ? 'bg-red-50/70' : ''}`}>
                            <input
                              type="text"
                              disabled={!canEdit}
                              data-ledger-r={rowIdx}
                              data-ledger-c={prCol}
                              value={sc.prRaw}
                              onKeyDown={(e) => handleKeyNav(e, rowIdx, prCol)}
                              onChange={(e) => onUpdateMark(st.id, sub.id, 'pr', e.target.value)}
                              className={`w-full min-w-[42px] px-1 py-0.5 text-center tabular-nums rounded border border-transparent focus:border-[#0B2545]/50 focus:bg-sky-50 focus:outline-none disabled:opacity-80 ${
                                sc.prAb ? 'text-[#B45309] font-semibold' : ''
                              }`}
                            />
                          </td>
                        )}
                        {showGrades && (
                          <>
                            <td
                              className={`border border-[#E2E8F0] px-1 py-1 text-center font-bold ${
                                sc.failed ? 'text-[#B91C1C] bg-red-50/70' : 'text-[#0F766E]'
                              }`}
                            >
                              {sc.finalGrade}
                            </td>
                            {sub.hasPr && sub.prFM > 0 && (
                              <td className="border border-[#E2E8F0] px-1 py-1 text-center tabular-nums text-slate-600">
                                {sc.hasAnyMark ? formatGP(sc.finalGP, sc.finalGrade, 1) : ''}
                              </td>
                            )}
                          </>
                        )}
                      </React.Fragment>
                    );
                  })}

                  <td className="border border-[#CBD5E1] px-2 py-1 text-center font-bold tabular-nums bg-slate-50">
                    {row.hasAnyMarks ? row.totalObtained : '-'}
                  </td>
                  <td className="border border-[#CBD5E1] px-2 py-1 text-center tabular-nums bg-slate-50">
                    {row.hasAnyMarks ? `${row.percent.toFixed(1)}%` : '-'}
                  </td>
                  <td className="border border-[#CBD5E1] px-2 py-1 text-center font-bold tabular-nums text-[#0B2545] bg-slate-50">
                    {row.hasAnyMarks ? formatGP(row.gpa, row.grade, 2) : '-'}
                  </td>
                  <td className="border border-[#CBD5E1] px-2 py-1 text-center font-bold bg-slate-50">
                    {row.grade || '-'}
                  </td>
                  <td className="border border-[#CBD5E1] px-2 py-1 text-center font-semibold bg-slate-50">
                    {row.rankLabel || '-'}
                  </td>
                  <td
                    className={`border border-[#CBD5E1] px-1.5 py-1 text-center font-bold ${
                      row.isPassed
                        ? 'text-[#047857] bg-emerald-50/60'
                        : row.isFailed
                          ? 'text-[#B91C1C] bg-red-50/70'
                          : 'text-slate-500'
                    }`}
                  >
                    {row.result || '-'}
                  </td>
                  <td className="no-print border border-[#E2E8F0] px-1.5 py-1">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenGradeSheet(st.id)}
                        className="p-1 rounded hover:bg-[#EAF0F7] text-[#0B2545] cursor-pointer"
                        title="Open Grade Sheet"
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onCopyStudentLink(st.id)}
                        className="p-1 rounded hover:bg-blue-50 text-[#1877F2] cursor-pointer"
                        title="Copy Direct Result Link"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                      </button>
                      {canEdit && (
                        <>
                          <button
                            type="button"
                            onClick={() => onEditStudent(st)}
                            className="p-1 rounded hover:bg-amber-50 text-[#B88322] cursor-pointer"
                            title={t(lang, 'edit')}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteStudent(st.id)}
                            className="p-1 rounded hover:bg-red-50 text-[#B91C1C] cursor-pointer"
                            title={t(lang, 'delete')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredRows.length === 0 && (
              <tr>
                <td colSpan={30} className="px-4 py-8 text-center text-slate-500 text-sm">
                  {t(lang, 'noResultFound')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="no-print text-[11px] text-[#64748B]">
        Tip: Use Arrow keys or Enter to navigate across marks cells. Enter <code className="px-1 bg-slate-200 rounded">Ab</code> for absent students.
      </div>
    </div>
  );
};
