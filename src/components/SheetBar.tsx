import React from 'react';
import { Copy, Edit3, Eye, EyeOff, FilePlus2, Trash2, Users, BookOpen } from 'lucide-react';
import { Language, ResultSheet } from '../types';
import { t } from '../lib/i18n';

interface SheetBarProps {
  lang: Language;
  sheets: ResultSheet[];
  activeSheet: ResultSheet;
  canEdit: boolean;
  onSwitchSheet: (id: string) => void;
  onNewSheet: () => void;
  onDuplicateSheet: () => void;
  onRenameSheet: () => void;
  onDeleteSheet: () => void;
  onTogglePublish: () => void;
}

export const SheetBar: React.FC<SheetBarProps> = ({
  lang,
  sheets,
  activeSheet,
  canEdit,
  onSwitchSheet,
  onNewSheet,
  onDuplicateSheet,
  onRenameSheet,
  onDeleteSheet,
  onTogglePublish,
}) => {
  const activeSubs = activeSheet.subjects.filter((s) => s.active).length;

  return (
    <div className="no-print bg-[#F8FAFC] border-b border-[#CBD5E1]">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-2 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="text-xs font-semibold text-[#64748B] whitespace-nowrap">
            {t(lang, 'savedSheets')}:
          </span>
          <select
            value={activeSheet.id}
            onChange={(e) => onSwitchSheet(e.target.value)}
            className="text-xs sm:text-sm font-semibold text-[#0B2545] bg-white border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 max-w-[290px] sm:max-w-[360px] focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
          >
            {sheets.map((sh) => (
              <option key={sh.id} value={sh.id}>
                {sh.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums px-1">
            <span className="inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-[#0F766E]" />
              <b>{activeSheet.students.length}</b> {t(lang, 'studentsCount')}
            </span>
            <span className="inline-flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5 text-[#B88322]" />
              <b>{activeSubs}</b> {t(lang, 'subjectsCount')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            disabled={!canEdit}
            onClick={onTogglePublish}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              activeSheet.isPublished
                ? 'bg-emerald-50 text-[#047857] border-emerald-200 hover:bg-emerald-100'
                : 'bg-amber-50 text-[#B45309] border-amber-200 hover:bg-amber-100'
            }`}
          >
            {activeSheet.isPublished ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{activeSheet.isPublished ? t(lang, 'published') : t(lang, 'draft')}</span>
          </button>

          {canEdit && (
            <>
              <button
                type="button"
                onClick={onNewSheet}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#133B6B] cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>{t(lang, 'newSheet')}</span>
              </button>
              <button
                type="button"
                onClick={onDuplicateSheet}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white text-slate-700 border border-[#CBD5E1] text-xs font-medium hover:bg-slate-50 cursor-pointer"
                title={t(lang, 'duplicateSheet')}
              >
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t(lang, 'duplicateSheet')}</span>
              </button>
              <button
                type="button"
                onClick={onRenameSheet}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white text-slate-700 border border-[#CBD5E1] text-xs font-medium hover:bg-slate-50 cursor-pointer"
                title={t(lang, 'renameSheet')}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t(lang, 'renameSheet')}</span>
              </button>
              <button
                type="button"
                disabled={sheets.length <= 1}
                onClick={onDeleteSheet}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white text-[#B91C1C] border border-red-200 text-xs font-medium hover:bg-red-50 disabled:opacity-40 cursor-pointer"
                title={t(lang, 'deleteSheet')}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
