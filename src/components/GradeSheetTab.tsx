import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Edit3, Link2, Printer, Users } from 'lucide-react';
import {
  ComputedSheet,
  GradeSheetFormat,
  Language,
  LocalAssets,
  ResultSheet,
} from '../types';
import { t } from '../lib/i18n';
import { GradeSheetCard } from './GradeSheetCard';

interface GradeSheetTabProps {
  lang: Language;
  sheet: ResultSheet;
  computed: ComputedSheet;
  logoSrc: string;
  assets: LocalAssets;
  selectedStudentId: string | null;
  canEdit: boolean;
  onSelectStudent: (id: string) => void;
  onCopyStudentLink: (id: string) => void;
}

export const GradeSheetTab: React.FC<GradeSheetTabProps> = ({
  lang,
  sheet,
  computed,
  logoSrc,
  assets,
  selectedStudentId,
  canEdit,
  onSelectStudent,
  onCopyStudentLink,
}) => {
  const [format, setFormat] = useState<GradeSheetFormat>('A');
  const [directEdit, setDirectEdit] = useState(false);
  const [printAllMode, setPrintAllMode] = useState(false);

  const rows = computed.rows;
  const currentIdx = Math.max(
    0,
    rows.findIndex((r) => r.student.id === selectedStudentId)
  );
  const current = rows[currentIdx] || rows[0];

  const handlePrintAll = () => {
    setPrintAllMode(true);
    setTimeout(() => {
      window.print();
      setTimeout(() => setPrintAllMode(false), 400);
    }, 150);
  };

  if (!current) {
    return (
      <div className="bg-white border border-[#CBD5E1] rounded-xl p-8 text-center text-slate-500">
        {t(lang, 'noResultFound')}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="no-print bg-white border border-[#CBD5E1] rounded-xl p-3 flex flex-col gap-2.5 shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(['A', 'B', 'C'] as GradeSheetFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormat(fmt)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  format === fmt ? 'bg-[#0B2545] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t(lang, `format${fmt}` as const)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {canEdit && (
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-slate-700 cursor-pointer bg-white">
                <input
                  type="checkbox"
                  checked={directEdit}
                  onChange={(e) => setDirectEdit(e.target.checked)}
                />
                <Edit3 className="w-3.5 h-3.5 text-[#B88322]" />
                {t(lang, 'directEdit')}
              </label>
            )}
            <button
              type="button"
              onClick={() => onCopyStudentLink(current.student.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1877F2] text-white text-xs font-semibold hover:bg-[#1465d1] cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5" />
              {t(lang, 'copyLink')}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#133B6B] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              {t(lang, 'printThis')}
            </button>
            <button
              type="button"
              onClick={handlePrintAll}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#0d655e] cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              {t(lang, 'printAll')} ({rows.length})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            disabled={currentIdx <= 0}
            onClick={() => onSelectStudent(rows[currentIdx - 1].student.id)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold disabled:opacity-40 cursor-pointer hover:bg-slate-50"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            {t(lang, 'previous')}
          </button>

          <select
            value={current.student.id}
            onChange={(e) => onSelectStudent(e.target.value)}
            className="flex-1 min-w-[200px] max-w-md px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm font-semibold text-[#0B2545] bg-white"
          >
            {rows.map((r) => (
              <option key={r.student.id} value={r.student.id}>
                {r.student.sn}. {r.student.name} {r.rankLabel ? `(${r.rankLabel})` : ''} —{' '}
                {r.grade === 'NG' ? 'NG (-)' : `GPA ${r.gpa.toFixed(2)}`}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={currentIdx >= rows.length - 1}
            onClick={() => onSelectStudent(rows[currentIdx + 1].student.id)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold disabled:opacity-40 cursor-pointer hover:bg-slate-50"
          >
            {t(lang, 'next')}
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Screen single view (or print all mode) */}
      {!printAllMode && (
        <div className="bg-slate-200/50 rounded-xl p-2 sm:p-6 overflow-x-auto print:p-0 print:bg-white">
          <GradeSheetCard
            sheet={sheet}
            computed={current}
            activeSubjects={computed.activeSubjects}
            format={format}
            logoSrc={logoSrc}
            studentPhotoSrc={
              assets.studentPhotos[`${sheet.id}::${current.student.id}`] || current.student.photo
            }
            signatureImages={assets.signatureImages}
            directEdit={directEdit && canEdit}
          />
        </div>
      )}

      {printAllMode && (
        <div>
          {rows.map((r) => (
            <GradeSheetCard
              key={r.student.id}
              sheet={sheet}
              computed={r}
              activeSubjects={computed.activeSubjects}
              format={format}
              logoSrc={logoSrc}
              studentPhotoSrc={assets.studentPhotos[`${sheet.id}::${r.student.id}`] || r.student.photo}
              signatureImages={assets.signatureImages}
              pageBreak
            />
          ))}
        </div>
      )}
    </div>
  );
};
