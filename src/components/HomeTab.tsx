import React, { useState } from 'react';
import {
  BookOpen,
  Cloud,
  FileCode2,
  FileSpreadsheet,
  FolderArchive,
  GraduationCap,
  ImagePlus,
  Lock,
  Plus,
  Printer,
  Settings,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  ComputedSheet,
  FeedbackMode,
  GradingMode,
  Language,
  LookupMode,
  ProducerPosition,
  ResultSheet,
  SchoolMeta,
  TabId,
} from '../types';
import { t } from '../lib/i18n';
import { getActiveScale } from '../lib/grading';
import { FALLBACK_ICON_URL, LOCKED_PRODUCER_NAME, fileToSignatureDataUrl } from '../lib/assets';

interface HomeTabProps {
  lang: Language;
  school: SchoolMeta;
  sheet: ResultSheet;
  computed: ComputedSheet;
  producerSrc: string;
  signatureImages?: Record<string, string>;
  canEdit: boolean;
  canUploadSignatures?: boolean;
  onUpdateSettings: (patch: Partial<ResultSheet['settings']>) => void;
  onUpdateSchool: (patch: Partial<SchoolMeta>) => void;
  onApplySectionToAll?: (section: string) => void;
  onSetSignatureImage: (index: number, dataUrl: string | undefined) => void;
  onOpenSubjects: () => void;
  onNavigateTab: (tab: TabId) => void;
  onExportExcel: () => void;
  onDownloadSingleHtml: () => void;
  onDownloadProjectZip: () => void;
  onSyncNow: () => void;
  onSignIn: () => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  lang,
  school,
  sheet,
  computed,
  producerSrc,
  signatureImages,
  canEdit,
  canUploadSignatures = true,
  onUpdateSettings,
  onUpdateSchool,
  onApplySectionToAll,
  onSetSignatureImage,
  onOpenSubjects,
  onNavigateTab,
  onExportExcel,
  onDownloadSingleHtml,
  onDownloadProjectZip,
  onSyncNow,
  onSignIn,
}) => {
  const { settings } = sheet;
  const { stats } = computed;
  const scale = getActiveScale(settings.gradingMode, settings.passPercent);
  const [newYear, setNewYear] = useState('');
  const [newSection, setNewSection] = useState('');

  const pos: ProducerPosition = settings.producerPosition === 'left' ? 'left' : 'right';

  const producerCard = (
    <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 flex flex-col items-center text-center shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
      <div
        className="w-28 h-32 rounded-lg overflow-hidden border-2 border-[#0B2545]/20 bg-slate-100 mb-3 select-none"
        onContextMenu={(e) => e.preventDefault()}
      >
        <img
          src={producerSrc}
          alt={settings.producerName || 'Producer'}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = FALLBACK_ICON_URL;
          }}
          className="w-full h-full object-cover select-none pointer-events-none"
        />
      </div>
      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#B88322]">
        Prepared By
      </div>
      <div className="text-sm font-bold text-[#0B2545] mt-0.5">
        {LOCKED_PRODUCER_NAME}
      </div>
      <div className="text-xs text-[#64748B] mt-1">{settings.schoolName}</div>
      <div className="mt-2.5 inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#92400E] bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
        <Lock className="w-3 h-3" />
        {lang === 'ne' ? 'स्थायी फोटो (लक)' : 'Locked Photo'}
      </div>
    </div>
  );

  const mainContent = (
    <div className="space-y-4 min-w-0">
      {!canEdit && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[#92400E]">
            <Lock className="w-4 h-4 shrink-0" />
            <span>{t(lang, 'adminAccessNotice')}</span>
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="px-3 py-1.5 rounded-lg bg-[#B88322] text-white text-xs font-semibold hover:bg-[#9c6f1c] cursor-pointer"
          >
            {t(lang, 'signInAdmin')}
          </button>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: t(lang, 'totalStudents'), value: stats.totalStudents, icon: Users, color: 'text-[#0B2545]' },
          { label: t(lang, 'passedStudents'), value: stats.passed, icon: GraduationCap, color: 'text-[#047857]' },
          { label: t(lang, 'failedStudents'), value: stats.failed, icon: X, color: 'text-[#B91C1C]' },
          { label: t(lang, 'passRate'), value: `${stats.passRate}%`, icon: Trophy, color: 'text-[#0F766E]' },
          { label: t(lang, 'avgGpa'), value: stats.avgGpa.toFixed(2), icon: BookOpen, color: 'text-[#0B2545]' },
          { label: t(lang, 'highestGpa'), value: stats.highestGpa.toFixed(2), icon: Trophy, color: 'text-[#B88322]' },
        ].map((k, idx) => (
          <div
            key={idx}
            className="bg-white border border-[#CBD5E1] rounded-xl p-3.5 shadow-[0_1px_2px_rgba(11,37,69,0.04)]"
          >
            <div className="flex items-center justify-between text-[#64748B] text-[11px] font-medium mb-1">
              <span>{k.label}</span>
              <k.icon className="w-3.5 h-3.5 opacity-70" />
            </div>
            <div className={`text-xl font-bold tabular-nums ${k.color}`}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
        <div className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2.5">
          {t(lang, 'quickActions')}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('ledger')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#133B6B] cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            {t(lang, 'tab_ledger')}
          </button>
          <button
            type="button"
            onClick={onOpenSubjects}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#0d655e] cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            {t(lang, 'manageSubjects')}
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('gradesheet')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white text-[#0B2545] border border-[#CBD5E1] text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {t(lang, 'tab_gradesheet')}
          </button>
          <button
            type="button"
            onClick={onSyncNow}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white text-[#0F766E] border border-[#0F766E]/40 text-xs font-semibold hover:bg-teal-50 cursor-pointer"
          >
            <Cloud className="w-3.5 h-3.5" />
            {t(lang, 'syncNow')}
          </button>
          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white text-emerald-700 border border-emerald-200 text-xs font-semibold hover:bg-emerald-50 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            {t(lang, 'exportExcel')}
          </button>
          <button
            type="button"
            disabled
            aria-disabled="true"
            title={lang === 'ne' ? 'index.html डाउनलोड लक गरिएको छ' : 'index.html download is locked'}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 text-slate-500 border border-slate-200 text-xs font-semibold cursor-not-allowed opacity-80"
          >
            <Lock className="w-3.5 h-3.5" />
            {lang === 'ne' ? 'index.html (लक)' : 'index.html (Locked)'}
          </button>
          <button
            type="button"
            disabled
            aria-disabled="true"
            title={lang === 'ne' ? 'Project ZIP डाउनलोड लक गरिएको छ' : 'Project ZIP download is locked'}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 text-slate-500 border border-slate-200 text-xs font-semibold cursor-not-allowed opacity-80"
          >
            <Lock className="w-3.5 h-3.5" />
            {lang === 'ne' ? 'Project ZIP (लक)' : 'Project ZIP (Locked)'}
          </button>
        </div>
      </div>

      {/* School & Exam Settings */}
      <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
        <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
          <div className="flex items-center gap-2 text-[#0B2545]">
            <Settings className="w-4 h-4" />
            <h2 className="text-sm sm:text-base font-bold">{t(lang, 'schoolExamSettings')}</h2>
          </div>
          <button
            type="button"
            onClick={onOpenSubjects}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EAF0F7] text-[#0B2545] text-xs font-semibold hover:bg-[#dce6f2] cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            {t(lang, 'manageSubjects')} ({sheet.subjects.filter((s) => s.active).length}/{sheet.subjects.length})
          </button>
        </div>

        <fieldset disabled={!canEdit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs sm:text-sm disabled:opacity-75">
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'schoolName')}</label>
            <input
              type="text"
              value={settings.schoolName}
              onChange={(e) => {
                onUpdateSettings({ schoolName: e.target.value });
                onUpdateSchool({ name: e.target.value });
              }}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'schoolMotto')}</label>
            <input
              type="text"
              value={settings.motto}
              onChange={(e) => {
                onUpdateSettings({ motto: e.target.value });
                onUpdateSchool({ motto: e.target.value });
              }}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'schoolAddress')}</label>
            <input
              type="text"
              value={settings.address}
              onChange={(e) => {
                onUpdateSettings({ address: e.target.value });
                onUpdateSchool({ address: e.target.value });
              }}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'schoolPhone')}</label>
            <input
              type="text"
              value={settings.phone}
              onChange={(e) => {
                onUpdateSettings({ phone: e.target.value });
                onUpdateSchool({ phone: e.target.value });
              }}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'schoolEmail')}</label>
            <input
              type="email"
              value={settings.email}
              onChange={(e) => {
                onUpdateSettings({ email: e.target.value });
                onUpdateSchool({ email: e.target.value });
              }}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'academicYear')}</label>
            <select
              value={settings.academicYear}
              onChange={(e) => onUpdateSettings({ academicYear: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            >
              {Array.from(new Set([...(school.academicYears || []), settings.academicYear])).map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'examination')}</label>
            <input
              type="text"
              value={settings.examination}
              onChange={(e) => onUpdateSettings({ examination: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'gradeClass')}</label>
            <input
              type="text"
              value={settings.gradeClass}
              onChange={(e) => onUpdateSettings({ gradeClass: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'schoolDays')}</label>
            <input
              type="number"
              value={settings.schoolDays}
              onChange={(e) => onUpdateSettings({ schoolDays: Number(e.target.value) || 0 })}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'presentDays')}</label>
            <input
              type="number"
              min={0}
              placeholder={lang === 'ne' ? 'जस्तै: 210' : 'e.g. 210'}
              value={settings.presentDays ?? ''}
              onChange={(e) =>
                onUpdateSettings({
                  presentDays: e.target.value === '' ? '' : Number(e.target.value),
                })
              }
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'passPercent')}</label>
            <input
              type="number"
              min={1}
              max={100}
              value={settings.passPercent}
              onChange={(e) => onUpdateSettings({ passPercent: Number(e.target.value) || 35 })}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'resultDate')}</label>
            <input
              type="text"
              value={settings.resultDate}
              onChange={(e) => onUpdateSettings({ resultDate: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'gradingMode')}</label>
            <select
              value={settings.gradingMode}
              onChange={(e) => onUpdateSettings({ gradingMode: e.target.value as GradingMode })}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            >
              <option value="cdc35">{t(lang, 'cdc35Mode')}</option>
              <option value="excel35">{t(lang, 'excel35Mode')}</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'feedbackMode')}</label>
            <select
              value={settings.feedbackMode}
              onChange={(e) => onUpdateSettings({ feedbackMode: Number(e.target.value) as FeedbackMode })}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            >
              <option value={1}>{t(lang, 'feedbackStandard')}</option>
              <option value={2}>{t(lang, 'feedbackEditable')}</option>
              <option value={3}>{t(lang, 'feedbackEmpty')}</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'lookupMode')}</label>
            <select
              value={settings.lookupMode}
              onChange={(e) => onUpdateSettings({ lookupMode: e.target.value as LookupMode })}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            >
              <option value="easy">{t(lang, 'lookupEasy')}</option>
              <option value="strict">{t(lang, 'lookupStrict')}</option>
            </select>
          </div>
          <div>
            <label className="flex items-center gap-1 text-[11px] font-semibold text-[#64748B] mb-1">
              <span>{t(lang, 'producerName')}</span>
              <Lock className="w-3 h-3 text-[#B88322]" aria-hidden="true" />
            </label>
            <input
              type="text"
              value={LOCKED_PRODUCER_NAME}
              readOnly
              disabled
              aria-readonly="true"
              title={lang === 'ne' ? 'निर्माताको नाम स्थायी रूपमा लक गरिएको छ' : 'Producer name is permanently locked'}
              className="w-full px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50/60 text-[#0B2545] font-semibold cursor-not-allowed select-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'producerPosition')}</label>
            <select
              value={settings.producerPosition === 'left' ? 'left' : 'right'}
              onChange={(e) => {
                const v: ProducerPosition = e.target.value === 'left' ? 'left' : 'right';
                onUpdateSettings({ producerPosition: v });
                onUpdateSchool({ producerPosition: v });
              }}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
            >
              <option value="right">{t(lang, 'posRight')}</option>
              <option value="left">{t(lang, 'posLeft')}</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showLogo}
                onChange={(e) => onUpdateSettings({ showLogo: e.target.checked })}
                className="rounded border-slate-300"
              />
              {t(lang, 'showLogo')}
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showStudentImage}
                onChange={(e) => onUpdateSettings({ showStudentImage: e.target.checked })}
                className="rounded border-slate-300"
              />
              {t(lang, 'showStudentPhoto')}
            </label>
            {settings.gradingMode === 'cdc35' && (
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.cdcSeparateCheck}
                  onChange={(e) => onUpdateSettings({ cdcSeparateCheck: e.target.checked })}
                  className="rounded border-slate-300"
                />
                {t(lang, 'cdcSeparateCheck')}
              </label>
            )}
          </div>
        </fieldset>
      </div>

      {/* Years, Sections & Signatures */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
          <h3 className="text-sm font-bold text-[#0B2545] mb-3">{t(lang, 'signatures')}</h3>
          <div className="space-y-3">
            {[0, 1, 2].map((i) => {
              const fallbackTitles = ['Class Teacher', 'Exam Head', 'Principal'];
              const sig = {
                name: settings.signatures?.[i]?.name || '',
                designation: settings.signatures?.[i]?.designation || fallbackTitles[i],
              };
              const sigImg = signatureImages?.[String(i)];
              const updateSlot = (patch: Partial<{ name: string; designation: string }>) => {
                const next = [0, 1, 2].map((idx) => ({
                  name: settings.signatures?.[idx]?.name || '',
                  designation: settings.signatures?.[idx]?.designation || fallbackTitles[idx],
                }));
                next[i] = { ...next[i], ...patch };
                onUpdateSettings({ signatures: next });
              };
              return (
                <div
                  key={i}
                  className="p-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] space-y-2"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      disabled={!canEdit}
                      placeholder={t(lang, 'nameLabel')}
                      value={sig.name}
                      onChange={(e) => updateSlot({ name: e.target.value })}
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-[#CBD5E1] bg-white disabled:opacity-70"
                    />
                    <input
                      type="text"
                      disabled={!canEdit}
                      placeholder={t(lang, 'designationLabel')}
                      value={sig.designation}
                      onChange={(e) => updateSlot({ designation: e.target.value })}
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-[#CBD5E1] bg-white disabled:opacity-70"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="h-10 min-w-[130px] max-w-[190px] flex-1 px-2 rounded border border-dashed border-[#CBD5E1] bg-white flex items-center justify-center overflow-hidden">
                      {sigImg ? (
                        <img
                          src={sigImg}
                          alt={`${sig.designation} signature`}
                          className="max-h-9 max-w-full object-contain mix-blend-multiply"
                        />
                      ) : (
                        <span className="text-[10.5px] text-slate-400">
                          {lang === 'ne' ? 'हस्ताक्षर अपलोड छैन' : 'No signature uploaded'}
                        </span>
                      )}
                    </div>
                    {canUploadSignatures ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0B2545] text-white text-[11px] font-semibold cursor-pointer hover:bg-[#133B6B]">
                          <ImagePlus className="w-3.5 h-3.5" />
                          {sigImg
                            ? lang === 'ne'
                              ? 'बदल्नुहोस्'
                              : 'Change'
                            : lang === 'ne'
                              ? 'हस्ताक्षर अपलोड'
                              : 'Upload'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              try {
                                const dataUrl = await fileToSignatureDataUrl(file);
                                onSetSignatureImage(i, dataUrl);
                              } catch {
                                // ignore invalid image
                              }
                            }}
                          />
                        </label>
                        {sigImg && (
                          <button
                            type="button"
                            onClick={() => onSetSignatureImage(i, undefined)}
                            className="p-1.5 rounded-lg border border-red-200 text-[#B91C1C] bg-white hover:bg-red-50 cursor-pointer"
                            title={lang === 'ne' ? 'हस्ताक्षर हटाउनुहोस्' : 'Remove signature'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-50 border border-amber-200 text-[10.5px] font-semibold text-[#92400E]">
                        <Lock className="w-3 h-3" />
                        {lang === 'ne' ? 'Admin लगइन आवश्यक' : 'Admin login required'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-[10.5px] text-[#64748B]">
            {lang === 'ne'
              ? 'सुझाव: सेतो वा पारदर्शी (PNG) ब्याकग्राउन्डको हस्ताक्षर फोटो अपलोड गर्दा ग्रेड सिटमा अझ सफा देखिन्छ।'
              : 'Tip: PNG or clean white-background signature images look sharpest on printed Grade Sheets.'}
          </p>
        </div>

        <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
          <h3 className="text-sm font-bold text-[#0B2545] mb-3">{t(lang, 'manageYearsSections')}</h3>
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-semibold text-[#64748B] mb-1.5">{t(lang, 'academicYear')}</div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {(school.academicYears || []).map((yr) => (
                  <span key={yr} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EAF0F7] text-[#0B2545] text-xs font-medium">
                    {yr}
                    {canEdit && (school.academicYears || []).length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSchool({
                            academicYears: (school.academicYears || []).filter((x) => x !== yr),
                          })
                        }
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
              {canEdit && (
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="e.g. 2084"
                    value={newYear}
                    onChange={(e) => setNewYear(e.target.value)}
                    className="flex-1 px-2.5 py-1 text-xs rounded-lg border border-[#CBD5E1]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = newYear.trim();
                      if (!val) return;
                      if (!(school.academicYears || []).includes(val)) {
                        onUpdateSchool({ academicYears: [...(school.academicYears || []), val] });
                      }
                      setNewYear('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B2545] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    {t(lang, 'addYear')}
                  </button>
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="text-[11px] font-semibold text-[#64748B]">{t(lang, 'section')}</div>
                {(() => {
                  const counts: Record<string, number> = {};
                  sheet.students.forEach((st) => {
                    const key = String(st.section || '').trim() || '__none__';
                    counts[key] = (counts[key] || 0) + 1;
                  });
                  const summary = Object.entries(counts)
                    .map(([k, n]) => `${k === '__none__' ? (lang === 'ne' ? 'छैन' : 'None') : k}: ${n}`)
                    .join(', ');
                  return summary ? (
                    <span className="text-[10px] text-[#64748B] tabular-nums">{summary}</span>
                  ) : null;
                })()}
              </div>

              <div className="flex flex-wrap gap-1.5 mb-2.5">
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => canEdit && onUpdateSettings({ defaultSection: '' })}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs font-medium transition-colors ${
                    String(settings.defaultSection || '').trim() === ''
                      ? 'bg-[#0B2545] text-white border-[#0B2545]'
                      : 'bg-slate-50 text-slate-700 border-[#CBD5E1] hover:bg-slate-100'
                  } ${canEdit ? 'cursor-pointer' : 'opacity-80 cursor-default'}`}
                >
                  {t(lang, 'noSection')}
                </button>
                {(school.sections || []).map((sec) => {
                  const isActive = String(settings.defaultSection || '').trim() === sec;
                  return (
                    <span
                      key={sec}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-medium transition-colors ${
                        isActive
                          ? 'bg-[#0F766E] text-white border-[#0F766E]'
                          : 'bg-teal-50 text-[#0F766E] border-teal-200'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => canEdit && onUpdateSettings({ defaultSection: sec })}
                        className={canEdit ? 'cursor-pointer' : 'cursor-default'}
                      >
                        {sec}
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            const remaining = (school.sections || []).filter((x) => x !== sec);
                            onUpdateSchool({ sections: remaining });
                            if (String(settings.defaultSection || '').trim() === sec) {
                              onUpdateSettings({ defaultSection: '' });
                            }
                          }}
                          className={`${
                            isActive ? 'text-teal-100 hover:text-white' : 'text-slate-400 hover:text-red-600'
                          } cursor-pointer`}
                          title={t(lang, 'delete')}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  );
                })}
              </div>

              <div className="mb-2.5 p-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-[11px] font-semibold text-[#475569] whitespace-nowrap">
                    {t(lang, 'classSection')}:
                  </label>
                  <select
                    disabled={!canEdit}
                    value={String(settings.defaultSection || '').trim()}
                    onChange={(e) => onUpdateSettings({ defaultSection: e.target.value })}
                    className="flex-1 min-w-[130px] px-2 py-1 text-xs rounded-lg border border-[#CBD5E1] bg-white disabled:opacity-75"
                  >
                    <option value="">{t(lang, 'noSection')}</option>
                    {Array.from(
                      new Set(
                        [
                          ...(school.sections || []),
                          String(settings.defaultSection || '').trim(),
                        ].filter(Boolean)
                      )
                    ).map((sec) => (
                      <option key={sec} value={sec}>
                        {sec}
                      </option>
                    ))}
                  </select>
                  {canEdit && onApplySectionToAll && sheet.students.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onApplySectionToAll(String(settings.defaultSection || '').trim())}
                      className="px-2.5 py-1 rounded-lg bg-[#0B2545] text-white text-[11px] font-semibold hover:bg-[#133B6B] cursor-pointer whitespace-nowrap"
                    >
                      {t(lang, 'applyToAllStudents')} ({sheet.students.length})
                    </button>
                  )}
                </div>
              </div>

              {canEdit && (
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="e.g. D"
                    value={newSection}
                    onChange={(e) => setNewSection(e.target.value)}
                    className="flex-1 px-2.5 py-1 text-xs rounded-lg border border-[#CBD5E1]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = newSection.trim();
                      if (!val) return;
                      if (!(school.sections || []).includes(val)) {
                        onUpdateSchool({ sections: [...(school.sections || []), val] });
                      }
                      setNewSection('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0F766E] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    {t(lang, 'addSection')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Live Final Grade Distribution & Editable Remarks */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 shadow-[0_1px_2px_rgba(11,37,69,0.04)] overflow-x-auto">
          <h3 className="text-sm font-bold text-[#0B2545] mb-3">{t(lang, 'finalGradeSummary')}</h3>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#EAF0F7] text-[#0B2545]">
                <th className="border border-[#CBD5E1] px-2 py-1.5">Percentage</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5">Grade</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5">CGPA</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5 text-left">Remarks</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5">Students</th>
              </tr>
            </thead>
            <tbody>
              {scale.map((row) => {
                const count = stats.gradeCounts[row.grade] || 0;
                const isNg = row.grade === 'NG';
                return (
                  <tr
                    key={row.grade}
                    className={isNg ? 'bg-red-50/60' : count > 0 ? 'bg-slate-50/70' : ''}
                  >
                    <td className="border border-[#E2E8F0] px-2 py-1 text-center tabular-nums">
                      {row.range}
                    </td>
                    <td
                      className={`border border-[#E2E8F0] px-2 py-1 font-bold text-center ${
                        isNg ? 'text-[#B91C1C]' : 'text-[#0B2545]'
                      }`}
                    >
                      {row.grade}
                    </td>
                    <td className="border border-[#E2E8F0] px-2 py-1 text-center tabular-nums font-semibold">
                      {isNg ? '-' : row.gp.toFixed(1)}
                    </td>
                    <td className={`border border-[#E2E8F0] px-2 py-1 ${isNg ? 'text-[#B91C1C] font-medium' : ''}`}>
                      {row.label}
                    </td>
                    <td className={`border border-[#E2E8F0] px-2 py-1 text-center font-bold tabular-nums ${isNg && count > 0 ? 'text-[#B91C1C]' : 'text-[#0F766E]'}`}>
                      {count}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 shadow-[0_1px_2px_rgba(11,37,69,0.04)] overflow-x-auto">
          <h3 className="text-sm font-bold text-[#0B2545] mb-3">{t(lang, 'remarksTable')}</h3>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#EAF0F7] text-[#0B2545]">
                <th className="border border-[#CBD5E1] px-2 py-1.5 w-12">Grade</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5 w-16">Min GPA</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5 text-left">Standard</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5 text-left">Editable Remark</th>
              </tr>
            </thead>
            <tbody>
              {settings.remarks.map((rm, i) => (
                <tr key={i}>
                  <td className="border border-[#E2E8F0] px-2 py-1 text-center font-bold text-[#0B2545]">
                    {rm.grade}
                  </td>
                  <td className="border border-[#E2E8F0] px-2 py-1 text-center tabular-nums">
                    {Number(rm.minGpa).toFixed(1)}
                  </td>
                  <td className="border border-[#E2E8F0] px-2 py-1 text-[#64748B]">{rm.standard}</td>
                  <td className="border border-[#E2E8F0] p-0.5">
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={rm.editable}
                      onChange={(e) => {
                        const next = [...settings.remarks];
                        next[i] = { ...next[i], editable: e.target.value };
                        onUpdateSettings({ remarks: next });
                      }}
                      className="w-full px-2 py-1 text-xs rounded border border-transparent focus:border-[#0B2545]/40 focus:outline-none disabled:opacity-70"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div
        className={`grid gap-4 items-start ${
          pos === 'left'
            ? 'grid-cols-1 lg:grid-cols-[220px_1fr]'
            : 'grid-cols-1 lg:grid-cols-[1fr_220px]'
        }`}
      >
        {pos === 'left' && producerCard}
        <div className="min-w-0">{mainContent}</div>
        {pos === 'right' && producerCard}
      </div>
    </div>
  );
};
