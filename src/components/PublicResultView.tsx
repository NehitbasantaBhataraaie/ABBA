import React, { useState } from 'react';
import { Printer, RotateCcw, Search, ShieldCheck } from 'lucide-react';
import {
  ComputedStudentResult,
  GradeSheetFormat,
  Language,
  LocalAssets,
  ResultSheet,
  SchoolMeta,
} from '../types';
import { buildDirectResultHash, computeSheet, formatGP, getResultPortalUrl } from '../lib/grading';
import { FALLBACK_ICON_URL } from '../lib/assets';
import { GradeSheetCard } from './GradeSheetCard';
import { ResultShareButtons } from './ResultShareButtons';

interface PublicResultViewProps {
  lang: Language;
  school: SchoolMeta;
  sheets: ResultSheet[];
  initialSheetId: string;
  logoSrc: string;
  assets: LocalAssets;
  onToggleLang: () => void;
}

export const PublicResultView: React.FC<PublicResultViewProps> = ({
  lang,
  school,
  sheets,
  initialSheetId,
  logoSrc,
  assets,
  onToggleLang,
}) => {
  const publishedSheets = sheets.filter((s) => s.isPublished !== false);
  const effectiveSheets = publishedSheets.length > 0 ? publishedSheets : sheets;

  const [selectedSheetId, setSelectedSheetId] = useState(
    effectiveSheets.find((s) => s.id === initialSheetId)?.id || effectiveSheets[0]?.id || ''
  );
  const [lookupName, setLookupName] = useState('');
  const [lookupRoll, setLookupRoll] = useState('');
  const [found, setFound] = useState<{ sheet: ResultSheet; result: ComputedStudentResult } | null>(null);
  const [error, setError] = useState('');
  const [format, setFormat] = useState<GradeSheetFormat>('A');

  const isNe = lang === 'ne';
  const targetSheet = effectiveSheets.find((s) => s.id === selectedSheetId) || effectiveSheets[0];
  const resultPortalBase = getResultPortalUrl(targetSheet?.settings.portalUrl, school.publicPortalUrl);
  const classShareUrl = targetSheet
    ? `${resultPortalBase}?class=${encodeURIComponent(targetSheet.id)}`
    : resultPortalBase;
  const studentShareUrl = found
    ? `${resultPortalBase}${buildDirectResultHash(found.sheet, found.result)}`
    : classShareUrl;
  const classShareText = targetSheet
    ? isNe
      ? `${targetSheet.settings.schoolName} — ${targetSheet.settings.examination} ${targetSheet.settings.academicYear} (कक्षा ${targetSheet.settings.gradeClass}) को नतिजा हेर्नुहोस्:`
      : `Check ${targetSheet.settings.schoolName} — ${targetSheet.settings.examination} ${targetSheet.settings.academicYear} (Class ${targetSheet.settings.gradeClass}) result:`
    : isNe
      ? `${school.name} — आधिकारिक नतिजा हेर्नुहोस्:`
      : `Check ${school.name} official result:`;
  const studentShareText = found
    ? isNe
      ? `${found.sheet.settings.schoolName} — ${found.result.student.name} को नतिजा (${found.sheet.settings.examination} ${found.sheet.settings.academicYear}):`
      : `${found.sheet.settings.schoolName} — ${found.result.student.name}'s result (${found.sheet.settings.examination} ${found.sheet.settings.academicYear}):`
    : classShareText;

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFound(null);
    if (!targetSheet) {
      setError(isNe ? 'नतिजा उपलब्ध छैन।' : 'No published results available.');
      return;
    }
    const nm = lookupName.trim().toLowerCase();
    const rl = lookupRoll.trim().toLowerCase();
    if (!nm && !rl) {
      setError(
        isNe
          ? 'कृपया आफ्नो नाम वा रोल / सिम्बोल नम्बर राख्नुहोस्।'
          : 'Please enter your name or roll / symbol number.'
      );
      return;
    }
    const targetComputed = computeSheet(targetSheet);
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
      setError(
        isNe
          ? 'तपाईंले राख्नुभएको विवरणसँग मिल्ने नतिजा भेटिएन। नाम र रोल / सिम्बोल नम्बर फेरि जाँच्नुहोस्।'
          : 'No matching result found. Please double-check your name and roll / symbol number.'
      );
      return;
    }
    setFound({ sheet: targetSheet, result: match });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FA]">
      {/* Minimal Isolated School Header — NO navigation to main homepage or admin dashboard */}
      <header className="no-print bg-[#0B2545] text-white border-b-2 border-[#B88322]">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={logoSrc}
              alt={school.name}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = FALLBACK_ICON_URL;
              }}
              className="w-11 h-11 rounded-lg object-cover bg-white p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold truncate leading-tight">
                {school.name}
              </h1>
              <p className="text-[11px] text-slate-200 truncate">
                {targetSheet
                  ? `${targetSheet.settings.examination} — ${targetSheet.settings.academicYear}`
                  : isNe
                    ? 'विद्यार्थी नतिजा पोर्टल'
                    : 'Student Result Portal'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleLang}
            className="px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-xs font-semibold shrink-0 cursor-pointer"
          >
            {isNe ? 'EN' : 'ने'}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-4 py-5 sm:py-7 space-y-4">
        {/* Safe Student-Only Lookup Card */}
        {!found && (
          <div className="no-print bg-white border border-[#CBD5E1] rounded-xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(11,37,69,0.06)]">
            <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#0B2545]">
                  {isNe ? 'आफ्नो नतिजा (Grade & Mark Sheet) हेर्नुहोस्' : 'Check Your Official Result'}
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {targetSheet?.settings.lookupMode === 'strict'
                    ? isNe
                      ? 'कृपया आफ्नो कक्षा छानी पूरा नाम र रोल / सिम्बोल नम्बर दुवै भर्नुहोस्।'
                      : 'Select your class and enter both your name and roll / symbol number.'
                    : isNe
                      ? 'कृपया आफ्नो कक्षा छानी नाम वा रोल / सिम्बोल नम्बर भर्नुहोस्।'
                      : 'Select your class and enter your name or roll / symbol number.'}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-[#065F46]">
                <ShieldCheck className="w-3.5 h-3.5" />
                {isNe ? 'सुरक्षित नतिजा दृश्य' : 'Result Only View'}
              </span>
            </div>

            <form onSubmit={handleLookup} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                  {isNe ? 'कक्षा / परीक्षा छान्नुहोस्' : 'Select Class / Exam'}
                </label>
                <select
                  value={selectedSheetId}
                  onChange={(e) => {
                    setSelectedSheetId(e.target.value);
                    setError('');
                  }}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#CBD5E1] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
                >
                  {effectiveSheets.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                  {isNe ? 'विद्यार्थीको नाम' : 'Student Name'}
                </label>
                <input
                  type="text"
                  value={lookupName}
                  onChange={(e) => setLookupName(e.target.value)}
                  placeholder={isNe ? 'जस्तै: Anil Jaishi' : 'e.g. Anil Jaishi'}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                  {isNe ? 'रोल वा सिम्बोल नं.' : 'Roll or Symbol No.'}
                </label>
                <input
                  type="text"
                  value={lookupRoll}
                  onChange={(e) => setLookupRoll(e.target.value)}
                  placeholder={isNe ? 'जस्तै: 1' : 'e.g. 1'}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
                />
              </div>
              <div className="sm:col-span-2 pt-1">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-bold hover:bg-[#133B6B] cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  {isNe ? 'नतिजा हेर्नुहोस्' : 'View Result'}
                </button>
              </div>
            </form>

            {error && (
              <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-[#B91C1C]">
                {error}
              </div>
            )}

            {targetSheet && (
              <div className="mt-4 pt-3.5 border-t border-[#E2E8F0] flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] text-[#64748B]">
                  {isNe
                    ? 'यो छुट्टै नतिजा-मात्र पोर्टल सेयर गर्नुहोस्:'
                    : 'Share this result-only portal:'}
                </span>
                <ResultShareButtons
                  lang={lang}
                  url={classShareUrl}
                  shareText={classShareText}
                />
              </div>
            )}
          </div>
        )}

        {/* Found Student Official Result Sheet */}
        {found && (
          <div className="space-y-3">
            <div className="no-print bg-white border border-[#CBD5E1] rounded-xl p-3 flex items-center justify-between gap-2 flex-wrap shadow-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setFound(null);
                    setError('');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0B2545] hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {isNe ? 'अर्को खोज्नुहोस्' : 'Search Again'}
                </button>
                <span
                  className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                    found.result.isPassed
                      ? 'bg-emerald-100 text-[#047857]'
                      : 'bg-red-100 text-[#B91C1C]'
                  }`}
                >
                  {found.result.result || '-'}
                </span>
                <span className="text-xs sm:text-sm font-bold text-[#0B2545]">
                  {found.result.student.name}
                </span>
                <span className="text-xs text-[#64748B] tabular-nums">
                  {found.result.grade === 'NG'
                    ? `NG • CGPA - (${found.result.percent.toFixed(1)}%)`
                    : `GPA ${formatGP(found.result.gpa, found.result.grade, 2)} (${found.result.percent.toFixed(1)}%)`}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {(['A', 'B', 'C'] as GradeSheetFormat[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormat(f)}
                    className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                      format === f
                        ? 'bg-[#0B2545] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {f}
                  </button>
                ))}
                <ResultShareButtons
                  lang={lang}
                  url={studentShareUrl}
                  shareText={studentShareText}
                  compact
                />
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#0d655e] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {isNe ? 'प्रिन्ट / PDF' : 'Print / PDF'}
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
                assets.studentPhotos[`${found.sheet.id}::${found.result.student.id}`] ||
                found.result.student.photo
              }
              signatureImages={assets.signatureImages}
            />
          </div>
        )}
      </main>

      <footer className="no-print border-t border-[#CBD5E1] bg-white py-3 px-4 text-center text-[11px] text-[#64748B]">
        {school.name} • {school.address}
      </footer>
    </div>
  );
};
