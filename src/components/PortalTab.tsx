import React, { useState } from 'react';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  Link2,
  Printer,
  Search,
  Settings2,
  Share2,
  ShieldCheck,
  X,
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
import {
  buildDirectResultHash,
  computeSheet,
  formatGP,
  getResultPortalUrl,
  isAiStudioHostUrl,
  isPrivatePreviewUrl,
} from '../lib/grading';
import { GradeSheetCard } from './GradeSheetCard';
import { PublicResultView } from './PublicResultView';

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
  const [showCustomUrl, setShowCustomUrl] = useState(false);
  const [showPortalPreview, setShowPortalPreview] = useState(false);

  const targetSheet = sheets.find((s) => s.id === selectedSheetId) || activeSheet;
  const targetComputed = computeSheet(targetSheet);
  const resultPortalUrl = getResultPortalUrl(targetSheet.settings.portalUrl, school.publicPortalUrl);
  const classShareUrl = `${resultPortalUrl}?class=${encodeURIComponent(targetSheet.id)}`;
  const isUnpublishedHost = isPrivatePreviewUrl(resultPortalUrl) || isAiStudioHostUrl(resultPortalUrl);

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
    copyText(`${resultPortalUrl}${hash}`);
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
                {found.result.grade === 'NG'
                  ? `NG • CGPA - (${found.result.percent.toFixed(1)}%)`
                  : `GPA ${formatGP(found.result.gpa, found.result.grade, 2)} (${found.result.percent.toFixed(1)}%)`}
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
            signatureImages={assets.signatureImages}
          />
        </div>
      )}

      {/* Teacher Facebook Share Center */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(11,37,69,0.04)] space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-[#1877F2]">
              <Share2 className="w-4 h-4" />
              <h3 className="text-sm font-bold">
                {lang === 'ne' ? 'सुरक्षित रिजल्ट सेयर सेन्टर' : 'Secure Result Share Center'}
              </h3>
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={() => setShowCustomUrl((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-[#64748B] hover:bg-slate-100 cursor-pointer"
                title={lang === 'ne' ? 'कस्टम रिजल्ट पोर्टल सेटिङ' : 'Custom Result Portal Setting'}
              >
                <Settings2 className="w-3.5 h-3.5" />
                {lang === 'ne' ? 'सेटिङ' : 'Settings'}
              </button>
            )}
          </div>

          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
            <div className="text-[11.5px] leading-relaxed text-[#065F46]">
              <div className="font-bold">
                {lang === 'ne'
                  ? 'छुट्टै सुरक्षित नतिजा-मात्र पोर्टल (Result Only)'
                  : 'Isolated Result-Only Portal'}
              </div>
              <p>
                {lang === 'ne'
                  ? 'तलको "पोर्टल प्रिभ्यू" बटनबाट छुट्टै नतिजा पोर्टल खोलेर त्यहाँ भित्र रहेको फेसबुक सेयर बटनबाट मात्र नतिजा सेयर गर्नुहोस्। मुख्य स्कुल म्यानेजमेन्ट सफ्टवेयर पूर्ण रूपमा सुरक्षित रहन्छ र त्यहाँबाट खुल्दैन।'
                  : 'Open the separate result portal using Preview Portal below and share directly from inside it. The school management software cannot be accessed from it.'}
              </p>
            </div>
          </div>

          {isUnpublishedHost && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-[11px] leading-relaxed text-amber-900 space-y-1.5">
                <div>
                  <span className="font-bold">
                    {lang === 'ne' ? '403 / ERR_HTTP_RESPONSE_CODE_FAILURE किन आउँछ? ' : 'Why do 403 / ERR_HTTP_RESPONSE_CODE_FAILURE happen? '}
                  </span>
                  {lang === 'ne'
                    ? 'AI Studio को Preview / Shared लिंक (ais-dev / ais-pre) Facebook, WhatsApp र Messenger को इन-एप ब्राउजरमा खुल्दैन। सबै विद्यार्थीको मोबाइलमा खुल्न GitHub Pages वा पब्लिक डोमेनमा राखेको result.html लिंक तलको सेटिङमा सेभ गर्नुहोस्।'
                    : 'AI Studio preview/shared links (ais-dev / ais-pre) are blocked in Facebook, WhatsApp, and Messenger browsers. Host result.html publicly (e.g. GitHub Pages) and enter that URL in Settings below.'}
                </div>
                {canEdit && !showCustomUrl && (
                  <button
                    type="button"
                    onClick={() => setShowCustomUrl(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <Settings2 className="w-3 h-3" />
                    {lang === 'ne' ? 'पब्लिक result.html URL राख्नुहोस्' : 'Set Public result.html URL'}
                  </button>
                )}
              </div>
            </div>
          )}

          {canEdit && showCustomUrl && (
            <div className="p-2.5 rounded-lg bg-slate-50 border border-[#E2E8F0] space-y-1.5">
              <label className="block text-[11px] font-semibold text-[#64748B]">
                {lang === 'ne'
                  ? 'पब्लिक रिजल्ट पोर्टल URL (GitHub Pages वा आफ्नै डोमेनको result.html)'
                  : 'Public Result-Only Portal URL (GitHub Pages or custom result.html)'}
              </label>
              <input
                type="url"
                value={school.publicPortalUrl}
                onChange={(e) => onUpdateSchool({ publicPortalUrl: e.target.value })}
                placeholder="https://your-username.github.io/your-repo/result.html"
                className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs"
              />
              <p className="text-[10.5px] text-[#64748B]">
                {lang === 'ne'
                  ? 'यहाँ पब्लिक URL राख्नासाथ Facebook, WhatsApp र Messenger मा सबै विद्यार्थीको मोबाइलमा 403 बिना नतिजा खुल्छ।'
                  : 'Once set to a public URL, shared Facebook, WhatsApp, and Messenger links open for everyone without 403.'}
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowPortalPreview(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs sm:text-sm font-semibold hover:bg-[#133B6B] cursor-pointer w-full sm:w-auto"
            >
              <ExternalLink className="w-4 h-4" />
              {lang === 'ne' ? 'पोर्टल प्रिभ्यू खोल्नुहोस्' : 'Open Preview Portal'}
            </button>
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

      {/* Full-screen In-App Isolated Portal Preview (never triggers 403 on private dev preview) */}
      {showPortalPreview && (
        <div className="fixed inset-0 z-50 bg-[#F3F6FA] overflow-y-auto flex flex-col">
          <div className="no-print bg-[#0F766E] text-white px-4 py-2 flex items-center justify-between gap-2 text-xs sticky top-0 z-10 shadow">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="w-4 h-4" />
              {lang === 'ne'
                ? 'सुरक्षित नतिजा-मात्र पोर्टल प्रिभ्यू (विद्यार्थीलाई यस्तै देखिन्छ)'
                : 'Isolated Result-Only Portal Preview (Student View)'}
            </span>
            <div className="flex items-center gap-2">
              {!isPrivatePreviewUrl(classShareUrl) && !isAiStudioHostUrl(classShareUrl) && (
                <a
                  href={classShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {lang === 'ne' ? 'नयाँ ट्याबमा' : 'New Tab'}
                </a>
              )}
              <button
                type="button"
                onClick={() => setShowPortalPreview(false)}
                className="inline-flex items-center gap-1 px-3 py-1 rounded bg-white text-[#0B2545] font-bold hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                {lang === 'ne' ? 'बन्द गर्नुहोस्' : 'Close'}
              </button>
            </div>
          </div>
          <div className="flex-1">
            <PublicResultView
              lang={lang}
              school={school}
              sheets={sheets}
              initialSheetId={targetSheet.id}
              logoSrc={logoSrc}
              assets={assets}
              onToggleLang={() => {}}
            />
          </div>
        </div>
      )}
    </div>
  );
};
