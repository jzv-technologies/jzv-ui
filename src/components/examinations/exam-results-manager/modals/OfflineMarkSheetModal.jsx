import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';

const PRINT_STYLE_ID = 'offline-mark-sheet-print-style';
const PRINT_ROOT_ID = 'offline-mark-sheet-print-root';

/**
 * Shared printable sheet layout used both for the live on-screen preview
 * and for the dedicated document.body portal printed by the browser.
 */
const MarkSheetDocument = ({
  schoolName,
  schedule,
  selectedClass,
  subjectColumns,
  showSubjectNames,
  allDisplayStudents,
  forPrint = false,
}) => {
  return (
    <div
      id={forPrint ? 'offline-print-sheet' : 'offline-print-sheet-preview'}
      className={
        forPrint
          ? 'bg-white text-slate-900 w-full space-y-4'
          : 'bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200 max-w-4xl mx-auto space-y-4'
      }
    >
      {/* Sheet Header */}
      <div className="border-b-2 border-slate-900 pb-3 text-center space-y-1">
        <h1 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-900">
          {schoolName}
        </h1>
        <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-700">
          Manual Examination Mark Entry Register
        </h2>
        <div className="flex items-center justify-between text-xs font-bold text-slate-800 pt-2 px-1 flex-wrap gap-2">
          <span>
            Examination: <strong className="font-black">{schedule?.name || '—'}</strong>
          </span>
          <span>
            Class &amp; Section: <strong className="font-black">{selectedClass?.name || '—'}</strong>
          </span>
          <span>
            Date: <span className="underline decoration-dotted font-normal">____________________</span>
          </span>
          <span>
            Max Marks: <span className="underline decoration-dotted font-normal">___________</span>
          </span>
        </div>
      </div>

      {/* Mark Entry Table */}
      <div className={forPrint ? '' : 'overflow-x-auto'}>
        <table className="w-full border-collapse border-2 border-slate-900 text-xs">
          <thead>
            <tr className="bg-slate-100 border-b-2 border-slate-900 text-slate-900">
              <th className="border border-slate-900 py-2 px-1.5 text-center w-10">S.No</th>
              <th className="border border-slate-900 py-2 px-2 text-center w-14">Roll</th>
              <th className="border border-slate-900 py-2 px-2 text-center w-24">Adm No</th>
              <th className="border border-slate-900 py-2 px-2.5 text-left min-w-[140px]">
                Student Name
              </th>
              {subjectColumns.map((sub, idx) => (
                <th
                  key={sub.id || idx}
                  className="border border-slate-900 py-2 px-1.5 text-center min-w-[72px]"
                >
                  {showSubjectNames && !sub.isBlank ? (
                    <div>
                      <span className="block font-black leading-tight">{sub.name}</span>
                      {sub.max_marks !== undefined && sub.max_marks !== null && (
                        <span className="text-[9px] font-normal text-slate-600 block">
                          (Max: {sub.max_marks})
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="py-1">
                      <span className="text-[9px] text-slate-500 font-normal block">Subject</span>
                      <span className="inline-block w-14 border-b border-slate-400 mt-1">&nbsp;</span>
                    </div>
                  )}
                </th>
              ))}
              <th className="border border-slate-900 py-2 px-2 text-center w-16">Total</th>
              <th className="border border-slate-900 py-2 px-2 text-center w-20">Remarks</th>
            </tr>
          </thead>
          <tbody>
            {allDisplayStudents.map((student, idx) => (
              <tr
                key={student.id || `row_${idx}`}
                className={`h-8 border-b border-slate-400 ${
                  idx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'
                }`}
              >
                <td className="border border-slate-400 py-1 px-1.5 text-center font-mono text-[11px] text-slate-700">
                  {idx + 1}
                </td>
                <td className="border border-slate-400 py-1 px-1 text-center font-mono text-[11px]">
                  {student.roll_no || ''}
                </td>
                <td className="border border-slate-400 py-1 px-1 text-center font-mono text-[11px]">
                  {student.admission_no || ''}
                </td>
                <td
                  className={`border border-slate-400 py-1 px-2.5 font-bold text-slate-900 ${
                    forPrint ? 'whitespace-normal break-words' : 'truncate max-w-[180px]'
                  }`}
                >
                  {student.student_name || ''}
                </td>
                {subjectColumns.map((sub, cIdx) => (
                  <td
                    key={sub.id || cIdx}
                    className="border border-slate-400 py-1 px-1 text-center font-mono"
                  >
                    &nbsp;
                  </td>
                ))}
                <td className="border border-slate-400 py-1 px-1 text-center">&nbsp;</td>
                <td className="border border-slate-400 py-1 px-1 text-center">&nbsp;</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Signature Footer */}
      <div className="offline-sheet-signatures pt-8 grid grid-cols-3 gap-6 text-center text-xs font-bold text-slate-800">
        <div className="border-t border-slate-900 pt-1.5">
          <span>Subject Teacher Signature</span>
        </div>
        <div className="border-t border-slate-900 pt-1.5">
          <span>Invigilator Signature</span>
        </div>
        <div className="border-t border-slate-900 pt-1.5">
          <span>Principal / Exam Coordinator</span>
        </div>
      </div>
    </div>
  );
};

/**
 * OfflineMarkSheetModal
 * Allows coordinators and teachers to preview and print a blank manual mark entry sheet
 * for paper-based invigilation or evaluation.
 *
 * Printing renders the sheet via a portal directly under document.body with an injected
 * @media print stylesheet so ancestor modal containers (fixed/overflow-hidden/max-h)
 * never clip multi-page tables or columns.
 */
const OfflineMarkSheetModal = ({
  isOpen,
  onClose,
  schedule,
  selectedClass,
  subjects = [],
  students = [],
  schoolName = 'Jamia Zaytoonah High School',
}) => {
  const [showSubjectNames, setShowSubjectNames] = useState(true);
  const [orientation, setOrientation] = useState(subjects.length > 5 ? 'landscape' : 'portrait');
  const [blankSubjectCount, setBlankSubjectCount] = useState(5);
  const [extraBlankRows, setExtraBlankRows] = useState(2);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);

  // Sync defaults whenever the modal opens or the class/subject list changes while open
  useEffect(() => {
    if (!isOpen) return;
    setSelectedSubjectIds(subjects.map((sub) => String(sub.id)));
    setSelectedStudentIds(students.map((s) => String(s.id)));
    setOrientation(subjects.length > 5 ? 'landscape' : 'portrait');
    setShowFilterPanel(false);
  }, [isOpen, subjects, students]);

  // Escape key to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Inject scoped print CSS at the end of <head> while modal is open so it reliably
  // overrides global @page rules in index.css and cleans up immediately on close.
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    const styleEl = document.createElement('style');
    styleEl.id = PRINT_STYLE_ID;
    styleEl.textContent = `
      #${PRINT_ROOT_ID} {
        display: none !important;
      }

      @media print {
        @page {
          size: A4 ${orientation};
          margin: 8mm;
        }

        html, body {
          margin: 0 !important;
          padding: 0 !important;
          height: auto !important;
          min-height: 0 !important;
          max-height: none !important;
          overflow: visible !important;
          background: #ffffff !important;
          color: #000000 !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }

        body > *:not(#${PRINT_ROOT_ID}) {
          display: none !important;
        }

        #${PRINT_ROOT_ID} {
          display: block !important;
          position: static !important;
          width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
        }

        #${PRINT_ROOT_ID} table {
          width: 100% !important;
          border-collapse: collapse !important;
        }

        #${PRINT_ROOT_ID} thead {
          display: table-header-group;
        }

        #${PRINT_ROOT_ID} tr {
          break-inside: avoid;
          page-break-inside: avoid;
        }

        #${PRINT_ROOT_ID} .offline-sheet-signatures {
          break-inside: avoid;
          page-break-inside: avoid;
        }
      }
    `;

    // Remove any stale instance before appending
    const existing = document.getElementById(PRINT_STYLE_ID);
    if (existing) existing.remove();
    document.head.appendChild(styleEl);

    return () => {
      styleEl.remove();
    };
  }, [isOpen, orientation]);

  const includedSubjects = useMemo(() => {
    if (subjects.length === 0) return [];
    const selectedSet = new Set(selectedSubjectIds);
    return subjects.filter((sub) => selectedSet.has(String(sub.id)));
  }, [subjects, selectedSubjectIds]);

  const includedStudents = useMemo(() => {
    if (students.length === 0) return [];
    const selectedSet = new Set(selectedStudentIds);
    return students.filter((s) => selectedSet.has(String(s.id)));
  }, [students, selectedStudentIds]);

  const subjectColumns = useMemo(() => {
    if (showSubjectNames && includedSubjects.length > 0) {
      return includedSubjects;
    }
    const count =
      includedSubjects.length > 0
        ? includedSubjects.length
        : Math.max(1, Math.min(15, Number(blankSubjectCount) || 5));
    return Array.from({ length: count }, (_, i) => ({
      id: `blank_${i + 1}`,
      name: `Subject ${i + 1}`,
      isBlank: true,
    }));
  }, [showSubjectNames, includedSubjects, blankSubjectCount]);

  const allDisplayStudents = useMemo(() => {
    const extraCount = Math.max(0, Math.min(20, Number(extraBlankRows) || 0));
    const blankRows = Array.from({ length: extraCount }, (_, i) => ({
      id: `extra_${i + 1}`,
      roll_no: '',
      admission_no: '',
      student_name: '',
      isExtra: true,
    }));
    return [...includedStudents, ...blankRows];
  }, [includedStudents, extraBlankRows]);

  if (!isOpen) return null;

  const toggleSubject = (subId) => {
    const idStr = String(subId);
    setSelectedSubjectIds((prev) =>
      prev.includes(idStr) ? prev.filter((id) => id !== idStr) : [...prev, idStr]
    );
  };

  const toggleStudent = (studentId) => {
    const idStr = String(studentId);
    setSelectedStudentIds((prev) =>
      prev.includes(idStr) ? prev.filter((id) => id !== idStr) : [...prev, idStr]
    );
  };

  const handlePrint = () => {
    window.print();
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200 print:hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      {/* Modal Container */}
      <div className="bg-white rounded-3xl border border-light-border shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header & Controls */}
        <div className="p-4 sm:p-5 border-b border-light-border bg-slate-50 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-sm shadow-2xs shrink-0">
              <i className="fas fa-print" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-dark-primary">
                Print Blank Mark Sheet
              </h3>
              <p className="text-[11px] font-semibold text-dark-muted">
                {selectedClass?.name || 'Class'} · {schedule?.name || 'Examination'}
              </p>
            </div>
          </div>

          {/* Quick Config Controls */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Show / Hide Subject Name Toggle */}
            <label className="flex items-center gap-2 text-xs font-bold text-dark-slate cursor-pointer bg-white px-3 py-1.5 rounded-xl border border-light-border shadow-2xs hover:bg-slate-50 select-none">
              <input
                type="checkbox"
                checked={showSubjectNames}
                onChange={(e) => setShowSubjectNames(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5 cursor-pointer"
              />
              <span>Show Subject Names</span>
            </label>

            {/* Blank Subject Columns (when no subjects included) */}
            {includedSubjects.length === 0 && (
              <label className="flex items-center gap-1.5 text-xs font-bold text-dark-slate bg-white px-2.5 py-1 rounded-xl border border-light-border shadow-2xs">
                <span>Cols:</span>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={blankSubjectCount}
                  onChange={(e) => setBlankSubjectCount(e.target.value)}
                  className="w-12 text-center font-bold text-xs border border-light-border rounded-lg py-0.5 outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </label>
            )}

            {/* Extra Blank Rows */}
            <label
              className="flex items-center gap-1.5 text-xs font-bold text-dark-slate bg-white px-2.5 py-1 rounded-xl border border-light-border shadow-2xs"
              title="Extra blank rows at the bottom for walk-ins or unlisted students"
            >
              <span>Extra Rows:</span>
              <input
                type="number"
                min={0}
                max={20}
                value={extraBlankRows}
                onChange={(e) => setExtraBlankRows(e.target.value)}
                className="w-12 text-center font-bold text-xs border border-light-border rounded-lg py-0.5 outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </label>

            {/* Customize Subjects / Students Toggle */}
            {(subjects.length > 0 || students.length > 0) && (
              <button
                type="button"
                onClick={() => setShowFilterPanel((prev) => !prev)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                  showFilterPanel
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                    : 'bg-white border-light-border text-dark-slate hover:bg-slate-50'
                }`}
                title="Choose which subjects and students to include"
              >
                <i className="fas fa-sliders text-[11px]" />
                <span>
                  Filter ({includedSubjects.length}/{subjects.length} subj · {includedStudents.length}/
                  {students.length} stu)
                </span>
              </button>
            )}

            {/* Orientation Pills */}
            <div className="flex items-center bg-white border border-light-border rounded-xl p-1 shadow-2xs text-xs font-bold">
              <button
                type="button"
                onClick={() => setOrientation('portrait')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  orientation === 'portrait'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-dark-muted hover:text-dark-primary'
                }`}
              >
                Portrait
              </button>
              <button
                type="button"
                onClick={() => setOrientation('landscape')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  orientation === 'landscape'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-dark-muted hover:text-dark-primary'
                }`}
              >
                Landscape
              </button>
            </div>

            {/* Print Action Button */}
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black shadow-md transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
            >
              <i className="fas fa-print text-xs" />
              <span>Print Sheet</span>
            </button>

            {/* Close Modal */}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl border border-light-border text-dark-muted hover:bg-slate-200 hover:text-dark-primary flex items-center justify-center transition-all cursor-pointer"
              title="Close"
            >
              <i className="fas fa-times text-xs" />
            </button>
          </div>
        </div>

        {/* Collapsible Subject & Student Filter Panel */}
        {showFilterPanel && (
          <div className="px-4 sm:px-6 py-3.5 border-b border-light-border bg-white grid grid-cols-1 md:grid-cols-2 gap-4 shrink-0">
            <div className="bg-slate-50 border border-light-border rounded-xl p-3">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-dark-primary">
                  Subjects ({includedSubjects.length}/{subjects.length})
                </h4>
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setSelectedSubjectIds(subjects.map((sub) => String(sub.id)))}
                    className="text-indigo-600 hover:underline cursor-pointer"
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSubjectIds([])}
                    className="text-dark-muted hover:underline cursor-pointer"
                  >
                    None
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto">
                {subjects.map((sub) => {
                  const checked = selectedSubjectIds.includes(String(sub.id));
                  return (
                    <label key={sub.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSubject(sub.id)}
                        className="rounded text-indigo-600 focus:ring-indigo-400 cursor-pointer"
                      />
                      <span className="text-xs font-semibold text-dark-primary truncate">
                        {sub.name}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="bg-slate-50 border border-light-border rounded-xl p-3">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-dark-primary">
                  Students ({includedStudents.length}/{students.length})
                </h4>
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setSelectedStudentIds(students.map((s) => String(s.id)))}
                    className="text-indigo-600 hover:underline cursor-pointer"
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedStudentIds([])}
                    className="text-dark-muted hover:underline cursor-pointer"
                  >
                    None
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto">
                {students.map((s) => {
                  const checked = selectedStudentIds.includes(String(s.id));
                  return (
                    <label key={s.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleStudent(s.id)}
                        className="rounded text-indigo-600 focus:ring-indigo-400 cursor-pointer"
                      />
                      <span className="text-xs font-semibold text-dark-primary truncate">
                        {s.student_name} {s.admission_no ? `(${s.admission_no})` : ''}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Live Printable Preview Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100/60">
          <MarkSheetDocument
            schoolName={schoolName}
            schedule={schedule}
            selectedClass={selectedClass}
            subjectColumns={subjectColumns}
            showSubjectNames={showSubjectNames}
            allDisplayStudents={allDisplayStudents}
            forPrint={false}
          />
        </div>
      </div>
    </div>
  );

  const printDocument = (
    <div id={PRINT_ROOT_ID}>
      <MarkSheetDocument
        schoolName={schoolName}
        schedule={schedule}
        selectedClass={selectedClass}
        subjectColumns={subjectColumns}
        showSubjectNames={showSubjectNames}
        allDisplayStudents={allDisplayStudents}
        forPrint={true}
      />
    </div>
  );

  if (typeof document === 'undefined') {
    return modalContent;
  }

  return (
    <>
      {createPortal(modalContent, document.body)}
      {createPortal(printDocument, document.body)}
    </>
  );
};

export default OfflineMarkSheetModal;
