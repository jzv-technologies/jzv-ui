// src/components/examinations/analysis/ExamStdDevHeatmapTab.jsx
import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  evaluateStdDevStatus,
  analyzeMatrixPatterns,
  buildCellActionPlan,
  REVIEW_GUIDE_CONTENT,
} from './stdDevActionPlan';

export { evaluateStdDevStatus };

const LanguageToggle = ({ lang, onChange }) => (
  <div
    className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-0.5 shadow-2xs text-[11px] font-bold shrink-0"
    dir="ltr"
    role="group"
    aria-label="Language toggle"
  >
    <button
      type="button"
      onClick={() => onChange('en')}
      className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
        lang === 'en'
          ? 'bg-indigo-600 text-white shadow-2xs'
          : 'text-slate-600 hover:text-slate-900'
      }`}
    >
      English
    </button>
    <button
      type="button"
      onClick={() => onChange('ur')}
      className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer urdu-text !leading-none ${
        lang === 'ur'
          ? 'bg-indigo-600 text-white shadow-2xs'
          : 'text-slate-600 hover:text-slate-900'
      }`}
    >
      اردو
    </button>
  </div>
);

const ExamStdDevHeatmapTab = ({
  schedule = null,
  classes = [],
  subjects = [],
  selectedClassIds = [],
  selectedSubjectIds = [],
  selectedSubjectId = '',
  results = [],
  entries = [],
  loading = false,
}) => {
  // Option: Include A1 <= 5.0 in Green Rule (Requirement 6)
  const [allowThresholdOverride, setAllowThresholdOverride] = useState(true);

  // Transpose View Toggle: false = Class rows × Subject cols; true = Subject rows × Class cols
  const [isTransposed, setIsTransposed] = useState(false);

  // Show Class Mean % inside each heatmap cell alongside A1
  const [showMeanInCells, setShowMeanInCells] = useState(true);

  // Toggle plain-English / Urdu Review & Action Guide panel
  const [showActionGuide, setShowActionGuide] = useState(false);

  // Language for Review & Action Guide, Priority Highlights, and Runtime Action Plan Modal ('en' | 'ur')
  const [guideLang, setGuideLang] = useState('en');
  const isUrdu = guideLang === 'ur';
  const copy = REVIEW_GUIDE_CONTENT[guideLang] || REVIEW_GUIDE_CONTENT.en;

  // Active cell detail modal
  const [activeCellDetail, setActiveCellDetail] = useState(null);

  // Close cell modal on Escape key
  useEffect(() => {
    if (!activeCellDetail) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        setActiveCellDetail(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeCellDetail]);

  // Map results by `${class_id}_${subject_id}`
  const classSubjectResultIndex = useMemo(() => {
    const idx = {};
    results.forEach((r) => {
      idx[`${r.class_id}_${r.subject_id}`] = r;
    });
    return idx;
  }, [results]);

  // Target classes filtered
  const targetClasses = useMemo(() => {
    if (!classes || classes.length === 0) return [];
    if (!selectedClassIds || selectedClassIds.length === 0) return classes;
    return classes.filter((c) => selectedClassIds.map(String).includes(String(c.id)));
  }, [classes, selectedClassIds]);

  // Target subjects: subjects that have results in this schedule, filtered if multi-select or single subject is selected
  const targetSubjects = useMemo(() => {
    if (!subjects || subjects.length === 0) return [];
    const subjectsWithResults = new Set(results.map((r) => String(r.subject_id)));
    let list = subjects.filter((s) => subjectsWithResults.has(String(s.id)));
    if (list.length === 0) list = subjects;

    if (selectedSubjectIds && selectedSubjectIds.length > 0) {
      list = list.filter((s) => selectedSubjectIds.map(String).includes(String(s.id)));
    } else if (selectedSubjectId && selectedSubjectId !== 'all') {
      list = list.filter((s) => String(s.id) === String(selectedSubjectId));
    }
    return list;
  }, [subjects, results, selectedSubjectIds, selectedSubjectId]);

  // Total unique students evaluated per class
  const studentCountsByClass = useMemo(() => {
    const map = {};
    targetClasses.forEach((cls) => {
      const classResults = results.filter((r) => String(r.class_id) === String(cls.id));
      const resIds = new Set(classResults.map((r) => String(r.id)));
      const matching = entries.filter(
        (e) => resIds.has(String(e.result_id)) && !e.is_absent && e.marks_obtained !== null
      );
      const uniqueStudents = new Set(matching.map((e) => e.student_id || e.admission_no)).size;
      map[String(cls.id)] = uniqueStudents;
    });
    return map;
  }, [targetClasses, results, entries]);

  // Total unique students evaluated per subject (for transpose view)
  const studentCountsBySubject = useMemo(() => {
    const map = {};
    targetSubjects.forEach((sub) => {
      const subResults = results.filter((r) => String(r.subject_id) === String(sub.id));
      const resIds = new Set(subResults.map((r) => String(r.id)));
      const matching = entries.filter(
        (e) => resIds.has(String(e.result_id)) && !e.is_absent && e.marks_obtained !== null
      );
      const uniqueStudents = new Set(matching.map((e) => e.student_id || e.admission_no)).size;
      map[String(sub.id)] = uniqueStudents;
    });
    return map;
  }, [targetSubjects, results, entries]);

  // Compute Standard Deviation Matrix + per-cell distribution stats for action planning
  const matrixData = useMemo(() => {
    if (!results || results.length === 0 || !entries || entries.length === 0) {
      return {
        cells: {},
        classStdDevs: {},
        subjectStdDevs: {},
        grandAverageStdDev: 0,
      };
    }

    const cells = {};
    const classValuesMap = {};
    const subjectValuesMap = {};

    targetClasses.forEach((cls) => {
      classValuesMap[String(cls.id)] = [];
    });
    targetSubjects.forEach((sub) => {
      subjectValuesMap[String(sub.id)] = [];
    });

    // 1. Calculate A1 and supporting stats for each cell
    targetClasses.forEach((cls) => {
      targetSubjects.forEach((sub) => {
        const key = `${cls.id}_${sub.id}`;
        const res = classSubjectResultIndex[key];

        if (!res) {
          cells[key] = { A1: null, studentCount: 0, meanMark: null };
          return;
        }

        const maxMarks = Number(res.max_marks) || 100;
        const passMarks =
          res.pass_marks !== null && res.pass_marks !== undefined ? Number(res.pass_marks) : null;
        const passPct = passMarks !== null ? (passMarks / maxMarks) * 100 : 35;

        const matchingEntries = entries.filter(
          (e) => String(e.result_id) === String(res.id) && !e.is_absent && e.marks_obtained !== null
        );

        if (matchingEntries.length === 0) {
          cells[key] = { A1: null, studentCount: 0, meanMark: null };
          return;
        }

        const markPcts = matchingEntries.map((e) =>
          Math.max(0, Math.min(100, (Number(e.marks_obtained) / maxMarks) * 100))
        );

        const count = markPcts.length;
        const sum = markPcts.reduce((acc, v) => acc + v, 0);
        const mean = sum / count;

        let stdDev = 0;
        if (count > 1) {
          const variance = markPcts.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / count;
          stdDev = Math.sqrt(variance);
        }

        const A1 = Math.round(stdDev * 10) / 10;
        const roundedMean = Math.round(mean * 10) / 10;
        const minMark = Math.round(Math.min(...markPcts) * 10) / 10;
        const maxMark = Math.round(Math.max(...markPcts) * 10) / 10;
        const below50Count = markPcts.filter((p) => p <= 50).length;
        const above75Count = markPcts.filter((p) => p > 75).length;
        const failCount = markPcts.filter((p) => p < passPct).length;

        cells[key] = {
          A1,
          studentCount: count,
          meanMark: roundedMean,
          minMark,
          maxMark,
          below50Count,
          above75Count,
          failCount,
          passPct,
          maxMarks,
        };

        classValuesMap[String(cls.id)].push(A1);
        subjectValuesMap[String(sub.id)].push(A1);
      });
    });

    // 2. Calculate B1 (Class Std Dev) = Average of A1 for each class
    const classStdDevs = {};
    let totalAllStdDevs = 0;
    let countAllStdDevs = 0;

    targetClasses.forEach((cls) => {
      const arr = classValuesMap[String(cls.id)] || [];
      if (arr.length > 0) {
        const avg = arr.reduce((acc, v) => acc + v, 0) / arr.length;
        classStdDevs[String(cls.id)] = Math.round(avg * 10) / 10;
        totalAllStdDevs += arr.reduce((acc, v) => acc + v, 0);
        countAllStdDevs += arr.length;
      } else {
        classStdDevs[String(cls.id)] = null;
      }
    });

    // 3. Calculate C1 (Subject Std Dev) = Average of A1 for each subject
    const subjectStdDevs = {};
    targetSubjects.forEach((sub) => {
      const arr = subjectValuesMap[String(sub.id)] || [];
      if (arr.length > 0) {
        const avg = arr.reduce((acc, v) => acc + v, 0) / arr.length;
        subjectStdDevs[String(sub.id)] = Math.round(avg * 10) / 10;
      } else {
        subjectStdDevs[String(sub.id)] = null;
      }
    });

    const grandAverageStdDev =
      countAllStdDevs > 0 ? Math.round((totalAllStdDevs / countAllStdDevs) * 10) / 10 : 0;

    return {
      cells,
      classStdDevs,
      subjectStdDevs,
      grandAverageStdDev,
    };
  }, [results, entries, targetClasses, targetSubjects, classSubjectResultIndex]);

  // Detect whole-row, whole-column, green-low-avg, and severe-red patterns
  const patterns = useMemo(() => {
    return analyzeMatrixPatterns({
      targetClasses,
      targetSubjects,
      matrixData,
      allowThresholdOverride,
    });
  }, [targetClasses, targetSubjects, matrixData, allowThresholdOverride]);

  // Summary counts for color distributions (including shade counts)
  const statusStats = useMemo(() => {
    let green = 0;
    let greenLow = 0;
    let greenHigh = 0;
    let red = 0;
    let redSevere = 0;
    let amber = 0;
    let blue = 0;
    let totalAssessed = 0;

    targetClasses.forEach((cls) => {
      targetSubjects.forEach((sub) => {
        const key = `${cls.id}_${sub.id}`;
        const cell = matrixData.cells[key];
        if (cell && cell.A1 !== null) {
          totalAssessed++;
          const B1 = matrixData.classStdDevs[String(cls.id)];
          const C1 = matrixData.subjectStdDevs[String(sub.id)];
          const status = evaluateStdDevStatus(
            cell.A1,
            B1,
            C1,
            allowThresholdOverride,
            cell.meanMark
          );
          if (status.code === 'GREEN') {
            green++;
            if (status.shade === 'green-low') greenLow++;
            if (status.shade === 'green-high') greenHigh++;
          } else if (status.code === 'RED') {
            red++;
            if (status.shade === 'red-severe') redSevere++;
          } else if (status.code === 'AMBER') amber++;
          else if (status.code === 'BLUE') blue++;
        }
      });
    });

    return { green, greenLow, greenHigh, red, redSevere, amber, blue, totalAssessed };
  }, [matrixData, targetClasses, targetSubjects, allowThresholdOverride]);

  // Open runtime action plan modal for a given class + subject cell
  const openCellDetail = (cls, sub) => {
    const key = `${cls.id}_${sub.id}`;
    const cell = matrixData.cells[key];
    if (!cell || cell.A1 === null || cell.A1 === undefined) return;

    const B1 = matrixData.classStdDevs[String(cls.id)];
    const C1 = matrixData.subjectStdDevs[String(sub.id)];
    const status = evaluateStdDevStatus(cell.A1, B1, C1, allowThresholdOverride, cell.meanMark);
    const rowAlert = patterns.classAlerts[String(cls.id)] || null;
    const colAlert = patterns.subjectAlerts[String(sub.id)] || null;

    setActiveCellDetail({
      className: cls.name,
      subjectName: sub.name,
      A1: cell.A1,
      B1,
      C1,
      meanMark: cell.meanMark,
      minMark: cell.minMark,
      maxMark: cell.maxMark,
      studentCount: cell.studentCount,
      below50Count: cell.below50Count,
      above75Count: cell.above75Count,
      failCount: cell.failCount,
      passPct: cell.passPct,
      status,
      rowAlert,
      colAlert,
    });
  };

  // Build runtime action plan for the currently opened modal cell (reacts to language toggle)
  const activeActionPlan = useMemo(() => {
    if (!activeCellDetail) return null;
    return buildCellActionPlan(activeCellDetail, guideLang);
  }, [activeCellDetail, guideLang]);

  // Export Matrix to CSV (Respects Transpose View)
  const handleExportCSV = () => {
    if (targetClasses.length === 0 || targetSubjects.length === 0) return;

    if (!isTransposed) {
      const headers = [
        'Class Section',
        'Students',
        'Class Std Dev (B1)',
        ...targetSubjects.map((s) => s.name),
      ];
      const subHeaderRow = [
        'Subject Std Dev (C1)',
        '—',
        matrixData.grandAverageStdDev,
        ...targetSubjects.map((sub) => matrixData.subjectStdDevs[String(sub.id)] ?? '—'),
      ];

      const rows = targetClasses.map((cls) => {
        const count = studentCountsByClass[String(cls.id)] || 0;
        const b1 = matrixData.classStdDevs[String(cls.id)] ?? '—';
        const row = [cls.name, count, b1];
        targetSubjects.forEach((sub) => {
          const key = `${cls.id}_${sub.id}`;
          const cell = matrixData.cells[key];
          row.push(cell?.A1 !== null && cell?.A1 !== undefined ? cell.A1 : '—');
        });
        return row;
      });

      const csvContent = [
        headers.join(','),
        subHeaderRow.map((c) => `"${c}"`).join(','),
        ...rows.map((r) => r.map((c) => `"${c}"`).join(',')),
      ].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Standard_Deviation_Heatmap_${schedule?.name || 'Exam'}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } else {
      const headers = [
        'Subject',
        'Students',
        'Subject Std Dev (C1)',
        ...targetClasses.map((c) => c.name),
      ];
      const subHeaderRow = [
        'Class Std Dev (B1)',
        '—',
        matrixData.grandAverageStdDev,
        ...targetClasses.map((cls) => matrixData.classStdDevs[String(cls.id)] ?? '—'),
      ];

      const rows = targetSubjects.map((sub) => {
        const count = studentCountsBySubject[String(sub.id)] || 0;
        const c1 = matrixData.subjectStdDevs[String(sub.id)] ?? '—';
        const row = [sub.name, count, c1];
        targetClasses.forEach((cls) => {
          const key = `${cls.id}_${sub.id}`;
          const cell = matrixData.cells[key];
          row.push(cell?.A1 !== null && cell?.A1 !== undefined ? cell.A1 : '—');
        });
        return row;
      });

      const csvContent = [
        headers.join(','),
        subHeaderRow.map((c) => `"${c}"`).join(','),
        ...rows.map((r) => r.map((c) => `"${c}"`).join(',')),
      ].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `Standard_Deviation_Transposed_${schedule?.name || 'Exam'}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  const hasAutoAlerts =
    patterns.lowAvgGreenCells.length > 0 ||
    patterns.flaggedRows.length > 0 ||
    patterns.flaggedCols.length > 0 ||
    patterns.severeRedCells.length > 0;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 bg-white border border-light-border rounded-3xl shadow-xs">
        <div className="w-10 h-10 border-4 border-violet-500 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-semibold text-dark-muted">
          Computing standard deviations across examination matrices...
        </p>
      </div>
    );
  }

  if (!schedule) {
    return (
      <div className="text-center py-20 bg-white border border-light-border rounded-3xl p-8 shadow-xs max-w-lg mx-auto">
        <i className="fas fa-calendar-xmark text-4xl text-slate-300 mb-3 block" />
        <p className="text-sm font-bold text-dark-primary">No Exam Schedule Selected</p>
        <p className="text-xs text-dark-muted mt-1">
          Please select an examination schedule from the header filter.
        </p>
      </div>
    );
  }

  const cellModal =
    activeCellDetail && activeActionPlan ? (
      <div
        className="fixed inset-0 z-[9999] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
        onClick={(e) => {
          if (e.target === e.currentTarget) setActiveCellDetail(null);
        }}
      >
        <div
          dir={isUrdu ? 'rtl' : 'ltr'}
          className="bg-white rounded-3xl border border-light-border shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
        >
          {/* Modal Header */}
          <div className="flex items-start justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/70 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`font-bold text-violet-600 uppercase tracking-wider ${
                    isUrdu ? 'urdu-text text-xs tracking-normal' : 'text-[10px]'
                  }`}
                >
                  {copy.modal.headerTag}
                </span>
                <span
                  className={`font-extrabold px-2 py-0.5 rounded-full ${
                    activeCellDetail.status.badgeClass
                  } ${isUrdu ? 'urdu-text text-xs' : 'text-[10px]'}`}
                >
                  {isUrdu
                    ? activeCellDetail.status.shadeLabelUr
                    : activeCellDetail.status.shadeLabel}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-dark-primary mt-0.5">
                {activeCellDetail.className} — {activeCellDetail.subjectName}
              </h3>
            </div>
            <div className="flex items-center gap-2 shrink-0" dir="ltr">
              <LanguageToggle lang={guideLang} onChange={setGuideLang} />
              <button
                type="button"
                onClick={() => setActiveCellDetail(null)}
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                title={copy.modal.close}
              >
                <i className="fas fa-times text-xs" />
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
            {/* Status Headline Card */}
            <div className={`p-4 rounded-2xl border ${activeCellDetail.status.modalCardClass}`}>
              <div
                className={`flex items-center gap-2 font-black ${
                  isUrdu ? 'urdu-text text-base' : 'text-sm'
                }`}
              >
                <i
                  className={`fas ${
                    activeCellDetail.status.showCautionIcon
                      ? 'fa-triangle-exclamation'
                      : activeCellDetail.status.code === 'GREEN'
                        ? 'fa-circle-check'
                        : activeCellDetail.status.code === 'RED'
                          ? 'fa-circle-exclamation'
                          : 'fa-scale-unbalanced'
                  } shrink-0`}
                />
                <span>{activeActionPlan.headline}</span>
              </div>
              <p
                className={`font-medium mt-1.5 leading-relaxed ${
                  activeCellDetail.status.modalMutedTextClass
                } ${isUrdu ? 'urdu-text text-sm' : 'text-xs'}`}
              >
                {activeActionPlan.whatItReveals}
              </p>
            </div>

            {/* Compact Metrics Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200/70">
                <span
                  className={`font-bold text-dark-muted block ${
                    isUrdu ? 'urdu-text text-[11px]' : 'text-[9px] uppercase'
                  }`}
                >
                  {copy.modal.metrics.marksGap}
                </span>
                <div className="text-base font-black text-dark-primary mt-0.5" dir="ltr">
                  {activeCellDetail.A1}
                </div>
                <span className="text-[9px] font-mono text-violet-600 font-bold">A1</span>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200/70">
                <span
                  className={`font-bold text-dark-muted block ${
                    isUrdu ? 'urdu-text text-[11px]' : 'text-[9px] uppercase'
                  }`}
                >
                  {copy.modal.metrics.classAvg}
                </span>
                <div className="text-base font-black text-dark-primary mt-0.5" dir="ltr">
                  {activeCellDetail.B1 ?? '—'}
                </div>
                <span className="text-[9px] font-mono text-violet-600 font-bold">B1</span>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200/70">
                <span
                  className={`font-bold text-dark-muted block ${
                    isUrdu ? 'urdu-text text-[11px]' : 'text-[9px] uppercase'
                  }`}
                >
                  {copy.modal.metrics.subjAvg}
                </span>
                <div className="text-base font-black text-dark-primary mt-0.5" dir="ltr">
                  {activeCellDetail.C1 ?? '—'}
                </div>
                <span className="text-[9px] font-mono text-violet-600 font-bold">C1</span>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200/70">
                <span
                  className={`font-bold text-dark-muted block ${
                    isUrdu ? 'urdu-text text-[11px]' : 'text-[9px] uppercase'
                  }`}
                >
                  {copy.modal.metrics.meanMark}
                </span>
                <div
                  dir="ltr"
                  className={`text-base font-black mt-0.5 ${
                    activeCellDetail.meanMark <= 50
                      ? 'text-rose-600'
                      : activeCellDetail.meanMark > 75
                        ? 'text-emerald-600'
                        : 'text-dark-primary'
                  }`}
                >
                  {activeCellDetail.meanMark}%
                </div>
                <span
                  className={`font-medium text-dark-muted ${
                    isUrdu ? 'urdu-text text-[10px]' : 'text-[9px]'
                  }`}
                >
                  {copy.modal.metrics.meanSub}
                </span>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200/70">
                <span
                  className={`font-bold text-dark-muted block ${
                    isUrdu ? 'urdu-text text-[11px]' : 'text-[9px] uppercase'
                  }`}
                >
                  {copy.modal.metrics.range}
                </span>
                <div className="text-xs font-black text-dark-primary mt-1" dir="ltr">
                  {activeCellDetail.minMark ?? '—'}–{activeCellDetail.maxMark ?? '—'}%
                </div>
                <span
                  className={`font-medium text-dark-muted ${
                    isUrdu ? 'urdu-text text-[10px]' : 'text-[9px]'
                  }`}
                >
                  {copy.modal.metrics.rangeSub}
                </span>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200/70">
                <span
                  className={`font-bold text-dark-muted block ${
                    isUrdu ? 'urdu-text text-[11px]' : 'text-[9px] uppercase'
                  }`}
                >
                  {copy.modal.metrics.below50}
                </span>
                <div
                  dir="ltr"
                  className={`text-base font-black mt-0.5 ${
                    activeCellDetail.below50Count > 0 ? 'text-amber-700' : 'text-emerald-600'
                  }`}
                >
                  {activeCellDetail.below50Count}/{activeCellDetail.studentCount}
                </div>
                <span
                  className={`font-medium text-dark-muted ${
                    isUrdu ? 'urdu-text text-[10px]' : 'text-[9px]'
                  }`}
                >
                  {copy.modal.metrics.students}
                </span>
              </div>
            </div>

            {/* Row / Column Macro Pattern Alerts (when applicable) */}
            {activeActionPlan.patternNotes.length > 0 && (
              <div className="space-y-2">
                {activeActionPlan.patternNotes.map((note, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                      note.severity === 'critical'
                        ? 'bg-rose-50 border-rose-200 text-rose-950'
                        : 'bg-amber-50 border-amber-200 text-amber-950'
                    }`}
                  >
                    <i
                      className={`fas ${
                        note.type === 'row' ? 'fa-arrows-left-right' : 'fa-arrows-up-down'
                      } mt-1 shrink-0 ${
                        note.severity === 'critical' ? 'text-rose-600' : 'text-amber-600'
                      }`}
                    />
                    <div className={isUrdu ? 'urdu-text' : ''}>
                      <div className={`font-black ${isUrdu ? 'text-sm' : 'text-xs'}`}>
                        {note.title}
                      </div>
                      <p
                        className={`font-medium mt-0.5 opacity-90 ${
                          isUrdu ? 'text-xs' : 'text-[11px]'
                        }`}
                      >
                        {note.text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Runtime Recommended Action Plan */}
            <div className="space-y-2.5">
              <h4
                className={`font-black text-dark-primary flex items-center gap-1.5 ${
                  isUrdu ? 'urdu-text text-sm' : 'text-xs uppercase tracking-wider'
                }`}
              >
                <i className="fas fa-list-check text-violet-600" />
                <span>{copy.modal.actionPlanTitle}</span>
              </h4>
              <div className="space-y-2">
                {activeActionPlan.actions.map((step, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-3"
                  >
                    <div className="w-6 h-6 rounded-lg bg-violet-100 text-violet-700 font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <div className={`flex-1 min-w-0 ${isUrdu ? 'urdu-text' : ''}`}>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`font-black text-dark-primary ${
                            isUrdu ? 'text-sm' : 'text-xs'
                          }`}
                        >
                          {step.title}
                        </span>
                        <span
                          className={`font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600 ${
                            isUrdu ? 'text-xs' : 'text-[10px]'
                          }`}
                        >
                          {step.owner}
                        </span>
                      </div>
                      <p
                        className={`text-dark-muted mt-1 leading-relaxed ${
                          isUrdu ? 'text-xs' : 'text-[11px]'
                        }`}
                      >
                        {step.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Technical Formula Reference */}
            <div className="text-[11px] bg-slate-100 border border-slate-200 px-3 py-2 rounded-xl text-slate-600 flex items-center justify-between flex-wrap gap-2">
              <span>
                <span className={isUrdu ? 'urdu-text text-xs' : ''}>{copy.modal.rulePrefix}</span>{' '}
                <strong className="text-slate-800 font-mono" dir="ltr">
                  {activeCellDetail.status.ruleFormula}
                </strong>
              </span>
              <span className={isUrdu ? 'urdu-text text-xs' : ''}>
                {copy.modal.evaluatedPrefix}{' '}
                <strong className="text-slate-800 font-sans" dir="ltr">
                  {activeCellDetail.studentCount}
                </strong>{' '}
                {!isUrdu && copy.modal.evaluatedUnit}
              </span>
            </div>
          </div>

          {/* Footer */}
          <div className="px-5 sm:px-6 py-3.5 border-t border-slate-100 bg-slate-50 shrink-0">
            <button
              type="button"
              onClick={() => setActiveCellDetail(null)}
              className={`w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition-all cursor-pointer ${
                isUrdu ? 'urdu-text text-sm' : 'text-xs'
              }`}
            >
              {copy.modal.close}
            </button>
          </div>
        </div>
      </div>
    ) : null;

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* ── KPI Summary Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-light-border rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-dark-muted uppercase tracking-wider">
              Institution Avg Marks Gap
            </span>
            <div className="w-7 h-7 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center text-xs">
              <i className="fas fa-chart-area" />
            </div>
          </div>
          <div className="text-2xl font-black text-dark-primary">
            {matrixData.grandAverageStdDev}
            <span className="text-xs font-semibold text-dark-muted ml-1">pts</span>
          </div>
          <div className="text-[10px] text-dark-muted mt-1">
            Lower = students scoring closer together
          </div>
        </div>

        <div className="bg-white border border-light-border rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-dark-muted uppercase tracking-wider">
              Moving Together (Green)
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs">
              <i className="fas fa-circle-check" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600">{statusStats.green}</div>
          <div className="text-[10px] text-dark-muted mt-1 flex items-center gap-1.5 flex-wrap">
            <span>
              {statusStats.totalAssessed > 0
                ? Math.round((statusStats.green / statusStats.totalAssessed) * 100)
                : 0}
              % of cells
            </span>
            {statusStats.greenLow > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                {statusStats.greenLow} low-avg
              </span>
            )}
          </div>
        </div>

        <div className="bg-white border border-light-border rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-dark-muted uppercase tracking-wider">
              Wide Marks Gap (Red)
            </span>
            <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center text-xs">
              <i className="fas fa-circle-exclamation" />
            </div>
          </div>
          <div className="text-2xl font-black text-rose-600">{statusStats.red}</div>
          <div className="text-[10px] text-dark-muted mt-1 flex items-center gap-1.5 flex-wrap">
            <span>Needs targeted coaching</span>
            {statusStats.redSevere > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">
                {statusStats.redSevere} critical
              </span>
            )}
          </div>
        </div>

        <div className="bg-white border border-light-border rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-dark-muted uppercase tracking-wider">
              Subject / Class Watch
            </span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center text-xs">
              <i className="fas fa-scale-unbalanced" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-600">
            {statusStats.amber + statusStats.blue}
          </div>
          <div className="text-[10px] text-dark-muted mt-1">
            {statusStats.amber} Amber (Subject) · {statusStats.blue} Blue (Class)
          </div>
        </div>
      </div>

      {/* ── Auto-Detected Priority Review & Action Alerts ── */}
      {hasAutoAlerts && (
        <div
          dir={isUrdu ? 'rtl' : 'ltr'}
          className="bg-white border border-light-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center text-xs shrink-0">
                <i className="fas fa-bullseye" />
              </div>
              <div className={isUrdu ? 'urdu-text' : ''}>
                <h3
                  className={`font-black text-dark-primary ${
                    isUrdu ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                  }`}
                >
                  {copy.highlights.title}
                </h3>
                <p className={`text-dark-muted ${isUrdu ? 'text-xs' : 'text-[11px]'}`}>
                  {copy.highlights.subtitle}
                </p>
              </div>
            </div>
            <LanguageToggle lang={guideLang} onChange={setGuideLang} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* Whole-Class Re-teach Alerts (Green + Low Average) */}
            {patterns.lowAvgGreenCells.length > 0 && (
              <div className="rounded-2xl border border-amber-300 bg-emerald-50/70 p-3.5 space-y-2">
                <div
                  className={`flex items-center gap-2 font-black text-emerald-950 ${
                    isUrdu ? 'urdu-text text-sm' : 'text-xs'
                  }`}
                >
                  <i className="fas fa-triangle-exclamation text-amber-600 shrink-0" />
                  <span>
                    {copy.highlights.reteachTitle} ({patterns.lowAvgGreenCells.length})
                  </span>
                </div>
                <p
                  className={`text-emerald-900/90 leading-snug ${
                    isUrdu ? 'urdu-text text-xs' : 'text-[11px]'
                  }`}
                >
                  {copy.highlights.reteachDesc}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-0.5" dir="ltr">
                  {patterns.lowAvgGreenCells.slice(0, 6).map(({ cls, sub, cell }) => (
                    <button
                      key={`${cls.id}_${sub.id}`}
                      type="button"
                      onClick={() => openCellDetail(cls, sub)}
                      className="px-2 py-1 rounded-lg bg-white hover:bg-emerald-100 border border-amber-400 text-[11px] font-bold text-emerald-950 cursor-pointer transition-colors"
                    >
                      {cls.name} · {sub.name} ({cell.meanMark}%)
                    </button>
                  ))}
                  {patterns.lowAvgGreenCells.length > 6 && (
                    <span className="text-[10px] font-bold text-emerald-800 self-center">
                      +{patterns.lowAvgGreenCells.length - 6} {copy.highlights.moreSuffix}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Flagged Rows (Class-wide high gap) */}
            {patterns.flaggedRows.length > 0 && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-3.5 space-y-2">
                <div
                  className={`flex items-center gap-2 font-black text-rose-950 ${
                    isUrdu ? 'urdu-text text-sm' : 'text-xs'
                  }`}
                >
                  <i className="fas fa-arrows-left-right text-rose-600 shrink-0" />
                  <span>
                    {copy.highlights.rowsTitle} ({patterns.flaggedRows.length})
                  </span>
                </div>
                <p
                  className={`text-rose-900/90 leading-snug ${
                    isUrdu ? 'urdu-text text-xs' : 'text-[11px]'
                  }`}
                >
                  {copy.highlights.rowsDesc}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-0.5" dir="ltr">
                  {patterns.flaggedRows.map(({ cls, B1, alert }) => (
                    <span
                      key={cls.id}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${
                        alert.severity === 'critical'
                          ? 'bg-rose-700 text-white border-rose-800'
                          : 'bg-white text-rose-900 border-rose-300'
                      }`}
                      title={isUrdu ? alert.summaryUr : alert.summary}
                    >
                      {cls.name} ({alert.redCount}/{alert.evaluatedCount} Red · B1: {B1})
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Flagged Columns (Subject-wide high gap) */}
            {patterns.flaggedCols.length > 0 && (
              <div className="rounded-2xl border border-rose-200 bg-orange-50/70 p-3.5 space-y-2">
                <div
                  className={`flex items-center gap-2 font-black text-orange-950 ${
                    isUrdu ? 'urdu-text text-sm' : 'text-xs'
                  }`}
                >
                  <i className="fas fa-arrows-up-down text-orange-600 shrink-0" />
                  <span>
                    {copy.highlights.colsTitle} ({patterns.flaggedCols.length})
                  </span>
                </div>
                <p
                  className={`text-orange-900/90 leading-snug ${
                    isUrdu ? 'urdu-text text-xs' : 'text-[11px]'
                  }`}
                >
                  {copy.highlights.colsDesc}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-0.5" dir="ltr">
                  {patterns.flaggedCols.map(({ sub, C1, alert }) => (
                    <span
                      key={sub.id}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${
                        alert.severity === 'critical'
                          ? 'bg-rose-700 text-white border-rose-800'
                          : 'bg-white text-orange-950 border-orange-300'
                      }`}
                      title={isUrdu ? alert.summaryUr : alert.summary}
                    >
                      {sub.name} ({alert.redCount}/{alert.evaluatedCount} Red · C1: {C1})
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Critical Red Cells (Severe spread or Red + Low Avg) */}
            {patterns.severeRedCells.length > 0 && (
              <div className="rounded-2xl border border-rose-300 bg-rose-50/80 p-3.5 space-y-2">
                <div
                  className={`flex items-center gap-2 font-black text-rose-950 ${
                    isUrdu ? 'urdu-text text-sm' : 'text-xs'
                  }`}
                >
                  <i className="fas fa-circle-exclamation text-rose-700 shrink-0" />
                  <span>
                    {copy.highlights.criticalTitle} ({patterns.severeRedCells.length})
                  </span>
                </div>
                <p
                  className={`text-rose-900/90 leading-snug ${
                    isUrdu ? 'urdu-text text-xs' : 'text-[11px]'
                  }`}
                >
                  {copy.highlights.criticalDesc}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-0.5" dir="ltr">
                  {patterns.severeRedCells.slice(0, 6).map(({ cls, sub, cell }) => (
                    <button
                      key={`${cls.id}_${sub.id}`}
                      type="button"
                      onClick={() => openCellDetail(cls, sub)}
                      className="px-2 py-1 rounded-lg bg-rose-800 hover:bg-rose-900 text-white text-[11px] font-bold cursor-pointer transition-colors"
                    >
                      {cls.name} · {sub.name} ({cell.A1} / {cell.meanMark}%)
                    </button>
                  ))}
                  {patterns.severeRedCells.length > 6 && (
                    <span className="text-[10px] font-bold text-rose-800 self-center">
                      +{patterns.severeRedCells.length - 6} {copy.highlights.moreSuffix}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Standard Deviation Heatmap Matrix Section ── */}
      <div className="bg-white border border-light-border rounded-3xl p-4 sm:p-6 shadow-xs space-y-4">
        {/* Header & Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm sm:text-base font-black text-dark-primary tracking-tight flex items-center gap-2 flex-wrap">
              <i className="fas fa-table-cells text-violet-600" />
              <span>Standard Deviation Heatmap Matrix</span>
              {isTransposed && (
                <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-lg bg-violet-100 text-violet-800 border border-violet-200">
                  Transposed
                </span>
              )}
            </h2>
            <p className="text-[11px] font-medium text-dark-muted mt-0.5">
              Each cell shows the{' '}
              <span className="font-bold text-dark-primary">Marks Gap (A1)</span> — click any cell
              to view its plain-English diagnosis &amp; tailored action plan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Plain-English / Urdu Review & Action Guide Toggle */}
            <button
              type="button"
              onClick={() => setShowActionGuide((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer shadow-2xs flex items-center gap-1.5 ${
                showActionGuide
                  ? 'bg-indigo-600 text-white border-indigo-700'
                  : 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100'
              }`}
              title="Open plain-language guide (English / Urdu) on how to read colors and take action"
            >
              <i className="fas fa-book-open-reader" />
              <span className={isUrdu ? 'urdu-text !leading-none' : ''}>
                {showActionGuide ? copy.guideButtonClose : copy.guideButtonOpen}
              </span>
            </button>

            {/* Quick English / Urdu Toggle in Toolbar */}
            <LanguageToggle lang={guideLang} onChange={setGuideLang} />

            {/* Show Mean % inside cells */}
            <label className="flex items-center gap-1.5 text-xs font-bold text-dark-primary bg-slate-50 border border-slate-200/80 px-2.5 py-1.5 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors shadow-2xs select-none">
              <input
                type="checkbox"
                checked={showMeanInCells}
                onChange={(e) => setShowMeanInCells(e.target.checked)}
                className="w-3.5 h-3.5 rounded text-violet-600 focus:ring-violet-500 cursor-pointer"
              />
              <span className="text-[11px]">Show Avg %</span>
            </label>

            {/* Transpose View Toggle */}
            <button
              type="button"
              onClick={() => setIsTransposed((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer shadow-2xs flex items-center gap-1.5 ${
                isTransposed
                  ? 'bg-violet-600 text-white border-violet-700 shadow-violet-200'
                  : 'bg-white text-dark-muted border-light-border hover:bg-slate-50 hover:text-dark-primary'
              }`}
              title="Toggle transpose: swap rows and columns"
            >
              <i className="fas fa-repeat" />
              <span>{isTransposed ? 'Transposed (Subject × Class)' : 'Transpose View'}</span>
            </button>

            {/* Rule 6 Threshold Toggle */}
            <label className="flex items-center gap-1.5 text-xs font-bold text-dark-primary bg-slate-50 border border-slate-200/80 px-2.5 py-1.5 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors shadow-2xs select-none">
              <input
                type="checkbox"
                checked={allowThresholdOverride}
                onChange={(e) => setAllowThresholdOverride(e.target.checked)}
                className="w-3.5 h-3.5 rounded text-violet-600 focus:ring-violet-500 cursor-pointer"
              />
              <span className="text-[11px]">A1 ≤ 5.0 → Green</span>
            </label>

            {/* Export */}
            <button
              type="button"
              onClick={handleExportCSV}
              className="p-2 rounded-xl border border-light-border text-dark-muted hover:text-dark-primary hover:bg-slate-50 transition-all cursor-pointer shadow-2xs text-xs font-bold flex items-center gap-1.5"
              title="Export Heatmap to CSV"
            >
              <i className="fas fa-file-excel text-emerald-600" />
              <span className="hidden sm:inline">Export</span>
            </button>
          </div>
        </div>

        {/* ── Collapsible Layman Review & Action Guide (English / Urdu) ── */}
        {showActionGuide && (
          <div
            dir={isUrdu ? 'rtl' : 'ltr'}
            className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 sm:p-5 space-y-4 animate-in fade-in duration-150"
          >
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className={`flex-1 min-w-[220px] ${isUrdu ? 'urdu-text' : ''}`}>
                <h3
                  className={`font-black text-indigo-950 flex items-center gap-2 ${
                    isUrdu ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                  }`}
                >
                  <i className="fas fa-lightbulb text-amber-500 shrink-0" />
                  <span>{copy.guideTitle}</span>
                </h3>
                <p
                  className={`text-slate-700 mt-1 leading-relaxed ${
                    isUrdu ? 'text-sm' : 'text-xs'
                  }`}
                >
                  {copy.guideIntroPrefix} <strong>{copy.guideIntroHighlight}</strong>{' '}
                  {copy.guideIntroBody}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0" dir="ltr">
                <LanguageToggle lang={guideLang} onChange={setGuideLang} />
                <button
                  type="button"
                  onClick={() => setShowActionGuide(false)}
                  className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                  title={copy.guideButtonClose}
                >
                  <i className="fas fa-times text-xs" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div
                className={`bg-white rounded-xl p-3 border border-emerald-200 space-y-1.5 ${
                  isUrdu ? 'urdu-text' : ''
                }`}
              >
                <div
                  className={`font-black text-emerald-900 flex items-center gap-1.5 ${
                    isUrdu ? 'text-sm' : 'text-xs'
                  }`}
                >
                  <span className="w-3 h-3 rounded bg-emerald-700 inline-block shrink-0" />
                  <span className="w-3 h-3 rounded bg-emerald-500 inline-block shrink-0" />
                  <span className="w-3 h-3 rounded bg-emerald-200 ring-1 ring-amber-500 inline-block shrink-0" />
                  <span>{copy.cards.green.title}</span>
                </div>
                <div
                  className={`text-slate-600 leading-relaxed space-y-1 ${
                    isUrdu ? 'text-xs' : 'text-[11px]'
                  }`}
                >
                  {copy.cards.green.bullets.map((b, i) => (
                    <p key={i}>
                      <strong>{b.lead}</strong> {b.text}
                    </p>
                  ))}
                </div>
              </div>

              <div
                className={`bg-white rounded-xl p-3 border border-rose-200 space-y-1.5 ${
                  isUrdu ? 'urdu-text' : ''
                }`}
              >
                <div
                  className={`font-black text-rose-900 flex items-center gap-1.5 ${
                    isUrdu ? 'text-sm' : 'text-xs'
                  }`}
                >
                  <span className="w-3 h-3 rounded bg-rose-600 inline-block shrink-0" />
                  <span className="w-3 h-3 rounded bg-rose-800 inline-block shrink-0" />
                  <span>{copy.cards.red.title}</span>
                </div>
                <p
                  className={`text-slate-600 leading-relaxed ${
                    isUrdu ? 'text-xs' : 'text-[11px]'
                  }`}
                >
                  {copy.cards.red.body}
                </p>
                <p
                  className={`text-slate-700 leading-relaxed ${
                    isUrdu ? 'text-xs' : 'text-[11px]'
                  }`}
                >
                  <strong>{copy.cards.red.actionLead}</strong> {copy.cards.red.actionText}
                </p>
              </div>

              <div
                className={`bg-white rounded-xl p-3 border border-amber-200 space-y-1.5 ${
                  isUrdu ? 'urdu-text' : ''
                }`}
              >
                <div
                  className={`font-black text-amber-900 flex items-center gap-1.5 ${
                    isUrdu ? 'text-sm' : 'text-xs'
                  }`}
                >
                  <span className="w-3 h-3 rounded bg-amber-500 inline-block shrink-0" />
                  <span className="w-3 h-3 rounded bg-amber-700 inline-block shrink-0" />
                  <span>{copy.cards.amber.title}</span>
                </div>
                <p
                  className={`text-slate-600 leading-relaxed ${
                    isUrdu ? 'text-xs' : 'text-[11px]'
                  }`}
                >
                  {copy.cards.amber.body}
                </p>
                <p
                  className={`text-slate-700 leading-relaxed ${
                    isUrdu ? 'text-xs' : 'text-[11px]'
                  }`}
                >
                  <strong>{copy.cards.amber.actionLead}</strong> {copy.cards.amber.actionText}
                </p>
              </div>

              <div
                className={`bg-white rounded-xl p-3 border border-blue-200 space-y-1.5 ${
                  isUrdu ? 'urdu-text' : ''
                }`}
              >
                <div
                  className={`font-black text-blue-900 flex items-center gap-1.5 ${
                    isUrdu ? 'text-sm' : 'text-xs'
                  }`}
                >
                  <span className="w-3 h-3 rounded bg-blue-500 inline-block shrink-0" />
                  <span className="w-3 h-3 rounded bg-blue-700 inline-block shrink-0" />
                  <span>{copy.cards.blue.title}</span>
                </div>
                <p
                  className={`text-slate-600 leading-relaxed ${
                    isUrdu ? 'text-xs' : 'text-[11px]'
                  }`}
                >
                  {copy.cards.blue.body}
                </p>
                <p
                  className={`text-slate-700 leading-relaxed ${
                    isUrdu ? 'text-xs' : 'text-[11px]'
                  }`}
                >
                  <strong>{copy.cards.blue.actionLead}</strong> {copy.cards.blue.actionText}
                </p>
              </div>
            </div>

            {/* Row & Column Pattern Quick Cheat Sheet */}
            <div
              className={`bg-white rounded-xl border border-indigo-100 p-3 grid grid-cols-1 md:grid-cols-2 gap-2.5 text-slate-700 ${
                isUrdu ? 'urdu-text text-xs' : 'text-[11px]'
              }`}
            >
              <div className="flex items-start gap-2">
                <span
                  className={`px-1.5 py-0.5 rounded bg-rose-700 text-white font-black shrink-0 mt-0.5 ${
                    isUrdu ? 'text-[11px]' : 'text-[9px] uppercase'
                  }`}
                >
                  {copy.patterns.rowTag}
                </span>
                <span>
                  <strong>{copy.patterns.rowLead}</strong> {copy.patterns.rowText}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <span
                  className={`px-1.5 py-0.5 rounded bg-rose-700 text-white font-black shrink-0 mt-0.5 ${
                    isUrdu ? 'text-[11px]' : 'text-[9px] uppercase'
                  }`}
                >
                  {copy.patterns.colTag}
                </span>
                <span>
                  <strong>{copy.patterns.colLead}</strong> {copy.patterns.colText}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ── Status & Shade Legend ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 p-3 bg-slate-50/80 border border-slate-200/70 rounded-2xl">
          {/* Green Shades */}
          <div className="flex items-start gap-2.5">
            <div className="flex flex-col gap-1 shrink-0 pt-0.5">
              <span
                className="w-4 h-2.5 rounded-sm bg-emerald-700 shadow-2xs"
                title="High Avg (>75%)"
              />
              <span
                className="w-4 h-2.5 rounded-sm bg-emerald-500 shadow-2xs"
                title="Satisfactory (51-75%)"
              />
              <span
                className="w-4 h-2.5 rounded-sm bg-emerald-200 ring-1 ring-amber-500 shadow-2xs"
                title="Low Avg (<=50%) — Re-teach"
              />
            </div>
            <div>
              <div className="text-xs font-black text-emerald-950 flex items-center gap-1.5 flex-wrap">
                <span>Green</span>
                <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.2 rounded">
                  Moving Together
                </span>
              </div>
              <p className="text-[10px] text-slate-600 leading-tight mt-0.5">
                <strong>Dark</strong> &gt;75% · <strong>Mid</strong> 51–75% ·{' '}
                <strong className="text-amber-700">Pale+Ring</strong> ≤50% (Re-teach)
              </p>
              <p className="text-[9px] text-dark-muted font-mono mt-0.5">
                (A1 ≤ B1 &amp; A1 ≤ C1){allowThresholdOverride ? ' OR A1 ≤ 5.0' : ''}
              </p>
            </div>
          </div>

          {/* Red Shades */}
          <div className="flex items-start gap-2.5">
            <div className="flex flex-col gap-1 shrink-0 pt-0.5">
              <span className="w-4 h-3.5 rounded-sm bg-rose-600 shadow-2xs" title="High Gap" />
              <span
                className="w-4 h-3.5 rounded-sm bg-rose-800 shadow-2xs"
                title="Critical Gap (A1>=20 or Avg<=50%)"
              />
            </div>
            <div>
              <div className="text-xs font-black text-rose-950 flex items-center gap-1.5 flex-wrap">
                <span>Red</span>
                <span className="text-[10px] font-bold text-rose-700 bg-rose-100 px-1.5 py-0.2 rounded">
                  Wide Gap
                </span>
              </div>
              <p className="text-[10px] text-slate-600 leading-tight mt-0.5">
                <strong>Red</strong> High gap · <strong>Dark Red</strong> Critical (Gap ≥20 or Avg
                ≤50%)
              </p>
              <p className="text-[9px] text-dark-muted font-mono mt-0.5">A1 ≥ B1 &amp; A1 ≥ C1</p>
            </div>
          </div>

          {/* Amber Shades */}
          <div className="flex items-start gap-2.5">
            <div className="flex flex-col gap-1 shrink-0 pt-0.5">
              <span
                className="w-4 h-3.5 rounded-sm bg-amber-500 shadow-2xs"
                title="Subject Disparity"
              />
              <span
                className="w-4 h-3.5 rounded-sm bg-amber-700 shadow-2xs"
                title="Subject Disparity + Low Avg"
              />
            </div>
            <div>
              <div className="text-xs font-black text-amber-950 flex items-center gap-1.5 flex-wrap">
                <span>Amber</span>
                <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded">
                  Subject Gap
                </span>
              </div>
              <p className="text-[10px] text-slate-600 leading-tight mt-0.5">
                Wider gap than other classes · <strong>Dark</strong> if Avg ≤50%
              </p>
              <p className="text-[9px] text-dark-muted font-mono mt-0.5">A1 ≤ B1 &amp; A1 ≥ C1</p>
            </div>
          </div>

          {/* Blue Shades */}
          <div className="flex items-start gap-2.5">
            <div className="flex flex-col gap-1 shrink-0 pt-0.5">
              <span
                className="w-4 h-3.5 rounded-sm bg-blue-500 shadow-2xs"
                title="Tougher Subject Institution-Wide"
              />
              <span
                className="w-4 h-3.5 rounded-sm bg-blue-700 shadow-2xs"
                title="Tough Subject + Low Avg"
              />
            </div>
            <div>
              <div className="text-xs font-black text-blue-950 flex items-center gap-1.5 flex-wrap">
                <span>Blue</span>
                <span className="text-[10px] font-bold text-blue-800 bg-blue-100 px-1.5 py-0.2 rounded">
                  Tough Subject
                </span>
              </div>
              <p className="text-[10px] text-slate-600 leading-tight mt-0.5">
                institution-wide spread, class OK · <strong>Dark</strong> if Avg ≤50%
              </p>
              <p className="text-[9px] text-dark-muted font-mono mt-0.5">A1 ≥ B1 &amp; A1 ≤ C1</p>
            </div>
          </div>
        </div>

        {/* ── Heatmap Table ── */}
        {targetClasses.length === 0 || targetSubjects.length === 0 ? (
          <div className="text-center py-16 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
            <i className="fas fa-table-cells-large text-4xl text-slate-300 mb-3 block" />
            <p className="text-xs font-bold text-dark-primary">
              No examination data available for heatmap
            </p>
            <p className="text-[11px] text-dark-muted mt-0.5">
              Ensure classes and subjects have recorded marks for this examination schedule.
            </p>
          </div>
        ) : !isTransposed ? (
          /* ── NORMAL VIEW: Rows = Classes, Cols = Class Std Dev (B1) then Subjects ── */
          <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-2xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                {/* Header Row: Class Section | Class Std Dev (B1) | Subject 1 | Subject 2 ... */}
                <tr className="bg-slate-100/90 text-dark-primary font-black uppercase text-[11px] tracking-wider border-b border-slate-200">
                  <th className="py-3 px-4 sticky left-0 bg-slate-100 z-30 border-r border-slate-200 min-w-[155px]">
                    <div>Class Section</div>
                    <div className="text-[9px] font-medium text-dark-muted lowercase">
                      (&amp; total assessed)
                    </div>
                  </th>
                  <th className="py-3 px-3 text-center bg-violet-100/80 text-violet-950 font-black border-r-2 border-violet-300 min-w-[125px]">
                    <div>Class Std Dev</div>
                    <div className="text-[10px] font-mono font-bold text-violet-700 lowercase">
                      (B1)
                    </div>
                  </th>
                  {targetSubjects.map((sub) => {
                    const colAlert = patterns.subjectAlerts[String(sub.id)];
                    const isCriticalCol = colAlert?.severity === 'critical';
                    const isWatchCol = colAlert?.severity === 'watch';
                    return (
                      <th
                        key={sub.id}
                        className={`py-2.5 px-2.5 text-center min-w-[104px] border-r border-slate-200/80 ${
                          isCriticalCol
                            ? 'bg-rose-100/90 text-rose-950'
                            : isWatchCol
                              ? 'bg-amber-50/90 text-amber-950'
                              : ''
                        }`}
                        title={colAlert?.summary || sub.name}
                      >
                        <div className="font-extrabold truncate">{sub.name}</div>
                        {sub.code && (
                          <div className="text-[10px] font-mono text-dark-muted font-normal">
                            {sub.code}
                          </div>
                        )}
                        {colAlert?.severity && (
                          <div className="mt-1">
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-tight ${
                                isCriticalCol
                                  ? 'bg-rose-700 text-white'
                                  : 'bg-amber-200 text-amber-950'
                              }`}
                            >
                              {colAlert.badgeLabel}
                            </span>
                          </div>
                        )}
                      </th>
                    );
                  })}
                </tr>

                {/* Sub-Header Row: Subject Std Dev (C1) */}
                <tr className="bg-violet-50/90 border-b-2 border-violet-200 text-violet-950 font-black">
                  <th className="py-2.5 px-4 sticky left-0 bg-violet-100/90 z-30 border-r border-slate-200 text-[11px] font-black uppercase tracking-wider">
                    <div className="flex items-center justify-between">
                      <span>Subject Std Dev</span>
                      <span className="text-[10px] font-mono font-bold text-violet-700 lowercase">
                        (C1)
                      </span>
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-center bg-violet-600 text-white font-black border-r-2 border-violet-300">
                    <div className="text-xs font-black">{matrixData.grandAverageStdDev}</div>
                    <div className="text-[8px] uppercase tracking-wider text-violet-200 font-bold">
                      Grand Mean
                    </div>
                  </th>
                  {targetSubjects.map((sub) => {
                    const C1 = matrixData.subjectStdDevs[String(sub.id)];
                    const colAlert = patterns.subjectAlerts[String(sub.id)];
                    return (
                      <th
                        key={sub.id}
                        className={`py-2 px-2 text-center border-r border-slate-200/80 ${
                          colAlert?.severity === 'critical' ? 'bg-rose-50' : ''
                        }`}
                      >
                        {C1 !== null && C1 !== undefined ? (
                          <span
                            className={`inline-block px-2 py-0.5 rounded-lg font-black text-xs shadow-2xs ${
                              colAlert?.severity === 'critical'
                                ? 'bg-rose-700 text-white'
                                : colAlert?.severity === 'watch'
                                  ? 'bg-amber-200 text-amber-950'
                                  : 'bg-violet-200/80 text-violet-900'
                            }`}
                          >
                            {C1}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono text-xs font-normal">—</span>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>

              {/* Data Rows for Each Class */}
              <tbody className="divide-y divide-slate-200/80">
                {targetClasses.map((cls) => {
                  const B1 = matrixData.classStdDevs[String(cls.id)];
                  const studentCount = studentCountsByClass[String(cls.id)] || 0;
                  const rowAlert = patterns.classAlerts[String(cls.id)];
                  const isCriticalRow = rowAlert?.severity === 'critical';
                  const isWatchRow = rowAlert?.severity === 'watch';

                  return (
                    <tr key={cls.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* Column 1: Sticky Class Name + Row Alert Badge */}
                      <td
                        className={`py-2.5 px-4 sticky left-0 z-20 border-r border-slate-200 shadow-2xs ${
                          isCriticalRow
                            ? 'bg-rose-50 border-l-4 border-l-rose-700'
                            : isWatchRow
                              ? 'bg-amber-50/70 border-l-4 border-l-amber-500'
                              : 'bg-white'
                        }`}
                        title={rowAlert?.summary || cls.name}
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-black text-dark-primary text-xs">{cls.name}</span>
                          {rowAlert?.severity && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                                isCriticalRow
                                  ? 'bg-rose-700 text-white'
                                  : 'bg-amber-200 text-amber-950'
                              }`}
                            >
                              {rowAlert.badgeLabel}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-dark-muted font-medium mt-0.5">
                          {studentCount} {studentCount === 1 ? 'student' : 'students'}
                        </div>
                      </td>

                      {/* Column 2: Class Std Dev (B1) */}
                      <td
                        className={`py-2.5 px-3 text-center font-black border-r-2 border-violet-300 ${
                          isCriticalRow ? 'bg-rose-50/80' : 'bg-violet-50/40 text-violet-950'
                        }`}
                      >
                        {B1 !== null && B1 !== undefined ? (
                          <div
                            className={`inline-flex items-center justify-center px-2 py-1 rounded-xl font-black text-xs shadow-2xs min-w-[42px] ${
                              isCriticalRow
                                ? 'bg-rose-700 text-white'
                                : isWatchRow
                                  ? 'bg-amber-200 text-amber-950'
                                  : 'bg-violet-100 text-violet-900'
                            }`}
                          >
                            {B1}
                          </div>
                        ) : (
                          <span className="text-slate-300 font-mono">—</span>
                        )}
                      </td>

                      {/* Subject Cells */}
                      {targetSubjects.map((sub) => {
                        const key = `${cls.id}_${sub.id}`;
                        const cell = matrixData.cells[key];
                        const C1 = matrixData.subjectStdDevs[String(sub.id)];
                        const status = evaluateStdDevStatus(
                          cell?.A1,
                          B1,
                          C1,
                          allowThresholdOverride,
                          cell?.meanMark
                        );

                        return (
                          <td
                            key={sub.id}
                            onClick={() => openCellDetail(cls, sub)}
                            className={`py-2 px-2 text-center border-r border-slate-200/80 transition-all select-none relative cursor-pointer ${status.bgClass}`}
                            title={`Click for Action Plan: ${cls.name} — ${sub.name} | Gap A1: ${cell?.A1 ?? '—'} · Avg: ${cell?.meanMark ?? '—'}% (${status.shadeLabel})`}
                          >
                            {cell?.A1 !== null && cell?.A1 !== undefined ? (
                              <div className="flex flex-col items-center justify-center py-0.5 leading-tight">
                                <div className="flex items-center justify-center gap-1">
                                  <span className="text-sm font-black tracking-tight">
                                    {cell.A1}
                                  </span>
                                  {status.showCautionIcon && (
                                    <i
                                      className={`fas fa-triangle-exclamation text-[10px] ${
                                        status.shade === 'green-low'
                                          ? 'text-amber-700'
                                          : 'text-white/90'
                                      }`}
                                    />
                                  )}
                                </div>
                                {showMeanInCells && cell.meanMark !== null && (
                                  <span
                                    className={`text-[10px] font-bold mt-0.5 ${status.subTextClass}`}
                                  >
                                    Avg {cell.meanMark}%
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-300 text-xs font-mono">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* ── TRANSPOSED VIEW: Rows = Subjects, Cols = Subject Std Dev (C1) then Classes ── */
          <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-2xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                {/* Header Row: Subject | Subject Std Dev (C1) | Class 1 | Class 2 ... */}
                <tr className="bg-slate-100/90 text-dark-primary font-black uppercase text-[11px] tracking-wider border-b border-slate-200">
                  <th className="py-3 px-4 sticky left-0 bg-slate-100 z-30 border-r border-slate-200 min-w-[155px]">
                    <div>Subject</div>
                    <div className="text-[9px] font-medium text-dark-muted lowercase">
                      (&amp; total assessed)
                    </div>
                  </th>
                  <th className="py-3 px-3 text-center bg-violet-100/80 text-violet-950 font-black border-r-2 border-violet-300 min-w-[125px]">
                    <div>Subject Std Dev</div>
                    <div className="text-[10px] font-mono font-bold text-violet-700 lowercase">
                      (C1)
                    </div>
                  </th>
                  {targetClasses.map((cls) => {
                    const clsAlert = patterns.classAlerts[String(cls.id)];
                    const isCriticalCls = clsAlert?.severity === 'critical';
                    const isWatchCls = clsAlert?.severity === 'watch';
                    return (
                      <th
                        key={cls.id}
                        className={`py-2.5 px-2.5 text-center min-w-[104px] border-r border-slate-200/80 ${
                          isCriticalCls
                            ? 'bg-rose-100/90 text-rose-950'
                            : isWatchCls
                              ? 'bg-amber-50/90 text-amber-950'
                              : ''
                        }`}
                        title={clsAlert?.summary || cls.name}
                      >
                        <div className="font-extrabold truncate">{cls.name}</div>
                        {clsAlert?.severity && (
                          <div className="mt-1">
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-tight ${
                                isCriticalCls
                                  ? 'bg-rose-700 text-white'
                                  : 'bg-amber-200 text-amber-950'
                              }`}
                            >
                              {clsAlert.badgeLabel.replace('Row', 'Class')}
                            </span>
                          </div>
                        )}
                      </th>
                    );
                  })}
                </tr>

                {/* Sub-Header Row: Class Std Dev (B1) */}
                <tr className="bg-violet-50/90 border-b-2 border-violet-200 text-violet-950 font-black">
                  <th className="py-2.5 px-4 sticky left-0 bg-violet-100/90 z-30 border-r border-slate-200 text-[11px] font-black uppercase tracking-wider">
                    <div className="flex items-center justify-between">
                      <span>Class Std Dev</span>
                      <span className="text-[10px] font-mono font-bold text-violet-700 lowercase">
                        (B1)
                      </span>
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-center bg-violet-600 text-white font-black border-r-2 border-violet-300">
                    <div className="text-xs font-black">{matrixData.grandAverageStdDev}</div>
                    <div className="text-[8px] uppercase tracking-wider text-violet-200 font-bold">
                      Grand Mean
                    </div>
                  </th>
                  {targetClasses.map((cls) => {
                    const B1 = matrixData.classStdDevs[String(cls.id)];
                    const clsAlert = patterns.classAlerts[String(cls.id)];
                    return (
                      <th
                        key={cls.id}
                        className={`py-2 px-2 text-center border-r border-slate-200/80 ${
                          clsAlert?.severity === 'critical' ? 'bg-rose-50' : ''
                        }`}
                      >
                        {B1 !== null && B1 !== undefined ? (
                          <span
                            className={`inline-block px-2 py-0.5 rounded-lg font-black text-xs shadow-2xs ${
                              clsAlert?.severity === 'critical'
                                ? 'bg-rose-700 text-white'
                                : clsAlert?.severity === 'watch'
                                  ? 'bg-amber-200 text-amber-950'
                                  : 'bg-violet-200/80 text-violet-900'
                            }`}
                          >
                            {B1}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono text-xs font-normal">—</span>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>

              {/* Data Rows for Each Subject */}
              <tbody className="divide-y divide-slate-200/80">
                {targetSubjects.map((sub) => {
                  const C1 = matrixData.subjectStdDevs[String(sub.id)];
                  const studentCount = studentCountsBySubject[String(sub.id)] || 0;
                  const subAlert = patterns.subjectAlerts[String(sub.id)];
                  const isCriticalSub = subAlert?.severity === 'critical';
                  const isWatchSub = subAlert?.severity === 'watch';

                  return (
                    <tr key={sub.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* Column 1: Sticky Subject Name + Subject Alert Badge */}
                      <td
                        className={`py-2.5 px-4 sticky left-0 z-20 border-r border-slate-200 shadow-2xs ${
                          isCriticalSub
                            ? 'bg-rose-50 border-l-4 border-l-rose-700'
                            : isWatchSub
                              ? 'bg-amber-50/70 border-l-4 border-l-amber-500'
                              : 'bg-white'
                        }`}
                        title={subAlert?.summary || sub.name}
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-black text-dark-primary text-xs">{sub.name}</span>
                          {subAlert?.severity && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                                isCriticalSub
                                  ? 'bg-rose-700 text-white'
                                  : 'bg-amber-200 text-amber-950'
                              }`}
                            >
                              {subAlert.badgeLabel.replace('Col', 'Subject')}
                            </span>
                          )}
                        </div>
                        {sub.code && (
                          <div className="text-[10px] text-dark-muted font-mono">{sub.code}</div>
                        )}
                        <div className="text-[10px] text-dark-muted font-medium mt-0.5">
                          {studentCount} {studentCount === 1 ? 'student' : 'students'}
                        </div>
                      </td>

                      {/* Column 2: Subject Std Dev (C1) */}
                      <td
                        className={`py-2.5 px-3 text-center font-black border-r-2 border-violet-300 ${
                          isCriticalSub ? 'bg-rose-50/80' : 'bg-violet-50/40 text-violet-950'
                        }`}
                      >
                        {C1 !== null && C1 !== undefined ? (
                          <div
                            className={`inline-flex items-center justify-center px-2 py-1 rounded-xl font-black text-xs shadow-2xs min-w-[42px] ${
                              isCriticalSub
                                ? 'bg-rose-700 text-white'
                                : isWatchSub
                                  ? 'bg-amber-200 text-amber-950'
                                  : 'bg-violet-100 text-violet-900'
                            }`}
                          >
                            {C1}
                          </div>
                        ) : (
                          <span className="text-slate-300 font-mono">—</span>
                        )}
                      </td>

                      {/* Class Cells */}
                      {targetClasses.map((cls) => {
                        const key = `${cls.id}_${sub.id}`;
                        const cell = matrixData.cells[key];
                        const B1 = matrixData.classStdDevs[String(cls.id)];
                        const status = evaluateStdDevStatus(
                          cell?.A1,
                          B1,
                          C1,
                          allowThresholdOverride,
                          cell?.meanMark
                        );

                        return (
                          <td
                            key={cls.id}
                            onClick={() => openCellDetail(cls, sub)}
                            className={`py-2 px-2 text-center border-r border-slate-200/80 transition-all select-none relative cursor-pointer ${status.bgClass}`}
                            title={`Click for Action Plan: ${cls.name} — ${sub.name} | Gap A1: ${cell?.A1 ?? '—'} · Avg: ${cell?.meanMark ?? '—'}% (${status.shadeLabel})`}
                          >
                            {cell?.A1 !== null && cell?.A1 !== undefined ? (
                              <div className="flex flex-col items-center justify-center py-0.5 leading-tight">
                                <div className="flex items-center justify-center gap-1">
                                  <span className="text-sm font-black tracking-tight">
                                    {cell.A1}
                                  </span>
                                  {status.showCautionIcon && (
                                    <i
                                      className={`fas fa-triangle-exclamation text-[10px] ${
                                        status.shade === 'green-low'
                                          ? 'text-amber-700'
                                          : 'text-white/90'
                                      }`}
                                    />
                                  )}
                                </div>
                                {showMeanInCells && cell.meanMark !== null && (
                                  <span
                                    className={`text-[10px] font-bold mt-0.5 ${status.subTextClass}`}
                                  >
                                    Avg {cell.meanMark}%
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-300 text-xs font-mono">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Runtime Cell Review & Action Plan Modal ── */}
      {cellModal &&
        (typeof document !== 'undefined' ? createPortal(cellModal, document.body) : cellModal)}
    </div>
  );
};

export default ExamStdDevHeatmapTab;
