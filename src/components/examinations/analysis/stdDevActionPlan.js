// src/components/examinations/analysis/stdDevActionPlan.js

/**
 * Bilingual (English & Urdu) copy for the Review & Action Guide and Priority Highlights.
 */
export const REVIEW_GUIDE_CONTENT = {
  en: {
    guideButtonOpen: 'Review & Action Guide',
    guideButtonClose: 'Hide Guide',
    guideTitle: 'How to Read This Heatmap (Simple Guide)',
    guideIntroPrefix: 'Think of each number as the',
    guideIntroHighlight: '"Marks Gap"',
    guideIntroBody:
      'inside a class: a small number means most students got similar marks (moving together), while a large number means scores are far apart (some scored very high, others very low).',
    cards: {
      green: {
        title: 'Green — Moving Together',
        bullets: [
          { lead: 'Dark Green (>75% avg):', text: 'Everyone learned well — recognize & share best practices.' },
          { lead: 'Medium Green (51–75%):', text: 'Steady progress — push the class toward mastery.' },
          { lead: 'Pale Green + Warning (≤50%):', text: 'Everyone struggled together — re-teach core chapters to the whole class.' },
        ],
      },
      red: {
        title: 'Red — Big Marks Gap',
        body: 'Some students scored very high while others fell far behind. Dark Red means a severe gap (≥20) or low average (≤50%).',
        actionLead: 'Action:',
        actionText: 'Give targeted small-group coaching to low scorers without slowing top performers.',
      },
      amber: {
        title: 'Amber — Subject Gap',
        body: 'This class is generally steady, but has a wider gap in this subject than other classes did.',
        actionLead: 'Action:',
        actionText: 'Compare teaching approach, revision notes, and pacing with Green sections in this subject.',
      },
      blue: {
        title: 'Blue — Tough Subject',
        body: 'This subject had a wide gap institution-wide, and this class actually handled it better than most classes.',
        actionLead: 'Action:',
        actionText: 'Monitor bottom students and review paper difficulty & syllabus pacing across the whole institution.',
      },
    },
    patterns: {
      rowTag: 'Row Alert',
      rowLead: 'Whole / Mostly Red Row (Class):',
      rowText: 'Wide mix of fast & slow learners across most subjects → Class teacher review (attendance, mentoring, section balance).',
      colTag: 'Col Alert',
      colLead: 'Whole / Mostly Red Column (Subject):',
      colText: 'Gap appears across many classes → Department / Exam Coordinator review (paper fairness, marking scheme, syllabus).',
    },
    highlights: {
      title: 'Priority Review & Action Highlights',
      subtitle: 'Auto-detected patterns to review first. Click any cell tag below to open its action plan.',
      reteachTitle: 'Whole-Class Re-teach',
      reteachDesc: 'Green box with low average (≤ 50%) — everyone struggled together. Re-teach core topics to the entire class.',
      rowsTitle: 'High-Gap Classes / Rows',
      rowsDesc: 'Most subjects in these classes are Red — indicates a wide mix of fast & slow learners. Arrange a class-teacher review.',
      colsTitle: 'High-Gap Subjects / Columns',
      colsDesc: 'High spread across multiple classes — review exam paper difficulty, marking scheme, and syllabus pacing institution-wide.',
      criticalTitle: 'Critical Gap Cells',
      criticalDesc: 'Dark Red boxes (Gap ≥ 20 or Avg ≤ 50%) — top priority for small-group remedial coaching.',
      moreSuffix: 'more',
    },
    modal: {
      headerTag: 'Review & Action Plan',
      metrics: {
        marksGap: 'Marks Gap',
        classAvg: 'Class Avg',
        subjAvg: 'Subj Avg',
        meanMark: 'Mean Mark',
        meanSub: 'Class Avg',
        range: 'Score Range',
        rangeSub: 'Min–Max',
        below50: '≤ 50%',
        students: 'Students',
      },
      actionPlanTitle: 'Recommended Action Plan',
      rulePrefix: 'Rule:',
      evaluatedPrefix: 'Evaluated:',
      evaluatedUnit: 'students',
      close: 'Close',
    },
  },
  ur: {
    guideButtonOpen: 'جائزہ اور عملی رہنمائی',
    guideButtonClose: 'رہنمائی چھپائیں',
    guideTitle: 'اس ہیٹ میپ کو سمجھنے کا آسان طریقہ (رہنمائی)',
    guideIntroPrefix: 'ہر خانے میں موجود عدد کو جماعت کے اندر',
    guideIntroHighlight: '«نمبروں کا فرق»',
    guideIntroBody:
      'سمجھیں: چھوٹا عدد بتاتا ہے کہ زیادہ تر طلبہ کے نمبر ایک دوسرے کے قریب ہیں (پوری جماعت ساتھ چل رہی ہے)، جبکہ بڑا عدد بتاتا ہے کہ نمبروں میں بڑا فاصلہ ہے (کچھ بہت اچھے نمبر لا رہے ہیں اور کچھ کافی پیچھے ہیں)۔',
    cards: {
      green: {
        title: 'سبز — پوری جماعت ساتھ چل رہی ہے',
        bullets: [
          { lead: 'گہرا سبز (اوسط 75% سے زیادہ):', text: 'تقریباً سبھی طلبہ نے اچھی کارکردگی دکھائی — کامیاب طریقۂ تدریس دوسرے اساتذہ کے ساتھ بانٹیں۔' },
          { lead: 'درمیانہ سبز (اوسط 51–75%):', text: 'کارکردگی متوازن ہے — مشق اور رہنمائی کے ذریعے جماعت کو مزید بلند معیار تک لے جائیں۔' },
          { lead: 'ہلکا سبز + انتباہ (اوسط 50% یا کم):', text: 'پوری جماعت کو دشواری پیش آئی — بنیادی اسباق پوری جماعت کو دوبارہ پڑھائیں۔' },
        ],
      },
      red: {
        title: 'سرخ — نمبروں میں بڑا فرق',
        body: 'کچھ طلبہ بہت اچھے نمبر لا رہے ہیں جبکہ کئی طلبہ کافی پیچھے رہ گئے ہیں۔ گہرا سرخ شدید فرق (20 یا زیادہ) یا کم اوسط (≤50%) کو ظاہر کرتا ہے۔',
        actionLead: 'عملی اقدام:',
        actionText: 'کمزور طلبہ کے لیے الگ مختصر گروپ میں خصوصی مشق اور رہنمائی کا انتظام کریں، تاکہ نمایاں طلبہ کی رفتار متاثر نہ ہو۔',
      },
      amber: {
        title: 'نارنجی — اس مضمون میں زیادہ فرق',
        body: 'یہ جماعت عمومی طور پر متوازن ہے، لیکن اس مخصوص مضمون میں دوسری جماعتوں کے مقابلے میں نمبروں کا فرق زیادہ ہے۔',
        actionLead: 'عملی اقدام:',
        actionText: 'اس مضمون میں سبز نتائج والی جماعتوں کے اساتذہ کے ساتھ طریقۂ تدریس، دہرائی اور رفتار کا موازنہ کریں۔',
      },
      blue: {
        title: 'نیلا — ادارے بھر میں مشکل مضمون',
        body: 'اس مضمون میں ادارے کی کئی جماعتوں میں بڑا فرق آیا ہے، تاہم اس جماعت نے دوسری جماعتوں کے مقابلے میں بہتر کارکردگی دکھائی۔',
        actionLead: 'عملی اقدام:',
        actionText: 'کم نمبر لانے والے چند طلبہ پر نظر رکھیں اور پورے ادارے کی سطح پر پرچے کے معیار اور نصاب کی رفتار کا جائزہ لیں۔',
      },
    },
    patterns: {
      rowTag: 'قطار کا انتباہ',
      rowLead: 'پوری یا زیادہ تر قطار سرخ (جماعت):',
      rowText: 'زیادہ تر مضامین میں تیز اور کمزور طلبہ کا بڑا فرق موجود ہے ← کلاس ٹیچر حاضری، رہنمائی اور سیکشن کے توازن کا جائزہ لیں۔',
      colTag: 'کالم کا انتباہ',
      colLead: 'پورا یا زیادہ تر کالم سرخ (مضمون):',
      colText: 'متعدد جماعتوں میں یہی فرق نظر آ رہا ہے ← شعبہ اور امتحانی کوآرڈینیٹر پرچے کے معیار، مارکنگ اور نصاب کا جائزہ لیں۔',
    },
    highlights: {
      title: 'اہم جائزہ اور فوری عملی نکات',
      subtitle: 'خودکار طور پر شناخت شدہ اہم نکات — تفصیلی عملی منصوبہ دیکھنے کے لیے کسی بھی خانے پر کلک کریں۔',
      reteachTitle: 'پوری جماعت کو دوبارہ پڑھانے کی ضرورت',
      reteachDesc: 'ہلکا سبز خانہ کم اوسط (≤ 50%) کے ساتھ — پوری جماعت کو دشواری ہوئی۔ اہم ابواب دوبارہ پڑھائیں۔',
      rowsTitle: 'زیادہ فرق والی جماعتیں (قطاریں)',
      rowsDesc: 'ان جماعتوں کے زیادہ تر مضامین سرخ ہیں — تیز اور کمزور طلبہ کا بڑا فرق ہے۔ کلاس ٹیچر کے ساتھ جائزہ لیں۔',
      colsTitle: 'زیادہ فرق والے مضامین (کالم)',
      colsDesc: 'متعدد جماعتوں میں بڑا فرق — پورے ادارے کی سطح پر پرچے کی دشواری، مارکنگ اور نصاب کا جائزہ لیں۔',
      criticalTitle: 'فوری توجہ کے مستحق خانے (گہرا سرخ)',
      criticalDesc: 'گہرے سرخ خانے (فرق ≥ 20 یا اوسط ≤ 50%) — کمزور طلبہ کے لیے فوری خصوصی کوچنگ کی اولین ترجیح۔',
      moreSuffix: 'مزید',
    },
    modal: {
      headerTag: 'جائزہ اور عملی منصوبہ',
      metrics: {
        marksGap: 'نمبروں کا فرق',
        classAvg: 'جماعت کا فرق',
        subjAvg: 'مضمون کا فرق',
        meanMark: 'اوسط نمبر',
        meanSub: 'جماعت کا اوسط',
        range: 'نمبروں کی حد',
        rangeSub: 'کم تا زیادہ',
        below50: '50% یا کم',
        students: 'طلبہ',
      },
      actionPlanTitle: 'تجویز کردہ عملی منصوبہ',
      rulePrefix: 'اصول:',
      evaluatedPrefix: 'جانچے گئے طلبہ:',
      evaluatedUnit: 'طلبہ',
      close: 'بند کریں',
    },
  },
};

/**
 * Color shade & status classification for Standard Deviation Heatmap cells.
 *
 * Metrics:
 *  - A1: Students Std Dev for this Class × Subject (the "Marks Gap")
 *  - B1: Class Std Dev (average of A1 across subjects in this class)
 *  - C1: Subject Std Dev (average of A1 across classes in this subject)
 *  - meanMark: Class Mean % for this Class × Subject (used to distinguish high/mid/low shades)
 *
 * Shade bands match the school's ExamMarkDistributionTab bands:
 *  - Low Average:       <= 50%
 *  - Satisfactory Avg:  51% - 75%
 *  - High Average:      > 75%
 */
export const evaluateStdDevStatus = (
  A1,
  B1,
  C1,
  allowThresholdOverride = true,
  meanMark = null
) => {
  if (A1 === null || A1 === undefined || isNaN(A1)) {
    return {
      color: 'neutral',
      code: 'NONE',
      shade: 'neutral',
      bgClass: 'bg-slate-100 hover:bg-slate-200/80 text-slate-400',
      borderClass: 'border-slate-200',
      badgeClass: 'bg-slate-200 text-slate-700',
      modalCardClass: 'bg-slate-100 border-slate-300 text-slate-800',
      modalMutedTextClass: 'text-slate-600',
      modalFormulaBgClass: 'bg-slate-200/80 text-slate-800',
      subTextClass: 'text-slate-400',
      showCautionIcon: false,
      label: 'No Data',
      shadeLabel: 'No Data',
      shadeLabelUr: 'کوئی ڈیٹا نہیں',
      laymanTitle: 'No marks recorded for this class and subject',
      ruleFormula: 'No marks recorded',
    };
  }

  const hasMean = meanMark !== null && meanMark !== undefined && !isNaN(meanMark);
  const isLowAvg = hasMean && meanMark <= 50;
  const isHighAvg = hasMean && meanMark > 75;

  const hasAggregates = B1 !== null && B1 !== undefined && C1 !== null && C1 !== undefined;
  const isLowerBoth = hasAggregates && A1 <= B1 && A1 <= C1;
  const isHigherBoth = hasAggregates && A1 >= B1 && A1 >= C1;
  const isLowerClassHigherSub = hasAggregates && A1 <= B1 && A1 >= C1;

  // ── 1. GREEN: Consistent (students scored close together) ──
  if (isLowerBoth || (allowThresholdOverride && A1 <= 5.0 && !isHigherBoth) || !hasAggregates) {
    const ruleFormula = !hasAggregates
      ? 'Optimal Distribution'
      : isLowerBoth
        ? 'A1 ≤ B1 (Class) and A1 ≤ C1 (Subject)'
        : 'A1 ≤ 5.0 (Low Marks Gap Threshold)';

    if (isLowAvg) {
      return {
        color: 'green',
        code: 'GREEN',
        shade: 'green-low',
        bgClass:
          'bg-emerald-200 hover:bg-emerald-300 text-emerald-950 font-black ring-2 ring-inset ring-amber-500',
        borderClass: 'border-amber-500',
        badgeClass: 'bg-emerald-200 text-emerald-950 border border-amber-500',
        modalCardClass: 'bg-emerald-100 border-amber-500 text-emerald-950',
        modalMutedTextClass: 'text-emerald-900',
        modalFormulaBgClass: 'bg-white/70 text-emerald-950 border border-emerald-300',
        subTextClass: 'text-emerald-900/85',
        showCautionIcon: true,
        label: 'Consistent · Low Avg (Re-teach)',
        shadeLabel: 'Green — Low Avg (≤50%)',
        shadeLabelUr: 'سبز — کم اوسط (≤50%) · دوبارہ پڑھائیں',
        laymanTitle: 'Students struggled together — whole-class re-teach needed',
        ruleFormula,
      };
    }

    if (isHighAvg) {
      return {
        color: 'green',
        code: 'GREEN',
        shade: 'green-high',
        bgClass: 'bg-emerald-700 hover:bg-emerald-800 text-white font-black',
        borderClass: 'border-emerald-800',
        badgeClass: 'bg-emerald-700 text-white',
        modalCardClass: 'bg-emerald-700 border-emerald-800 text-white',
        modalMutedTextClass: 'text-emerald-100',
        modalFormulaBgClass: 'bg-black/20 text-white',
        subTextClass: 'text-emerald-100',
        showCautionIcon: false,
        label: 'Consistent · High Avg (Mastery)',
        shadeLabel: 'Green — High Avg (>75%)',
        shadeLabelUr: 'گہرا سبز — عمدہ اوسط (>75%)',
        laymanTitle: 'Students are moving together with strong marks',
        ruleFormula,
      };
    }

    return {
      color: 'green',
      code: 'GREEN',
      shade: 'green-mid',
      bgClass: 'bg-emerald-500 hover:bg-emerald-600 text-white font-black',
      borderClass: 'border-emerald-600',
      badgeClass: 'bg-emerald-500 text-white',
      modalCardClass: 'bg-emerald-600 border-emerald-700 text-white',
      modalMutedTextClass: 'text-emerald-50',
      modalFormulaBgClass: 'bg-black/20 text-white',
      subTextClass: 'text-emerald-50',
      showCautionIcon: false,
      label: 'Consistent · Satisfactory Avg',
      shadeLabel: 'Green — Moderate Avg (51–75%)',
      shadeLabelUr: 'سبز — تسلی بخش اوسط (51–75%)',
      laymanTitle: 'Students are moving together at a steady average',
      ruleFormula,
    };
  }

  // ── 2. RED: High Spread across BOTH Class & Subject ──
  if (isHigherBoth) {
    const isSevere = A1 >= 20 || isLowAvg;
    const ruleFormula = 'A1 ≥ B1 (Class) and A1 ≥ C1 (Subject)';

    if (isSevere) {
      return {
        color: 'red',
        code: 'RED',
        shade: 'red-severe',
        bgClass: 'bg-rose-800 hover:bg-rose-900 text-white font-black',
        borderClass: 'border-rose-950',
        badgeClass: 'bg-rose-800 text-white',
        modalCardClass: 'bg-rose-800 border-rose-950 text-white',
        modalMutedTextClass: 'text-rose-100',
        modalFormulaBgClass: 'bg-black/25 text-white',
        subTextClass: 'text-rose-100',
        showCautionIcon: true,
        label: isLowAvg ? 'Critical Gap · Low Avg' : 'Critical Gap (Severe Spread)',
        shadeLabel: 'Dark Red — Critical Gap (A1≥20 or Avg≤50%)',
        shadeLabelUr: 'گہرا سرخ — شدید فرق (فوری توجہ)',
        laymanTitle: 'Urgent gap between top and struggling students',
        ruleFormula,
      };
    }

    return {
      color: 'red',
      code: 'RED',
      shade: 'red-standard',
      bgClass: 'bg-rose-600 hover:bg-rose-700 text-white font-black',
      borderClass: 'border-rose-700',
      badgeClass: 'bg-rose-600 text-white',
      modalCardClass: 'bg-rose-600 border-rose-700 text-white',
      modalMutedTextClass: 'text-rose-100',
      modalFormulaBgClass: 'bg-black/25 text-white',
      subTextClass: 'text-rose-100',
      showCautionIcon: false,
      label: 'High Variance (Wide Gap)',
      shadeLabel: 'Red — High Gap',
      shadeLabelUr: 'سرخ — نمبروں میں بڑا فرق',
      laymanTitle: 'Big gap between top and struggling students',
      ruleFormula,
    };
  }

  // ── 3. AMBER: Subject Disparity (A1 <= B1 and A1 >= C1) ──
  if (isLowerClassHigherSub) {
    const ruleFormula = 'A1 ≤ B1 (Class) and A1 ≥ C1 (Subject)';

    if (isLowAvg) {
      return {
        color: 'amber',
        code: 'AMBER',
        shade: 'amber-low',
        bgClass: 'bg-amber-700 hover:bg-amber-800 text-white font-black',
        borderClass: 'border-amber-800',
        badgeClass: 'bg-amber-700 text-white',
        modalCardClass: 'bg-amber-700 border-amber-800 text-white',
        modalMutedTextClass: 'text-amber-100',
        modalFormulaBgClass: 'bg-black/25 text-white',
        subTextClass: 'text-amber-100',
        showCautionIcon: true,
        label: 'Subject Disparity · Low Avg',
        shadeLabel: 'Dark Amber — Subject Gap + Low Avg',
        shadeLabelUr: 'گہرا نارنجی — مضمون میں فرق اور کم اوسط',
        laymanTitle: 'Wider gap than other classes, with low average marks',
        ruleFormula,
      };
    }

    return {
      color: 'amber',
      code: 'AMBER',
      shade: 'amber-standard',
      bgClass: 'bg-amber-500 hover:bg-amber-600 text-white font-black',
      borderClass: 'border-amber-600',
      badgeClass: 'bg-amber-500 text-white',
      modalCardClass: 'bg-amber-600 border-amber-700 text-white',
      modalMutedTextClass: 'text-amber-50',
      modalFormulaBgClass: 'bg-black/25 text-white',
      subTextClass: 'text-amber-50',
      showCautionIcon: false,
      label: 'Moderate (Subject Disparity)',
      shadeLabel: 'Amber — Subject Gap',
      shadeLabelUr: 'نارنجی — مضمون میں نمایاں فرق',
      laymanTitle: 'Wider gap in this subject than in other classes',
      ruleFormula,
    };
  }

  // ── 4. BLUE: Class Disparity (A1 >= B1 and A1 <= C1) ──
  const ruleFormula = 'A1 ≥ B1 (Class) and A1 ≤ C1 (Subject)';
  if (isLowAvg) {
    return {
      color: 'blue',
      code: 'BLUE',
      shade: 'blue-low',
      bgClass: 'bg-blue-700 hover:bg-blue-800 text-white font-black',
      borderClass: 'border-blue-800',
      badgeClass: 'bg-blue-700 text-white',
      modalCardClass: 'bg-blue-700 border-blue-800 text-white',
      modalMutedTextClass: 'text-blue-100',
      modalFormulaBgClass: 'bg-black/25 text-white',
      subTextClass: 'text-blue-100',
      showCautionIcon: true,
      label: 'Class Disparity · Low Avg',
      shadeLabel: 'Dark Blue — Tough Subject + Low Avg',
      shadeLabelUr: 'گہرا نیلا — مشکل مضمون اور کم اوسط',
      laymanTitle: 'Tough subject institution-wide, and this class average is low',
      ruleFormula,
    };
  }

  return {
    color: 'blue',
    code: 'BLUE',
    shade: 'blue-standard',
    bgClass: 'bg-blue-500 hover:bg-blue-600 text-white font-black',
    borderClass: 'border-blue-600',
    badgeClass: 'bg-blue-500 text-white',
    modalCardClass: 'bg-blue-600 border-blue-700 text-white',
    modalMutedTextClass: 'text-blue-50',
    modalFormulaBgClass: 'bg-black/25 text-white',
    subTextClass: 'text-blue-50',
    showCautionIcon: false,
    label: 'Moderate (Class Disparity)',
      shadeLabel: 'Blue — Tougher Subject Institution-Wide',
      shadeLabelUr: 'نیلا — ادارے بھر میں مشکل مضمون',
      laymanTitle: 'Tougher subject institution-wide, but this class handled it okay',
    ruleFormula,
  };
};

/**
 * Detect whole-row (class-wide), whole-column (subject-wide), low-average Green,
 * and severe Red patterns across the visible matrix.
 */
export const analyzeMatrixPatterns = ({
  targetClasses,
  targetSubjects,
  matrixData,
  allowThresholdOverride,
}) => {
  const classAlerts = {};
  const subjectAlerts = {};
  const lowAvgGreenCells = [];
  const severeRedCells = [];
  const flaggedRows = [];
  const flaggedCols = [];

  const grandMean = matrixData.grandAverageStdDev || 0;

  // Per-class row analysis
  targetClasses.forEach((cls) => {
    const clsId = String(cls.id);
    const B1 = matrixData.classStdDevs[clsId];
    let evaluatedCount = 0;
    let redCount = 0;
    let greenCount = 0;
    let amberCount = 0;
    let blueCount = 0;
    let lowAvgGreenCount = 0;

    targetSubjects.forEach((sub) => {
      const cell = matrixData.cells[`${cls.id}_${sub.id}`];
      if (!cell || cell.A1 === null || cell.A1 === undefined) return;
      const C1 = matrixData.subjectStdDevs[String(sub.id)];
      const status = evaluateStdDevStatus(
        cell.A1,
        B1,
        C1,
        allowThresholdOverride,
        cell.meanMark
      );

      evaluatedCount++;
      if (status.code === 'RED') redCount++;
      else if (status.code === 'GREEN') greenCount++;
      else if (status.code === 'AMBER') amberCount++;
      else if (status.code === 'BLUE') blueCount++;

      if (status.shade === 'green-low') {
        lowAvgGreenCount++;
        lowAvgGreenCells.push({ cls, sub, cell, B1, C1, status });
      }
      if (status.shade === 'red-severe') {
        severeRedCells.push({ cls, sub, cell, B1, C1, status });
      }
    });

    const redRatio = evaluatedCount > 0 ? redCount / evaluatedCount : 0;
    const wideRatio = evaluatedCount > 0 ? (redCount + amberCount) / evaluatedCount : 0;

    let severity = null;
    let badgeLabel = null;
    let badgeLabelUr = null;
    let summary = null;
    let summaryUr = null;

    if (evaluatedCount >= 2 && redRatio >= 0.6) {
      severity = 'critical';
      badgeLabel = redCount === evaluatedCount ? 'All Red Row' : 'High-Gap Row';
      badgeLabelUr = redCount === evaluatedCount ? 'پوری قطار سرخ' : 'زیادہ فرق والی قطار';
      summary = `${redCount} of ${evaluatedCount} subjects in ${cls.name} are Red (Class Avg Gap B1: ${B1}). This class has a wide mix of fast and slow learners across most subjects.`;
      summaryUr = `جماعت ${cls.name} کے ${evaluatedCount} میں سے ${redCount} مضامین سرخ ہیں (جماعت کا اوسط فرق B1: ${B1})۔ اس جماعت کے زیادہ تر مضامین میں تیز اور کمزور طلبہ کے درمیان واضح فرق موجود ہے۔`;
    } else if (
      evaluatedCount >= 2 &&
      B1 !== null &&
      B1 >= Math.max(15, grandMean + 3) &&
      wideRatio >= 0.6
    ) {
      severity = 'watch';
      badgeLabel = 'Wide-Spread Row';
      badgeLabelUr = 'وسیع فرق والی قطار';
      summary = `${cls.name} has an elevated overall Marks Gap (B1: ${B1} vs institution average ${grandMean}), with ${redCount + amberCount} of ${evaluatedCount} subjects showing above-average spread.`;
      summaryUr = `جماعت ${cls.name} میں مجموعی نمبروں کا فرق زیادہ ہے (B1: ${B1} بمقابلہ ادارے کا اوسط ${grandMean})، اور ${evaluatedCount} میں سے ${redCount + amberCount} مضامین میں اوسط سے زیادہ فرق ہے۔`;
    }

    const alert = {
      evaluatedCount,
      redCount,
      greenCount,
      amberCount,
      blueCount,
      lowAvgGreenCount,
      redRatio,
      severity,
      badgeLabel,
      badgeLabelUr,
      summary,
      summaryUr,
    };

    classAlerts[clsId] = alert;
    if (severity) {
      flaggedRows.push({ cls, B1, alert });
    }
  });

  // Per-subject column analysis
  targetSubjects.forEach((sub) => {
    const subId = String(sub.id);
    const C1 = matrixData.subjectStdDevs[subId];
    let evaluatedCount = 0;
    let redCount = 0;
    let greenCount = 0;
    let amberCount = 0;
    let blueCount = 0;
    let lowAvgGreenCount = 0;

    targetClasses.forEach((cls) => {
      const cell = matrixData.cells[`${cls.id}_${sub.id}`];
      if (!cell || cell.A1 === null || cell.A1 === undefined) return;
      const B1 = matrixData.classStdDevs[String(cls.id)];
      const status = evaluateStdDevStatus(
        cell.A1,
        B1,
        C1,
        allowThresholdOverride,
        cell.meanMark
      );

      evaluatedCount++;
      if (status.code === 'RED') redCount++;
      else if (status.code === 'GREEN') greenCount++;
      else if (status.code === 'AMBER') amberCount++;
      else if (status.code === 'BLUE') blueCount++;
      if (status.shade === 'green-low') lowAvgGreenCount++;
    });

    const redRatio = evaluatedCount > 0 ? redCount / evaluatedCount : 0;
    const wideRatio = evaluatedCount > 0 ? (redCount + blueCount) / evaluatedCount : 0;

    let severity = null;
    let badgeLabel = null;
    let badgeLabelUr = null;
    let summary = null;
    let summaryUr = null;

    if (evaluatedCount >= 2 && redRatio >= 0.6) {
      severity = 'critical';
      badgeLabel = redCount === evaluatedCount ? 'All Red Col' : 'High-Gap Subject';
      badgeLabelUr = redCount === evaluatedCount ? 'پورا کالم سرخ' : 'زیادہ فرق والا مضمون';
      summary = `${sub.name} is Red in ${redCount} of ${evaluatedCount} classes (Subject Avg Gap C1: ${C1}). This points to a subject-wide or exam paper issue rather than just one class.`;
      summaryUr = `مضمون ${sub.name}، ${evaluatedCount} میں سے ${redCount} جماعتوں میں سرخ ہے (مضمون کا اوسط فرق C1: ${C1})۔ یہ کسی ایک جماعت کے بجائے مضمون یا امتحانی پرچے کی سطح کا مسئلہ ظاہر کرتا ہے۔`;
    } else if (
      evaluatedCount >= 2 &&
      C1 !== null &&
      C1 >= Math.max(15, grandMean + 3) &&
      wideRatio >= 0.6
    ) {
      severity = 'watch';
      badgeLabel = 'Institution-Wide Spread';
      badgeLabelUr = 'ادارے بھر میں فرق';
      summary = `${sub.name} has a high institution-wide Marks Gap (C1: ${C1} vs institution average ${grandMean}) across ${evaluatedCount} classes. Review question paper balance and syllabus pacing.`;
      summaryUr = `مضمون ${sub.name} میں ادارے کی ${evaluatedCount} جماعتوں میں مجموعی فرق زیادہ ہے (C1: ${C1} بمقابلہ ادارے کا اوسط ${grandMean})۔ سوال نامے کے توازن اور نصاب کی رفتار کا جائزہ لیں۔`;
    }

    const alert = {
      evaluatedCount,
      redCount,
      greenCount,
      amberCount,
      blueCount,
      lowAvgGreenCount,
      redRatio,
      severity,
      badgeLabel,
      badgeLabelUr,
      summary,
      summaryUr,
    };

    subjectAlerts[subId] = alert;
    if (severity) {
      flaggedCols.push({ sub, C1, alert });
    }
  });

  return {
    classAlerts,
    subjectAlerts,
    lowAvgGreenCells,
    severeRedCells,
    flaggedRows,
    flaggedCols,
  };
};

/**
 * Dynamically generates a plain-English or plain-Urdu explanation and role-based action plan
 * at runtime when a user clicks any cell in the heatmap.
 */
export const buildCellActionPlan = (
  {
    className,
    subjectName,
    A1,
    B1,
    C1,
    meanMark,
    minMark,
    maxMark,
    studentCount,
    below50Count = 0,
    above75Count = 0,
    failCount = 0,
    passPct = 35,
    status,
    rowAlert = null,
    colAlert = null,
  },
  lang = 'en'
) => {
  const isUr = lang === 'ur';
  const hasRange =
    minMark !== null && minMark !== undefined && maxMark !== null && maxMark !== undefined;

  if (isUr) {
    const rangeSnippet = hasRange
      ? `طلبہ کے نمبر ${minMark}% سے ${maxMark}% کے درمیان ہیں (جماعت کا اوسط: ${meanMark}%)۔`
      : `جماعت کا اوسط ${meanMark}% ہے۔`;

    const strugglingSnippet =
      below50Count > 0
        ? `${studentCount} میں سے ${below50Count} طلبہ نے 50% یا اس سے کم نمبر حاصل کیے${
            failCount > 0 ? ` (جن میں ${failCount} طلبہ ${Math.round(passPct)}% کامیابی کے معیار سے کم ہیں)` : ''
          }۔`
        : `جانچے گئے تمام ${studentCount} طلبہ نے 50% سے زیادہ نمبر حاصل کیے۔`;

    const patternNotes = [];
    if (rowAlert?.severity) {
      patternNotes.push({
        type: 'row',
        severity: rowAlert.severity,
        title: `جماعت کی سطح کا رجحان (${rowAlert.badgeLabelUr})`,
        text: rowAlert.summaryUr,
      });
    }
    if (colAlert?.severity) {
      patternNotes.push({
        type: 'col',
        severity: colAlert.severity,
        title: `مضمون کی سطح کا رجحان (${colAlert.badgeLabelUr})`,
        text: colAlert.summaryUr,
      });
    }

    let headline = '';
    let whatItReveals = '';
    const actions = [];

    if (status.shade === 'green-low') {
      headline = 'پوری جماعت کو دوبارہ پڑھانے کی ضرورت (سبھی کے کم نمبر)';
      whatItReveals = `اگرچہ ${className} میں ${subjectName} کے نمبروں کا فرق کم (${A1}) ہے، لیکن جماعت کا اوسط صرف ${meanMark}% ہے۔ اس کا مطلب ہے کہ چند طلبہ نہیں بلکہ تقریباً پوری جماعت کو اس مضمون میں دشواری پیش آئی۔ ${rangeSnippet} ${strugglingSnippet}`;
      actions.push(
        {
          owner: 'مضمون کے استاد',
          title: `پوری جماعت کو ${subjectName} کے بنیادی تصورات دوبارہ پڑھائیں`,
          detail:
            'اگلے سبق پر جلدی نہ جائیں۔ امتحان میں سب سے زیادہ غلط ہونے والے 2 سے 3 اہم سوالات کی نشاندہی کریں اور پوری جماعت کو مرحلہ وار سمجھائیں۔',
        },
        {
          owner: 'مضمون کے استاد',
          title: '1 سے 2 ہفتوں میں مختصر جائزہ ٹیسٹ لیں',
          detail:
            'دوبارہ تدریس کے بعد ایک چھوٹا ٹیسٹ لے کر تصدیق کریں کہ جماعت کا اوسط 50% سے اوپر آ گیا ہے۔',
        },
        {
          owner: 'امتحانی کوآرڈینیٹر / صدرِ شعبہ',
          title: 'نصاب کی تکمیل اور پرچے کی دشواری کا جائزہ لیں',
          detail: `تصدیق کریں کہ امتحان سے قبل ${className} میں ${subjectName} کا مکمل نصاب پڑھایا گیا تھا اور سوال نامہ جماعت کے معیار کے مطابق تھا۔`,
        }
      );
    } else if (status.shade === 'green-high') {
      headline = 'عمدہ اور یکساں کارکردگی — مثالی نتیجہ';
      whatItReveals = `${className} کے طلبہ ${subjectName} میں ساتھ ساتھ آگے بڑھ رہے ہیں؛ نمبروں کا فرق کم ہے (${A1} بمقابلہ جماعت ${B1 ?? '—'} اور مضمون ${C1 ?? '—'}) اور اوسط بہت عمدہ (${meanMark}%) ہے۔ ${rangeSnippet} ${studentCount} میں سے ${above75Count} طلبہ نے 75% سے زائد نمبر حاصل کیے۔`;
      actions.push(
        {
          owner: 'پرنسپل / تعلیمی سربراہ',
          title: 'کامیاب طریقۂ تدریس کی حوصلہ افزائی اور اشتراک کریں',
          detail: `${className} کے ${subjectName} کے استاد کی دہرائی، ورک شیٹس اور تدریسی حکمتِ عملی ان سیکشنز کے ساتھ بانٹیں جہاں نارنجی یا سرخ نتائج آئے ہیں۔`,
        },
        {
          owner: 'مضمون کے استاد',
          title: 'نمایاں طلبہ کے لیے اضافی فکری مشقیں دیں',
          detail:
            'اعلیٰ کارکردگی دکھانے والے طلبہ کو مزید بہتر مشقیں دیں اور نسبتاً کم نمبر لانے والے چند طلبہ کی معمولی رہنمائی جاری رکھیں۔',
        }
      );
    } else if (status.code === 'GREEN') {
      headline = 'متوازن اور تسلی بخش پیشرفت — معیار مزید بلند کریں';
      whatItReveals = `${className} میں ${subjectName} کے طلبہ کے نمبر ایک دوسرے کے قریب ہیں (نمبروں کا فرق ${A1} بمقابلہ جماعت ${B1 ?? '—'} اور مضمون ${C1 ?? '—'}) اور جماعت کا اوسط تسلی بخش (${meanMark}%) ہے۔ ${rangeSnippet} ${strugglingSnippet}`;
      actions.push(
        {
          owner: 'مضمون کے استاد',
          title: 'پوری جماعت کو تسلی بخش سے عمدہ معیار (75%+) تک لے جائیں',
          detail:
            'جواب لکھنے کے طریقے، عام غلطیوں کی اصلاح اور منظم مشقی سوالات پر توجہ دے کر جماعت کا اوسط 75% سے اوپر لانے کا ہدف رکھیں۔',
        },
        {
          owner: 'مضمون کے استاد',
          title: 'نچلے درجے کے طلبہ پر ہلکی نظر رکھیں',
          detail:
            below50Count > 0
              ? `50% یا اس سے کم نمبر لانے والے ${below50Count} طلبہ کو فوری مختصر مدد فراہم کریں تاکہ وہ اگلے امتحان میں پیچھے نہ رہیں۔`
              : 'ہفتہ وار مختصر جائزوں کے ذریعے یہ تسلسل برقرار رکھیں۔',
        }
      );
    } else if (status.code === 'RED') {
      headline =
        status.shade === 'red-severe'
          ? 'فوری اقدام: نمایاں اور کمزور طلبہ کے درمیان شدید فرق'
          : 'خصوصی توجہ درکار: نمبروں میں بڑا فرق';
      whatItReveals = `${className} میں ${subjectName} کے نمبروں کا فرق (${A1}) بہت زیادہ ہے — جو خود ${className} کے عام فرق (${B1 ?? '—'}) اور ادارے بھر میں ${subjectName} کے فرق (${C1 ?? '—'}) دونوں سے زیادہ ہے۔ ${rangeSnippet} ${strugglingSnippet}`;
      actions.push(
        {
          owner: 'مضمون کے استاد',
          title:
            below50Count > 0
              ? `50% یا کم نمبر والے ${below50Count} طلبہ کے لیے خصوصی ریمیڈیل گروپ بنائیں`
              : 'سب سے کم نمبر لانے والے طلبہ کی نشاندہی اور خصوصی مدد کریں',
          detail:
            'Mark Distribution ٹیب میں طلبہ کی تفصیل دیکھیں۔ کمزور طلبہ کے لیے آسان مشقی پرچے، اضافی دہرائی یا ہم جماعت ساتھی (peer buddy) کا انتظام کریں تاکہ تیز طلبہ کی رفتار متاثر نہ ہو۔',
        },
        {
          owner: 'کلاس ٹیچر',
          title: 'حاضری، ہوم ورک اور سیکھنے کی رکاوٹوں کی جانچ کریں',
          detail: `جائزہ لیں کہ ${className} میں کم نمبر لانے والے طلبہ کی غیر حاضری زیادہ تو نہیں رہی، بنیادی اسباق چھوٹ تو نہیں گئے، یا والدین سے رابطے کی ضرورت ہے۔`,
        },
        {
          owner: 'امتحانی کوآرڈینیٹر',
          title: 'اگلے امتحان میں بہتری کی نگرانی کریں',
          detail:
            'اگلے امتحان کے بعد Schedule Comparison ٹیب میں دیکھیں کہ نمبروں کا فرق کم ہوا ہے اور جماعت کا اوسط بہتر ہوا ہے یا نہیں۔',
        }
      );
    } else if (status.code === 'AMBER') {
      headline = `${className} میں ${subjectName} کے اندر مضمون کا مخصوص فرق`;
      whatItReveals = `${className} میں ${subjectName} کا فرق (${A1}) اس جماعت کے اپنے عمومی فرق (${B1 ?? '—'}) سے تو کم ہے، لیکن دوسری جماعتوں کے مقابلے میں ${subjectName} کے اوسط فرق (${C1 ?? '—'}) سے زیادہ ہے۔ ${rangeSnippet} ${strugglingSnippet}`;
      actions.push(
        {
          owner: 'مضمون کے استاد',
          title: `سبز نتائج والی جماعتوں کے ساتھ ${subjectName} کی تدریس کا موازنہ کریں`,
          detail: `دوسری جماعتوں میں ${subjectName} کے نتائج زیادہ یکساں رہے۔ ان اساتذہ کے ساتھ اسباق کی رفتار، دہرائی کے نوٹس اور مشقی سوالات کا تبادلہ کریں۔`,
        },
        {
          owner: 'مضمون کے استاد',
          title:
            below50Count > 0
              ? `50% یا کم نمبر لانے والے ${below50Count} طلبہ پر خصوصی توجہ دیں`
              : 'کمزور عنوانات کی مختصر دہرائی کروائیں',
          detail:
            'جوابی کاپیوں کا جائزہ لے کر معلوم کریں کہ کن مخصوص ابواب کی وجہ سے اس سیکشن میں فرق بڑھا۔',
        }
      );
    } else {
      // BLUE
      headline = `ادارے بھر میں مشکل مضمون — ${className} کی کارکردگی نسبتاً بہتر رہی`;
      whatItReveals = `پورے ادارے میں ${subjectName} کے نمبروں کا فرق زیادہ ہے (مضمون کا اوسط فرق ${C1 ?? '—'})۔ اگرچہ ${A1}، ${className} کے دوسرے مضامین (${B1 ?? '—'}) سے زیادہ ہے، لیکن یہ جماعت ${subjectName} میں ادارے کے اوسط سے بہتر ہے۔ ${rangeSnippet} ${strugglingSnippet}`;
      actions.push(
        {
          owner: 'امتحانی کوآرڈینیٹر / صدرِ شعبہ',
          title: `ادارے کی سطح پر ${subjectName} کے پرچے اور نصاب کا جائزہ لیں`,
          detail: `چونکہ متعدد جماعتوں میں ${subjectName} کا فرق زیادہ ہے، اس لیے دیکھیں کہ سوال نامے میں غیر متوازن سوالات یا مختلف سیکشنز میں نصاب کی رفتار کا فرق تو نہیں رہا۔`,
        },
        {
          owner: 'مضمون کے استاد',
          title:
            meanMark <= 50
              ? `رہنمائی اور دہرائی کے ذریعے جماعت کا اوسط (${meanMark}%) بہتر بنائیں`
              : 'گھبرانے کی ضرورت نہیں — صرف کمزور طلبہ پر نظر رکھیں',
          detail:
            below50Count > 0
              ? `50% یا کم نمبر والے ${below50Count} طلبہ کی معاونت جاری رکھیں تاکہ اگلے امتحان میں فرق مزید نہ بڑھے۔`
              : 'مشکل اسباق کی باقاعدہ دہرائی جاری رکھیں۔',
        }
      );
    }

    if (rowAlert?.severity) {
      actions.push({
        owner: 'کلاس ٹیچر اور پرنسپل',
        title: `پوری جماعت ${className} کا مجموعی جائزہ لیں (${rowAlert.badgeLabelUr})`,
        detail: `چونکہ ${className} کے ${rowAlert.evaluatedCount} میں سے ${rowAlert.redCount} مضامین سرخ ہیں، اس لیے جماعت کی سطح پر حاضری، نشستوں کی ترتیب، رہنمائی اور سیکشن کے توازن کا جائزہ لیں۔`,
      });
    }

    if (colAlert?.severity) {
      actions.push({
        owner: 'شعبہ / امتحانی کوآرڈینیٹر',
        title: `تمام جماعتوں میں ${subjectName} کا مجموعی جائزہ لیں (${colAlert.badgeLabelUr})`,
        detail: `چونکہ ${subjectName} کئی جماعتوں میں زیادہ فرق دکھا رہا ہے (C1: ${C1 ?? '—'})، اس لیے پرچے کی دشواری، مارکنگ اسکیم اور مشترکہ کمزور ابواب کا شعبہ جاتی جائزہ لیں۔`,
      });
    }

    return {
      headline,
      whatItReveals,
      patternNotes,
      actions,
    };
  }

  // ── ENGLISH VERSION ──
  const rangeSnippet = hasRange
    ? `Student scores range from ${minMark}% to ${maxMark}% (Class Average: ${meanMark}%).`
    : `Class Average is ${meanMark}%.`;

  const strugglingSnippet =
    below50Count > 0
      ? `${below50Count} of ${studentCount} ${studentCount === 1 ? 'student' : 'students'} scored 50% or below${
          failCount > 0 ? ` (${failCount} below the ${Math.round(passPct)}% pass mark)` : ''
        }.`
      : `All ${studentCount} evaluated ${studentCount === 1 ? 'student' : 'students'} scored above 50%.`;

  const patternNotes = [];
  if (rowAlert?.severity) {
    patternNotes.push({
      type: 'row',
      severity: rowAlert.severity,
      title: `Class-Wide Pattern (${rowAlert.badgeLabel})`,
      text: rowAlert.summary,
    });
  }
  if (colAlert?.severity) {
    patternNotes.push({
      type: 'col',
      severity: colAlert.severity,
      title: `Subject-Wide Pattern (${colAlert.badgeLabel})`,
      text: colAlert.summary,
    });
  }

  let headline = '';
  let whatItReveals = '';
  const actions = [];

  if (status.shade === 'green-low') {
    headline = 'Whole-Class Re-teach Needed (Uniformly Low Scores)';
    whatItReveals = `Although ${className} has a tight Marks Gap (${A1}) in ${subjectName}, the class average is only ${meanMark}%. This means almost the entire class struggled together rather than just a few students. ${rangeSnippet} ${strugglingSnippet}`;
    actions.push(
      {
        owner: 'Subject Teacher',
        title: `Re-teach core ${subjectName} concepts to the whole class`,
        detail:
          'Avoid rushing to the next chapter. Identify the 2–3 most missed questions from this exam and walk through them step by step with everyone.',
      },
      {
        owner: 'Subject Teacher',
        title: 'Run a short diagnostic re-test in 1–2 weeks',
        detail:
          'Use a quick formative quiz to confirm the class average rises above 50% before moving on.',
      },
      {
        owner: 'Exam Coordinator / HOD',
        title: 'Check syllabus coverage & paper difficulty',
        detail: `Verify whether all tested ${subjectName} portions were completed for ${className} before the exam and whether the question paper matched class level.`,
      }
    );
  } else if (status.shade === 'green-high') {
    headline = 'Strong & Consistent Mastery — Model Performance';
    whatItReveals = `${className} is moving together in ${subjectName} with a tight Marks Gap (${A1}, compared to class average ${B1 ?? '—'} and subject average ${C1 ?? '—'}) and a strong average of ${meanMark}%. ${rangeSnippet} ${above75Count} of ${studentCount} students scored above 75%.`;
    actions.push(
      {
        owner: 'Principal / Academic Head',
        title: 'Recognize and share teaching best practices',
        detail: `Ask the ${subjectName} teacher for ${className} to share revision strategies, worksheets, or lesson pacing with sections showing Amber or Red in ${subjectName}.`,
      },
      {
        owner: 'Subject Teacher',
        title: 'Offer enrichment challenges for high achievers',
        detail:
          'Maintain momentum with higher-order application problems while keeping the few lower-scoring students supported.',
      }
    );
  } else if (status.code === 'GREEN') {
    headline = 'Steady & Even Progress — Push Toward Mastery';
    whatItReveals = `Students in ${className} scored close to each other in ${subjectName} (Marks Gap ${A1} vs class ${B1 ?? '—'} and subject ${C1 ?? '—'}), with a satisfactory average of ${meanMark}%. ${rangeSnippet} ${strugglingSnippet}`;
    actions.push(
      {
        owner: 'Subject Teacher',
        title: 'Raise the whole class from satisfactory to high mastery',
        detail:
          'Focus on exam-writing technique, common mid-level mistakes, and structured practice sets to lift the average above 75%.',
      },
      {
        owner: 'Subject Teacher',
        title: 'Spot-check any students near the lower end',
        detail:
          below50Count > 0
            ? `Give quick follow-up attention to the ${below50Count} student(s) scoring 50% or below so they don't fall behind in the next exam.`
            : 'Keep weekly formative checks going to maintain consistency.',
      }
    );
  } else if (status.code === 'RED') {
    headline =
      status.shade === 'red-severe'
        ? 'Urgent Action: Severe Gap Between Top & Struggling Students'
        : 'Targeted Coaching Needed: Wide Marks Gap';
    whatItReveals = `${className} has a wide Marks Gap (${A1}) in ${subjectName}—higher than both ${className}'s usual gap (${B1 ?? '—'}) and the institution-wide ${subjectName} gap (${C1 ?? '—'}). ${rangeSnippet} ${strugglingSnippet}`;
    actions.push(
      {
        owner: 'Subject Teacher',
        title:
          below50Count > 0
            ? `Form a focused remedial group for the ${below50Count} student(s) ≤ 50%`
            : 'Identify and support the lowest-scoring quartile of students',
        detail:
          'Open the Mark Distribution tab to see exact student clusters. Arrange targeted revision, simplified worksheets, or peer-buddy pairing without holding back top scorers.',
      },
      {
        owner: 'Class Teacher',
        title: 'Check attendance, homework, and learning barriers',
        detail: `Review whether low scorers in ${className} had frequent absences, missed foundational lessons, or need parent communication.`,
      },
      {
        owner: 'Exam Coordinator',
        title: 'Track improvement in the next exam',
        detail:
          'Use the Schedule Comparison tab after the next assessment to verify that the Marks Gap narrows while the class average rises.',
      }
    );
  } else if (status.code === 'AMBER') {
    headline = `Subject-Specific Gap in ${subjectName} for ${className}`;
    whatItReveals = `${className}'s Marks Gap in ${subjectName} (${A1}) is tighter than ${className}'s overall habit (${B1 ?? '—'}), but wider than how other classes performed in ${subjectName} (subject average ${C1 ?? '—'}). ${rangeSnippet} ${strugglingSnippet}`;
    actions.push(
      {
        owner: 'Subject Teacher',
        title: `Compare ${subjectName} delivery with Green sections`,
        detail: `Other classes achieved tighter consistency in ${subjectName}. Compare chapter pacing, revision materials, and practice questions with teachers of Green sections.`,
      },
      {
        owner: 'Subject Teacher',
        title:
          below50Count > 0
            ? `Target the ${below50Count} student(s) scoring ≤ 50%`
            : 'Run a focused topic revision for lower-scoring students',
        detail:
          'Review answer scripts to pinpoint which specific chapters caused the spread in this section.',
      }
    );
  } else {
    // BLUE
    headline = `Tougher Subject Institution-Wide — ${className} Handled It Comparatively Well`;
    whatItReveals = `${subjectName} shows a wide Marks Gap across the institution (subject average ${C1 ?? '—'}). While ${A1} is higher than ${className}'s usual spread across other subjects (${B1 ?? '—'}), ${className} is still tighter than the institution average for ${subjectName}. ${rangeSnippet} ${strugglingSnippet}`;
    actions.push(
      {
        owner: 'Exam Coordinator / HOD',
        title: `Review ${subjectName} exam paper & syllabus institution-wide`,
        detail: `Because ${subjectName} has high dispersion across multiple classes, check if the paper had overly polarizing questions or uneven syllabus pacing across sections.`,
      },
      {
        owner: 'Subject Teacher',
        title:
          meanMark <= 50
            ? `Lift class average (${meanMark}%) with guided revision`
            : 'Monitor bottom scorers without over-alarming',
        detail:
          below50Count > 0
            ? `Keep a supportive watch on the ${below50Count} student(s) at or below 50% so the gap doesn't grow in the next exam.`
            : 'Continue steady reinforcement of harder syllabus topics.',
      }
    );
  }

  if (rowAlert?.severity) {
    actions.push({
      owner: 'Class Teacher & Principal',
      title: `Review ${className} as a whole section (${rowAlert.badgeLabel})`,
      detail: `Because ${rowAlert.redCount} of ${rowAlert.evaluatedCount} subjects in ${className} are Red, hold a brief class-level review covering attendance, study mentoring, seating/peer groups, and balanced section planning.`,
    });
  }

  if (colAlert?.severity) {
    actions.push({
      owner: 'Department / Exam Coordinator',
      title: `Audit ${subjectName} across all classes (${colAlert.badgeLabel})`,
      detail: `Because ${subjectName} shows wide spread across multiple classes (C1: ${C1 ?? '—'}), review the question paper difficulty curve, marking rubric, and common conceptual bottlenecks institution-wide.`,
    });
  }

  return {
    headline,
    whatItReveals,
    patternNotes,
    actions,
  };
};
