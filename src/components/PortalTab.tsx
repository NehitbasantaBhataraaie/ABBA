import React, { useState } from 'react';
import {
  Copy,
  Download,
  ExternalLink,
  Link2,
  Printer,
  Search,
  Share2,
} from 'lucide-react';
import {
  ComputedSheet,
  ComputedStudentResult,
  GradeSheetFormat,
  Language,
  LocalAssets,
  ResultSheet,
  SchoolMeta,
} from '../types';
import { t } from '../lib/i18n';
import { buildDirectResultHash, computeSheet, getEffectivePortalUrl } from '../lib/grading';
import { GradeSheetCard } from './GradeSheetCard';

interface PortalTabProps {
  lang: Language;
  school: SchoolMeta;
  sheets: ResultSheet[];
  activeSheet: ResultSheet;
  activeComputed: ComputedSheet;
  logoSrc: string;
  assets: LocalAssets;
  canEdit: boolean;
  onUpdateSchool: (patch: Partial<SchoolMeta>) => void;
  onDownloadPortalHtml: () => void;
  onNotify: (msg: string) => void;
}

export const PortalTab: React.FC<PortalTabProps> = ({
  lang,
  school,
  sheets,
  activeSheet,
  logoSrc,
  assets,
  canEdit,
  onUpdateSchool,
  onDownloadPortalHtml,
  onNotify,
}) => {
  const [selectedSheetId, setSelectedSheetId] = useState(activeSheet.id);
  const [lookupName, setLookupName] = useState('');
  const [lookupRoll, setLookupRoll] = useState('');
  const [found, setFound] = useState<{ sheet: ResultSheet; result: ComputedStudentResult } | null>(null);
  const [error, setError] = useState('');
  const [format, setFormat] = useState<GradeSheetFormat>('A');

  const targetSheet = sheets.find((s) => s.id === selectedSheetId) || activeSheet;
  const targetComputed = computeSheet(targetSheet);
  const basePortalUrl = getEffectivePortalUrl(targetSheet.settings.portalUrl, school.publicPortalUrl);
  const classShareUrl = `${basePortalUrl}#class=${encodeURIComponent(targetSheet.id)}`;

  const fbCaption =
    lang === 'ne'
      ? `📢 ${targetSheet.settings.schoolName}\n${targetSheet.settings.examination} — ${targetSheet.settings.academicYear} (कक्षा ${targetSheet.settings.gradeClass}) को नतिजा प्रकाशित भएको छ!\n\nआफ्नो नतिजा अनलाइन हेर्न र प्रिन्ट गर्न तलको लिंकमा क्लिक गर्नुहोस्:\n${classShareUrl}`
      : `📢 ${targetSheet.settings.schoolName}\nResults for ${targetSheet.settings.examination} — ${targetSheet.settings.academicYear} (Class ${targetSheet.settings.gradeClass}) are now published!\n\nCheck and print your official Grade Sheet online:\n${classShareUrl}`;

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFound(null);
    const nm = lookupName.trim().toLowerCase();
    const rl = lookupRoll.trim().toLowerCase();
    if (!nm && !rl) {
      setError(t(lang, 'noResultFound'));
      return;
    }
    const strict = targetSheet.settings.lookupMode === 'strict';
    const match = targetComputed.rows.find((r) => {
      const nameMatch = nm ? r.student.name.toLowerCase().includes(nm) : true;
      const rollMatch = rl
        ? String(r.student.sn).toLowerCase() === rl ||
          String(r.student.symbolNo || '').toLowerCase() === rl
        : true;
      if (strict) return Boolean(nm && rl && nameMatch && rollMatch);
      return nameMatch && rollMatch;
    });
    if (!match) {
      setError(t(lang, 'noResultFound'));
      return;
    }
    setFound({ sheet: targetSheet, result: match });
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(t(lang, 'copied'));
    } catch {
      onNotify(text);
    }
  };

  const copyDirectStudentLink = (st: ComputedStudentResult) => {
    const hash = buildDirectResultHash(targetSheet, st);
    copyText(`${basePortalUrl}${hash}`);
  };

  return (
    <div className="space-y-5">
      {/* Public Result Lookup Card */}
      <div className="no-print bg-white border border-[#CBD5E1] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
          <div>
            <h2 className="text-base font-bold text-[#0B2545]">{t(lang, 'findYourResult')}</h2>
            <p className="text-xs text-[#64748B]">
              {targetSheet.settings.schoolName} — {targetSheet.settings.lookupMode === 'strict' ? t(lang, 'lookupStrict') : t(lang, 'lookupEasy')}
            </p>
          </div>
          <button
            type="button"
            onClick={onDownloadPortalHtml}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#0d655e] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t(lang, 'downloadPortalHtml')}
          </button>
        </div>

        <form onSubmit={handleLookup} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'selectClass')}</label>
            <select
              value={selectedSheetId}
              onChange={(e) => {
                setSelectedSheetId(e.target.value);
                setFound(null);
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm bg-white"
            >
              {sheets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'enterName')}</label>
            <input
              type="text"
              value={lookupName}
              onChange={(e) => setLookupName(e.target.value)}
              placeholder="e.g. Anil Jaishi"
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'enterSymbolOrRoll')}</label>
            <input
              type="text"
              value={lookupRoll}
              onChange={(e) => setLookupRoll(e.target.value)}
              placeholder="e.g. 1"
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs sm:text-sm font-semibold hover:bg-[#133B6B] cursor-pointer"
          >
            <Search className="w-4 h-4" />
            {t(lang, 'checkResult')}
          </button>
        </form>

        {error && <p className="mt-2.5 text-xs font-medium text-[#B91C1C]">{error}</p>}
      </div>

      {/* Found Student Result View */}
      {found && (
        <div className="space-y-3">
          <div className="no-print bg-white border border-[#CBD5E1] rounded-xl p-3 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                  found.result.isPassed ? 'bg-emerald-100 text-[#047857]' : 'bg-red-100 text-[#B91C1C]'
                }`}
              >
                {found.result.result || '-'}
              </span>
              <span className="text-sm font-bold text-[#0B2545]">{found.result.student.name}</span>
              <span className="text-xs text-[#64748B] tabular-nums">
                GPA {found.result.gpa.toFixed(2)} ({found.result.percent.toFixed(1)}%)
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['A', 'B', 'C'] as GradeSheetFormat[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormat(f)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                    format === f ? 'bg-[#0B2545] text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {f}
                </button>
              ))}
              <button
                type="button"
                onClick={() => copyDirectStudentLink(found.result)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1877F2] text-white text-xs font-semibold cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                {t(lang, 'copyLink')}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B2545] text-white text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                {t(lang, 'pdf')}
              </button>
            </div>
          </div>

          <GradeSheetCard
            sheet={found.sheet}
            computed={found.result}
            activeSubjects={computeSheet(found.sheet).activeSubjects}
            format={format}
            logoSrc={logoSrc}
            studentPhotoSrc={
              assets.studentPhotos[`${found.sheet.id}::${found.result.student.id}`] || found.result.student.photo
            }
          />
        </div>
      )}

      {/* Teacher Facebook Share Center */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(11,37,69,0.04)] space-y-3">
          <div className="flex items-center gap-2 text-[#1877F2]">
            <Share2 className="w-4 h-4" />
            <h3 className="text-sm font-bold">Facebook Share Center</h3>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
              {t(lang, 'publicPortalUrl')}
            </label>
            <input
              type="url"
              disabled={!canEdit}
              value={school.publicPortalUrl}
              onChange={(e) => onUpdateSchool({ publicPortalUrl: e.target.value })}
              placeholder={basePortalUrl}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs disabled:opacity-70"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
              Ready-made Facebook Caption
            </label>
            <textarea
              readOnly
              rows={5}
              value={fbCaption}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-slate-50 text-xs leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => copyText(fbCaption)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              {t(lang, 'copyCaption')}
            </button>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(classShareUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1877F2] text-white text-xs font-semibold hover:bg-[#1465d1]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {t(lang, 'shareFacebook')}
            </a>
          </div>
        </div>

        <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
          <h3 className="text-sm font-bold text-[#0B2545] mb-2">
            {t(lang, 'directStudentLinks')} ({targetComputed.rows.length})
          </h3>
          <div className="max-h-[260px] overflow-y-auto border border-[#E2E8F0] rounded-lg">
            <table className="w-full text-xs">
              <thead className="bg-[#EAF0F7] text-[#0B2545] sticky top-0">
                <tr>
                  <th className="px-2 py-1.5 text-left w-10">S.N.</th>
                  <th className="px-2 py-1.5 text-left">Name</th>
                  <th className="px-2 py-1.5 text-center w-14">GPA</th>
                  <th className="px-2 py-1.5 text-right w-24">Link</th>
                </tr>
              </thead>
              <tbody>
                {targetComputed.rows.map((r) => (
                  <tr key={r.student.id} className="border-t border-[#E2E8F0] hover:bg-slate-50">
                    <td className="px-2 py-1.5 tabular-nums">{r.student.sn}</td>
                    <td className="px-2 py-1.5 font-medium text-[#0B2545]">{r.student.name}</td>
                    <td className="px-2 py-1.5 text-center tabular-nums">{r.gpa.toFixed(2)}</td>
                    <td className="px-2 py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() => copyDirectStudentLink(r)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-[#1877F2] font-semibold hover:bg-blue-100 cursor-pointer"
                      >
                        <Link2 className="w-3 h-3" />
                        Copy
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
