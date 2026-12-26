import React from 'react';
import { ImagePlus, RotateCcw, Trash2, User } from 'lucide-react';
import { Language, LocalAssets, ResultSheet } from '../types';
import { t } from '../lib/i18n';

interface ImagesTabProps {
  lang: Language;
  sheet: ResultSheet;
  assets: LocalAssets;
  logoSrc: string;
  producerSrc: string;
  canEdit: boolean;
  onSetSchoolLogo: (dataUrl: string | undefined) => void;
  onSetProducerPhoto: (dataUrl: string | undefined) => void;
  onSetStudentPhoto: (studentId: string, dataUrl: string) => void;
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
  onSetSchoolLogo,
  onSetProducerPhoto,
  onSetStudentPhoto,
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
              (e.currentTarget as HTMLImageElement).src = '/icon.svg';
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

        {/* Producer Photo */}
        <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(11,37,69,0.04)] flex flex-col items-center text-center">
          <h3 className="text-sm font-bold text-[#0B2545] mb-3">{t(lang, 'producerPhotoTitle')}</h3>
          <img
            src={producerSrc}
            alt="Producer"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = '/icon.svg';
            }}
            className="w-28 h-32 object-cover rounded-xl border border-[#CBD5E1] bg-slate-50 mb-3"
          />
          <div className="flex flex-wrap justify-center gap-2 mb-3">
            {canEdit && (
              <>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold cursor-pointer hover:bg-[#0d655e]">
                  <ImagePlus className="w-3.5 h-3.5" />
                  {t(lang, 'upload')}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handlePick(e, (url) => onSetProducerPhoto(url), 420)}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => onSetProducerPhoto(undefined)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t(lang, 'restoreDefault')}
                </button>
              </>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#64748B] font-medium">{t(lang, 'producerPosition')}:</span>
            <select
              disabled={!canEdit}
              value={sheet.settings.producerPosition}
              onChange={(e) =>
                onUpdateSettings({
                  producerPosition: e.target.value as ResultSheet['settings']['producerPosition'],
                })
              }
              className="px-2 py-1 rounded border border-[#CBD5E1] bg-white"
            >
              <option value="left">{t(lang, 'posLeft')}</option>
              <option value="right">{t(lang, 'posRight')}</option>
              <option value="hide">{t(lang, 'posHide')}</option>
            </select>
          </div>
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
