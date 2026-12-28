import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { Language, StudentRecord, Subject } from '../types';
import { t } from '../lib/i18n';
import { sanitizeId } from '../lib/grading';

interface SubjectsModalProps {
  lang: Language;
  subjects: Subject[];
  canEdit: boolean;
  onSave: (next: Subject[]) => void;
  onClose: () => void;
}

export const SubjectsModal: React.FC<SubjectsModalProps> = ({
  lang,
  subjects,
  canEdit,
  onSave,
  onClose,
}) => {
  const [list, setList] = useState<Subject[]>(() => subjects.map((s) => ({ ...s })));

  const update = (idx: number, patch: Partial<Subject>) => {
    setList((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const addSubject = () => {
    const num = list.length + 1;
    setList((prev) => [
      ...prev,
      {
        id: sanitizeId(`sub_${Date.now()}_${num}`, 'sub'),
        name: `New Subject ${num}`,
        shortName: `Sub${num}`,
        wtp: 4,
        thFM: 50,
        prFM: 50,
        hasPr: true,
        active: true,
      },
    ]);
  };

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-3">
      <div className="bg-white rounded-xl border border-[#CBD5E1] shadow-xl max-w-4xl w-full max-h-[88vh] flex flex-col">
        <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
          <h3 className="font-bold text-[#0B2545] text-sm sm:text-base">{t(lang, 'manageSubjects')}</h3>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-slate-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-auto flex-1">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#EAF0F7] text-[#0B2545]">
                <th className="border border-[#CBD5E1] px-2 py-1.5">Active</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5 text-left">Subject Name</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5">Short</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5">WTP/Credit</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5">Has Pr</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5">Th F.M.</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5">Pr F.M.</th>
                <th className="border border-[#CBD5E1] px-2 py-1.5">Del</th>
              </tr>
            </thead>
            <tbody>
              {list.map((sub, i) => (
                <tr key={sub.id}>
                  <td className="border border-[#E2E8F0] px-2 py-1 text-center">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={sub.active}
                      onChange={(e) => update(i, { active: e.target.checked })}
                    />
                  </td>
                  <td className="border border-[#E2E8F0] p-1">
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={sub.name}
                      onChange={(e) => update(i, { name: e.target.value })}
                      className="w-full px-2 py-1 rounded border border-[#CBD5E1]"
                    />
                  </td>
                  <td className="border border-[#E2E8F0] p-1">
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={sub.shortName}
                      onChange={(e) => update(i, { shortName: e.target.value })}
                      className="w-20 px-2 py-1 rounded border border-[#CBD5E1]"
                    />
                  </td>
                  <td className="border border-[#E2E8F0] p-1">
                    <input
                      type="number"
                      step="0.5"
                      disabled={!canEdit}
                      value={sub.wtp}
                      onChange={(e) => update(i, { wtp: Number(e.target.value) || 0 })}
                      className="w-16 px-2 py-1 rounded border border-[#CBD5E1] text-center tabular-nums"
                    />
                  </td>
                  <td className="border border-[#E2E8F0] px-2 py-1 text-center">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={sub.hasPr}
                      onChange={(e) =>
                        update(i, { hasPr: e.target.checked, prFM: e.target.checked ? sub.prFM || 50 : 0 })
                      }
                    />
                  </td>
                  <td className="border border-[#E2E8F0] p-1">
                    <input
                      type="number"
                      disabled={!canEdit}
                      value={sub.thFM}
                      onChange={(e) => update(i, { thFM: Number(e.target.value) || 0 })}
                      className="w-16 px-2 py-1 rounded border border-[#CBD5E1] text-center tabular-nums"
                    />
                  </td>
                  <td className="border border-[#E2E8F0] p-1">
                    <input
                      type="number"
                      disabled={!canEdit || !sub.hasPr}
                      value={sub.hasPr ? sub.prFM : 0}
                      onChange={(e) => update(i, { prFM: Number(e.target.value) || 0 })}
                      className="w-16 px-2 py-1 rounded border border-[#CBD5E1] text-center tabular-nums disabled:bg-slate-100"
                    />
                  </td>
                  <td className="border border-[#E2E8F0] px-2 py-1 text-center">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setList((prev) => prev.filter((_, idx) => idx !== i))}
                        className="p-1 text-[#B91C1C] hover:bg-red-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {canEdit && (
            <button
              type="button"
              onClick={addSubject}
              className="mt-3 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Subject
            </button>
          )}
        </div>

        <div className="px-4 py-3 border-t border-[#E2E8F0] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold cursor-pointer"
          >
            {t(lang, 'cancel')}
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={() => {
                onSave(list);
                onClose();
              }}
              className="px-4 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold cursor-pointer"
            >
              {t(lang, 'save')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface StudentEditModalProps {
  lang: Language;
  student: StudentRecord;
  sections: string[];
  onSave: (student: StudentRecord) => void;
  onClose: () => void;
}

export const StudentEditModal: React.FC<StudentEditModalProps> = ({
  lang,
  student,
  sections,
  onSave,
  onClose,
}) => {
  const [form, setForm] = useState<StudentRecord>({ ...student });
  const set = (patch: Partial<StudentRecord>) => setForm((p) => ({ ...p, ...patch }));

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-3">
      <div className="bg-white rounded-xl border border-[#CBD5E1] shadow-xl max-w-xl w-full max-h-[88vh] flex flex-col">
        <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
          <h3 className="font-bold text-[#0B2545] text-sm">
            {t(lang, 'edit')} — {form.name}
          </h3>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-slate-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 overflow-auto grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'rollNo')}</label>
            <input
              type="number"
              value={form.sn}
              onChange={(e) => set({ sn: Number(e.target.value) || 0 })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'studentName')}</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => set({ name: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'symbolNo')}</label>
            <input
              type="text"
              value={form.symbolNo}
              onChange={(e) => set({ symbolNo: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'section')}</label>
            <select
              value={String(form.section || '').trim()}
              onChange={(e) => set({ section: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
            >
              <option value="">{t(lang, 'noSection')}</option>
              {Array.from(
                new Set([...sections, String(form.section || '').trim()].filter(Boolean))
              ).map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'sex')}</label>
            <select
              value={form.sex}
              onChange={(e) => set({ sex: e.target.value as StudentRecord['sex'] })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white"
            >
              <option value="">—</option>
              <option value="1">Male (1)</option>
              <option value="2">Female (2)</option>
              <option value="3">Other (3)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'dob')}</label>
            <input
              type="text"
              value={form.dob}
              onChange={(e) => set({ dob: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'fatherName')}</label>
            <input
              type="text"
              value={form.fatherName}
              onChange={(e) => set({ fatherName: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'motherName')}</label>
            <input
              type="text"
              value={form.motherName}
              onChange={(e) => set({ motherName: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'schoolAddress')}</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => set({ address: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'schoolCode')}</label>
            <input
              type="text"
              value={form.schoolCode}
              onChange={(e) => set({ schoolCode: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'attendance')}</label>
            <input
              type="text"
              value={form.attendance}
              onChange={(e) => set({ attendance: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'resultOverride')}</label>
            <input
              type="text"
              placeholder="Auto if empty (Pass/Fail/NG)"
              value={form.resultOverride}
              onChange={(e) => set({ resultOverride: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1]"
            />
          </div>
        </div>
        <div className="px-4 py-3 border-t border-[#E2E8F0] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold cursor-pointer"
          >
            {t(lang, 'cancel')}
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(form);
              onClose();
            }}
            className="px-4 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold cursor-pointer"
          >
            {t(lang, 'save')}
          </button>
        </div>
      </div>
    </div>
  );
};

interface NewSheetModalProps {
  lang: Language;
  defaultYear: string;
  onCreate: (opts: {
    gradeClass: string;
    academicYear: string;
    examination: string;
    studentCount: number;
  }) => void;
  onClose: () => void;
}

export const NewSheetModal: React.FC<NewSheetModalProps> = ({
  lang,
  defaultYear,
  onCreate,
  onClose,
}) => {
  const [gradeClass, setGradeClass] = useState('6');
  const [academicYear, setAcademicYear] = useState(defaultYear || '2082');
  const [examination, setExamination] = useState('Annual Examination');
  const [studentCount, setStudentCount] = useState(10);

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-3">
      <div className="bg-white rounded-xl border border-[#CBD5E1] shadow-xl max-w-md w-full">
        <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
          <h3 className="font-bold text-[#0B2545] text-sm">{t(lang, 'newSheet')}</h3>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-slate-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-3 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'gradeClass')}</label>
            <input
              type="text"
              value={gradeClass}
              onChange={(e) => setGradeClass(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'academicYear')}</label>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">{t(lang, 'examination')}</label>
            <input
              type="text"
              value={examination}
              onChange={(e) => setExamination(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
              Starting blank rows
            </label>
            <input
              type="number"
              min={1}
              max={200}
              value={studentCount}
              onChange={(e) => setStudentCount(Math.max(1, Number(e.target.value) || 1))}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1]"
            />
          </div>
        </div>
        <div className="px-4 py-3 border-t border-[#E2E8F0] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold cursor-pointer"
          >
            {t(lang, 'cancel')}
          </button>
          <button
            type="button"
            onClick={() => {
              onCreate({ gradeClass, academicYear, examination, studentCount });
              onClose();
            }}
            className="px-4 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold cursor-pointer"
          >
            {t(lang, 'add')}
          </button>
        </div>
      </div>
    </div>
  );
};

interface ExcelImportModalProps {
  lang: Language;
  students: StudentRecord[];
  onConfirm: (mode: 'append' | 'replace') => void;
  onClose: () => void;
}

export const ExcelImportModal: React.FC<ExcelImportModalProps> = ({
  lang,
  students,
  onConfirm,
  onClose,
}) => {
  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-3">
      <div className="bg-white rounded-xl border border-[#CBD5E1] shadow-xl max-w-lg w-full max-h-[82vh] flex flex-col">
        <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
          <h3 className="font-bold text-[#0B2545] text-sm">
            {t(lang, 'importExcel')} — {students.length} {t(lang, 'studentsCount')}
          </h3>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-slate-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 overflow-auto flex-1">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-[#EAF0F7] text-[#0B2545]">
              <tr>
                <th className="border border-[#CBD5E1] px-2 py-1">S.N.</th>
                <th className="border border-[#CBD5E1] px-2 py-1 text-left">Name</th>
                <th className="border border-[#CBD5E1] px-2 py-1">Symbol</th>
                <th className="border border-[#CBD5E1] px-2 py-1">Section</th>
              </tr>
            </thead>
            <tbody>
              {students.slice(0, 30).map((s) => (
                <tr key={s.id}>
                  <td className="border border-[#E2E8F0] px-2 py-1 text-center tabular-nums">{s.sn}</td>
                  <td className="border border-[#E2E8F0] px-2 py-1">{s.name}</td>
                  <td className="border border-[#E2E8F0] px-2 py-1 text-center">{s.symbolNo || '-'}</td>
                  <td className="border border-[#E2E8F0] px-2 py-1 text-center">{s.section ? s.section : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {students.length > 30 && (
            <p className="text-[11px] text-[#64748B] mt-2">
              …and {students.length - 30} more students.
            </p>
          )}
        </div>
        <div className="px-4 py-3 border-t border-[#E2E8F0] flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold cursor-pointer"
          >
            {t(lang, 'cancel')}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm('append');
              onClose();
            }}
            className="px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold cursor-pointer"
          >
            Append ({students.length})
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm('replace');
              onClose();
            }}
            className="px-3 py-1.5 rounded-lg bg-[#B88322] text-white text-xs font-semibold cursor-pointer"
          >
            Replace Sheet
          </button>
        </div>
      </div>
    </div>
  );
};
