import React from 'react';
import { ImagePlus, Lock, RotateCcw, Trash2, User } from 'lucide-react';
import { Language, LocalAssets, ResultSheet } from '../types';
import { t } from '../lib/i18n';
import { FALLBACK_ICON_URL, fileToSignatureDataUrl } from '../lib/assets';

interface ImagesTabProps {
  lang: Language;
  sheet: ResultSheet;
  assets: LocalAssets;
  logoSrc: string;
  producerSrc: string;
  canEdit: boolean;
  canUploadSignatures?: boolean;
  onSetSchoolLogo: (dataUrl: string | undefined) => void;
  onSetStudentPhoto: (studentId: string, dataUrl: string) => void;
  onSetSignatureImage: (index: number, dataUrl: string | undefined) => void;
  onUpdateSettings: (patch: Partial<ResultSheet['settings']>) => void;
}

async function fileToResizedDataUrl(file: File, maxSize = 420): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const ImagesTab: React.FC<ImagesTabProps> = ({
  lang,
  sheet,
  assets,
  logoSrc,
  producerSrc,
  canEdit,
  canUploadSignatures = true,
  onSetSchoolLogo,
  onSetStudentPhoto,
  onSetSignatureImage,
  onUpdateSettings,
}) => {
  const handlePick = async (
    e: React.ChangeEvent<HTMLInputElement>,
    cb: (dataUrl: string) => void,
    maxSize = 420
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToResizedDataUrl(file, maxSize);
    cb(dataUrl);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* School Logo */}
        <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(11,37,69,0.04)] flex flex-col items-center text-center">
          <h3 className="text-sm font-bold text-[#0B2545] mb-3">{t(lang, 'schoolLogoTitle')}</h3>
          <img
            src={logoSrc}
            alt="School Logo"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = FALLBACK_ICON_URL;
            }}
            className="w-28 h-28 object-cover rounded-xl border border-[#CBD5E1] bg-slate-50 mb-3"
          />
          <div className="flex flex-wrap justify-center gap-2">
            {canEdit && (
              <>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold cursor-pointer hover:bg-[#133B6B]">
                  <ImagePlus className="w-3.5 h-3.5" />
                  {t(lang, 'upload')}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handlePick(e, (url) => onSetSchoolLogo(url), 400)}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => onSetSchoolLogo(undefined)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t(lang, 'restoreDefault')}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Producer Photo — Permanently Locked */}
        <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(11,37,69,0.04)] flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-1.5 mb-3">
            <h3 className="text-sm font-bold text-[#0B2545]">{t(lang, 'producerPhotoTitle')}</h3>
            <Lock className="w-3.5 h-3.5 text-[#B88322]" aria-hidden="true" />
          </div>
          <div
            className="w-28 h-32 rounded-xl border-2 border-[#0B2545]/25 bg-slate-50 overflow-hidden mb-3 select-none"
            onContextMenu={(e) => e.preventDefault()}
          >
            <img
              src={producerSrc}
              alt="Producer"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = FALLBACK_ICON_URL;
              }}
              className="w-full h-full object-cover select-none pointer-events-none"
            />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-[#92400E] text-[11px] font-semibold mb-3">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>
              {lang === 'ne'
                ? 'स्थायी फोटो — सम्पादन वा परिवर्तन गर्न मिल्दैन'
                : 'Locked photo — cannot be edited or replaced'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#64748B] font-medium">{t(lang, 'producerPosition')}:</span>
            <select
              disabled={!canEdit}
              value={sheet.settings.producerPosition === 'left' ? 'left' : 'right'}
              onChange={(e) =>
                onUpdateSettings({
                  producerPosition: e.target.value === 'left' ? 'left' : 'right',
                })
              }
              className="px-2 py-1 rounded border border-[#CBD5E1] bg-white"
            >
              <option value="left">{t(lang, 'posLeft')}</option>
              <option value="right">{t(lang, 'posRight')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Signatory Signatures (Class Teacher, Exam Head, Principal) */}
      <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
        <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
          <h3 className="text-sm font-bold text-[#0B2545]">
            {lang === 'ne'
              ? 'हस्ताक्षरकर्ताहरूको हस्ताक्षर (Class Teacher / Exam Head / Principal)'
              : 'Signatory Signatures (Class Teacher / Exam Head / Principal)'}
          </h3>
          <p className="text-[11px] text-[#64748B]">
            {lang === 'ne'
              ? 'सबै ग्रेड सिट र प्रिन्टमा स्वतः देखिन्छ (IndexedDB मा सुरक्षित)'
              : 'Automatically shown on all Grade Sheets & prints (saved in IndexedDB)'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => {
            const fallbackTitles = ['Class Teacher', 'Exam Head', 'Principal'];
            const sig = {
              name: sheet.settings.signatures?.[i]?.name || '',
              designation: sheet.settings.signatures?.[i]?.designation || fallbackTitles[i],
            };
            const sigImg = assets.signatureImages?.[String(i)];
            return (
              <div
                key={i}
                className="border border-[#E2E8F0] rounded-xl p-3 bg-[#F8FAFC] flex flex-col items-center text-center"
              >
                <div className="text-xs font-bold text-[#0B2545]">{sig.designation}</div>
                <div className="text-[11px] text-[#64748B] mb-2">{sig.name || '—'}</div>
                <div className="w-full h-16 rounded-lg border border-dashed border-[#CBD5E1] bg-white flex items-center justify-center px-2 mb-2.5 overflow-hidden">
                  {sigImg ? (
                    <img
                      src={sigImg}
                      alt={`${sig.designation} signature`}
                      className="max-h-14 max-w-full object-contain mix-blend-multiply"
                    />
                  ) : (
                    <span className="text-[11px] text-slate-400">
                      {lang === 'ne' ? 'हस्ताक्षर अपलोड छैन' : 'No signature yet'}
                    </span>
                  )}
                </div>
                {canUploadSignatures ? (
                  <div className="flex items-center gap-1.5">
                    <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold cursor-pointer hover:bg-[#133B6B]">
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
                            // ignore invalid file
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
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-50 border border-amber-200 text-[11px] font-semibold text-[#92400E]">
                    <Lock className="w-3 h-3" />
                    {lang === 'ne' ? 'Admin लगइन आवश्यक' : 'Admin login required'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Student Photos Grid */}
      <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
        <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
          <h3 className="text-sm font-bold text-[#0B2545]">{t(lang, 'studentPhotosTitle')}</h3>
          <p className="text-[11px] text-[#64748B]">
            Stored safely in IndexedDB (keeps Firestore fast & under 1MB limits).
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3">
          {sheet.students.map((st) => {
            const photo = assets.studentPhotos[`${sheet.id}::${st.id}`] || st.photo;
            return (
              <div key={st.id} className="border border-[#E2E8F0] rounded-lg p-2.5 flex flex-col items-center text-center">
                <div className="w-16 h-20 rounded bg-slate-100 border border-[#CBD5E1] overflow-hidden flex items-center justify-center mb-2">
                  {photo ? (
                    <img src={photo} alt={st.name} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-6 h-6 text-slate-400" />
                  )}
                </div>
                <div className="text-[11px] font-bold text-[#0B2545] line-clamp-1 w-full">
                  {st.sn}. {st.name}
                </div>
                {canEdit && (
                  <div className="flex items-center gap-1 mt-1.5">
                    <label className="px-2 py-0.5 rounded bg-[#EAF0F7] text-[#0B2545] text-[10px] font-semibold cursor-pointer hover:bg-[#dce6f2]">
                      {photo ? 'Change' : 'Upload'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handlePick(e, (url) => onSetStudentPhoto(st.id, url), 260)}
                      />
                    </label>
                    {photo && (
                      <button
                        type="button"
                        onClick={() => onSetStudentPhoto(st.id, '')}
                        className="p-0.5 rounded text-[#B91C1C] hover:bg-red-50 cursor-pointer"
                        title={t(lang, 'removePhoto')}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
