import React from 'react';
import { BookOpen, CheckCircle2, Cloud, Printer, ShieldCheck } from 'lucide-react';
import { Language } from '../types';
import { EXCEL_SCALE, getCDCScale } from '../lib/grading';
import { resolveAssetUrl } from '../lib/assets';

export const GuideTab: React.FC<{ lang: Language }> = ({ lang }) => {
  const isNe = lang === 'ne';

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#CBD5E1] rounded-xl p-5 shadow-[0_1px_2px_rgba(11,37,69,0.04)] space-y-3">
        <div className="flex items-center gap-2 text-[#0B2545]">
          <BookOpen className="w-5 h-5" />
          <h2 className="text-base font-bold">
            {isNe ? 'आदर्श नतिजा व्यवस्थापन प्रणाली — प्रयोग निर्देशिका' : 'Aadrash Result Management System — Quick Guide'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
            <div className="flex items-center gap-1.5 font-bold text-[#0F766E] mb-1">
              <Cloud className="w-4 h-4" />
              {isNe ? '१. अफलाइन र क्लाउड सिङ्क' : '1. Offline & Cloud Sync'}
            </div>
            <p className="text-[#475569] leading-relaxed">
              {isNe
                ? 'हरेक परिवर्तन पहिले IndexedDB (तपाईंको डिभाइस) मा तुरुन्त सेभ हुन्छ। Admin Google लगइन भएपछि र इन्टरनेट उपलब्ध हुँदा स्वतः Firebase Firestore मा सिङ्क हुन्छ।'
                : 'Every edit is immediately stored in IndexedDB on your device. When signed in as Admin and online, pending updates automatically sync to Firebase Firestore.'}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
            <div className="flex items-center gap-1.5 font-bold text-[#0B2545] mb-1">
              <ShieldCheck className="w-4 h-4" />
              {isNe ? '२. सुरक्षा र ब्याकअप' : '2. Security & Backups'}
            </div>
            <p className="text-[#475569] leading-relaxed">
              {isNe
                ? 'सामान्य प्रयोगकर्ताले नतिजा हेर्न मात्र सक्छन्। Admin लगइन बिना क्लाउड डाटा सम्पादन हुँदैन। नियमित JSON, Excel (.xlsx) र ZIP ब्याकअप डाउनलोड राख्नुहोस्।'
                : 'Public viewers have read-only access to published results. Cloud edits require verified Admin Google login. Download regular JSON, Excel, or ZIP backups.'}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
            <div className="flex items-center gap-1.5 font-bold text-[#B88322] mb-1">
              <Printer className="w-4 h-4" />
              {isNe ? '३. A4 प्रिन्ट र पोर्टल' : '3. A4 Print & Portal'}
            </div>
            <p className="text-[#475569] leading-relaxed">
              {isNe
                ? 'ग्रेड सिट A, B र C ढाँचामा सिधै A4 पेपरमा प्रिन्ट गर्न वा PDF सेभ गर्न मिल्छ। Print गर्दा सबै Menu र Button स्वतः लुक्छन्।'
                : 'Print individual or batch Grade Sheets (Formats A, B, C) cleanly on A4 paper. Navigation bars and buttons are automatically hidden during printing.'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 shadow-[0_1px_2px_rgba(11,37,69,0.04)] overflow-x-auto">
          <h3 className="text-sm font-bold text-[#0B2545] mb-2">
            {isNe ? 'नयाँ SEE / CDC ग्रेड प्रणाली (NG सहित)' : 'Latest SEE / CDC Grading Scale (with NG)'}
          </h3>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#EAF0F7] text-[#0B2545]">
                <th className="border border-[#CBD5E1] px-2 py-1.5">Percentage</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5">Grade</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5">CGPA</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5 text-left">Remarks</th>
              </tr>
            </thead>
            <tbody>
              {getCDCScale(30).map((r) => {
                const isNg = r.grade === 'NG';
                return (
                  <tr key={r.grade} className={isNg ? 'bg-red-50/70' : ''}>
                    <td className="border border-[#E2E8F0] px-2 py-1 text-center tabular-nums">{r.range}</td>
                    <td className={`border border-[#E2E8F0] px-2 py-1 text-center font-bold ${isNg ? 'text-[#B91C1C]' : 'text-[#0B2545]'}`}>
                      {r.grade}
                    </td>
                    <td className="border border-[#E2E8F0] px-2 py-1 text-center tabular-nums font-semibold">
                      {isNg ? '-' : r.gp.toFixed(1)}
                    </td>
                    <td className={`border border-[#E2E8F0] px-2 py-1 ${isNg ? 'text-[#B91C1C] font-semibold' : ''}`}>
                      {r.label}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-[#64748B]">
            {isNe
              ? 'नोट: Home & Settings बाट उत्तीर्ण प्रतिशत (Pass %) ३०% वा ३५% आवश्यकताअनुसार परिवर्तन गर्न सकिन्छ।'
              : 'Note: Pass % can be customized (e.g. 30% or 35%) inside Home & Settings anytime.'}
          </p>
        </div>

        <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 shadow-[0_1px_2px_rgba(11,37,69,0.04)] overflow-x-auto">
          <h3 className="text-sm font-bold text-[#0B2545] mb-2">
            {isNe ? 'पुरानो Excel ग्रेड प्रणाली (A+ देखि E)' : 'Legacy Excel Grading Scale (A+ to E)'}
          </h3>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#EAF0F7] text-[#0B2545]">
                <th className="border border-[#CBD5E1] px-2 py-1.5">Grade</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5">Min %</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5">GP</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5 text-left">Description</th>
              </tr>
            </thead>
            <tbody>
              {EXCEL_SCALE.map((r) => (
                <tr key={r.grade}>
                  <td className="border border-[#E2E8F0] px-2 py-1 text-center font-bold">{r.grade}</td>
                  <td className="border border-[#E2E8F0] px-2 py-1 text-center tabular-nums">{r.min}%</td>
                  <td className="border border-[#E2E8F0] px-2 py-1 text-center tabular-nums">{r.gp.toFixed(1)}</td>
                  <td className="border border-[#E2E8F0] px-2 py-1">{r.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-[#CBD5E1] rounded-xl p-4 shadow-[0_1px_2px_rgba(11,37,69,0.04)]">
        <h3 className="text-sm font-bold text-[#0B2545] mb-2">
          {isNe ? 'SEE ग्रेड प्रणाली सन्दर्भ चार्ट' : 'SEE Grading System Reference Chart'}
        </h3>
        <img
          src={resolveAssetUrl('assets/aistudio/see-grading-system_9640a314.png')}
          alt="SEE Grading System Chart"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
          className="w-full max-w-lg rounded-lg border border-[#E2E8F0]"
        />
      </div>

      <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 text-xs text-[#065F46] flex items-start gap-2">
        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          {isNe
            ? 'पब्लिक वेबसाइटमा राख्नुअघि कृपया firestore.rules फाइल एकपटक समीक्षा गरी आफ्नो विद्यालयको आवश्यकता अनुसार सुरक्षित बनाउनुहोस्।'
            : 'Before publishing broadly to the public web, review firestore.rules to confirm access rules match your school policies.'}
        </p>
      </div>
    </div>
  );
};
