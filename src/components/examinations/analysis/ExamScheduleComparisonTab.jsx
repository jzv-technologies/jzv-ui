// src/components/examinations/analysis/ExamScheduleComparisonTab.jsx
import React, { useState, useMemo, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { supabase } from '../../../utils/supabase';
import MultiSelectDropdown from '../../MultiSelectDropdown';
import { evaluateStdDevStatus, computeBottomGroupStats } from './stdDevActionPlan';
import { resolvePeerGroupsForSchedule } from './peerGroupUtils';
import ExamComparisonNoticeModal from './ExamComparisonNoticeModal';

/**
 * Determine chronological timestamp for comparing two exam schedules.
 * Prefers start_date, then end_date, then falls back to numeric id.
 */
const getScheduleOrderValue = (sched) => {
  if (!sched) return 0;
  const dateStr = sched.start_date || sched.end_date;
  if (dateStr) {
    const t = new Date(dateStr).getTime();
    if (!Number.isNaN(t)) return t;
  }
  return Number(sched.id) || 0;
};

/**
 * Return true if candidate schedule is chronologically newer than reference schedule.
 */
const isScheduleNewer = (candidate, reference) => {
  const cVal = getScheduleOrderValue(candidate);
  const rVal = getScheduleOrderValue(reference);
  if (cVal !== rVal) return cVal > rVal;
  return Number(candidate?.id || 0) > Number(reference?.id || 0);
};

/**
 * Compute full Deviation Heatmap metrics (cells A1 + meanMark + bottomAvg, class B1, peer-scoped C1)
 * for a single exam schedule. Strictly excludes absent students.
 */
const computeScheduleMatrix = (
  resultsList,
  entriesList,
  allClasses,
  targetClasses,
  targetSubjects,
  peerResolution
) => {
  const resIndex = {};
  (resultsList || []).forEach((r) => {
    resIndex[`${r.class_id}_${r.subject_id}`] = r;
  });

  const calcCell = (clsId, subId) => {
    const res = resIndex[`${clsId}_${subId}`];
    if (!res) return { A1: null, meanMark: null, studentCount: 0, bottomAvg: null, bottomCount: 0 };

    const maxMarks = Number(res.max_marks) || 100;
    const matching = (entriesList || []).filter(
      (e) => String(e.result_id) === String(res.id) && !e.is_absent && e.marks_obtained !== null
    );
    if (matching.length === 0) {
      return { A1: null, meanMark: null, studentCount: 0, bottomAvg: null, bottomCount: 0 };
    }

    const pcts = matching.map((e) =>
      Math.max(0, Math.min(100, (Number(e.marks_obtained) / maxMarks) * 100))
    );
    const count = pcts.length;
    const mean = pcts.reduce((a, b) => a + b, 0) / count;
    let stdDev = 0;
    if (count > 1) {
      const variance = pcts.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / count;
      stdDev = Math.sqrt(variance);
    }

    const A1 = Math.round(stdDev * 10) / 10;
    const meanMark = Math.round(mean * 10) / 10;
    const { bottomAvg, bottomCount } = computeBottomGroupStats(pcts);
    return { A1, meanMark, studentCount: count, bottomAvg, bottomCount };
  };

  const cells = {};
  const classValues = {};
  const subjectValues = {};

  targetClasses.forEach((cls) => {
    classValues[String(cls.id)] = [];
  });
  targetSubjects.forEach((sub) => {
    subjectValues[String(sub.id)] = [];
  });

  targetClasses.forEach((cls) => {
    targetSubjects.forEach((sub) => {
      const key = `${cls.id}_${sub.id}`;
      const cell = calcCell(cls.id, sub.id);
      cells[key] = cell;
      if (cell.A1 !== null) {
        classValues[String(cls.id)].push(cell.A1);
        subjectValues[String(sub.id)].push(cell.A1);
      }
    });
  });

  const classStdDevs = {};
  targetClasses.forEach((cls) => {
    const arr = classValues[String(cls.id)] || [];
    classStdDevs[String(cls.id)] =
      arr.length > 0 ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : null;
  });

  const subjectStdDevs = {};
  targetSubjects.forEach((sub) => {
    const arr = subjectValues[String(sub.id)] || [];
    subjectStdDevs[String(sub.id)] =
      arr.length > 0 ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : null;
  });

  // Peer-group-scoped C1 across all classes in each Peer Group
  const peerSubjectValues = {};
  if (peerResolution?.hasConfiguredGroups) {
    (allClasses || targetClasses).forEach((cls) => {
      const grpId = peerResolution.classToGroupMap[String(cls.id)]?.id || 'ungrouped';
      targetSubjects.forEach((sub) => {
        const key = `${cls.id}_${sub.id}`;
        const cellA1 = cells[key]?.A1 ?? calcCell(cls.id, sub.id).A1;
        if (cellA1 !== null) {
          const pKey = `${grpId}_${sub.id}`;
          if (!peerSubjectValues[pKey]) peerSubjectValues[pKey] = [];
          peerSubjectValues[pKey].push(cellA1);
        }
      });
    });
  }

  const peerSubjectStdDevs = {};
  Object.entries(peerSubjectValues).forEach(([pKey, arr]) => {
    peerSubjectStdDevs[pKey] =
      arr.length > 0 ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : null;
  });

  const getSubjectC1 = (clsId, subId) => {
    if (peerResolution?.hasConfiguredGroups) {
      const grpId = peerResolution.classToGroupMap[String(clsId)]?.id || 'ungrouped';
      const val = peerSubjectStdDevs[`${grpId}_${subId}`];
      if (val !== undefined && val !== null) return val;
    }
    return subjectStdDevs[String(subId)] ?? null;
  };

  return { cells, classStdDevs, subjectStdDevs, getSubjectC1 };
};

/**
 * Exact 3 x 3 Pastel Classification Badges & Health Ranks (4 color families, Blue removed).
 */
const SHADE_META = {
  'green-mastery': {
    short: 'Model Delivery',
    rank: 6.0,
    pillClass: 'bg-[#008000] text-white border-[#006400]',
  },
  'green-strong-spread': {
    short: 'Strong Impact',
    rank: 5.2,
    pillClass: 'bg-[#00B050] text-[#052E16] border-[#008F40]',
  },
  'green-steady': {
    short: 'On Track',
    rank: 4.5,
    pillClass: 'bg-[#92D050] text-[#1A2E05] border-[#7AB838]',
  },
  'amber-top-heavy': {
    short: 'Coach Strugglers',
    rank: 3.4,
    pillClass: 'bg-[#FFC000] text-[#422006] border-[#D9A300]',
  },
  'amber-uneven': {
    short: 'Check Pacing',
    rank: 3.0,
    pillClass: 'bg-[#FFC000] text-[#422006] border-[#D9A300]',
  },
  'red-high-risk': {
    short: 'Subject Gap',
    rank: 1.5,
    pillClass: 'bg-[#FF9999] text-[#7F1D1D] border-[#F27979]',
  },
  'purple-reteach': {
    short: 'Re-teach Class',
    rank: 1.2,
    pillClass: 'bg-[#3399FF] text-[#082F49] border-[#1A7FE6]',
  },
  'red-failing': {
    short: 'Needs Support',
    rank: 0.7,
    pillClass: 'bg-[#FF0000] text-white border-[#CC0000]',
  },
  'red-critical': {
    short: 'Priority Review',
    rank: 0.0,
    pillClass: 'bg-[#C00000] text-white border-[#990000]',
  },
  neutral: {
    short: 'No Data',
    rank: null,
    pillClass: 'bg-slate-100 text-slate-500 border-slate-200',
  },
};

const getShadeMeta = (status) => SHADE_META[status?.shade] || SHADE_META.neutral;

/**
 * Articulate what happened between Previous and Current exam for a Class x Subject pair.
 * Never labels a pair as "improved" when its current status is still Red / Dark Red —
 * uses "easing" ("Easing · Still Red") instead when spread/average moved favorably.
 */
const describeTransition = (prevStatus, currStatus, gapDelta, meanDelta, bottomDelta) => {
  if (!prevStatus || prevStatus.code === 'NONE' || !currStatus || currStatus.code === 'NONE') {
    return {
      direction: 'incomplete',
      indicatorChanged: false,
      rankDelta: null,
      summary: 'Missing data in one exam.',
    };
  }

  const prevMeta = getShadeMeta(prevStatus);
  const currMeta = getShadeMeta(currStatus);
  const indicatorChanged = prevStatus.shade !== currStatus.shade;
  const rankDelta = Math.round((currMeta.rank - prevMeta.rank) * 10) / 10;
  const isStillRed = currStatus.code === 'RED' || currStatus.code === 'PURPLE';

  // Detect meaningful score drops even if relative indicator color moved upward (e.g., Amber -> Green)
  const scoresDroppedSignificantly =
    (meanDelta !== null && meanDelta <= -5) ||
    (meanDelta !== null && meanDelta <= -3 && bottomDelta !== null && bottomDelta <= -3) ||
    (gapDelta !== null &&
      gapDelta >= 0 &&
      meanDelta !== null &&
      meanDelta < -2 &&
      (bottomDelta === null || bottomDelta < -2));

  // Raw movement trend before guardrails
  let rawMove = 'same';
  if (rankDelta > 0) rawMove = 'up';
  else if (rankDelta < 0) rawMove = 'down';
  else if (gapDelta !== null && meanDelta !== null) {
    if (gapDelta < -0.5 && meanDelta >= 0) rawMove = 'up';
    else if (gapDelta > 0.5 && meanDelta <= 0) rawMove = 'down';
    else if (meanDelta >= 3 && gapDelta <= 0.5) rawMove = 'up';
    else if (meanDelta <= -3 && gapDelta >= -0.5) rawMove = 'down';
  }

  const stayedGreen = prevStatus.code === 'GREEN' && currStatus.code === 'GREEN';
  const allOwnMetricsImproved =
    gapDelta !== null &&
    gapDelta <= 0 &&
    meanDelta !== null &&
    meanDelta >= 0 &&
    (bottomDelta === null || bottomDelta >= 0);
  const strongScoreJumpWithWiderGap =
    meanDelta !== null &&
    meanDelta >= 5 &&
    (bottomDelta === null || bottomDelta > 0) &&
    gapDelta !== null &&
    gapDelta > 0;
  const gapWiderAndFloorFell =
    gapDelta !== null && gapDelta > 0 && bottomDelta !== null && bottomDelta < 0;
  const isNotableDrop =
    (meanDelta !== null && meanDelta <= -8) ||
    (bottomDelta !== null && bottomDelta <= -12);

  // Direction classification with full real-world guardrails
  let direction = 'same';
  if (allOwnMetricsImproved && rawMove === 'down') {
    // Own metrics improved across the board, only peers tightened faster (e.g. PCC-4 AR-AL FIQH)
    direction = 'peer-shift';
  } else if (strongScoreJumpWithWiderGap && (rawMove === 'down' || isStillRed)) {
    // Huge avg & B.Avg lift, but wider gap shifted badge down (e.g. GCC-3 AL-SARF)
    direction = 'mixed-progress';
  } else if (isStillRed) {
    if (rawMove === 'up' && !scoresDroppedSignificantly) direction = 'easing';
    else if (rawMove === 'down' || scoresDroppedSignificantly) direction = 'worsened';
    else direction = 'still-red';
  } else if (stayedGreen && (rawMove === 'down' || scoresDroppedSignificantly)) {
    // Any Green -> Green dip (Mastery -> Mastery, Mastery -> Strong Impact, etc.) uses Amber Dip
    direction = isNotableDrop ? 'notable-dip' : 'dip';
  } else if (scoresDroppedSignificantly) {
    direction = rawMove === 'up' ? 'slipped' : 'worsened';
  } else if (rawMove === 'up' && gapWiderAndFloorFell) {
    // Indicator improved via peer shift while gap widened & B.Avg fell (e.g. GCC-2 AR-AN NAHW)
    direction = 'peer-gain';
  } else {
    if (rawMove === 'up') direction = 'improved';
    else if (rawMove === 'down') direction = 'worsened';
    else direction = 'same';
  }

  const gapPhrase =
    gapDelta === null
      ? ''
      : gapDelta < 0
        ? `gap -${Math.abs(gapDelta)} pts`
        : gapDelta > 0
          ? `gap +${gapDelta} pts`
          : 'gap flat';

  const avgPhrase =
    meanDelta === null
      ? ''
      : meanDelta > 0
        ? `avg +${meanDelta}%`
        : meanDelta < 0
          ? `avg ${meanDelta}%`
          : 'avg flat';

  const bottomPhrase =
    bottomDelta === null
      ? ''
      : bottomDelta > 0
        ? `B.Avg +${bottomDelta}%`
        : bottomDelta < 0
          ? `B.Avg ${bottomDelta}%`
          : 'B.Avg flat';

  const metricsClause = [gapPhrase, avgPhrase, bottomPhrase].filter(Boolean).join(', ');
  const floorLiftTag =
    meanDelta !== null && meanDelta >= 1 && bottomDelta !== null && bottomDelta >= 1
      ? ' — floor lifted'
      : meanDelta !== null && meanDelta >= 1 && bottomDelta !== null && bottomDelta <= -0.5
        ? ' — avg rose, but B.Avg fell'
        : '';

  let landingPhrase = '';
  if (direction === 'peer-shift') {
    landingPhrase = `Own metrics improved, though peers tightened faster`;
  } else if (direction === 'mixed-progress') {
    landingPhrase = `Scores & floor rose strongly, though gap widened — coach lower tail`;
  } else if (direction === 'peer-gain') {
    landingPhrase = `Moved to ${getShadeMeta(currStatus).short} vs. peers, but gap widened & B.Avg fell`;
  } else if (direction === 'notable-dip') {
    landingPhrase = `Still ${getShadeMeta(currStatus).short}, but scores dipped noticeably — watch lower tail`;
  } else if (direction === 'dip') {
    landingPhrase = `Still ${getShadeMeta(currStatus).short} with a slight dip`;
  } else if (direction === 'slipped') {
    landingPhrase = `Moved to ${getShadeMeta(currStatus).short} vs. peers, but scores dropped`;
  } else if (currStatus.shade === 'green-mastery') {
    landingPhrase = indicatorChanged
      ? `Reached Model Delivery${floorLiftTag || ' — continue / enrich'}`
      : `Held in Model Delivery${floorLiftTag || ' — continue / enrich'}`;
  } else if (currStatus.shade === 'green-strong-spread') {
    landingPhrase = `Strong Impact${floorLiftTag || ' — tighten a few concepts'}`;
  } else if (currStatus.shade === 'green-steady') {
    landingPhrase = indicatorChanged
      ? `On Track${floorLiftTag || ' — push toward 75%+'}`
      : `Stayed On Track${floorLiftTag || ' — push toward 75%+'}`;
  } else if (currStatus.code === 'PURPLE') {
    landingPhrase = 'Re-teach Core Concepts (<50% avg, tight gap)';
  } else if (currStatus.shade === 'red-critical') {
    landingPhrase =
      direction === 'easing'
        ? `Eased slightly, still Priority Review${floorLiftTag}`
        : 'Priority Intervention (<50% avg, wide gap)';
  } else if (currStatus.shade === 'red-failing') {
    landingPhrase =
      direction === 'easing'
        ? `Eased slightly, still Needs Support${floorLiftTag}`
        : 'Needs Remedial Support (<50% avg)';
  } else if (currStatus.shade === 'red-high-risk') {
    landingPhrase =
      direction === 'easing'
        ? `Gap eased, still Subject Gap${floorLiftTag}`
        : 'Subject Gap — small-group coaching needed';
  } else if (currStatus.shade === 'amber-top-heavy') {
    landingPhrase = `Coach Strugglers${floorLiftTag || ' — support lower 35%'}`;
  } else {
    landingPhrase = `Check Pacing${floorLiftTag || ' — targeted revision needed'}`;
  }

  return {
    direction,
    indicatorChanged,
    rankDelta,
    summary: `${landingPhrase} (${metricsClause}).`,
  };
};

const IndicatorPill = ({ status }) => {
  const meta = getShadeMeta(status);
  return (
    <span
      className={`inline-flex items-center justify-center w-[116px] px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap truncate shrink-0 text-center ${meta.pillClass}`}
      title={status?.laymanTitle || meta.short}
    >
      {meta.short}
    </span>
  );
};

const ExamScheduleComparisonTab = ({
  schedules = [],
  baseSchedule = null,
  classes = [],
  subjects = [],
  selectedClassIds = [],
  selectedSubjectIds = [],
  selectedSubjectId = '',
  baseResults = [],
  baseEntries = [],
  allPeerGroups = [],
  allPeerGroupClasses = [],
  tabActionsRef = null,
}) => {
  const [compareScheduleId, setCompareScheduleId] = useState('');
  const [compareResults, setCompareResults] = useState([]);
  const [compareEntries, setCompareEntries] = useState([]);
  const [loadingCompare, setLoadingCompare] = useState(false);
  const [chartGroupBy, setChartGroupBy] = useState('subject'); // 'subject' | 'class'
  const [sortKey, setSortKey] = useState('rankDelta');
  const [sortDir, setSortDir] = useState('desc');
  const [rowFilter, setRowFilter] = useState('all'); // 'all' | 'changed' | 'improved' | 'easing' | 'worsened' | 'to-red' | 'to-green'
  const [tableSubjectIds, setTableSubjectIds] = useState([]); // local subject filter in table header
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [colFilters, setColFilters] = useState({
    classes: [],
    subjects: [],
    indicators: [],
    trends: [],
    conclusion: '',
  });

  // Auto-select a different schedule for comparison if available
  useEffect(() => {
    if (
      schedules.length > 1 &&
      (!compareScheduleId || String(compareScheduleId) === String(baseSchedule?.id))
    ) {
      const other = schedules.find((s) => String(s.id) !== String(baseSchedule?.id));
      if (other) {
        setCompareScheduleId(String(other.id));
      }
    }
  }, [schedules, baseSchedule, compareScheduleId]);

  // Fetch comparison exam data when compareScheduleId changes
  useEffect(() => {
    if (!compareScheduleId) {
      setCompareResults([]);
      setCompareEntries([]);
      return;
    }

    const fetchCompareData = async () => {
      setLoadingCompare(true);
      try {
        const { data: resData } = await supabase
          .from('exam_results')
          .select('id, schedule_id, class_id, subject_id, max_marks')
          .eq('schedule_id', Number(compareScheduleId));

        const rList = resData || [];
        setCompareResults(rList);

        if (rList.length > 0) {
          const resIds = rList.map((r) => r.id);
          const CHUNK_SIZE = 100;
          let allEntries = [];

          for (let i = 0; i < resIds.length; i += CHUNK_SIZE) {
            const chunkIds = resIds.slice(i, i + CHUNK_SIZE);
            let from = 0;
            const PAGE_SIZE = 1000;

            while (true) {
              const { data: entData, error: entErr } = await supabase
                .from('exam_result_entries')
                .select('id, result_id, student_id, marks_obtained, is_absent')
                .in('result_id', chunkIds)
                .range(from, from + PAGE_SIZE - 1);

              if (entErr) throw entErr;
              if (!entData || entData.length === 0) break;
              allEntries.push(...entData);
              if (entData.length < PAGE_SIZE) break;
              from += PAGE_SIZE;
            }
          }

          setCompareEntries(allEntries);
        } else {
          setCompareEntries([]);
        }
      } catch (err) {
        console.error('Failed to load comparison exam data:', err);
      } finally {
        setLoadingCompare(false);
      }
    };

    fetchCompareData();
  }, [compareScheduleId]);

  const compareSchedule = useMemo(() => {
    return schedules.find((s) => String(s.id) === String(compareScheduleId)) || null;
  }, [schedules, compareScheduleId]);

  // Automatically treat the chronologically newer exam as Current and the older one as Previous
  const { previousSchedule, currentSchedule, prevResults, prevEntries, currResults, currEntries } =
    useMemo(() => {
      if (!baseSchedule || !compareSchedule) {
        return {
          previousSchedule: null,
          currentSchedule: baseSchedule || null,
          prevResults: [],
          prevEntries: [],
          currResults: baseResults,
          currEntries: baseEntries,
        };
      }

      if (isScheduleNewer(compareSchedule, baseSchedule)) {
        return {
          previousSchedule: baseSchedule,
          currentSchedule: compareSchedule,
          prevResults: baseResults,
          prevEntries: baseEntries,
          currResults: compareResults,
          currEntries: compareEntries,
        };
      }

      return {
        previousSchedule: compareSchedule,
        currentSchedule: baseSchedule,
        prevResults: compareResults,
        prevEntries: compareEntries,
        currResults: baseResults,
        currEntries: baseEntries,
      };
    }, [baseSchedule, compareSchedule, baseResults, baseEntries, compareResults, compareEntries]);

  // Filtered classes
  const targetClasses = useMemo(() => {
    if (!classes || classes.length === 0) return [];
    if (!selectedClassIds || selectedClassIds.length === 0) return classes;
    return classes.filter((c) => selectedClassIds.map(String).includes(String(c.id)));
  }, [classes, selectedClassIds]);

  // Filtered subjects from global props (if any)
  const targetSubjects = useMemo(() => {
    if (!subjects || subjects.length === 0) return [];
    if (selectedSubjectIds && selectedSubjectIds.length > 0) {
      return subjects.filter((s) => selectedSubjectIds.map(String).includes(String(s.id)));
    }
    if (selectedSubjectId && selectedSubjectId !== 'all') {
      return subjects.filter((s) => String(s.id) === String(selectedSubjectId));
    }
    return subjects;
  }, [subjects, selectedSubjectIds, selectedSubjectId]);

  // Resolve peer groups for Previous and Current exams (Override or Default)
  const prevPeerResolution = useMemo(
    () => resolvePeerGroupsForSchedule(allPeerGroups, allPeerGroupClasses, previousSchedule?.id),
    [allPeerGroups, allPeerGroupClasses, previousSchedule?.id]
  );

  const currPeerResolution = useMemo(
    () => resolvePeerGroupsForSchedule(allPeerGroups, allPeerGroupClasses, currentSchedule?.id),
    [allPeerGroups, allPeerGroupClasses, currentSchedule?.id]
  );

  // Full Deviation Heatmap matrices for Previous and Current exams (peer-scoped C1)
  const prevMatrix = useMemo(
    () =>
      computeScheduleMatrix(
        prevResults,
        prevEntries,
        classes,
        targetClasses,
        targetSubjects,
        prevPeerResolution
      ),
    [prevResults, prevEntries, classes, targetClasses, targetSubjects, prevPeerResolution]
  );

  const currMatrix = useMemo(
    () =>
      computeScheduleMatrix(
        currResults,
        currEntries,
        classes,
        targetClasses,
        targetSubjects,
        currPeerResolution
      ),
    [currResults, currEntries, classes, targetClasses, targetSubjects, currPeerResolution]
  );

  // Comparative pairs with full indicator shift & conclusion
  const comparisonRows = useMemo(() => {
    const rows = [];

    targetClasses.forEach((cls) => {
      targetSubjects.forEach((sub) => {
        const key = `${cls.id}_${sub.id}`;
        const prevCell = prevMatrix.cells[key] || {
          A1: null,
          meanMark: null,
          studentCount: 0,
          bottomAvg: null,
          bottomCount: 0,
        };
        const currCell = currMatrix.cells[key] || {
          A1: null,
          meanMark: null,
          studentCount: 0,
          bottomAvg: null,
          bottomCount: 0,
        };

        if (prevCell.A1 === null && currCell.A1 === null) return;

        const prevStatus = evaluateStdDevStatus(
          prevCell.A1,
          prevMatrix.classStdDevs[String(cls.id)],
          prevMatrix.getSubjectC1(cls.id, sub.id),
          true,
          prevCell.meanMark,
          prevCell.bottomAvg
        );
        const currStatus = evaluateStdDevStatus(
          currCell.A1,
          currMatrix.classStdDevs[String(cls.id)],
          currMatrix.getSubjectC1(cls.id, sub.id),
          true,
          currCell.meanMark,
          currCell.bottomAvg
        );

        const gapDelta =
          prevCell.A1 !== null && currCell.A1 !== null
            ? Math.round((currCell.A1 - prevCell.A1) * 10) / 10
            : null;
        const meanDelta =
          prevCell.meanMark !== null && currCell.meanMark !== null
            ? Math.round((currCell.meanMark - prevCell.meanMark) * 10) / 10
            : null;
        const bottomDelta =
          prevCell.bottomAvg !== null && currCell.bottomAvg !== null
            ? Math.round((currCell.bottomAvg - prevCell.bottomAvg) * 10) / 10
            : null;

        const transition = describeTransition(
          prevStatus,
          currStatus,
          gapDelta,
          meanDelta,
          bottomDelta
        );

        rows.push({
          id: key,
          classId: cls.id,
          className: cls.name,
          subjectId: sub.id,
          subjectName: sub.name,
          prevGap: prevCell.A1,
          prevMean: prevCell.meanMark,
          prevBottomAvg: prevCell.bottomAvg,
          prevBottomCount: prevCell.bottomCount,
          prevStudentCount: prevCell.studentCount,
          prevStatus,
          currGap: currCell.A1,
          currMean: currCell.meanMark,
          currBottomAvg: currCell.bottomAvg,
          currBottomCount: currCell.bottomCount,
          currStudentCount: currCell.studentCount,
          currStatus,
          gapDelta,
          meanDelta,
          bottomDelta,
          indicatorChanged: transition.indicatorChanged,
          direction: transition.direction,
          rankDelta: transition.rankDelta,
          summary: transition.summary,
        });
      });
    });

    return rows;
  }, [targetClasses, targetSubjects, prevMatrix, currMatrix]);

  // Subjects that actually appear in the comparison table (for the header multi-select)
  const availableTableSubjects = useMemo(() => {
    const seen = new Map();
    comparisonRows.forEach((r) => {
      if (!seen.has(String(r.subjectId))) {
        seen.set(String(r.subjectId), { id: String(r.subjectId), label: r.subjectName });
      }
    });
    return Array.from(seen.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [comparisonRows]);

  // Rows filtered by the table header's subject selector
  const subjectFilteredRows = useMemo(() => {
    if (!tableSubjectIds || tableSubjectIds.length === 0) return comparisonRows;
    const allowed = new Set(tableSubjectIds.map(String));
    return comparisonRows.filter((r) => allowed.has(String(r.subjectId)));
  }, [comparisonRows, tableSubjectIds]);

  // Grouped Chart Data (respects table subject filter too so chart & table stay in sync)
  const prevSeriesName = `${previousSchedule?.name || 'Previous Exam'} (Previous)`;
  const currSeriesName = `${currentSchedule?.name || 'Current Exam'} (Current)`;

  const chartData = useMemo(() => {
    const groups = chartGroupBy === 'subject' ? targetSubjects : targetClasses;
    return groups
      .map((item) => {
        const related = subjectFilteredRows.filter((r) =>
          chartGroupBy === 'subject'
            ? String(r.subjectId) === String(item.id)
            : String(r.classId) === String(item.id)
        );
        const validPrev = related.map((r) => r.prevGap).filter((v) => v !== null);
        const validCurr = related.map((r) => r.currGap).filter((v) => v !== null);

        if (validPrev.length === 0 && validCurr.length === 0) return null;

        const avgPrev =
          validPrev.length > 0
            ? Math.round((validPrev.reduce((a, b) => a + b, 0) / validPrev.length) * 10) / 10
            : 0;
        const avgCurr =
          validCurr.length > 0
            ? Math.round((validCurr.reduce((a, b) => a + b, 0) / validCurr.length) * 10) / 10
            : 0;

        return {
          name: item.name,
          [prevSeriesName]: avgPrev,
          [currSeriesName]: avgCurr,
          delta: Math.round((avgCurr - avgPrev) * 10) / 10,
        };
      })
      .filter(Boolean);
  }, [
    subjectFilteredRows,
    chartGroupBy,
    targetSubjects,
    targetClasses,
    prevSeriesName,
    currSeriesName,
  ]);

  // Executive KPIs & Articulation Summary (tracks table subject filter)
  const comparisonKPIs = useMemo(() => {
    const valid = subjectFilteredRows.filter((r) => r.gapDelta !== null);
    if (valid.length === 0) {
      return {
        totalPairs: 0,
        prevAvgGap: 0,
        currAvgGap: 0,
        overallGapDelta: 0,
        prevAvgMean: 0,
        currAvgMean: 0,
        overallMeanDelta: 0,
        prevAvgBottom: 0,
        currAvgBottom: 0,
        overallBottomDelta: 0,
        improvedCount: 0,
        easingRedCount: 0,
        worsenedCount: 0,
        changedIndicatorCount: 0,
        movedToGreenCount: 0,
        movedToRedCount: 0,
        purpleReteachCount: 0,
        bestTurnaround: null,
      };
    }

    const avg = (arr) => Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10;

    const prevAvgGap = avg(valid.map((r) => r.prevGap));
    const currAvgGap = avg(valid.map((r) => r.currGap));
    const overallGapDelta = Math.round((currAvgGap - prevAvgGap) * 10) / 10;

    const withMeans = valid.filter((r) => r.prevMean !== null && r.currMean !== null);
    const prevAvgMean = withMeans.length ? avg(withMeans.map((r) => r.prevMean)) : 0;
    const currAvgMean = withMeans.length ? avg(withMeans.map((r) => r.currMean)) : 0;
    const overallMeanDelta = Math.round((currAvgMean - prevAvgMean) * 10) / 10;

    const withBottom = valid.filter((r) => r.prevBottomAvg !== null && r.currBottomAvg !== null);
    const prevAvgBottom = withBottom.length ? avg(withBottom.map((r) => r.prevBottomAvg)) : 0;
    const currAvgBottom = withBottom.length ? avg(withBottom.map((r) => r.currBottomAvg)) : 0;
    const overallBottomDelta = Math.round((currAvgBottom - prevAvgBottom) * 10) / 10;

    const improvedCount = valid.filter((r) => r.direction === 'improved').length;
    const easingRedCount = valid.filter((r) => r.direction === 'easing').length;
    const worsenedCount = valid.filter(
      (r) => r.direction === 'worsened' || r.direction === 'slipped'
    ).length;
    const changedIndicatorCount = valid.filter((r) => r.indicatorChanged).length;

    const movedToGreenCount = valid.filter(
      (r) => r.indicatorChanged && r.currStatus.code === 'GREEN'
    ).length;
    const movedToRedCount = valid.filter(
      (r) => r.indicatorChanged && r.currStatus.code === 'RED'
    ).length;
    const purpleReteachCount = valid.filter((r) => r.currStatus.code === 'PURPLE').length;

    // Best turnaround: only pairs that genuinely improved (never still-Red)
    const improvedOnly = valid.filter((r) => r.direction === 'improved');
    improvedOnly.sort((a, b) => {
      if ((b.rankDelta ?? -99) !== (a.rankDelta ?? -99)) {
        return (b.rankDelta ?? -99) - (a.rankDelta ?? -99);
      }
      return (a.gapDelta ?? 0) - (b.gapDelta ?? 0);
    });
    const bestTurnaround = improvedOnly[0] || null;

    return {
      totalPairs: valid.length,
      prevAvgGap,
      currAvgGap,
      overallGapDelta,
      prevAvgMean,
      currAvgMean,
      overallMeanDelta,
      prevAvgBottom,
      currAvgBottom,
      overallBottomDelta,
      improvedCount,
      easingRedCount,
      worsenedCount,
      changedIndicatorCount,
      movedToGreenCount,
      movedToRedCount,
      purpleReteachCount,
      bestTurnaround,
    };
  }, [subjectFilteredRows]);

  // Dynamic multi-select filter options derived from current comparison rows
  const filterOptions = useMemo(() => {
    const clsSet = new Set();
    const subSet = new Set();
    const indSet = new Set();
    subjectFilteredRows.forEach((r) => {
      if (r.className) clsSet.add(r.className);
      if (r.subjectName) subSet.add(r.subjectName);
      if (r.prevStatus?.code !== 'NONE' && r.currStatus?.code !== 'NONE') {
        indSet.add(`${getShadeMeta(r.prevStatus).short} → ${getShadeMeta(r.currStatus).short}`);
      }
    });
    return {
      classes: Array.from(clsSet)
        .sort((a, b) => a.localeCompare(b))
        .map((c) => ({ id: c, label: c })),
      subjects: Array.from(subSet)
        .sort((a, b) => a.localeCompare(b))
        .map((s) => ({ id: s, label: s })),
      indicators: Array.from(indSet)
        .sort((a, b) => a.localeCompare(b))
        .map((ind) => ({ id: ind, label: ind })),
      trends: [
        { id: 'improved', label: 'Improved' },
        { id: 'dip', label: 'Slight Dip' },
        { id: 'notable-dip', label: 'Notable Dip' },
        { id: 'mixed-progress', label: 'Mixed Progress' },
        { id: 'peer-shift', label: 'Peer Shift' },
        { id: 'peer-gain', label: 'Peer Gain' },
        { id: 'easing', label: 'Easing (Still Red)' },
        { id: 'still-red', label: 'Still Red' },
        { id: 'slipped', label: 'Slipped' },
        { id: 'worsened', label: 'Worsened' },
        { id: 'same', label: 'Steady' },
      ],
    };
  }, [subjectFilteredRows]);

  // Filtered + Sorted Rows
  const visibleRows = useMemo(() => {
    let list = [...subjectFilteredRows];
    if (rowFilter === 'changed') list = list.filter((r) => r.indicatorChanged);
    else if (rowFilter === 'improved') list = list.filter((r) => r.direction === 'improved');
    else if (rowFilter === 'easing') list = list.filter((r) => r.direction === 'easing');
    else if (rowFilter === 'worsened')
      list = list.filter((r) => r.direction === 'worsened' || r.direction === 'slipped');
    else if (rowFilter === 'to-red')
      list = list.filter((r) => r.currStatus.code === 'RED' && r.prevStatus.code !== 'NONE');
    else if (rowFilter === 'to-green')
      list = list.filter((r) => r.currStatus.code === 'GREEN' && r.prevStatus.code !== 'NONE');

    // Per-column multi-select & text filters
    if (colFilters.classes.length > 0) {
      list = list.filter((r) => colFilters.classes.includes(r.className));
    }
    if (colFilters.subjects.length > 0) {
      list = list.filter((r) => colFilters.subjects.includes(r.subjectName));
    }
    if (colFilters.indicators.length > 0) {
      list = list.filter((r) => {
        const key = `${getShadeMeta(r.prevStatus).short} → ${getShadeMeta(r.currStatus).short}`;
        return colFilters.indicators.includes(key);
      });
    }
    if (colFilters.trends.length > 0) {
      list = list.filter((r) => colFilters.trends.includes(r.direction));
    }
    if (colFilters.conclusion.trim()) {
      const q = colFilters.conclusion.toLowerCase().trim();
      list = list.filter((r) => (r.summary || '').toLowerCase().includes(q));
    }

    list.sort((a, b) => {
      let valA = a[sortKey];
      let valB = b[sortKey];
      if (valA === null || valA === undefined) return 1;
      if (valB === null || valB === undefined) return -1;
      if (typeof valA === 'string') {
        return sortDir === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return sortDir === 'asc' ? valA - valB : valB - valA;
    });
    return list;
  }, [subjectFilteredRows, rowFilter, colFilters, sortKey, sortDir]);

  const handleSort = (key) => {
    setSortKey(key);
    setSortDir((prev) => (sortKey === key && prev === 'asc' ? 'desc' : 'asc'));
  };

  // Register Export & Print (Notice Board Progress Print) with Global Header
  useEffect(() => {
    if (!tabActionsRef) return;
    tabActionsRef.current = {
      onExport: handleExportCSV,
      onPrint: () => {
        if (visibleRows.length > 0) {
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

  const handleExportCSV = () => {
    if (subjectFilteredRows.length === 0) return;
    const headers = [
      'Class',
      'Subject',
      `${previousSchedule?.name || 'Previous'} (Previous) Gap`,
      `${previousSchedule?.name || 'Previous'} (Previous) Mean %`,
      'Previous Bottom 35% Avg %',
      'Previous Indicator',
      `${currentSchedule?.name || 'Current'} (Current) Gap`,
      `${currentSchedule?.name || 'Current'} (Current) Mean %`,
      'Current Bottom 35% Avg %',
      'Current Indicator',
      'Gap Change (pts)',
      'Mean Change (%)',
      'Bottom 35% Change (%)',
      'Indicator Change',
      'Status Trend',
      'Conclusion',
    ];

    const rows = subjectFilteredRows.map((r) => [
      r.className,
      r.subjectName,
      r.prevGap ?? '—',
      r.prevMean ?? '—',
      r.prevBottomAvg ?? '—',
      getShadeMeta(r.prevStatus).short,
      r.currGap ?? '—',
      r.currMean ?? '—',
      r.currBottomAvg ?? '—',
      getShadeMeta(r.currStatus).short,
      r.gapDelta !== null ? (r.gapDelta > 0 ? `+${r.gapDelta}` : r.gapDelta) : '—',
      r.meanDelta !== null ? (r.meanDelta > 0 ? `+${r.meanDelta}` : r.meanDelta) : '—',
      r.bottomDelta !== null ? (r.bottomDelta > 0 ? `+${r.bottomDelta}` : r.bottomDelta) : '—',
      `${getShadeMeta(r.prevStatus).short} -> ${getShadeMeta(r.currStatus).short}`,
      r.direction,
      r.summary,
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
    ].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `Exam_Comparison_${previousSchedule?.name || 'Prev'}_vs_${currentSchedule?.name || 'Curr'}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!baseSchedule) {
    return (
      <div className="text-center py-20 bg-white border border-light-border rounded-3xl p-8 shadow-xs max-w-lg mx-auto">
        <i className="fas fa-calendar-xmark text-4xl text-slate-300 mb-3 block" />
        <p className="text-sm font-bold text-dark-primary">No Exam Selected</p>
        <p className="text-xs text-dark-muted mt-1">
          Please select an examination from the header dropdown.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* ── Unified Overview Card: Picker + Direction + Summary + KPI Strip ── */}
      <div className="bg-white border border-light-border rounded-3xl shadow-xs overflow-hidden">
        {/* Top Bar: Title & Compare Selector */}
        <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-lg shrink-0">
              <i className="fas fa-code-compare" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-dark-primary tracking-tight">
                Exam Comparison
              </h2>
              {compareSchedule && previousSchedule && currentSchedule ? (
                <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1 text-slate-700">
                    <span className="w-2 h-2 rounded-full bg-indigo-500" />
                    {previousSchedule.name}{' '}
                    <span className="text-indigo-700 font-black">(Previous)</span>
                  </span>
                  <i className="fas fa-arrow-right text-[9px] text-slate-400" />
                  <span className="inline-flex items-center gap-1 text-slate-800">
                    <span className="w-2 h-2 rounded-full bg-pink-500" />
                    {currentSchedule.name}{' '}
                    <span className="text-pink-700 font-black">(Current)</span>
                  </span>
                </div>
              ) : (
                <p className="text-[11px] font-medium text-dark-muted">
                  Compare Deviation Heatmap shifts between two exams (absent students excluded).
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-dark-muted shrink-0">Compare with:</span>
            <select
              value={compareScheduleId}
              onChange={(e) => setCompareScheduleId(e.target.value)}
              className="text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-dark-primary outline-none focus:ring-2 focus:ring-violet-500 shadow-2xs cursor-pointer min-w-[230px]"
            >
              <option value="">Select exam to compare...</option>
              {schedules
                .filter((s) => String(s.id) !== String(baseSchedule.id))
                .map((s) => {
                  const role = isScheduleNewer(s, baseSchedule) ? 'Current' : 'Previous';
                  return (
                    <option key={s.id} value={s.id}>
                      {s.name} ({role})
                    </option>
                  );
                })}
            </select>
          </div>
        </div>

        {/* Integrated Conclusion Strip + KPI Row (only when ready) */}
        {!loadingCompare && compareSchedule && comparisonKPIs.totalPairs > 0 && (
          <>
            <div className="px-4 sm:px-5 py-3 bg-indigo-50/40 border-t border-slate-100 flex flex-col gap-2">
              <p className="text-xs text-slate-700 leading-relaxed">
                <i className="fas fa-compass text-indigo-600 mr-1.5" />
                Across <span className="font-bold">{comparisonKPIs.totalPairs}</span> pairs, average{' '}
                <span className="font-bold">Marks Gap</span> moved from{' '}
                <span className="font-black text-indigo-700">{comparisonKPIs.prevAvgGap}</span> →{' '}
                <span className="font-black text-pink-700">{comparisonKPIs.currAvgGap}</span>{' '}
                <span
                  className={`font-black ${
                    comparisonKPIs.overallGapDelta < 0
                      ? 'text-emerald-700'
                      : comparisonKPIs.overallGapDelta > 0
                        ? 'text-rose-700'
                        : 'text-slate-600'
                  }`}
                >
                  (
                  {comparisonKPIs.overallGapDelta > 0
                    ? `+${comparisonKPIs.overallGapDelta}`
                    : comparisonKPIs.overallGapDelta}{' '}
                  pts)
                </span>
                , and average score moved from{' '}
                <span className="font-black">{comparisonKPIs.prevAvgMean}%</span> →{' '}
                <span className="font-black">{comparisonKPIs.currAvgMean}%</span>{' '}
                <span
                  className={`font-black ${
                    comparisonKPIs.overallMeanDelta > 0
                      ? 'text-emerald-700'
                      : comparisonKPIs.overallMeanDelta < 0
                        ? 'text-rose-700'
                        : 'text-slate-600'
                  }`}
                >
                  (
                  {comparisonKPIs.overallMeanDelta > 0
                    ? `+${comparisonKPIs.overallMeanDelta}`
                    : comparisonKPIs.overallMeanDelta}
                  %)
                </span>
                , and <span className="font-bold">B.Avg</span> (bottom 35%, max 15) moved{' '}
                <span className="font-black">{comparisonKPIs.prevAvgBottom}%</span> →{' '}
                <span className="font-black">{comparisonKPIs.currAvgBottom}%</span>{' '}
                <span
                  className={`font-black ${
                    comparisonKPIs.overallBottomDelta > 0
                      ? 'text-emerald-700'
                      : comparisonKPIs.overallBottomDelta < 0
                        ? 'text-rose-700'
                        : 'text-slate-600'
                  }`}
                >
                  (
                  {comparisonKPIs.overallBottomDelta > 0
                    ? `+${comparisonKPIs.overallBottomDelta}`
                    : comparisonKPIs.overallBottomDelta}
                  %)
                </span>
                . <span className="font-bold">{comparisonKPIs.changedIndicatorCount}</span> changed
                indicator color
                {comparisonKPIs.movedToGreenCount > 0 && (
                  <>
                    {' '}
                    —{' '}
                    <span className="font-bold text-emerald-700">
                      {comparisonKPIs.movedToGreenCount} landed in Green
                    </span>
                  </>
                )}
                {comparisonKPIs.movedToRedCount > 0 && (
                  <>
                    ,{' '}
                    <span className="font-bold text-rose-700">
                      {comparisonKPIs.movedToRedCount} dropped into Red
                    </span>
                  </>
                )}
                .
              </p>

              {comparisonKPIs.purpleReteachCount > 0 && (
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5B21B6]">
                  <i className="fas fa-chalkboard-user text-[#5B21B6] shrink-0" />
                  <span>
                    {comparisonKPIs.purpleReteachCount} pair(s) in {currentSchedule.name} (Current)
                    landed in Whole-class re-teach (Purple: &lt;50% avg, tight gap) — different
                    teaching approach needed.
                  </span>
                </div>
              )}
            </div>

            {/* Unified 4-Column Metric Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 border-t border-slate-100">
              <div className="px-4 sm:px-5 py-3.5">
                <span className="text-[10px] font-bold text-dark-muted uppercase tracking-wider block">
                  Marks Gap Change
                </span>
                <div
                  className={`text-xl font-black mt-0.5 ${
                    comparisonKPIs.overallGapDelta < 0
                      ? 'text-emerald-600'
                      : comparisonKPIs.overallGapDelta > 0
                        ? 'text-rose-600'
                        : 'text-dark-primary'
                  }`}
                >
                  {comparisonKPIs.overallGapDelta > 0
                    ? `+${comparisonKPIs.overallGapDelta}`
                    : comparisonKPIs.overallGapDelta}
                  <span className="text-xs font-bold text-dark-muted ml-1">pts</span>
                </div>
                <div className="text-[10px] text-dark-muted">
                  {comparisonKPIs.prevAvgGap} → {comparisonKPIs.currAvgGap}
                </div>
              </div>

              <div className="px-4 sm:px-5 py-3.5">
                <span className="text-[10px] font-bold text-dark-muted uppercase tracking-wider block">
                  Improved (Non-Red)
                </span>
                <div className="text-xl font-black text-emerald-600 mt-0.5">
                  {comparisonKPIs.improvedCount}
                </div>
                <div className="text-[10px] text-dark-muted">
                  {comparisonKPIs.movedToGreenCount} newly in Green
                </div>
              </div>

              <div className="px-4 sm:px-5 py-3.5">
                <span className="text-[10px] font-bold text-dark-muted uppercase tracking-wider block">
                  Worsened / Easing Red
                </span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-xl font-black text-rose-600">
                    {comparisonKPIs.worsenedCount}
                  </span>
                  {comparisonKPIs.easingRedCount > 0 && (
                    <span className="text-[11px] font-bold text-amber-700">
                      ({comparisonKPIs.easingRedCount} easing, still Red)
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-dark-muted">
                  {comparisonKPIs.movedToRedCount} newly dropped to Red
                </div>
              </div>

              <div className="px-4 sm:px-5 py-3.5">
                <span className="text-[10px] font-bold text-dark-muted uppercase tracking-wider block">
                  Top Turnaround
                </span>
                {comparisonKPIs.bestTurnaround ? (
                  <>
                    <div className="text-xs font-black text-dark-primary truncate mt-1">
                      {comparisonKPIs.bestTurnaround.className} —{' '}
                      {comparisonKPIs.bestTurnaround.subjectName}
                    </div>
                    <div className="flex items-center gap-1 mt-1 overflow-x-auto no-scrollbar">
                      <IndicatorPill status={comparisonKPIs.bestTurnaround.prevStatus} />
                      <i className="fas fa-arrow-right text-[9px] text-slate-400 shrink-0" />
                      <IndicatorPill status={comparisonKPIs.bestTurnaround.currStatus} />
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-slate-400 font-semibold mt-1">—</div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {loadingCompare ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white border border-light-border rounded-3xl shadow-xs">
          <div className="w-10 h-10 border-4 border-violet-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-xs font-semibold text-dark-muted">
            Loading exam comparison &amp; heatmap shifts...
          </p>
        </div>
      ) : !compareSchedule ? (
        <div className="text-center py-16 bg-white border border-light-border rounded-3xl p-8 shadow-xs max-w-md mx-auto">
          <i className="fas fa-arrows-split-up-and-left text-3xl text-slate-300 mb-3 block" />
          <p className="text-sm font-bold text-dark-primary">Select an Exam to Compare</p>
          <p className="text-xs text-dark-muted mt-1">
            Choose a second exam above to see how each class and subject moved from Previous to
            Current.
          </p>
        </div>
      ) : (
        <>
          {/* ── Detailed Indicator Change & Conclusion Table ── */}
          <div className="bg-white border border-light-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
            {/* Table Header Toolbar with Subject Multi-Select Filter */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <h3 className="text-sm font-black text-dark-primary tracking-tight shrink-0">
                  Indicator Change &amp; Conclusion
                </h3>
                <div className="w-full sm:w-[210px]">
                  <MultiSelectDropdown
                    label=""
                    placeholder="All Subjects"
                    icon="fa-book"
                    options={availableTableSubjects}
                    selected={tableSubjectIds}
                    onChange={setTableSubjectIds}
                    fullWidth={true}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: `All (${subjectFilteredRows.length})` },
                  { id: 'changed', label: `Changed (${comparisonKPIs.changedIndicatorCount})` },
                  { id: 'improved', label: `Improved (${comparisonKPIs.improvedCount})` },
                  { id: 'easing', label: `Easing Red (${comparisonKPIs.easingRedCount})` },
                  { id: 'worsened', label: `Worsened (${comparisonKPIs.worsenedCount})` },
                  { id: 'to-red', label: 'Red Now' },
                  { id: 'to-green', label: 'Green Now' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRowFilter(f.id)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer border ${
                      rowFilter === f.id
                        ? 'bg-violet-600 text-white border-violet-700 shadow-2xs'
                        : 'bg-slate-50 text-dark-muted border-slate-200 hover:text-dark-primary hover:bg-slate-100'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-100">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-[11px] font-black text-dark-muted uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th
                      onClick={() => handleSort('className')}
                      className="py-2.5 px-3 w-[92px] min-w-[92px] max-w-[92px] cursor-pointer hover:text-dark-primary select-none sticky left-0 bg-slate-50 z-10 whitespace-nowrap"
                    >
                      Class {sortKey === 'className' && <i className={`fas fa-sort-${sortDir === 'asc' ? 'up' : 'down'} ml-0.5 text-violet-600`} />}
                    </th>
                    <th
                      onClick={() => handleSort('subjectName')}
                      className="py-2.5 px-3 cursor-pointer hover:text-dark-primary select-none whitespace-nowrap"
                    >
                      Subject {sortKey === 'subjectName' && <i className={`fas fa-sort-${sortDir === 'asc' ? 'up' : 'down'} ml-0.5 text-violet-600`} />}
                    </th>
                    <th
                      onClick={() => handleSort('prevGap')}
                      className="py-2.5 px-2.5 text-right w-[108px] min-w-[108px] max-w-[108px] whitespace-normal align-top cursor-pointer hover:text-dark-primary select-none"
                    >
                      <div className="leading-tight line-clamp-2" title={previousSchedule.name}>
                        {previousSchedule.name}
                      </div>
                      <div className="text-[9px] text-indigo-700 font-black normal-case mt-0.5">
                        (Previous) {sortKey === 'prevGap' && <i className={`fas fa-sort-${sortDir === 'asc' ? 'up' : 'down'} text-violet-600`} />}
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort('currGap')}
                      className="py-2.5 px-2.5 text-right w-[108px] min-w-[108px] max-w-[108px] whitespace-normal align-top cursor-pointer hover:text-dark-primary select-none"
                    >
                      <div className="leading-tight line-clamp-2" title={currentSchedule.name}>
                        {currentSchedule.name}
                      </div>
                      <div className="text-[9px] text-pink-700 font-black normal-case mt-0.5">
                        (Current) {sortKey === 'currGap' && <i className={`fas fa-sort-${sortDir === 'asc' ? 'up' : 'down'} text-violet-600`} />}
                      </div>
                    </th>
                    <th
                      onClick={() => handleSort('gapDelta')}
                      className="py-2.5 px-2.5 w-[108px] min-w-[108px] max-w-[108px] cursor-pointer hover:text-dark-primary select-none text-right whitespace-nowrap"
                    >
                      Gap Δ / Avg Δ {sortKey === 'gapDelta' && <i className={`fas fa-sort-${sortDir === 'asc' ? 'up' : 'down'} ml-0.5 text-violet-600`} />}
                    </th>
                    <th
                      onClick={() => handleSort('rankDelta')}
                      className="py-2.5 px-3 cursor-pointer hover:text-dark-primary select-none whitespace-nowrap"
                    >
                      Indicator Change {sortKey === 'rankDelta' && <i className={`fas fa-sort-${sortDir === 'asc' ? 'up' : 'down'} ml-0.5 text-violet-600`} />}
                    </th>
                    <th
                      onClick={() => handleSort('direction')}
                      className="py-2.5 px-3 cursor-pointer hover:text-dark-primary select-none whitespace-nowrap"
                    >
                      Trend {sortKey === 'direction' && <i className={`fas fa-sort-${sortDir === 'asc' ? 'up' : 'down'} ml-0.5 text-violet-600`} />}
                    </th>
                    <th
                      onClick={() => handleSort('summary')}
                      className="py-2.5 px-3 cursor-pointer hover:text-dark-primary select-none min-w-[200px]"
                    >
                      Conclusion {sortKey === 'summary' && <i className={`fas fa-sort-${sortDir === 'asc' ? 'up' : 'down'} ml-0.5 text-violet-600`} />}
                    </th>
                  </tr>
                  {/* Per-Column Filter Row */}
                  <tr className="bg-white border-t border-slate-100 normal-case font-normal">
                    <th className="p-1.5 sticky left-0 bg-white z-20">
                      <MultiSelectDropdown
                        label=""
                        placeholder="All"
                        options={filterOptions.classes}
                        selected={colFilters.classes}
                        onChange={(vals) => setColFilters((p) => ({ ...p, classes: vals }))}
                        fullWidth={true}
                      />
                    </th>
                    <th className="p-1.5">
                      <MultiSelectDropdown
                        label=""
                        placeholder="All Subjects"
                        options={filterOptions.subjects}
                        selected={colFilters.subjects}
                        onChange={(vals) => setColFilters((p) => ({ ...p, subjects: vals }))}
                        fullWidth={true}
                      />
                    </th>
                    <th className="p-1.5" />
                    <th className="p-1.5" />
                    <th className="p-1.5" />
                    <th className="p-1.5">
                      <MultiSelectDropdown
                        label=""
                        placeholder="All Transitions"
                        options={filterOptions.indicators}
                        selected={colFilters.indicators}
                        onChange={(vals) => setColFilters((p) => ({ ...p, indicators: vals }))}
                        fullWidth={true}
                      />
                    </th>
                    <th className="p-1.5">
                      <MultiSelectDropdown
                        label=""
                        placeholder="All Trends"
                        options={filterOptions.trends}
                        selected={colFilters.trends}
                        onChange={(vals) => setColFilters((p) => ({ ...p, trends: vals }))}
                        fullWidth={true}
                      />
                    </th>
                    <th className="p-1.5">
                      <input
                        type="text"
                        value={colFilters.conclusion}
                        onChange={(e) => setColFilters((p) => ({ ...p, conclusion: e.target.value }))}
                        placeholder="Filter conclusion..."
                        className="w-full px-2 py-1.5 text-[11px] bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center text-xs text-slate-400 font-semibold"
                      >
                        No Class–Subject pairs match the active filters.
                      </td>
                    </tr>
                  ) : (
                    visibleRows.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-slate-50/70 transition-colors align-middle"
                      >
                        <td className="py-2.5 px-3 w-[92px] min-w-[92px] max-w-[92px] font-bold text-dark-primary sticky left-0 bg-white z-10 whitespace-nowrap truncate">
                          {row.className}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-dark-primary whitespace-nowrap">
                          {row.subjectName}
                        </td>
                        <td className="py-2.5 px-2.5 w-[108px] min-w-[108px] max-w-[108px] text-right bg-indigo-50/20 whitespace-nowrap">
                          {row.prevGap !== null ? (
                            <>
                              <div className="font-extrabold text-indigo-800">
                                {row.prevGap} pts
                              </div>
                              <div className="text-[10px] text-slate-500 font-semibold">
                                Avg {row.prevMean}%
                              </div>
                              {row.prevBottomAvg !== null && (
                                <div
                                  className="text-[10px] text-amber-800 font-bold"
                                  title={`Bottom ${row.prevBottomCount} of ${row.prevStudentCount} present students (35%, max 15)`}
                                >
                                  B.Avg {row.prevBottomAvg}%
                                </div>
                              )}
                            </>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2.5 w-[108px] min-w-[108px] max-w-[108px] text-right bg-pink-50/20 whitespace-nowrap">
                          {row.currGap !== null ? (
                            <>
                              <div className="font-extrabold text-pink-800">{row.currGap} pts</div>
                              <div className="text-[10px] text-slate-500 font-semibold">
                                Avg {row.currMean}%
                              </div>
                              {row.currBottomAvg !== null && (
                                <div
                                  className="text-[10px] text-amber-800 font-bold"
                                  title={`Bottom ${row.currBottomCount} of ${row.currStudentCount} present students (35%, max 15)`}
                                >
                                  B.Avg {row.currBottomAvg}%
                                </div>
                              )}
                            </>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2.5 w-[108px] min-w-[108px] max-w-[108px] text-right whitespace-nowrap">
                          {row.gapDelta !== null ? (
                            <>
                              <div
                                className={`font-black ${
                                  row.gapDelta < 0
                                    ? 'text-emerald-600'
                                    : row.gapDelta > 0
                                      ? 'text-rose-600'
                                      : 'text-slate-600'
                                }`}
                              >
                                {row.gapDelta > 0 ? `+${row.gapDelta}` : row.gapDelta} pts
                              </div>
                              <div
                                className={`text-[10px] font-bold ${
                                  row.meanDelta > 0
                                    ? 'text-emerald-600'
                                    : row.meanDelta < 0
                                      ? 'text-rose-600'
                                      : 'text-slate-500'
                                }`}
                              >
                                Avg {row.meanDelta > 0 ? `+${row.meanDelta}` : row.meanDelta}%
                              </div>
                              {row.bottomDelta !== null && (
                                <div
                                  className={`text-[10px] font-bold ${
                                    row.bottomDelta > 0
                                      ? 'text-emerald-600'
                                      : row.bottomDelta < 0
                                        ? 'text-rose-600'
                                        : 'text-slate-500'
                                  }`}
                                  title="Bottom 35% (max 15) average change"
                                >
                                  B.Avg{' '}
                                  {row.bottomDelta > 0 ? `+${row.bottomDelta}` : row.bottomDelta}%
                                </div>
                              )}
                            </>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {row.prevStatus.code !== 'NONE' && row.currStatus.code !== 'NONE' ? (
                            <div className="inline-flex items-center flex-nowrap gap-1.5 whitespace-nowrap">
                              <IndicatorPill status={row.prevStatus} />
                              <i className="fas fa-arrow-right text-[10px] text-slate-400 shrink-0" />
                              <IndicatorPill status={row.currStatus} />
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Incomplete Data</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {row.direction === 'improved' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                              <i className="fas fa-arrow-trend-up text-[9px]" /> Improved
                            </span>
                          )}
                          {row.direction === 'dip' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300/70 font-bold text-[10px]">
                              <i className="fas fa-arrow-trend-down text-[9px]" /> Slight Dip
                            </span>
                          )}
                          {row.direction === 'notable-dip' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-200 text-amber-950 border border-amber-400/70 font-bold text-[10px]">
                              <i className="fas fa-arrow-trend-down text-[9px]" /> Notable Dip
                            </span>
                          )}
                          {row.direction === 'mixed-progress' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-teal-100 text-teal-900 border border-teal-300/70 font-bold text-[10px]">
                              <i className="fas fa-arrows-left-right text-[9px]" /> Mixed Progress
                            </span>
                          )}
                          {row.direction === 'peer-shift' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300/70 font-bold text-[10px]">
                              Peer Shift
                            </span>
                          )}
                          {row.direction === 'peer-gain' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-100 text-sky-900 border border-sky-300/70 font-bold text-[10px]">
                              Peer Gain
                            </span>
                          )}
                          {row.direction === 'easing' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px]">
                              <i className="fas fa-wave-square text-[9px]" /> Easing (Still Red)
                            </span>
                          )}
                          {row.direction === 'still-red' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px]">
                              Still Red
                            </span>
                          )}
                          {row.direction === 'slipped' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-orange-100 text-orange-900 font-bold text-[10px]">
                              <i className="fas fa-arrow-trend-down text-[9px]" /> Slipped
                            </span>
                          )}
                          {row.direction === 'worsened' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px]">
                              <i className="fas fa-arrow-trend-down text-[9px]" /> Worsened
                            </span>
                          )}
                          {row.direction === 'same' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold text-[10px]">
                              Steady
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-[11px] leading-snug text-slate-700 whitespace-normal">
                          <span>{row.summary}</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Side-by-Side Bar Chart Section ── */}
          <div className="bg-white border border-light-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-black text-dark-primary tracking-tight">
                  Marks Gap Comparison Chart
                </h3>
                <p className="text-[11px] font-medium text-dark-muted">
                  Lower bars mean tighter clustering around the mean (higher consistency).
                </p>
              </div>

              <div className="flex items-center p-0.5 bg-slate-100 rounded-xl text-xs font-bold text-dark-muted border border-slate-200/60 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setChartGroupBy('subject')}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    chartGroupBy === 'subject'
                      ? 'bg-white text-dark-primary shadow-2xs font-extrabold'
                      : 'hover:text-dark-primary'
                  }`}
                >
                  By Subject
                </button>
                <button
                  type="button"
                  onClick={() => setChartGroupBy('class')}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    chartGroupBy === 'class'
                      ? 'bg-white text-dark-primary shadow-2xs font-extrabold'
                      : 'hover:text-dark-primary'
                  }`}
                >
                  By Class
                </button>
              </div>
            </div>

            {chartData.length === 0 ? (
              <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                <p className="text-xs font-bold text-dark-primary">
                  No overlapping examination data found
                </p>
              </div>
            ) : (
              <div className="w-full h-[320px] sm:h-[360px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 16, right: 20, left: -10, bottom: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#475569', fontSize: 11, fontWeight: 600 }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#475569', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderRadius: '16px',
                        border: '1px solid #334155',
                        color: '#fff',
                        fontSize: '12px',
                        fontWeight: 600,
                      }}
                    />
                    <Legend wrapperStyle={{ paddingTop: '12px' }} />
                    <Bar dataKey={prevSeriesName} fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey={currSeriesName} fill="#ec4899" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </>
      )}
      {/* Notice Board Print Modal for Exam Comparison */}
      <ExamComparisonNoticeModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        previousSchedule={previousSchedule}
        currentSchedule={currentSchedule}
        rows={visibleRows}
      />
    </div>
  );
};

export default ExamScheduleComparisonTab;
