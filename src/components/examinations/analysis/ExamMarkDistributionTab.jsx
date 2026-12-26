// src/components/examinations/analysis/ExamMarkDistributionTab.jsx
import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  LabelList,
} from 'recharts';
import { supabase } from '../../../utils/supabase';
import { computeBottomGroupStats } from './stdDevActionPlan';
import MarkDistributionNoticeModal from './MarkDistributionNoticeModal';

/**
 * Top 35% average of present students (max cap 15, min 1 when count > 0) —
 * mirrors computeBottomGroupStats for the Floor-to-Ceiling Dumbbell chart.
 */
const computeTopGroupAvg = (markPcts) => {
  if (!markPcts || markPcts.length === 0) return null;
  const count = markPcts.length;
  const topCount = Math.min(count, 15, Math.max(1, Math.round(count * 0.35)));
  const sortedDesc = [...markPcts].sort((a, b) => b - a);
  const slice = sortedDesc.slice(0, topCount);
  return Math.round((slice.reduce((acc, v) => acc + v, 0) / slice.length) * 10) / 10;
};

/**
 * Compact Squarified Treemap layout (Bruls–Huizing–van Wijk) returning percentage
 * coordinates [0..100] so tiles render crisply as interactive HTML buttons.
 */
const computeTreemapRectsPct = (items) => {
  if (!items || items.length === 0) return [];
  const W = 100;
  const H = 100;
  const valid = items
    .map((item) => ({ ...item, _val: Math.max(0.1, Number(item.weight) || 1) }))
    .sort((a, b) => b._val - a._val);
  const totalVal = valid.reduce((s, d) => s + d._val, 0);
  const scaled = valid.map((d) => ({ ...d, _area: (d._val / totalVal) * (W * H) }));

  const worst = (row, side) => {
    if (!row.length || side <= 0) return Infinity;
    const sum = row.reduce((s, d) => s + d._area, 0);
    const maxA = Math.max(...row.map((d) => d._area));
    const minA = Math.min(...row.map((d) => d._area));
    if (minA <= 0 || sum <= 0) return Infinity;
    const s2 = side * side;
    return Math.max((s2 * maxA) / (sum * sum), (sum * sum) / (s2 * minA));
  };

  let curX = 0;
  let curY = 0;
  let curW = W;
  let curH = H;
  let rem = [...scaled];
  const out = [];

  const placeRow = (row) => {
    const area = row.reduce((s, d) => s + d._area, 0);
    if (curW >= curH) {
      const rw = curH > 0 ? area / curH : 0;
      let y = curY;
      row.forEach((d) => {
        const rh = rw > 0 ? d._area / rw : 0;
        out.push({ ...d, x: curX, y, w: rw, h: rh });
        y += rh;
      });
      curX += rw;
      curW -= rw;
    } else {
      const rh = curW > 0 ? area / curW : 0;
      let x = curX;
      row.forEach((d) => {
        const rw = rh > 0 ? d._area / rh : 0;
        out.push({ ...d, x, y: curY, w: rw, h: rh });
        x += rw;
      });
      curY += rh;
      curH -= rh;
    }
  };

  while (rem.length > 0) {
    const side = Math.min(curW, curH);
    const row = [rem[0]];
    rem = rem.slice(1);
    while (rem.length > 0) {
      if (worst([...row, rem[0]], side) <= worst(row, side)) {
        row.push(rem[0]);
        rem = rem.slice(1);
      } else {
        break;
      }
    }
    placeRow(row);
  }
  return out;
};

const ExamMarkDistributionTab = ({
  schedule = null,
  classes = [],
  subjects = [],
  selectedClassIds = [],
  selectedSubjectIds = [],
  selectedSubjectId = '',
  results = [],
  entries = [],
  loading = false,
  tabActionsRef = null,
}) => {
  const [chartView, setChartView] = useState('diverging'); // 'diverging' | 'dumbbell' | 'both'
  const [colsPerRow, setColsPerRow] = useState(2); // 1 | 2 (default 2)
  const [showSupportNeeded, setShowSupportNeeded] = useState(false); // default OFF
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showAllTables, setShowAllTables] = useState(false);
  const [cardTableOpenMap, setCardTableOpenMap] = useState({});
  const [cardSearch, setCardSearch] = useState('');
  const [drilldown, setDrilldown] = useState(null); // { className, subjectName, maxMarks, studentsList, absentList, stats }
  const [studentMap, setStudentMap] = useState({}); // { [id]: { student_name, admission_no }, [admission_no]: ... }

  // Load student names once for all entries in this schedule (for Drilldown & Cross-Subject Strugglers)
  useEffect(() => {
    if (!entries || entries.length === 0) return;
    const uniqueIds = Array.from(
      new Set(entries.map((e) => e.student_id).filter((id) => id !== null && id !== undefined))
    );
    if (uniqueIds.length === 0) return;

    let cancelled = false;
    const fetchStudents = async () => {
      try {
        const CHUNK = 200;
        const map = {};
        for (let i = 0; i < uniqueIds.length; i += CHUNK) {
          const chunk = uniqueIds.slice(i, i + CHUNK);
          const { data } = await supabase
            .from('students')
            .select('id, student_name, admission_no')
            .in('id', chunk);
          (data || []).forEach((s) => {
            map[String(s.id)] = s;
            if (s.admission_no) map[String(s.admission_no)] = s;
          });
        }
        if (!cancelled) setStudentMap(map);
      } catch (err) {
        console.error('Failed to load student names for mark distribution drilldown:', err);
      }
    };
    fetchStudents();
    return () => {
      cancelled = true;
    };
  }, [entries]);

  // Escape key closes drilldown modal
  useEffect(() => {
    if (!drilldown) return;
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') setDrilldown(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drilldown]);

  const getStudentLabel = (entry) => {
    const info =
      studentMap[String(entry.student_id)] ||
      (entry.admission_no ? studentMap[String(entry.admission_no)] : null);
    return {
      name: info?.student_name || `Student #${entry.student_id || entry.admission_no || '?'}`,
      admissionNo: info?.admission_no || entry.admission_no || '',
    };
  };

  // Index results by `${class_id}_${subject_id}`
  const resultByClassSubject = useMemo(() => {
    const map = {};
    results.forEach((r) => {
      map[`${r.class_id}_${r.subject_id}`] = r;
    });
    return map;
  }, [results]);

  // Group entries by result_id for O(1) lookup
  const entriesByResultId = useMemo(() => {
    const map = {};
    entries.forEach((e) => {
      const k = String(e.result_id);
      if (!map[k]) map[k] = [];
      map[k].push(e);
    });
    return map;
  }, [entries]);

  // Filtered classes
  const targetClasses = useMemo(() => {
    if (!classes || classes.length === 0) return [];
    if (!selectedClassIds || selectedClassIds.length === 0) return classes;
    return classes.filter((c) => selectedClassIds.map(String).includes(String(c.id)));
  }, [classes, selectedClassIds]);

  // Filtered subjects
  const targetSubjects = useMemo(() => {
    if (!subjects || subjects.length === 0) return [];
    const withResults = new Set(results.map((r) => String(r.subject_id)));
    let list = subjects.filter((s) => withResults.has(String(s.id)));
    if (list.length === 0) list = subjects;
    if (selectedSubjectIds && selectedSubjectIds.length > 0) {
      list = list.filter((s) => selectedSubjectIds.map(String).includes(String(s.id)));
    } else if (selectedSubjectId && selectedSubjectId !== 'all') {
      list = list.filter((s) => String(s.id) === String(selectedSubjectId));
    }
    return list;
  }, [subjects, results, selectedSubjectIds, selectedSubjectId]);

  // Build per-class cards + overall KPIs + 10%-bin Score Distribution Curve + 3-Zone Action Treemap
  const {
    classCards,
    overallKPIs,
    distributionBins,
    remedialTreemap,
    quickWinTreemap,
    topTreemap,
    treemapTotals,
  } = useMemo(() => {
    const allPresentPcts = [];
    let totalPresentPapers = 0;
    let totalAbsentPapers = 0;
    let totalRemedial = 0; // < 40%
    let totalQuickWins = 0; // 40 - 49.9%
    let totalPassMid = 0; // 50 - 74.9%
    let totalMastery = 0; // >= 75%

    const cards = [];

    targetClasses.forEach((cls) => {
      const subjectRows = [];
      const uniqueStudentKeys = new Set();
      const studentFailSubjects = {}; // studentKey -> { entry, subjects: [{ name, pct }] }
      let clsPresentPapers = 0;
      let clsAbsentPapers = 0;
      let clsPassPapers = 0;
      let clsPctSum = 0;

      targetSubjects.forEach((sub) => {
        const res = resultByClassSubject[`${cls.id}_${sub.id}`];
        if (!res) return;

        const maxMarks = Number(res.max_marks) || 100;
        const rawEntries = entriesByResultId[String(res.id)] || [];
        const presentEntries = [];
        const absentEntries = [];

        rawEntries.forEach((e) => {
          const sKey = String(e.student_id || e.admission_no || e.id);
          if (e.is_absent) {
            absentEntries.push(e);
            uniqueStudentKeys.add(sKey);
            return;
          }
          if (e.marks_obtained === null || e.marks_obtained === undefined || isNaN(Number(e.marks_obtained))) {
            return;
          }
          const pct = Math.max(0, Math.min(100, (Number(e.marks_obtained) / maxMarks) * 100));
          presentEntries.push({ ...e, pct: Math.round(pct * 10) / 10, maxMarks });
          uniqueStudentKeys.add(sKey);

          if (pct < 50) {
            if (!studentFailSubjects[sKey]) {
              studentFailSubjects[sKey] = { entry: e, subjects: [] };
            }
            studentFailSubjects[sKey].subjects.push({
              name: sub.name,
              pct: Math.round(pct * 10) / 10,
            });
          }
        });

        if (presentEntries.length === 0) return;

        const pcts = presentEntries.map((p) => p.pct);
        const count = pcts.length;
        const remedialCount = pcts.filter((p) => p < 40).length;
        const quickWinCount = pcts.filter((p) => p >= 40 && p < 50).length;
        const passMidCount = pcts.filter((p) => p >= 50 && p < 75).length;
        const masteryCount = pcts.filter((p) => p >= 75).length;
        const failCount = remedialCount + quickWinCount;
        const passCount = passMidCount + masteryCount;

        const avgPct = Math.round((pcts.reduce((a, b) => a + b, 0) / count) * 10) / 10;
        const passRate = Math.round((passCount / count) * 100 * 10) / 10;
        const failRate = Math.round((failCount / count) * 100 * 10) / 10;
        const { bottomAvg, bottomCount } = computeBottomGroupStats(pcts);
        const topAvg = computeTopGroupAvg(pcts);

        const remedialPct = Math.round((remedialCount / count) * 100 * 10) / 10;
        const quickWinPct = Math.round((quickWinCount / count) * 100 * 10) / 10;
        const passMidPct = Math.round((passMidCount / count) * 100 * 10) / 10;
        const masteryPct = Math.round((masteryCount / count) * 100 * 10) / 10;

        // Accumulate totals
        allPresentPcts.push(...pcts);
        totalPresentPapers += count;
        totalAbsentPapers += absentEntries.length;
        totalRemedial += remedialCount;
        totalQuickWins += quickWinCount;
        totalPassMid += passMidCount;
        totalMastery += masteryCount;

        clsPresentPapers += count;
        clsAbsentPapers += absentEntries.length;
        clsPassPapers += passCount;
        clsPctSum += pcts.reduce((a, b) => a + b, 0);

        subjectRows.push({
          id: `${cls.id}_${sub.id}`,
          subjectId: sub.id,
          subjectName: sub.name,
          maxMarks,
          presentCount: count,
          absentCount: absentEntries.length,
          remedialCount,
          quickWinCount,
          passMidCount,
          masteryCount,
          failCount,
          passCount,
          remedialPct,
          quickWinPct,
          passMidPct,
          masteryPct,
          passRate,
          failRate,
          avgPct,
          bottomAvg,
          bottomCount,
          topAvg,
          presentEntries,
          absentEntries,
        });
      });

      if (subjectRows.length === 0) return;

      // Sort subjects: highest failRate first, then lowest avgPct (most urgent at top for teacher discussion)
      subjectRows.sort((a, b) => {
        if (b.failRate !== a.failRate) return b.failRate - a.failRate;
        return a.avgPct - b.avgPct;
      });

      // Students struggling across 2+ subjects in this class
      const multiSubjectStrugglers = Object.values(studentFailSubjects)
        .filter((s) => s.subjects.length >= 2)
        .sort((a, b) => b.subjects.length - a.subjects.length);

      cards.push({
        id: String(cls.id),
        className: cls.name,
        uniqueStudents: uniqueStudentKeys.size,
        subjectCount: subjectRows.length,
        presentPapers: clsPresentPapers,
        absentPapers: clsAbsentPapers,
        overallAvg: clsPresentPapers > 0 ? Math.round((clsPctSum / clsPresentPapers) * 10) / 10 : 0,
        passRate:
          clsPresentPapers > 0 ? Math.round((clsPassPapers / clsPresentPapers) * 100 * 10) / 10 : 0,
        subjectRows,
        multiSubjectStrugglers,
      });
    });

    // 10%-bin Score Distribution Curve (0-9, 10-19, ..., 90-100)
    const bins = Array.from({ length: 10 }, (_, idx) => {
      const start = idx * 10;
      const end = idx === 9 ? 100 : start + 9;
      return {
        label: idx === 9 ? '90–100%' : `${start}–${end}%`,
        midpoint: start + 5,
        count: 0,
        isFail: start < 50,
      };
    });
    allPresentPcts.forEach((p) => {
      const idx = Math.min(9, Math.max(0, Math.floor(p / 10)));
      bins[idx].count += 1;
    });

    const overallMean =
      allPresentPcts.length > 0
        ? Math.round((allPresentPcts.reduce((a, b) => a + b, 0) / allPresentPcts.length) * 10) / 10
        : 0;
    const pctOf = (n) =>
      totalPresentPapers > 0 ? Math.round((n / totalPresentPapers) * 100 * 10) / 10 : 0;

    // Build 3-Zone Action Treemaps: Needs Remedial (Red) | Quick Wins (Amber) | Top Performers (Green)
    const remedialRaw = [];
    const quickWinRaw = [];
    const topRaw = [];

    cards.forEach((card) => {
      card.subjectRows.forEach((row) => {
        const base = {
          id: row.id,
          className: card.className,
          subjectName: row.subjectName,
          avgPct: row.avgPct,
          passRate: row.passRate,
          bottomAvg: row.bottomAvg,
          failCount: row.failCount,
          remedialCount: row.remedialCount,
          quickWinCount: row.quickWinCount,
          masteryCount: row.masteryCount,
          presentCount: row.presentCount,
          card,
          row,
        };

        if (row.remedialCount > 0 || row.avgPct < 50) {
          remedialRaw.push({
            ...base,
            weight: Math.max(1, row.failCount * 2 + (100 - row.avgPct) / 25),
            bg: row.avgPct < 50 ? '#C00000' : row.failRate >= 30 ? '#FF0000' : '#FF9999',
            fg: row.avgPct < 50 || row.failRate >= 30 ? '#FFFFFF' : '#7F1D1D',
          });
        } else if (row.quickWinCount > 0) {
          quickWinRaw.push({
            ...base,
            weight: Math.max(1, row.quickWinCount * 2 + (75 - Math.min(75, row.avgPct)) / 15),
            bg: '#FFC000',
            fg: '#422006',
          });
        } else if (row.passRate >= 90 && row.avgPct >= 75) {
          topRaw.push({
            ...base,
            weight: Math.max(10, row.avgPct),
            bg: row.avgPct >= 85 ? '#008000' : '#00B050',
            fg: row.avgPct >= 85 ? '#FFFFFF' : '#052E16',
          });
        }
      });
    });

    remedialRaw.sort((a, b) => b.weight - a.weight);
    quickWinRaw.sort((a, b) => b.weight - a.weight);
    topRaw.sort((a, b) => b.weight - a.weight);

    const TREEMAP_LIMIT = 12;
    const remedialTreemap = computeTreemapRectsPct(remedialRaw.slice(0, TREEMAP_LIMIT));
    const quickWinTreemap = computeTreemapRectsPct(quickWinRaw.slice(0, TREEMAP_LIMIT));
    const topTreemap = computeTreemapRectsPct(topRaw.slice(0, TREEMAP_LIMIT));

    return {
      classCards: cards,
      overallKPIs: {
        totalPresentPapers,
        totalAbsentPapers,
        overallMean,
        passCount: totalPassMid + totalMastery,
        passRate: pctOf(totalPassMid + totalMastery),
        quickWinCount: totalQuickWins,
        quickWinPct: pctOf(totalQuickWins),
        remedialCount: totalRemedial,
        remedialPct: pctOf(totalRemedial),
        masteryCount: totalMastery,
        masteryPct: pctOf(totalMastery),
      },
      distributionBins: bins,
      remedialTreemap,
      quickWinTreemap,
      topTreemap,
      treemapTotals: {
        remedial: remedialRaw.length,
        quickWin: quickWinRaw.length,
        top: topRaw.length,
      },
    };
  }, [targetClasses, targetSubjects, resultByClassSubject, entriesByResultId]);

  const filteredCards = useMemo(() => {
    if (!cardSearch.trim()) return classCards;
    const q = cardSearch.toLowerCase().trim();
    return classCards.filter(
      (c) =>
        c.className.toLowerCase().includes(q) ||
        c.subjectRows.some((s) => s.subjectName.toLowerCase().includes(q))
    );
  }, [classCards, cardSearch]);

  const toggleCardTable = (id) => {
    setCardTableOpenMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openSubjectDrilldown = (clsCard, subRow) => {
    const present = [...subRow.presentEntries]
      .map((e) => ({ ...e, ...getStudentLabel(e) }))
      .sort((a, b) => a.pct - b.pct);
    const absent = subRow.absentEntries.map((e) => ({ ...e, ...getStudentLabel(e) }));
    setDrilldown({
      className: clsCard.className,
      subjectName: subRow.subjectName,
      maxMarks: subRow.maxMarks,
      stats: subRow,
      present,
      absent,
    });
  };

  const handleExportCSV = () => {
    if (filteredCards.length === 0) return;
    const headers = [
      'Class',
      'Subject',
      'Present',
      'Absent',
      'Remedial (<40%)',
      'Quick Wins (40-49%)',
      'Pass (50-74%)',
      'Mastery (>=75%)',
      'Pass Rate %',
      'Avg %',
      'B.Avg %',
      'Top 35% Avg %',
    ];
    const rows = [];
    filteredCards.forEach((card) => {
      card.subjectRows.forEach((r) => {
        rows.push([
          card.className,
          r.subjectName,
          r.presentCount,
          r.absentCount,
          r.remedialCount,
          r.quickWinCount,
          r.passMidCount,
          r.masteryCount,
          r.passRate,
          r.avgPct,
          r.bottomAvg ?? '—',
          r.topAvg ?? '—',
        ]);
      });
    });

    const csvContent = [
      headers.join(','),
      ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')),
    ].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Mark_Distribution_${schedule?.name || 'Exam'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Register active tab actions with global header Export & Print icons
  useEffect(() => {
    if (!tabActionsRef) return;
    tabActionsRef.current = {
      onExport: handleExportCSV,
      onPrint: () => {
        if (filteredCards.length > 0) {
          setShowPrintModal(true);
        }
      },
    };
    return () => {
      if (tabActionsRef.current) {
        tabActionsRef.current = { onExport: null, onPrint: null };
      }
    };
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 bg-white border border-light-border rounded-3xl shadow-xs">
        <div className="w-10 h-10 border-4 border-violet-500 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-semibold text-dark-muted">
          Loading student mark distributions across all classes...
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
          Please select an examination schedule from the top filter.
        </p>
      </div>
    );
  }

  const drilldownModal = drilldown ? (
    <div
      className="fixed inset-0 z-[9999] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) setDrilldown(null);
      }}
    >
      <div className="bg-white rounded-3xl border border-light-border shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/80 flex items-start justify-between gap-3 shrink-0">
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-violet-700">
              Subject Teacher Action Drilldown · Pass = 50%
            </div>
            <h3 className="text-base font-black text-dark-primary mt-0.5">
              {drilldown.className} — {drilldown.subjectName}
            </h3>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] font-bold text-dark-muted">
              <span>Pass Rate: <strong className="text-emerald-700">{drilldown.stats.passRate}%</strong></span>
              <span>·</span>
              <span>Avg: <strong className="text-dark-primary">{drilldown.stats.avgPct}%</strong></span>
              <span>·</span>
              <span>B.Avg: <strong className="text-amber-700">{drilldown.stats.bottomAvg ?? '—'}%</strong></span>
              <span>·</span>
              <span>Present: <strong>{drilldown.stats.presentCount}</strong></span>
              {drilldown.absent.length > 0 && (
                <>
                  <span>·</span>
                  <span className="text-rose-600">Absent: <strong>{drilldown.absent.length}</strong></span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDrilldown(null)}
            className="w-8 h-8 rounded-xl bg-slate-200/70 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
          >
            <i className="fas fa-times text-xs" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Student Dot Plot (0% -> 50% Pass Line -> 100%) */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-dark-muted">
              <span>Student Score Dot Plot (hover any dot for student &amp; score)</span>
              <span className="text-rose-600 font-black">50% Pass Line</span>
            </div>
            <div className="relative h-14 bg-white border border-slate-200 rounded-xl px-3 flex items-center">
              {/* 50% vertical dashed pass line */}
              <div
                className="absolute top-0 bottom-0 border-l-2 border-dashed border-rose-500/80 z-10"
                style={{ left: '50%' }}
              />
              {/* 75% subtle mastery line */}
              <div
                className="absolute top-0 bottom-0 border-l border-dashed border-emerald-400/70 z-0"
                style={{ left: '75%' }}
              />
              {/* Baseline */}
              <div className="w-full h-0.5 bg-slate-200" />

              {/* Individual student dots */}
              {drilldown.present.map((stu, idx) => {
                const color =
                  stu.pct < 40
                    ? '#DC2626'
                    : stu.pct < 50
                      ? '#F59E0B'
                      : stu.pct < 75
                        ? '#65A30D'
                        : '#15803D';
                // Slight vertical jitter so overlapping scores stay visible
                const jitterY = ((idx % 3) - 1) * 9;
                return (
                  <div
                    key={`${stu.id}_${idx}`}
                    style={{
                      left: `${Math.max(2, Math.min(98, stu.pct))}%`,
                      top: `calc(50% + ${jitterY}px)`,
                      backgroundColor: color,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-white shadow-xs hover:scale-150 transition-transform cursor-pointer z-20"
                    title={`${stu.name}${stu.admissionNo ? ` (${stu.admissionNo})` : ''}: ${stu.marks_obtained}/${stu.maxMarks} (${stu.pct}%)`}
                  />
                );
              })}
            </div>
            <div className="flex justify-between text-[10px] font-bold text-slate-500 px-1">
              <span>0%</span>
              <span>25%</span>
              <span className="text-rose-600">50% Pass</span>
              <span className="text-emerald-700">75% Mastery</span>
              <span>100%</span>
            </div>
          </div>

          {/* 3 Actionable Student Groups */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Remedial (<40%) */}
            <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-rose-800">
                  <i className="fas fa-life-ring mr-1.5" />
                  Remedial (&lt;40%)
                </span>
                <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black">
                  {drilldown.present.filter((s) => s.pct < 40).length}
                </span>
              </div>
              <div className="space-y-1 max-h-52 overflow-y-auto">
                {drilldown.present.filter((s) => s.pct < 40).length === 0 ? (
                  <p className="text-[11px] text-slate-400 italic">None</p>
                ) : (
                  drilldown.present
                    .filter((s) => s.pct < 40)
                    .map((s, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-[11px] bg-white rounded-lg px-2.5 py-1.5 border border-rose-100"
                      >
                        <span className="font-bold text-dark-primary truncate mr-2">{s.name}</span>
                        <span className="font-black text-rose-700 shrink-0">{s.pct}%</span>
                      </div>
                    ))
                )}
              </div>
            </div>

            {/* Quick Wins (40-49%) */}
            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-amber-900">
                  <i className="fas fa-bolt mr-1.5 text-amber-600" />
                  Quick Wins (40–49%)
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black">
                  {drilldown.present.filter((s) => s.pct >= 40 && s.pct < 50).length}
                </span>
              </div>
              <div className="space-y-1 max-h-52 overflow-y-auto">
                {drilldown.present.filter((s) => s.pct >= 40 && s.pct < 50).length === 0 ? (
                  <p className="text-[11px] text-slate-400 italic">None</p>
                ) : (
                  drilldown.present
                    .filter((s) => s.pct >= 40 && s.pct < 50)
                    .map((s, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-[11px] bg-white rounded-lg px-2.5 py-1.5 border border-amber-100"
                      >
                        <span className="font-bold text-dark-primary truncate mr-2">{s.name}</span>
                        <span className="font-black text-amber-800 shrink-0">{s.pct}%</span>
                      </div>
                    ))
                )}
              </div>
            </div>

            {/* Peer Buddies (>=75%) */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-emerald-800">
                  <i className="fas fa-star mr-1.5 text-emerald-600" />
                  Peer Buddies (≥75%)
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                  {drilldown.present.filter((s) => s.pct >= 75).length}
                </span>
              </div>
              <div className="space-y-1 max-h-52 overflow-y-auto">
                {drilldown.present.filter((s) => s.pct >= 75).length === 0 ? (
                  <p className="text-[11px] text-slate-400 italic">None</p>
                ) : (
                  [...drilldown.present]
                    .filter((s) => s.pct >= 75)
                    .reverse()
                    .map((s, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-[11px] bg-white rounded-lg px-2.5 py-1.5 border border-emerald-100"
                      >
                        <span className="font-bold text-dark-primary truncate mr-2">{s.name}</span>
                        <span className="font-black text-emerald-700 shrink-0">{s.pct}%</span>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>

          {/* Absent Students */}
          {drilldown.absent.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="text-[11px] font-black text-slate-700 mb-1.5">
                Absent ({drilldown.absent.length}):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {drilldown.absent.map((s, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-600"
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  ) : null;

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* ── 1. Decision-Focused KPI Strip (Pass = 50%) ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 print:hidden">
        <div className="bg-white border border-emerald-200 rounded-2xl p-3.5 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 block">
            Pass Rate (≥50%)
          </span>
          <div className="text-2xl font-black text-emerald-700 mt-1">{overallKPIs.passRate}%</div>
          <div className="text-[10px] text-dark-muted font-semibold mt-0.5">
            {overallKPIs.passCount} of {overallKPIs.totalPresentPapers} papers · Mean {overallKPIs.overallMean}%
          </div>
        </div>

        <div className="bg-white border border-amber-200 rounded-2xl p-3.5 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 block">
            Quick Wins (40–49%)
          </span>
          <div className="text-2xl font-black text-amber-700 mt-1">{overallKPIs.quickWinCount}</div>
          <div className="text-[10px] text-dark-muted font-semibold mt-0.5">
            {overallKPIs.quickWinPct}% · Closest to passing
          </div>
        </div>

        <div className="bg-white border border-rose-200 rounded-2xl p-3.5 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-rose-700 block">
            Needs Remedial (&lt;40%)
          </span>
          <div className="text-2xl font-black text-rose-700 mt-1">{overallKPIs.remedialCount}</div>
          <div className="text-[10px] text-dark-muted font-semibold mt-0.5">
            {overallKPIs.remedialPct}% · Foundational support
          </div>
        </div>

        <div className="bg-white border border-teal-200 rounded-2xl p-3.5 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-teal-800 block">
            Mastery (≥75%)
          </span>
          <div className="text-2xl font-black text-teal-700 mt-1">{overallKPIs.masteryRate ?? overallKPIs.masteryPct}%</div>
          <div className="text-[10px] text-dark-muted font-semibold mt-0.5">
            {overallKPIs.masteryCount} papers excelling
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-2xs col-span-2 sm:col-span-1">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 block">
            Absent Entries
          </span>
          <div className="text-2xl font-black text-slate-800 mt-1">{overallKPIs.totalAbsentPapers}</div>
          <div className="text-[10px] text-dark-muted font-semibold mt-0.5">
            Excluded from averages
          </div>
        </div>
      </div>

      {/* ── 2. Overall Score Distribution Curve (10% Bins + Smooth Curve + 50% Pass Line) ── */}
      {overallKPIs.totalPresentPapers > 0 && (
        <div className="bg-white border border-light-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-2 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-dark-primary flex items-center gap-2">
                <i className="fas fa-wave-square text-violet-600" />
                <span>Score Distribution Curve</span>
              </h2>
              <p className="text-[11px] text-dark-muted">
                Shows overall exam shape across all visible class–subject papers (Pass = 50%, Mean = {overallKPIs.overallMean}%).
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1 text-rose-600">
                <span className="w-2.5 h-0.5 bg-rose-600 inline-block" /> 50% Pass Line
              </span>
              <span className="inline-flex items-center gap-1 text-violet-700">
                <span className="w-2.5 h-2.5 rounded-full bg-violet-500/30 border border-violet-600 inline-block" /> Distribution
              </span>
            </div>
          </div>

          <div className="w-full h-52">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={distributionBins} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="distCurveGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#475569', fontSize: 10, fontWeight: 700 }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                />
                <YAxis tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderRadius: '14px',
                    border: '1px solid #334155',
                    color: '#fff',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                  formatter={(v) => [`${v} papers`, 'Count']}
                />
                <ReferenceLine
                  x="50–59%"
                  stroke="#dc2626"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  label={{ value: '50% Pass', position: 'insideTopRight', fill: '#dc2626', fontSize: 10, fontWeight: 800 }}
                />
                <Bar dataKey="count" barSize={28} fill="#c4b5fd" radius={[6, 6, 0, 0]}>
                  <LabelList
                    dataKey="count"
                    position="top"
                    formatter={(v) => (v > 0 ? v : '')}
                    style={{ fill: '#4c1d95', fontSize: 10, fontWeight: 800 }}
                  />
                </Bar>
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#6d28d9"
                  strokeWidth={2.5}
                  fill="url(#distCurveGrad)"
                  dot={{ r: 3, fill: '#6d28d9' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* ── 2b. 3-Zone Action Treemap: Needs Remedial (Red) | Quick Wins (Amber) | Top Performers (Green) ── */}
      {(remedialTreemap.length > 0 || quickWinTreemap.length > 0 || topTreemap.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 print:hidden">
          {[
            {
              key: 'remedial',
              title: 'Needs Remedial',
              subtitle: 'Has students <40% or Avg <50%',
              badgeClass: 'bg-[#C00000] text-white',
              borderClass: 'border-rose-200',
              icon: 'fa-life-ring text-rose-600',
              tiles: remedialTreemap,
              totalCount: treemapTotals.remedial,
              emptyText: 'No Class–Subjects need remedial (<40%)!',
              renderMetric: (t) => `${t.failCount}/${t.presentCount} <50%`,
              renderSub: (t) => `Avg ${t.avgPct}%`,
            },
            {
              key: 'quick-wins',
              title: 'Quick Wins',
              subtitle: 'Borderline 40–49% (closest to pass)',
              badgeClass: 'bg-[#FFC000] text-[#422006]',
              borderClass: 'border-amber-200',
              icon: 'fa-bolt text-amber-600',
              tiles: quickWinTreemap,
              totalCount: treemapTotals.quickWin,
              emptyText: 'No borderline 40–49% subjects.',
              renderMetric: (t) => `${t.quickWinCount} near pass`,
              renderSub: (t) => `Avg ${t.avgPct}%`,
            },
            {
              key: 'top',
              title: 'Top Performers',
              subtitle: 'Pass ≥90% & Avg ≥75%',
              badgeClass: 'bg-[#008000] text-white',
              borderClass: 'border-emerald-200',
              icon: 'fa-crown text-emerald-600',
              tiles: topTreemap,
              totalCount: treemapTotals.top,
              emptyText: 'No subjects reached ≥90% Pass & ≥75% Avg.',
              renderMetric: (t) => `${t.avgPct}% Avg`,
              renderSub: (t) => `Pass ${t.passRate}%`,
            },
          ].map((zone) => (
            <div
              key={zone.key}
              className={`bg-white border ${zone.borderClass} rounded-3xl p-4 shadow-xs flex flex-col space-y-2.5`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs sm:text-sm font-black text-dark-primary flex items-center gap-1.5">
                    <i className={`fas ${zone.icon}`} />
                    <span>{zone.title}</span>
                  </h3>
                  <p className="text-[10px] text-dark-muted">
                    {zone.subtitle}
                    {zone.totalCount > zone.tiles.length && (
                      <span className="font-bold text-slate-600"> · Top {zone.tiles.length} of {zone.totalCount}</span>
                    )}
                  </p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${zone.badgeClass}`}>
                  {zone.totalCount}
                </span>
              </div>

              {zone.tiles.length === 0 ? (
                <div className="h-[420px] rounded-2xl bg-slate-50/70 border border-dashed border-slate-200 flex items-center justify-center text-center px-4 text-xs font-semibold text-dark-muted">
                  {zone.emptyText}
                </div>
              ) : (
                <div className="relative w-full h-[420px] rounded-2xl overflow-hidden bg-white">
                  {zone.tiles.map((t) => {
                    const isCompact = t.w < 26 || t.h < 18;
                    const showSub = t.w >= 26 && t.h >= 22;
                    const showCompactAvg = isCompact && t.h >= 12;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => openSubjectDrilldown(t.card, t.row)}
                        style={{
                          left: `${t.x}%`,
                          top: `${t.y}%`,
                          width: `${t.w}%`,
                          height: `${t.h}%`,
                          backgroundColor: t.bg,
                          color: t.fg,
                        }}
                        className="absolute p-1 border border-white rounded-lg flex flex-col items-center justify-center text-center overflow-hidden hover:brightness-95 transition-all cursor-pointer"
                        title={`${t.className} — ${t.subjectName} | Avg ${t.avgPct}% · Pass ${t.passRate}% · B.Avg ${t.bottomAvg ?? '—'}% · <50%: ${t.failCount}/${t.presentCount} — Click for student list`}
                      >
                        <span
                          className={`font-extrabold leading-tight truncate w-full ${
                            isCompact ? 'text-[9.5px]' : 'text-[10.5px]'
                          }`}
                        >
                          {t.className}
                        </span>
                        <span
                          className={`font-bold leading-tight w-full opacity-95 ${
                            isCompact ? 'text-[9px] truncate' : 'text-[10px] line-clamp-2'
                          }`}
                        >
                          {t.subjectName}
                        </span>
                        {!isCompact ? (
                          <>
                            <span className="text-[11px] font-black leading-tight mt-0.5">
                              {zone.renderMetric(t)}
                            </span>
                            {showSub && (
                              <span className="text-[9.5px] font-bold opacity-85 leading-tight">
                                {zone.renderSub(t)}
                              </span>
                            )}
                          </>
                        ) : showCompactAvg ? (
                          <span className="text-[9px] font-black leading-tight opacity-90">
                            Avg {t.avgPct}%
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── 3. All-Classes Teacher Review Board ── */}
      <div className="bg-white border border-light-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
        {/* Controls Toolbar */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm sm:text-base font-black text-dark-primary flex items-center gap-2">
              <i className="fas fa-chalkboard-user text-violet-600" />
              <span>Class-Wise Subject Review ({filteredCards.length} {filteredCards.length === 1 ? 'Class' : 'Classes'})</span>
            </h2>
            <p className="text-[11px] text-dark-muted">
              Subjects sorted most urgent → strongest. Click any subject row to view the Student Dot Plot &amp; Remedial/Quick-Win lists.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {/* Chart Mode Toggle */}
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-xl text-xs font-bold text-dark-muted border border-slate-200/70">
              {[
                { id: 'both', label: 'Both Charts' },
                { id: 'diverging', label: 'Pass / Fail' },
                { id: 'dumbbell', label: 'Floor → Ceiling' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setChartView(m.id)}
                  className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                    chartView === m.id
                      ? 'bg-white text-dark-primary shadow-2xs font-extrabold'
                      : 'hover:text-dark-primary'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Cols Toggle */}
            <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200/80 px-2 py-1 rounded-xl text-xs font-bold">
              <span className="text-[10px] text-slate-400 uppercase mr-0.5">Cols:</span>
              {[1, 2].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setColsPerRow(n)}
                  className={`w-6 h-6 rounded-lg text-xs font-bold cursor-pointer ${
                    colsPerRow === n ? 'bg-violet-600 text-white' : 'text-dark-muted hover:bg-slate-200'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowSupportNeeded((p) => !p)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                showSupportNeeded
                  ? 'bg-rose-50 text-rose-700 border-rose-300'
                  : 'bg-white text-dark-muted border-light-border hover:bg-slate-50'
              }`}
              title="Show or hide multi-subject struggling students list under each class"
            >
              <i className="fas fa-users-viewfinder text-rose-600" />
              <span>{showSupportNeeded ? 'Hide Support Needed' : 'Support Needed'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAllTables((p) => !p)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                showAllTables
                  ? 'bg-violet-50 text-violet-700 border-violet-300'
                  : 'bg-white text-dark-muted border-light-border hover:bg-slate-50'
              }`}
            >
              <i className="fas fa-table text-violet-600" />
              <span>{showAllTables ? 'Hide Tables' : 'All Tables'}</span>
            </button>

            <div className="relative w-44">
              <i className="fas fa-search absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-slate-400" />
              <input
                type="text"
                value={cardSearch}
                onChange={(e) => setCardSearch(e.target.value)}
                placeholder="Filter class/subject..."
                className="w-full pl-7 pr-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-violet-500 font-semibold"
              />
            </div>
          </div>
        </div>

        {/* Legend Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold bg-slate-50/80 border border-slate-200/70 rounded-xl px-3 py-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-rose-700">
              <span className="w-3 h-3 rounded-xs bg-[#DC2626] inline-block" /> Remedial (&lt;40%)
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-800">
              <span className="w-3 h-3 rounded-xs bg-[#F59E0B] inline-block" /> Quick Wins (40–49%)
            </span>
            <span className="inline-flex items-center gap-1.5 text-lime-800">
              <span className="w-3 h-3 rounded-xs bg-[#84CC16] inline-block" /> Pass (50–74%)
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-800">
              <span className="w-3 h-3 rounded-xs bg-[#15803D] inline-block" /> Mastery (≥75%)
            </span>
          </div>
          <div className="flex items-center gap-3 text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> B.Avg
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-900 inline-block" /> Avg
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" /> Top 35%
            </span>
          </div>
        </div>

        {/* Class Cards Grid */}
        {filteredCards.length === 0 ? (
          <div className="text-center py-16 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
            <p className="text-xs font-bold text-dark-primary">No matching class or subject data</p>
          </div>
        ) : (
          <div className={`grid gap-5 ${colsPerRow === 2 ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'}`}>
            {filteredCards.map((card) => {
              const isTableOpen = showAllTables || Boolean(cardTableOpenMap[card.id]);
              return (
                <div
                  key={card.id}
                  className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs space-y-4"
                >
                  {/* Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm sm:text-base font-black text-dark-primary">
                          {card.className}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-800 border border-emerald-200">
                          Pass {card.passRate}%
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-violet-50 text-violet-800 border border-violet-200">
                          Avg {card.overallAvg}%
                        </span>
                        {card.absentPapers > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                            {card.absentPapers} absent
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-dark-muted font-medium mt-0.5">
                        {card.uniqueStudents} students · {card.subjectCount} subjects
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleCardTable(card.id)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border cursor-pointer flex items-center gap-1 ${
                        isTableOpen
                          ? 'bg-violet-100 text-violet-800 border-violet-200'
                          : 'bg-slate-50 text-dark-muted border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <i className="fas fa-table text-[10px]" />
                      <span>{isTableOpen ? 'Hide Table' : 'Table'}</span>
                    </button>
                  </div>

                  {/* Charts Area: Diverging Pass/Fail + Floor-to-Ceiling Dumbbell */}
                  <div
                    className={`grid gap-4 ${
                      chartView === 'both' && colsPerRow === 1 ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
                    }`}
                  >
                    {/* A. Diverging Pass/Fail Chart (Centered on 50% Pass Line) */}
                    {(chartView === 'both' || chartView === 'diverging') && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-500 px-1">
                          <span>Subject (Click for Students)</span>
                          <div className="flex items-center gap-4">
                            <span className="text-rose-600">← Below 50%</span>
                            <span className="text-emerald-700">Passing ≥50% →</span>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          {card.subjectRows.map((row) => (
                            <button
                              key={row.id}
                              type="button"
                              onClick={() => openSubjectDrilldown(card, row)}
                              className="w-full grid grid-cols-[125px_1fr_44px] sm:grid-cols-[145px_1fr_48px] items-center gap-2 py-1 px-1.5 rounded-xl hover:bg-violet-50/70 transition-colors text-left cursor-pointer group"
                              title={`${row.subjectName}: Pass ${row.passRate}% | Remedial ${row.remedialCount}, Quick Wins ${row.quickWinCount}, Pass ${row.passMidCount}, Mastery ${row.masteryCount} — Click for student list`}
                            >
                              <span className="text-[11px] font-bold text-dark-primary truncate group-hover:text-violet-700">
                                {row.subjectName}
                              </span>

                              {/* Diverging Bar Track */}
                              <div className="grid grid-cols-2 items-center h-5 bg-slate-100/80 rounded-lg overflow-hidden relative">
                                {/* Left Half: Failed (<50%) extending left from center */}
                                <div className="flex justify-end h-full border-r-2 border-slate-700/70">
                                  {row.remedialPct > 0 && (
                                    <div
                                      style={{ width: `${row.remedialPct}%` }}
                                      className="h-full bg-[#DC2626] flex items-center justify-center text-[9px] font-black text-white overflow-hidden"
                                    >
                                      {row.remedialPct >= 18 ? row.remedialCount : ''}
                                    </div>
                                  )}
                                  {row.quickWinPct > 0 && (
                                    <div
                                      style={{ width: `${row.quickWinPct}%` }}
                                      className="h-full bg-[#F59E0B] flex items-center justify-center text-[9px] font-black text-amber-950 overflow-hidden"
                                    >
                                      {row.quickWinPct >= 18 ? row.quickWinCount : ''}
                                    </div>
                                  )}
                                </div>
                                {/* Right Half: Passed (>=50%) extending right from center */}
                                <div className="flex justify-start h-full">
                                  {row.passMidPct > 0 && (
                                    <div
                                      style={{ width: `${row.passMidPct}%` }}
                                      className="h-full bg-[#84CC16] flex items-center justify-center text-[9px] font-black text-lime-950 overflow-hidden"
                                    >
                                      {row.passMidPct >= 18 ? row.passMidCount : ''}
                                    </div>
                                  )}
                                  {row.masteryPct > 0 && (
                                    <div
                                      style={{ width: `${row.masteryPct}%` }}
                                      className="h-full bg-[#15803D] flex items-center justify-center text-[9px] font-black text-white overflow-hidden"
                                    >
                                      {row.masteryPct >= 18 ? row.masteryCount : ''}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <span
                                className={`text-[11px] font-black text-right ${
                                  row.passRate < 50
                                    ? 'text-rose-600'
                                    : row.passRate < 80
                                      ? 'text-amber-700'
                                      : 'text-emerald-700'
                                }`}
                              >
                                {row.passRate}%
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* B. Floor-to-Ceiling Dumbbell Chart (B.Avg -> Avg -> Top 35% Avg) */}
                    {(chartView === 'both' || chartView === 'dumbbell') && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-500 px-1">
                          <span>Floor (B.Avg) → Avg → Ceiling (Top 35%)</span>
                          <span className="text-rose-600">50% Pass Line</span>
                        </div>
                        <div className="space-y-1.5">
                          {card.subjectRows.map((row) => {
                            const b = row.bottomAvg ?? row.avgPct;
                            const m = row.avgPct;
                            const t = row.topAvg ?? row.avgPct;
                            return (
                              <button
                                key={row.id}
                                type="button"
                                onClick={() => openSubjectDrilldown(card, row)}
                                className="w-full grid grid-cols-[125px_1fr_52px] sm:grid-cols-[145px_1fr_56px] items-center gap-2 py-1 px-1.5 rounded-xl hover:bg-violet-50/70 transition-colors text-left cursor-pointer group"
                                title={`${row.subjectName}: B.Avg ${b}% → Avg ${m}% → Top 35% ${t}% — Click for student list`}
                              >
                                <span className="text-[11px] font-bold text-dark-primary truncate group-hover:text-violet-700">
                                  {row.subjectName}
                                </span>

                                <div className="relative h-5 bg-slate-100/80 rounded-lg flex items-center">
                                  {/* 50% vertical dashed line */}
                                  <div
                                    className="absolute top-0 bottom-0 border-l-2 border-dashed border-rose-500/75"
                                    style={{ left: '50%' }}
                                  />
                                  {/* Connecting range bar from B.Avg to Top 35% */}
                                  <div
                                    className="absolute h-1.5 rounded-full bg-slate-400/75"
                                    style={{
                                      left: `${Math.max(0, Math.min(100, b))}%`,
                                      width: `${Math.max(1, Math.min(100, t) - Math.max(0, b))}%`,
                                    }}
                                  />
                                  {/* B.Avg dot */}
                                  <span
                                    className="absolute w-2.5 h-2.5 rounded-full bg-amber-500 border border-white shadow-2xs -translate-x-1/2"
                                    style={{ left: `${Math.max(2, Math.min(98, b))}%` }}
                                  />
                                  {/* Mean dot */}
                                  <span
                                    className="absolute w-3 h-3 rounded-full bg-slate-900 border-2 border-white shadow-xs -translate-x-1/2 z-10"
                                    style={{ left: `${Math.max(2, Math.min(98, m))}%` }}
                                  />
                                  {/* Top 35% dot */}
                                  <span
                                    className="absolute w-2.5 h-2.5 rounded-full bg-emerald-600 border border-white shadow-2xs -translate-x-1/2"
                                    style={{ left: `${Math.max(2, Math.min(98, t))}%` }}
                                  />
                                </div>

                                <span className="text-[11px] font-black text-right text-dark-primary">
                                  {m}%
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Cross-Subject Struggling Students Strip (2+ subjects < 50%) */}
                  {showSupportNeeded && card.multiSubjectStrugglers.length > 0 && (
                    <div className="rounded-2xl bg-rose-50/60 border border-rose-200/80 p-3 space-y-2">
                      <div className="text-[11px] font-black text-rose-900 flex items-center gap-1.5">
                        <i className="fas fa-users-viewfinder text-rose-600" />
                        <span>
                          Multi-Subject Support Needed ({card.multiSubjectStrugglers.length}{' '}
                          {card.multiSubjectStrugglers.length === 1 ? 'student' : 'students'} below 50% in 2+ subjects)
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {card.multiSubjectStrugglers.map((item, idx) => {
                          const info = getStudentLabel(item.entry);
                          return (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-rose-200 text-[11px]"
                              title={item.subjects.map((s) => `${s.name}: ${s.pct}%`).join(' | ')}
                            >
                              <strong className="text-dark-primary">{info.name}</strong>
                              <span className="px-1.5 py-0.2 rounded-md bg-rose-600 text-white font-black text-[9px]">
                                {item.subjects.length} subj
                              </span>
                              <span className="text-[10px] text-rose-700 font-semibold truncate max-w-[180px]">
                                {item.subjects.map((s) => s.name).join(', ')}
                              </span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Optional Detailed Table */}
                  {isTableOpen && (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 pt-1">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-slate-50 font-black text-dark-muted uppercase text-[9px] tracking-wider border-b border-slate-200">
                          <tr>
                            <th className="py-2 px-3">Subject</th>
                            <th className="py-2 px-2 text-right">Present</th>
                            <th className="py-2 px-2 text-right">Abs</th>
                            <th className="py-2 px-2 text-right text-rose-700">&lt;40%</th>
                            <th className="py-2 px-2 text-right text-amber-700">40–49%</th>
                            <th className="py-2 px-2 text-right text-lime-700">50–74%</th>
                            <th className="py-2 px-2 text-right text-emerald-700">≥75%</th>
                            <th className="py-2 px-2 text-right">Pass %</th>
                            <th className="py-2 px-2 text-right">Avg %</th>
                            <th className="py-2 px-3 text-right">B.Avg %</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {card.subjectRows.map((row) => (
                            <tr
                              key={row.id}
                              onClick={() => openSubjectDrilldown(card, row)}
                              className="hover:bg-violet-50/50 cursor-pointer"
                            >
                              <td className="py-1.5 px-3 font-bold text-dark-primary">{row.subjectName}</td>
                              <td className="py-1.5 px-2 text-right font-semibold">{row.presentCount}</td>
                              <td className="py-1.5 px-2 text-right text-slate-500">{row.absentCount}</td>
                              <td className="py-1.5 px-2 text-right font-bold text-rose-700">{row.remedialCount}</td>
                              <td className="py-1.5 px-2 text-right font-bold text-amber-700">{row.quickWinCount}</td>
                              <td className="py-1.5 px-2 text-right font-bold text-lime-700">{row.passMidCount}</td>
                              <td className="py-1.5 px-2 text-right font-bold text-emerald-700">{row.masteryCount}</td>
                              <td className="py-1.5 px-2 text-right font-black">{row.passRate}%</td>
                              <td className="py-1.5 px-2 text-right font-extrabold">{row.avgPct}%</td>
                              <td className="py-1.5 px-3 text-right font-bold text-amber-800">
                                {row.bottomAvg ?? '—'}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Student Drilldown Modal */}
      {drilldownModal &&
        (typeof document !== 'undefined'
          ? createPortal(drilldownModal, document.body)
          : drilldownModal)}

      {/* Notice Board Print Modal (1 page per class, no student names) */}
      <MarkDistributionNoticeModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        schedule={schedule}
        classCards={filteredCards}
      />
    </div>
  );
};

export default ExamMarkDistributionTab;
