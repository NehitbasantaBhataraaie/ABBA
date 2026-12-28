import React, { useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';
import { Printer, ShieldCheck } from 'lucide-react';
import {
  ComputedStudentResult,
  Language,
  LocalAssets,
  ResultSheet,
  SchoolMeta,
  StudentRecord,
} from './types';
import { db } from './lib/firebase';
import {
  DEFAULT_SCHOOL_ID,
  loadInitialData,
  normalizeSheet,
  normalizeStudent,
} from './lib/indexedDb';
import { getResultPortalUrl, inflateDirectResultHash } from './lib/grading';
import { DEFAULT_LOGO_PATH, DEFAULT_PRODUCER_PATH, LOCKED_PRODUCER_NAME, resolveAssetUrl } from './lib/assets';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GradeSheetCard } from './components/GradeSheetCard';
import { PublicResultView } from './components/PublicResultView';
import { ResultShareButtons } from './components/ResultShareButtons';

async function fetchPublishedFromCloud(schoolId: string): Promise<{
  school: SchoolMeta | null;
  sheets: ResultSheet[];
}> {
  const scSnap = await getDoc(doc(db, 'schools', schoolId));
  let school: SchoolMeta | null = null;
  if (scSnap.exists()) {
    const d = scSnap.data();
    school = {
      schoolId: String(d.schoolId || schoolId),
      name: String(d.name || 'School'),
      motto: String(d.motto || ''),
      address: String(d.address || ''),
      phone: String(d.phone || ''),
      email: String(d.email || ''),
      activeSheetId: String(d.activeSheetId || ''),
      publicPortalUrl: '',
      defaultLogoUrl: String(d.defaultLogoUrl || DEFAULT_LOGO_PATH),
      defaultProducerUrl: DEFAULT_PRODUCER_PATH,
      producerName: LOCKED_PRODUCER_NAME,
      producerPosition: d.producerPosition === 'left' ? 'left' : 'right',
      academicYears: Array.isArray(d.academicYears) ? d.academicYears.map(String) : ['2081', '2082'],
      sections: Array.isArray(d.sections) ? d.sections.map(String) : ['A', 'B', 'C'],
    };
  }

  const sheetsQuery = query(
    collection(db, 'schools', schoolId, 'sheets'),
    where('isPublished', '==', true),
    limit(100)
  );
  const sheetsSnap = await getDocs(sheetsQuery);

  const sheets: ResultSheet[] = [];
  for (const sDoc of sheetsSnap.docs) {
    const sData = sDoc.data();
    const stQuery = query(
      collection(db, 'schools', schoolId, 'sheets', sDoc.id, 'students'),
      where('isPublished', '==', true),
      limit(1000)
    );
    const stSnap = await getDocs(stQuery);
    const students = stSnap.docs
      .map((sd, idx) =>
        normalizeStudent({ ...(sd.data() as Partial<StudentRecord>), id: sd.id }, idx)
      )
      .sort((a, b) => a.sn - b.sn);
    sheets.push(
      normalizeSheet({
        id: sDoc.id,
        schoolId,
        label: sData.label,
        savedAt: sData.savedAt,
        isPublished: true,
        settings: sData.settings,
        subjects: sData.subjects,
        students,
      })
    );
  }

  return { school, sheets };
}

function readRequestedClassId(): string {
  try {
    const params = new URLSearchParams(window.location.search || '');
    const qClass = params.get('class');
    if (qClass) return qClass.trim();
    const h = window.location.hash || '';
    if (h.startsWith('#class=')) {
      return decodeURIComponent(h.slice(7)).trim();
    }
  } catch {
    // ignore malformed URL
  }
  return '';
}

export default function StandaloneResultApp() {
  const [lang, setLang] = useState<Language>('ne');
  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState<SchoolMeta | null>(null);
  const [sheets, setSheets] = useState<ResultSheet[]>([]);
  const [assets, setAssets] = useState<LocalAssets>({ studentPhotos: {} });
  const [initialSheetId, setInitialSheetId] = useState<string>('');
  const [directView, setDirectView] = useState<{
    sheet: ResultSheet;
    computed: ComputedStudentResult;
  } | null>(null);

  useEffect(() => {
    const checkHash = () => {
      const h = window.location.hash || '';
      if (h.startsWith('#r=')) {
        const inflated = inflateDirectResultHash(h);
        if (inflated) {
          setDirectView(inflated);
          setLoading(false);
          return true;
        }
      }
      setDirectView(null);
      return false;
    };

    const isDirect = checkHash();
    setInitialSheetId(readRequestedClassId());
    window.addEventListener('hashchange', checkHash);

    (async () => {
      let localSchool: SchoolMeta | null = null;
      let localSheets: ResultSheet[] = [];
      let localAssets: LocalAssets = { studentPhotos: {} };

      // 1. Read local assets (logo/signatures/photos) & fallback published sheets if present on this device
      try {
        const init = await loadInitialData();
        localSchool = { ...init.school, publicPortalUrl: '' };
        localSheets = init.sheets.filter((s) => s.isPublished !== false);
        localAssets = init.assets;
        setAssets(localAssets);
      } catch {
        // Ignore IndexedDB failure (e.g. private browsing)
      }

      if (isDirect) {
        return;
      }

      // 2. Always prefer latest published results from Cloud Firestore (read-only)
      try {
        const cloud = await fetchPublishedFromCloud(DEFAULT_SCHOOL_ID);
        if (cloud.school) {
          setSchool(cloud.school);
          document.title = `${cloud.school.name} — विद्यार्थी नतिजा पोर्टल`;
        } else if (localSchool) {
          setSchool(localSchool);
          document.title = `${localSchool.name} — विद्यार्थी नतिजा पोर्टल`;
        }
        if (cloud.sheets.length > 0) {
          setSheets(cloud.sheets);
        } else {
          setSheets(localSheets);
        }
      } catch {
        // Offline or unreachable — fall back to published local sheets only
        if (localSchool) {
          setSchool(localSchool);
          document.title = `${localSchool.name} — विद्यार्थी नतिजा पोर्टल`;
        }
        setSheets(localSheets);
      } finally {
        setLoading(false);
      }
    })();

    return () => {
      window.removeEventListener('hashchange', checkHash);
    };
  }, []);

  const logoSrc = assets.schoolLogo || resolveAssetUrl(school?.defaultLogoUrl, DEFAULT_LOGO_PATH);

  // Pure isolated direct single-student result sheet (#r=...) — NO navigation, NO management app
  if (directView) {
    return (
      <ErrorBoundary>
        <div className="min-h-screen flex flex-col bg-[#F3F6FA]">
          <header className="no-print bg-[#0B2545] text-white border-b-2 border-[#B88322]">
            <div className="max-w-[840px] mx-auto px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={logoSrc}
                  alt={directView.sheet.settings.schoolName}
                  className="w-10 h-10 rounded-lg object-cover bg-white p-0.5 shrink-0"
                />
                <div className="min-w-0">
                  <h1 className="text-sm font-bold truncate leading-tight">
                    {directView.sheet.settings.schoolName}
                  </h1>
                  <p className="text-[11px] text-slate-200 truncate">
                    {directView.sheet.settings.examination} — {directView.sheet.settings.academicYear}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                <span className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 text-[10.5px] font-medium text-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {lang === 'ne' ? 'नतिजा मात्र' : 'Result Only'}
                </span>
                <ResultShareButtons
                  lang={lang}
                  url={`${getResultPortalUrl(directView.sheet.settings.portalUrl, school?.publicPortalUrl)}${window.location.hash || ''}`}
                  shareText={
                    lang === 'ne'
                      ? `${directView.sheet.settings.schoolName} — ${directView.computed.student.name} को नतिजा (${directView.sheet.settings.examination} ${directView.sheet.settings.academicYear}):`
                      : `${directView.sheet.settings.schoolName} — ${directView.computed.student.name}'s result (${directView.sheet.settings.examination} ${directView.sheet.settings.academicYear}):`
                  }
                  compact
                />
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0d655e] text-white text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {lang === 'ne' ? 'PDF / प्रिन्ट' : 'Print / PDF'}
                </button>
              </div>
            </div>
          </header>
          <main className="flex-1 py-5 px-3">
            <GradeSheetCard
              sheet={directView.sheet}
              computed={directView.computed}
              activeSubjects={directView.sheet.subjects.filter((s) => s.active)}
              format="A"
              logoSrc={logoSrc}
              signatureImages={assets.signatureImages}
            />
          </main>
          <footer className="no-print border-t border-[#CBD5E1] bg-white py-2.5 px-4 text-center text-[11px] text-[#64748B]">
            {directView.sheet.settings.schoolName} • {directView.sheet.settings.address}
          </footer>
        </div>
      </ErrorBoundary>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F3F6FA] text-[#0B2545] text-sm font-semibold">
        {lang === 'ne' ? 'नतिजा लोड हुँदैछ...' : 'Loading results...'}
      </div>
    );
  }

  if (!school || sheets.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F3F6FA]">
        <header className="bg-[#0B2545] text-white border-b-2 border-[#B88322] py-4 px-4 text-center">
          <h1 className="text-base font-bold">
            {school?.name || (lang === 'ne' ? 'विद्यार्थी नतिजा पोर्टल' : 'Student Result Portal')}
          </h1>
        </header>
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="bg-white border border-[#CBD5E1] rounded-xl p-6 max-w-md w-full text-center space-y-2 shadow-sm">
            <ShieldCheck className="w-8 h-8 text-[#0F766E] mx-auto" />
            <h2 className="text-sm font-bold text-[#0B2545]">
              {lang === 'ne' ? 'हाल प्रकाशित नतिजा उपलब्ध छैन।' : 'No published results available yet.'}
            </h2>
            <p className="text-xs text-[#64748B]">
              {lang === 'ne'
                ? 'कृपया विद्यालयले नतिजा प्रकाशित गरेपछि पुनः प्रयास गर्नुहोस्।'
                : 'Please check back after the school publishes the results.'}
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <PublicResultView
        lang={lang}
        school={school}
        sheets={sheets}
        initialSheetId={initialSheetId}
        logoSrc={logoSrc}
        assets={assets}
        onToggleLang={() => setLang((prev) => (prev === 'ne' ? 'en' : 'ne'))}
      />
    </ErrorBoundary>
  );
}
