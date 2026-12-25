// src/components/examinations/analysis/stdDevActionPlan.js

/**
 * Bilingual (English & Urdu) copy for the Deviation Heatmap Review & Action Guide,
 * Priority Highlights, and Cell Action Plan modal.
 *
 * 4 Meaningful Color Families (Blue removed):
 *  - Green  -> Continue / Enrich
 *  - Amber  -> Monitor / Targeted support
 *  - Red    -> Remedial teaching
 *  - Purple -> Whole-class re-teaching
 *
 * 3 x 3 Classification (Pass = 50%):
 *  - Strong (>=75%):   Tight = Mastery | Moderate = Strong, some spread | Wide = Top-heavy split (Amber)
 *  - Passing (50-74%): Tight = Steady pass | Moderate = Uneven understanding (Amber) | Wide = High-risk gap (Red)
 *  - Failing (<50%):   Tight = Whole-class re-teach (Purple) | Moderate = Failing & uneven (Orange/Red) | Wide = Critical (Dark Red)
 */
export const REVIEW_GUIDE_CONTENT = {
  en: {
    guideButtonOpen: 'Review & Action Guide',
    guideButtonClose: 'Hide Guide',
    guideTitle: 'How to Read This Deviation Heatmap (3 × 3 Matrix · Pass = 50%)',
    guideIntroPrefix: 'Every cell combines',
    guideIntroHighlight: 'Class Avg % × Peer Marks Gap (A1 vs B1 & Peer C1)',
    guideIntroBody:
      'across four clear color families — with B.Avg (Bottom 35%, max 15) as a floor check — so teachers immediately know both performance and the exact next teaching action.',
    cards: {
      green: {
        title: 'Green — Effective Delivery',
        actionBadge: 'Continue / Enrich',
        bullets: [
          { lead: 'Model Delivery (≥75% Avg, Tight Gap):', text: 'Teaching landed strongly across the entire class — enrich & share best practices.' },
          { lead: 'Strong Impact (≥75% Avg, Moderate Gap):', text: 'Great results — tighten a few concepts for the lower tail.' },
          { lead: 'On Track (50–74.9% Avg, Tight Gap):', text: 'Even grasp — ready to push the class toward 75%+ mastery.' },
        ],
      },
      amber: {
        title: 'Amber — Monitor & Adjust',
        actionBadge: 'Monitor / Targeted support',
        body: 'Strong Top, Lift Tail (≥75% Avg, Wide Gap) or Uneven Grasp — Check Pacing (50–74.9% Avg, Moderate Gap). Overall average passes, but some learners need targeted support.',
        actionLead: 'Action:',
        actionText: 'Monitor bottom 35% (B.Avg), provide targeted revision, and compare pacing with Green peer classes.',
      },
      red: {
        title: 'Red — Remedial Support Needed',
        actionBadge: 'Remedial teaching',
        body: 'Close the Gap (50–74.9% Avg, Wide Gap), Needs Remedial Support (<50% Avg, Moderate Gap), or Priority Intervention (<50% Avg, Wide Gap).',
        actionLead: 'Action:',
        actionText: 'Run structured small-group remedial teaching for students below 50% without slowing top performers.',
      },
      purple: {
        title: 'Blue — Whole-Class Re-teaching',
        actionBadge: 'Whole-class re-teaching',
        body: 'Re-teach Core Concepts (<50% Avg, Tight Gap). Almost the entire class struggled together — this calls for a fresh delivery approach, not just individual tutoring.',
        actionLead: 'Action:',
        actionText: 'Re-teach core chapters to the entire class step-by-step and run a short diagnostic re-test before moving on.',
      },
    },
    patterns: {
      rowTag: 'Row Alert',
      rowLead: 'Mostly Red / Blue Row (Class):',
      rowText: 'Repeated below-50% scores or wide splits across subjects → Class teacher review (attendance, mentoring, section balance).',
      colTag: 'Col Alert',
      colLead: 'Mostly Red / Blue Column (Subject):',
      colText: 'Issue appears across multiple classes in the Peer Group → Department / Exam Coordinator review (paper fairness, marking scheme, syllabus).',
    },
    highlights: {
      title: 'Priority Review & Action Highlights',
      subtitle: 'Auto-detected patterns to review first. Click any cell tag below to open its action plan.',
      reteachTitle: 'Whole-Class Re-teach (Blue)',
      reteachDesc: 'Tight gap with Avg < 50% — everyone struggled together. Re-teach core topics to the entire class.',
      rowsTitle: 'High-Risk Classes / Rows',
      rowsDesc: 'Most subjects in these classes are Red or Blue (Re-teach) — arrange a class-teacher review.',
      colsTitle: 'High-Risk Subjects / Columns',
      colsDesc: 'Intervention needed across multiple peer classes — review exam paper difficulty, marking scheme, and syllabus pacing.',
      criticalTitle: 'Critical Cells (Dark Red)',
      criticalDesc: 'Failing average (<50%) combined with wide marks split — urgent remedial intervention required.',
      moreSuffix: 'more',
    },
    modal: {
      headerTag: 'Review & Action Plan',
      teacherActionLabel: 'Recommended Teaching Action',
      metrics: {
        marksGap: 'Marks Gap',
        classAvg: 'Class Gap',
        subjAvg: 'Peer Subj Gap',
        meanMark: 'Avg %',
        meanSub: 'Pass: 50%',
        range: 'Score Range',
        rangeSub: 'Min–Max',
        below50: '< 50% (Fail)',
        students: 'Students',
        bottomGroup: 'B.Avg (35%)',
      },
      actionPlanTitle: 'Recommended Action Plan',
      rulePrefix: 'Basis:',
      evaluatedPrefix: 'Evaluated:',
      evaluatedUnit: 'present students',
      close: 'Close',
    },
  },
  ur: {
    guideButtonOpen: 'جائزہ اور عملی رہنمائی',
    guideButtonClose: 'رہنمائی چھپائیں',
    guideTitle: 'ڈیوی ایشن ہیٹ میپ سمجھنے کا آسان طریقہ (3 × 3 میٹرکس · کامیابی: 50%)',
    guideIntroPrefix: 'ہر خانہ دو بنیادی اشاروں کو ملاتا ہے:',
    guideIntroHighlight: 'جماعت کا اوسط % × ہم عمر نمبروں کا فرق (A1 بمقابلہ B1 اور Peer C1)',
    guideIntroBody:
      '— چار واضح رنگوں کے ساتھ (اور B.Avg بطور نچلے 35% طلبہ کی جانچ)، تاکہ استاد فوراً کارکردگی اور اگلا تدریسی قدم سمجھ سکے۔',
    cards: {
      green: {
        title: 'سبز — عمدہ و تسلی بخش کارکردگی',
        actionBadge: 'جاری رکھیں / مزید بہتر بنائیں',
        bullets: [
          { lead: 'Mastery (اوسط ≥75%، کم فرق):', text: 'پوری جماعت ساتھ مل کر نمایاں کارکردگی دکھا رہی ہے۔' },
          { lead: 'Strong, some spread (اوسط ≥75%، درمیانہ فرق):', text: 'مضبوط اوسط کے ساتھ ہلکا فرق — کمزور طلبہ پر نظر رکھیں۔' },
          { lead: 'Steady pass (اوسط 50–74.9%، کم فرق):', text: 'متوازن کامیابی — جماعت کو 75%+ تک لے جائیں۔' },
        ],
      },
      amber: {
        title: 'نارنجی — احتیاط / توجہ درکار',
        actionBadge: 'نگرانی / مخصوص معاونت',
        body: 'Top-heavy split (≥75% اوسط، بڑا فرق) یا Uneven understanding (50–74.9% اوسط، درمیانہ فرق)۔ مجموعی اوسط کامیاب ہے مگر چند طلبہ پیچھے رہ رہے ہیں۔',
        actionLead: 'عملی اقدام:',
        actionText: 'نچلے 35% طلبہ (B.Avg) کی نگرانی اور مخصوص دہرائی کروائیں۔',
      },
      red: {
        title: 'سرخ — فوری تعلیمی مداخلت درکار',
        actionBadge: 'ریمیڈیل تدریس',
        body: 'High-risk gap (50–74.9% اوسط، بڑا فرق)، Failing & uneven (<50% اوسط، درمیانہ فرق)، یا Critical (<50% اوسط، بڑا فرق)۔',
        actionLead: 'عملی اقدام:',
        actionText: '50% سے کم نمبر لانے والے طلبہ کے لیے الگ مختصر گروپ میں ریمیڈیل تدریس کا انتظام کریں۔',
      },
      purple: {
        title: 'نیلا — خصوصی تدریسی اقدام',
        actionBadge: 'پوری جماعت کو دوبارہ پڑھائیں',
        body: 'Whole-class re-teach (<50% اوسط، کم فرق)۔ تقریباً پوری جماعت کو ایک ساتھ دشواری پیش آئی — اس کے لیے مختلف اندازِ تدریس درکار ہے۔',
        actionLead: 'عملی اقدام:',
        actionText: 'بنیادی ابواب پوری جماعت کو نئے انداز سے دوبارہ پڑھائیں اور مختصر جائزہ ٹیسٹ لیں۔',
      },
    },
    patterns: {
      rowTag: 'قطار کا انتباہ',
      rowLead: 'زیادہ تر سرخ / نیلا قطار (جماعت):',
      rowText: 'زیادہ تر مضامین میں 50% سے کم اوسط یا بڑا فرق ← کلاس ٹیچر حاضری، رہنمائی اور توازن کا جائزہ لیں۔',
      colTag: 'کالم کا انتباہ',
      colLead: 'زیادہ تر سرخ / نیلا کالم (مضمون):',
      colText: 'Peer Group کی متعدد جماعتوں میں یہی مسئلہ ہے ← شعبہ اور امتحانی کوآرڈینیٹر پرچے کے معیار اور نصاب کا جائزہ لیں۔',
    },
    highlights: {
      title: 'اہم جائزہ اور فوری عملی نکات',
      subtitle: 'خودکار طور پر شناخت شدہ اہم نکات — تفصیلی عملی منصوبہ دیکھنے کے لیے کسی بھی خانے پر کلک کریں۔',
      reteachTitle: 'پوری جماعت کو دوبارہ پڑھائیں (نیلا)',
      reteachDesc: 'کم فرق کے ساتھ اوسط 50% سے کم — پوری جماعت کو دشواری ہوئی۔ اہم ابواب دوبارہ پڑھائیں۔',
      rowsTitle: 'زیادہ توجہ والی جماعتیں (قطاریں)',
      rowsDesc: 'ان جماعتوں کے زیادہ تر مضامین سرخ یا نیلے (دوبارہ تدریس) ہیں — کلاس ٹیچر کے ساتھ جائزہ لیں۔',
      colsTitle: 'زیادہ توجہ والے مضامین (کالم)',
      colsDesc: 'متعدد ہم عمر جماعتوں میں مداخلت درکار ہے — پرچے کی دشواری، مارکنگ اور نصاب کا جائزہ لیں۔',
      criticalTitle: 'شدید توجہ کے مستحق خانے (Critical)',
      criticalDesc: '50% سے کم اوسط اور بڑا فرق — فوری ریمیڈیل تدریس کی اولین ترجیح۔',
      moreSuffix: 'مزید',
    },
    modal: {
      headerTag: 'جائزہ اور عملی منصوبہ',
      teacherActionLabel: 'تجویز کردہ تدریسی اقدام',
      metrics: {
        marksGap: 'نمبروں کا فرق',
        classAvg: 'جماعت کا فرق',
        subjAvg: 'ہم عمر مضمون فرق',
        meanMark: 'اوسط %',
        meanSub: 'کامیابی: 50%',
        range: 'نمبروں کی حد',
        rangeSub: 'کم تا زیادہ',
        below50: '< 50% (ناکام)',
        students: 'طلبہ',
        bottomGroup: 'B.Avg (نچلے 35%)',
      },
      actionPlanTitle: 'تجویز کردہ عملی منصوبہ',
      rulePrefix: 'بنیاد:',
      evaluatedPrefix: 'جانچے گئے:',
      evaluatedUnit: 'حاضر طلبہ',
      close: 'بند کریں',
    },
  },
};

/**
 * Bottom 35% average of present students (max cap 15, min 1 when count > 0).
 */
export const computeBottomGroupStats = (markPcts) => {
  if (!markPcts || markPcts.length === 0) {
    return { bottomAvg: null, bottomCount: 0 };
  }
  const count = markPcts.length;
  const bottomCount = Math.min(count, 15, Math.max(1, Math.round(count * 0.35)));
  const sorted = [...markPcts].sort((a, b) => a - b);
  const slice = sorted.slice(0, bottomCount);
  const bottomAvg = Math.round((slice.reduce((acc, v) => acc + v, 0) / slice.length) * 10) / 10;
  return { bottomAvg, bottomCount };
};

/**
 * Exact 3 x 3 Pastel Classification Matrix (Pass = 50%, Blue removed, 4 color families):
 *
 *  Avg \ Gap        | Tight Gap                  | Moderate Gap                 | Wide Gap
 *  -----------------+----------------------------+------------------------------+---------------------------
 *  Strong (>=75%)   | Mastery (#DCFCE7/#166534)  | Strong, some spread          | Top-heavy split
 *                   |                            | (#ECFCCB/#3F6212)            | (#FEF3C7/#92400E)
 *  Passing (50-74%) | Steady pass                | Uneven understanding         | High-risk gap
 *                   | (#D1FAE5/#065F46)          | (#FEF3C7/#92400E)            | (#FEE2E2/#991B1B)
 *  Failing (<50%)   | Whole-class re-teach       | Failing & uneven             | Critical
 *                   | (#EDE9FE/#5B21B6)          | (#FED7AA/#9A3412)            | (#FECACA/#7F1D1D)
 */
export const evaluateStdDevStatus = (
  A1,
  B1,
  C1,
  allowThresholdOverride = true,
  meanMark = null,
  bottomAvg = null
) => {
  if (A1 === null || A1 === undefined || isNaN(A1)) {
    return {
      color: 'neutral',
      code: 'NONE',
      shade: 'neutral',
      bgHex: '#F1F5F9',
      textHex: '#64748B',
      bgClass: 'bg-slate-100 hover:bg-slate-200/80 text-slate-400',
      borderClass: 'border-slate-200',
      badgeClass: 'bg-slate-200 text-slate-700',
      modalCardClass: 'bg-slate-100 border-slate-300 text-slate-800',
      modalMutedTextClass: 'text-slate-600',
      modalFormulaBgClass: 'bg-slate-200/80 text-slate-800',
      subTextClass: 'text-slate-400',
      showCautionIcon: false,
      cellTag: '—',
      label: 'No Data',
      shadeLabel: 'No Data',
      shadeLabelUr: 'کوئی ڈیٹا نہیں',
      teacherAction: 'No data',
      teacherActionUr: 'کوئی ڈیٹا نہیں',
      actionIcon: 'fa-minus',
      laymanTitle: 'No marks recorded for this class and subject',
      ruleFormula: 'No marks recorded',
    };
  }

  const hasMean = meanMark !== null && meanMark !== undefined && !isNaN(meanMark);
  const hasBottom = bottomAvg !== null && bottomAvg !== undefined && !isNaN(bottomAvg);
  const isFailingAvg = hasMean && meanMark < 50;
  const isStrongAvg = hasMean && meanMark >= 75;
  const isFloorFailing = hasBottom && bottomAvg < 50;

  const hasAggregates =
    B1 !== null && B1 !== undefined && C1 !== null && C1 !== undefined;
  const isLowerBoth = hasAggregates && A1 <= B1 && A1 <= C1;
  const isHigherBoth = hasAggregates && A1 >= B1 && A1 >= C1;
  const isTightGap =
    isLowerBoth || (allowThresholdOverride && A1 <= 5.0 && !isHigherBoth) || !hasAggregates;
  const isWideGap = isHigherBoth && !(allowThresholdOverride && A1 <= 5.0);

  const gapRule = !hasAggregates
    ? 'Tight Gap (single-peer baseline)'
    : isTightGap
      ? isLowerBoth
        ? 'Tight Gap (A1 ≤ B1 & Peer C1)'
        : 'Tight Gap (A1 ≤ 5.0)'
      : isWideGap
        ? 'Wide Gap (A1 ≥ B1 & Peer C1)'
        : 'Moderate Gap (Mixed vs B1 / Peer C1)';

  // ── ROW 1: FAILING (< 50%) ──
  if (isFailingAvg) {
    if (isTightGap) {
      // Whole-class re-teach: #3399FF / #082F49
      return {
        color: 'purple',
        code: 'PURPLE',
        shade: 'purple-reteach',
        bgHex: '#3399FF',
        textHex: '#082F49',
        bgClass: 'bg-[#3399FF] hover:bg-[#1A8CFF] text-[#082F49] font-black',
        borderClass: 'border-[#1A7FE6]',
        badgeClass: 'bg-[#3399FF] text-[#082F49] border border-[#1A7FE6]',
        modalCardClass: 'bg-[#3399FF] border-[#1A7FE6] text-[#082F49]',
        modalMutedTextClass: 'text-[#082F49]/90',
        modalFormulaBgClass: 'bg-white/30 text-[#082F49]',
        subTextClass: 'text-[#082F49]/85',
        showCautionIcon: true,
        cellTag: 'Re-teach Class',
        label: 'Re-teach Core Concepts',
        shadeLabel: 'Re-teach Core Concepts',
        shadeLabelUr: 'بنیادی تصورات دوبارہ پڑھائیں',
        teacherAction: 'Whole-class re-teaching',
        teacherActionUr: 'پوری جماعت کو دوبارہ پڑھائیں',
        actionIcon: 'fa-chalkboard-user',
        laymanTitle: 'Everyone struggled together below 50% — whole-class re-teaching needed',
        ruleFormula: `Avg < 50% + ${gapRule}`,
      };
    }

    if (isWideGap) {
      // Critical: #C00000 / #FFFFFF
      return {
        color: 'red',
        code: 'RED',
        shade: 'red-critical',
        bgHex: '#C00000',
        textHex: '#FFFFFF',
        bgClass: 'bg-[#C00000] hover:bg-[#A60000] text-[#FFFFFF] font-black',
        borderClass: 'border-[#990000]',
        badgeClass: 'bg-[#C00000] text-[#FFFFFF] border border-[#990000]',
        modalCardClass: 'bg-[#C00000] border-[#990000] text-[#FFFFFF]',
        modalMutedTextClass: 'text-white/90',
        modalFormulaBgClass: 'bg-black/25 text-white',
        subTextClass: 'text-white/90',
        showCautionIcon: true,
        cellTag: 'Priority Review',
        label: 'Priority Intervention',
        shadeLabel: 'Priority Intervention',
        shadeLabelUr: 'اولین ترجیحی جائزہ',
        teacherAction: 'Remedial teaching',
        teacherActionUr: 'ریمیڈیل تدریس (فوری)',
        actionIcon: 'fa-life-ring',
        laymanTitle: 'Failing average (<50%) with wide split — urgent intervention required',
        ruleFormula: `Avg < 50% + ${gapRule}`,
      };
    }

    // Failing & uneven: #FF0000 / #FFFFFF
    return {
      color: 'red',
      code: 'RED',
      shade: 'red-failing',
      bgHex: '#FF0000',
      textHex: '#FFFFFF',
      bgClass: 'bg-[#FF0000] hover:bg-[#E00000] text-[#FFFFFF] font-black',
      borderClass: 'border-[#CC0000]',
      badgeClass: 'bg-[#FF0000] text-[#FFFFFF] border border-[#CC0000]',
      modalCardClass: 'bg-[#FF0000] border-[#CC0000] text-[#FFFFFF]',
      modalMutedTextClass: 'text-white/90',
      modalFormulaBgClass: 'bg-black/20 text-white',
      subTextClass: 'text-white/90',
      showCautionIcon: true,
      cellTag: 'Needs Support',
      label: 'Needs Remedial Support',
      shadeLabel: 'Needs Remedial Support',
      shadeLabelUr: 'ریمیڈیل معاونت درکار',
      teacherAction: 'Remedial teaching',
      teacherActionUr: 'ریمیڈیل تدریس',
      actionIcon: 'fa-life-ring',
      laymanTitle: 'Failing class average (<50%) with uneven understanding — significant learning difficulties',
      ruleFormula: `Avg < 50% + ${gapRule}`,
    };
  }

  // ── ROW 2: STRONG (≥ 75%) ──
  if (isStrongAvg) {
    if (isTightGap) {
      // Mastery: #008000 / #FFFFFF
      return {
        color: 'green',
        code: 'GREEN',
        shade: 'green-mastery',
        bgHex: '#008000',
        textHex: '#FFFFFF',
        bgClass: 'bg-[#008000] hover:bg-[#006B00] text-[#FFFFFF] font-black',
        borderClass: 'border-[#006400]',
        badgeClass: 'bg-[#008000] text-[#FFFFFF] border border-[#006400]',
        modalCardClass: 'bg-[#008000] border-[#006400] text-[#FFFFFF]',
        modalMutedTextClass: 'text-white/90',
        modalFormulaBgClass: 'bg-black/20 text-white',
        subTextClass: 'text-white/90',
        showCautionIcon: isFloorFailing,
        cellTag: 'Model Delivery',
        label: 'Model Delivery',
        shadeLabel: 'Model Delivery',
        shadeLabelUr: 'مثالی تدریس (Model Delivery)',
        teacherAction: 'Continue / Enrich',
        teacherActionUr: 'جاری رکھیں / مزید بہتر بنائیں',
        actionIcon: 'fa-circle-check',
        laymanTitle: 'Whole class excelling together at 75%+ average',
        ruleFormula: `Avg ≥ 75% + ${gapRule}`,
      };
    }

    if (isWideGap) {
      // Top-heavy split: #FFC000 / #422006
      return {
        color: 'amber',
        code: 'AMBER',
        shade: 'amber-top-heavy',
        bgHex: '#FFC000',
        textHex: '#422006',
        bgClass: 'bg-[#FFC000] hover:bg-[#E6AC00] text-[#422006] font-black',
        borderClass: 'border-[#D9A300]',
        badgeClass: 'bg-[#FFC000] text-[#422006] border border-[#D9A300]',
        modalCardClass: 'bg-[#FFC000] border-[#D9A300] text-[#422006]',
        modalMutedTextClass: 'text-[#422006]/90',
        modalFormulaBgClass: 'bg-black/10 text-[#422006]',
        subTextClass: 'text-[#422006]/85',
        showCautionIcon: isFloorFailing,
        cellTag: 'Lift Tail',
        label: 'Strong Top, Lift Tail',
        shadeLabel: 'Strong Top, Lift Tail',
        shadeLabelUr: 'کمزور طلبہ کو ساتھ لائیں',
        teacherAction: 'Monitor / Targeted support',
        teacherActionUr: 'نگرانی / مخصوص معاونت',
        actionIcon: 'fa-eye',
        laymanTitle: 'Strong average (≥75%), but wide split leaves lower-scoring students behind',
        ruleFormula: `Avg ≥ 75% + ${gapRule}`,
      };
    }

    // Strong, some spread: #00B050 / #052E16
    return {
      color: 'green',
      code: 'GREEN',
      shade: 'green-strong-spread',
      bgHex: '#00B050',
      textHex: '#052E16',
      bgClass: 'bg-[#00B050] hover:bg-[#009945] text-[#052E16] font-black',
      borderClass: 'border-[#008F40]',
      badgeClass: 'bg-[#00B050] text-[#052E16] border border-[#008F40]',
      modalCardClass: 'bg-[#00B050] border-[#008F40] text-[#052E16]',
      modalMutedTextClass: 'text-[#052E16]/90',
      modalFormulaBgClass: 'bg-black/10 text-[#052E16]',
      subTextClass: 'text-[#052E16]/85',
      showCautionIcon: isFloorFailing,
      cellTag: 'Strong Impact',
      label: 'Strong Impact',
      shadeLabel: 'Strong Impact',
      shadeLabelUr: 'مؤثر تدریس (Strong Impact)',
      teacherAction: 'Continue / Enrich',
      teacherActionUr: 'جاری رکھیں / مزید بہتر بنائیں',
      actionIcon: 'fa-circle-check',
      laymanTitle: 'Strong average (≥75%) with mild, manageable spread',
      ruleFormula: `Avg ≥ 75% + ${gapRule}`,
    };
  }

  // ── ROW 3: PASSING (50% – 74.9%) ──
  if (isTightGap) {
    // Steady pass: #92D050 / #1A2E05
    return {
      color: 'green',
      code: 'GREEN',
      shade: 'green-steady',
      bgHex: '#92D050',
      textHex: '#1A2E05',
      bgClass: 'bg-[#92D050] hover:bg-[#82C040] text-[#1A2E05] font-black',
      borderClass: 'border-[#7AB838]',
      badgeClass: 'bg-[#92D050] text-[#1A2E05] border border-[#7AB838]',
      modalCardClass: 'bg-[#92D050] border-[#7AB838] text-[#1A2E05]',
      modalMutedTextClass: 'text-[#1A2E05]/90',
      modalFormulaBgClass: 'bg-black/10 text-[#1A2E05]',
      subTextClass: 'text-[#1A2E05]/85',
      showCautionIcon: isFloorFailing,
      cellTag: 'On Track',
      label: 'On Track',
      shadeLabel: 'On Track',
      shadeLabelUr: 'درست سمت (On Track)',
      teacherAction: 'Continue / Enrich',
      teacherActionUr: 'جاری رکھیں / مزید بہتر بنائیں',
      actionIcon: 'fa-circle-check',
      laymanTitle: 'Students are passing together at a steady average (50–74.9%)',
      ruleFormula: `Avg 50–74.9% + ${gapRule}`,
    };
  }

  if (isWideGap) {
    // High-risk gap: #FF9999 / #7F1D1D
    return {
      color: 'red',
      code: 'RED',
      shade: 'red-high-risk',
      bgHex: '#FF9999',
      textHex: '#7F1D1D',
      bgClass: 'bg-[#FF9999] hover:bg-[#FF8080] text-[#7F1D1D] font-black',
      borderClass: 'border-[#F27979]',
      badgeClass: 'bg-[#FF9999] text-[#7F1D1D] border border-[#F27979]',
      modalCardClass: 'bg-[#FF9999] border-[#F27979] text-[#7F1D1D]',
      modalMutedTextClass: 'text-[#7F1D1D]/90',
      modalFormulaBgClass: 'bg-black/10 text-[#7F1D1D]',
      subTextClass: 'text-[#7F1D1D]/85',
      showCautionIcon: isFloorFailing,
      cellTag: 'Close Gap',
      label: 'Close the Gap',
      shadeLabel: 'Close the Gap',
      shadeLabelUr: 'فرق کم کریں (Close Gap)',
      teacherAction: 'Remedial teaching',
      teacherActionUr: 'ریمیڈیل تدریس',
      actionIcon: 'fa-life-ring',
      laymanTitle: 'Passing average, but wide marks gap — students need remedial attention',
      ruleFormula: `Avg 50–74.9% + ${gapRule}`,
    };
  }

  // Moderate Gap + Passing -> Uneven: #FFC000 / #422006 (same as Top-heavy split)
  return {
    color: 'amber',
    code: 'AMBER',
    shade: 'amber-uneven',
    bgHex: '#FFC000',
    textHex: '#422006',
    bgClass: 'bg-[#FFC000] hover:bg-[#E6AC00] text-[#422006] font-black',
    borderClass: 'border-[#D9A300]',
    badgeClass: 'bg-[#FFC000] text-[#422006] border border-[#D9A300]',
    modalCardClass: 'bg-[#FFC000] border-[#D9A300] text-[#422006]',
    modalMutedTextClass: 'text-[#422006]/90',
    modalFormulaBgClass: 'bg-black/10 text-[#422006]',
    subTextClass: 'text-[#422006]/85',
    showCautionIcon: isFloorFailing,
    cellTag: 'Check Pacing',
    label: 'Uneven Grasp — Check Pacing',
    shadeLabel: 'Uneven Grasp — Check Pacing',
    shadeLabelUr: 'رفتار و تفہیم کا جائزہ لیں',
    teacherAction: 'Monitor / Targeted support',
    teacherActionUr: 'نگرانی / مخصوص معاونت',
    actionIcon: 'fa-eye',
    laymanTitle: 'Passing average (50–74.9%) with uneven grasp — monitor and provide targeted support',
    ruleFormula: `Avg 50–74.9% + ${gapRule}`,
  };
};

/**
 * Detect whole-row (class-wide), whole-column (subject-wide), Purple whole-class re-teach,
 * and Critical Red patterns across the visible matrix.
 */
export const analyzeMatrixPatterns = ({
  targetClasses,
  targetSubjects,
  matrixData,
  allowThresholdOverride,
  peerResolution = null,
}) => {
  const classAlerts = {};
  const subjectAlerts = {};
  const subjectAlertsByPeerGroup = {}; // `${groupKey}_${subId}` -> alert
  const reteachCells = [];
  const severeRedCells = [];
  const flaggedRows = [];
  const flaggedCols = [];

  const grandMean = matrixData.grandAverageStdDev || 0;
  const getC1 = (clsId, subId) => {
    if (typeof matrixData.getSubjectC1 === 'function') {
      return matrixData.getSubjectC1(clsId, subId);
    }
    return matrixData.subjectStdDevs?.[String(subId)] ?? null;
  };

  // Per-class row analysis
  targetClasses.forEach((cls) => {
    const clsId = String(cls.id);
    const B1 = matrixData.classStdDevs[clsId];
    let evaluatedCount = 0;
    let redCount = 0;
    let purpleCount = 0;
    let greenCount = 0;
    let amberCount = 0;

    targetSubjects.forEach((sub) => {
      const cell = matrixData.cells[`${cls.id}_${sub.id}`];
      if (!cell || cell.A1 === null || cell.A1 === undefined) return;
      const C1 = getC1(cls.id, sub.id);
      const status = evaluateStdDevStatus(
        cell.A1,
        B1,
        C1,
        allowThresholdOverride,
        cell.meanMark,
        cell.bottomAvg
      );

      evaluatedCount++;
      if (status.code === 'RED') redCount++;
      else if (status.code === 'PURPLE') purpleCount++;
      else if (status.code === 'GREEN') greenCount++;
      else if (status.code === 'AMBER') amberCount++;

      if (status.code === 'PURPLE') {
        reteachCells.push({ cls, sub, cell, B1, C1, status });
      }
      if (status.shade === 'red-critical') {
        severeRedCells.push({ cls, sub, cell, B1, C1, status });
      }
    });

    const riskCount = redCount + purpleCount;
    const riskRatio = evaluatedCount > 0 ? riskCount / evaluatedCount : 0;
    const wideRatio = evaluatedCount > 0 ? (riskCount + amberCount) / evaluatedCount : 0;

    let severity = null;
    let badgeLabel = null;
    let badgeLabelUr = null;
    let summary = null;
    let summaryUr = null;

    if (evaluatedCount >= 2 && riskRatio >= 0.6) {
      severity = 'critical';
      badgeLabel = riskCount === evaluatedCount ? 'All High-Risk Row' : 'High-Risk Row';
      badgeLabelUr = riskCount === evaluatedCount ? 'پوری قطار توجہ طلب' : 'زیادہ توجہ والی قطار';
      summary = `${riskCount} of ${evaluatedCount} subjects in ${cls.name} are Red or Blue (Re-teach) (Class Avg Gap B1: ${B1}). Arrange a class-level review of foundational grasp, attendance, and support.`;
      summaryUr = `جماعت ${cls.name} کے ${evaluatedCount} میں سے ${riskCount} مضامین سرخ یا نیلے (دوبارہ تدریس) ہیں (جماعت کا اوسط فرق B1: ${B1})۔ جماعت کی سطح پر بنیادی تفہیم، حاضری اور رہنمائی کا جائزہ لیں۔`;
    } else if (
      evaluatedCount >= 2 &&
      B1 !== null &&
      B1 >= Math.max(15, grandMean + 3) &&
      wideRatio >= 0.6
    ) {
      severity = 'watch';
      badgeLabel = 'Wide-Spread Row';
      badgeLabelUr = 'وسیع فرق والی قطار';
      summary = `${cls.name} has an elevated overall Marks Gap (B1: ${B1} vs average ${grandMean}), with ${riskCount + amberCount} of ${evaluatedCount} subjects needing attention.`;
      summaryUr = `جماعت ${cls.name} میں مجموعی نمبروں کا فرق زیادہ ہے (B1: ${B1} بمقابلہ اوسط ${grandMean})، اور ${evaluatedCount} میں سے ${riskCount + amberCount} مضامین توجہ طلب ہیں۔`;
    }

    const alert = {
      evaluatedCount,
      redCount,
      purpleCount,
      riskCount,
      greenCount,
      amberCount,
      blueCount: 0,
      redRatio: riskRatio,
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

  // Helper to evaluate a subject strictly over a specific cohort of classes (e.g. one Peer Group)
  const evaluateSubjectCohort = (sub, cohortClasses, cohortLabel = null, cohortC1 = null) => {
    let evaluatedCount = 0;
    let redCount = 0;
    let purpleCount = 0;
    let greenCount = 0;
    let amberCount = 0;

    cohortClasses.forEach((cls) => {
      const cell = matrixData.cells[`${cls.id}_${sub.id}`];
      if (!cell || cell.A1 === null || cell.A1 === undefined) return;
      const B1 = matrixData.classStdDevs[String(cls.id)];
      const C1 = getC1(cls.id, sub.id);
      const status = evaluateStdDevStatus(
        cell.A1,
        B1,
        C1,
        allowThresholdOverride,
        cell.meanMark,
        cell.bottomAvg
      );

      evaluatedCount++;
      if (status.code === 'RED') redCount++;
      else if (status.code === 'PURPLE') purpleCount++;
      else if (status.code === 'GREEN') greenCount++;
      else if (status.code === 'AMBER') amberCount++;
    });

    const riskCount = redCount + purpleCount;
    const riskRatio = evaluatedCount > 0 ? riskCount / evaluatedCount : 0;
    const wideRatio = evaluatedCount > 0 ? (riskCount + amberCount) / evaluatedCount : 0;
    const scopePhrase = cohortLabel ? ` in ${cohortLabel}` : '';
    const scopePhraseUr = cohortLabel ? ` (${cohortLabel} میں)` : '';

    let severity = null;
    let badgeLabel = null;
    let badgeLabelUr = null;
    let summary = null;
    let summaryUr = null;

    if (evaluatedCount >= 2 && riskRatio >= 0.6) {
      severity = 'critical';
      badgeLabel = riskCount === evaluatedCount ? 'All High-Risk Col' : 'High-Risk Subject';
      badgeLabelUr = riskCount === evaluatedCount ? 'پورا کالم توجہ طلب' : 'زیادہ توجہ والا مضمون';
      summary = `${sub.name} is Red or Blue (Re-teach) in ${riskCount} of ${evaluatedCount} peer classes${scopePhrase} (Peer Subject Gap C1: ${cohortC1 ?? '—'}). Review paper difficulty, syllabus pacing, and marking scheme.`;
      summaryUr = `مضمون ${sub.name}${scopePhraseUr}، ${evaluatedCount} میں سے ${riskCount} ہم عمر جماعتوں میں سرخ یا نیلا (دوبارہ تدریس) ہے (مضمون کا فرق C1: ${cohortC1 ?? '—'})۔ پرچے کی دشواری، نصاب کی رفتار اور مارکنگ کا جائزہ لیں۔`;
    } else if (
      evaluatedCount >= 2 &&
      cohortC1 !== null &&
      cohortC1 >= Math.max(15, grandMean + 3) &&
      wideRatio >= 0.6
    ) {
      severity = 'watch';
      badgeLabel = 'Subject-Wide Spread';
      badgeLabelUr = 'مضمون بھر میں فرق';
      summary = `${sub.name} shows a wide Marks Gap (C1: ${cohortC1} vs average ${grandMean}) across ${evaluatedCount} peer classes${scopePhrase}. Review question balance and pacing.`;
      summaryUr = `مضمون ${sub.name}${scopePhraseUr} میں ${evaluatedCount} ہم عمر جماعتوں میں مجموعی فرق زیادہ ہے (C1: ${cohortC1} بمقابلہ اوسط ${grandMean})۔ سوال نامے کے توازن اور رفتار کا جائزہ لیں۔`;
    }

    return {
      evaluatedCount,
      redCount,
      purpleCount,
      riskCount,
      greenCount,
      amberCount,
      blueCount: 0,
      redRatio: riskRatio,
      severity,
      badgeLabel,
      badgeLabelUr,
      summary,
      summaryUr,
      peerGroupName: cohortLabel,
    };
  };

  // Group visible classes by Peer Group so subject alerts NEVER mix unrelated peer groups
  const hasPeerGroups = Boolean(peerResolution?.hasConfiguredGroups);
  const peerBuckets = {};
  if (hasPeerGroups) {
    targetClasses.forEach((cls) => {
      const grp = peerResolution.classToGroupMap[String(cls.id)];
      const grpKey = grp ? String(grp.id) : 'ungrouped';
      if (!peerBuckets[grpKey]) {
        peerBuckets[grpKey] = {
          key: grpKey,
          name: grp ? grp.name : 'Ungrouped',
          classes: [],
        };
      }
      peerBuckets[grpKey].classes.push(cls);
    });
  }

  // Per-subject column analysis (scoped strictly per Peer Group when configured)
  targetSubjects.forEach((sub) => {
    const subId = String(sub.id);
    const C1Display = matrixData.subjectStdDevs?.[subId] ?? null;

    if (hasPeerGroups) {
      let worstAlert = null;
      Object.values(peerBuckets).forEach((bucket) => {
        const peerC1 =
          matrixData.peerSubjectStdDevs?.[`${bucket.key}_${subId}`] ?? C1Display;
        const alert = evaluateSubjectCohort(sub, bucket.classes, bucket.name, peerC1);
        subjectAlertsByPeerGroup[`${bucket.key}_${subId}`] = alert;

        if (alert.severity) {
          if (
            !worstAlert ||
            (alert.severity === 'critical' && worstAlert.severity !== 'critical')
          ) {
            worstAlert = alert;
          }
        }
      });

      const fallbackAlert = worstAlert || {
        evaluatedCount: 0,
        redCount: 0,
        purpleCount: 0,
        riskCount: 0,
        greenCount: 0,
        amberCount: 0,
        blueCount: 0,
        redRatio: 0,
        severity: null,
        badgeLabel: null,
        badgeLabelUr: null,
        summary: null,
        summaryUr: null,
      };
      subjectAlerts[subId] = fallbackAlert;
      if (worstAlert?.severity) {
        flaggedCols.push({ sub, C1: C1Display, alert: worstAlert });
      }
    } else {
      const alert = evaluateSubjectCohort(sub, targetClasses, null, C1Display);
      subjectAlerts[subId] = alert;
      if (alert.severity) {
        flaggedCols.push({ sub, C1: C1Display, alert });
      }
    }
  });

  const getSubjectAlert = (clsId, subId) => {
    if (hasPeerGroups) {
      const grp = peerResolution.classToGroupMap[String(clsId)];
      const grpKey = grp ? String(grp.id) : 'ungrouped';
      return subjectAlertsByPeerGroup[`${grpKey}_${subId}`] || null;
    }
    return subjectAlerts[String(subId)] || null;
  };

  return {
    classAlerts,
    subjectAlerts,
    subjectAlertsByPeerGroup,
    getSubjectAlert,
    reteachCells,
    lowAvgGreenCells: reteachCells,
    severeRedCells,
    flaggedRows,
    flaggedCols,
  };
};

/**
 * Dynamically generates a plain-English or plain-Urdu explanation and role-based action plan
 * at runtime when a user clicks any cell in the Deviation Heatmap.
 */
export const buildCellActionPlan = (
  {
    className,
    subjectName,
    peerGroupName = null,
    A1,
    B1,
    C1,
    meanMark,
    bottomAvg = null,
    bottomCount = 0,
    minMark,
    maxMark,
    studentCount,
    below50Count = 0,
    above75Count = 0,
    status,
    rowAlert = null,
    colAlert = null,
  },
  lang = 'en'
) => {
  const isUr = lang === 'ur';
  const hasRange =
    minMark !== null && minMark !== undefined && maxMark !== null && maxMark !== undefined;
  const hasBottom = bottomAvg !== null && bottomAvg !== undefined && !isNaN(bottomAvg);
  const isFloorFailing = hasBottom && bottomAvg < 50;

  if (isUr) {
    const peerSnippet = peerGroupName ? ` (Peer Group: ${peerGroupName})` : '';
    const rangeSnippet = hasRange
      ? `طلبہ کے نمبر ${minMark}% سے ${maxMark}% کے درمیان ہیں (جماعت کا اوسط: ${meanMark}%${
          hasBottom ? `، B.Avg: ${bottomAvg}%` : ''
        })۔`
      : `جماعت کا اوسط ${meanMark}% ہے${hasBottom ? ` اور B.Avg ${bottomAvg}% ہے` : ''}۔`;

    const strugglingSnippet =
      below50Count > 0
        ? `${studentCount} حاضر طلبہ میں سے ${below50Count} طلبہ 50% کامیابی کے معیار سے کم رہے۔`
        : `تمام ${studentCount} حاضر طلبہ نے 50% یا اس سے زیادہ نمبر حاصل کیے۔`;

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

    if (status.code === 'PURPLE') {
      headline = 'پوری جماعت کو دوبارہ پڑھائیں (Whole-class re-teach)';
      whatItReveals = `${className}${peerSnippet} میں ${subjectName} کے نمبروں کا فرق کم (${A1}) ہے لیکن جماعت کا اوسط صرف ${meanMark}% ہے (کامیابی کا معیار 50%)۔ تقریباً پوری جماعت کو ایک ساتھ دشواری پیش آئی، اس لیے ایک نیا تدریسی انداز درکار ہے۔ ${rangeSnippet} ${strugglingSnippet}`;
      actions.push(
        {
          owner: 'مضمون کے استاد',
          title: `پوری جماعت کو ${subjectName} کے بنیادی تصورات نئے انداز سے دوبارہ پڑھائیں`,
          detail:
            'اگلے باب پر نہ جائیں۔ سب سے زیادہ غلط ہونے والے 2–3 بنیادی سوالات چن کر پوری جماعت کو مرحلہ وار دوبارہ سمجھائیں۔',
        },
        {
          owner: 'مضمون کے استاد',
          title: '1 سے 2 ہفتوں میں مختصر جائزہ ٹیسٹ لیں',
          detail:
            'دوبارہ تدریس کے بعد مختصر ٹیسٹ لے کر تصدیق کریں کہ اوسط اور B.Avg دونوں 50% سے اوپر آ گئے ہیں۔',
        },
        {
          owner: 'امتحانی کوآرڈینیٹر / صدرِ شعبہ',
          title: 'نصاب کی تکمیل اور پرچے کے معیار کا جائزہ لیں',
          detail: `تصدیق کریں کہ امتحان سے قبل ${className} میں ${subjectName} کا مکمل نصاب پڑھایا گیا تھا اور سوال نامہ جماعت کے معیار کے مطابق تھا۔`,
        }
      );
    } else if (status.shade === 'green-mastery') {
      headline = 'عمدہ اور یکساں کارکردگی — Mastery (جاری رکھیں / مزید بہتر بنائیں)';
      whatItReveals = `${className}${peerSnippet} کے طلبہ ${subjectName} میں ساتھ ساتھ عمدہ کارکردگی دکھا رہے ہیں (اوسط ${meanMark}%، فرق ${A1} بمقابلہ جماعت ${B1 ?? '—'} اور Peer Group ${C1 ?? '—'})۔ ${rangeSnippet} ${studentCount} میں سے ${above75Count} طلبہ نے 75% یا زائد نمبر حاصل کیے۔`;
      actions.push(
        {
          owner: 'پرنسپل / تعلیمی سربراہ',
          title: 'کامیاب طریقۂ تدریس کی حوصلہ افزائی اور اشتراک کریں',
          detail: `${className} کے ${subjectName} کے استاد کی دہرائی اور تدریسی حکمتِ عملی اسی Peer Group کے نارنجی یا سرخ سیکشنز کے ساتھ بانٹیں۔`,
        },
        {
          owner: 'مضمون کے استاد',
          title: 'نمایاں طلبہ کے لیے اضافی فکری مشقیں دیں',
          detail: 'اعلیٰ کارکردگی برقرار رکھیں اور نچلے طلبہ کی معمولی رہنمائی جاری رکھیں۔',
        }
      );
    } else if (status.shade === 'green-strong-spread') {
      headline = 'مضبوط اوسط، ہلکا فرق (Strong, some spread)';
      whatItReveals = `${className}${peerSnippet} میں ${subjectName} کا اوسط عمدہ (${meanMark}%) ہے، البتہ نمبروں میں معمولی فرق (${A1}) موجود ہے۔ ${rangeSnippet} ${strugglingSnippet}`;
      actions.push({
        owner: 'مضمون کے استاد',
        title: 'نچلے 35% طلبہ (B.Avg) کو بھی Mastery درجے تک لائیں',
        detail: 'معمولی کمزور عنوانات کی مختصر دہرائی کروا کر پوری جماعت کو مزید یکساں بنائیں۔',
      });
    } else if (status.code === 'GREEN') {
      headline = 'متوازن کامیابی — Steady pass (جاری رکھیں / مزید بہتر بنائیں)';
      whatItReveals = `${className}${peerSnippet} میں ${subjectName} کا فرق کم (${A1}) اور اوسط کامیاب (${meanMark}%) ہے۔ ${
        isFloorFailing ? `البتہ B.Avg (${bottomAvg}%) ابھی 50% سے کم ہے، جس پر نظر رکھیں۔ ` : ''
      }${rangeSnippet} ${strugglingSnippet}`;
      actions.push({
        owner: 'مضمون کے استاد',
        title: isFloorFailing
          ? `نچلے ${bottomCount} طلبہ (B.Avg ${bottomAvg}%) کو 50% سے اوپر لائیں`
          : 'پوری جماعت کو 75%+ معیار تک لے جائیں',
        detail:
          'جواب لکھنے کی مشق اور عام غلطیوں کی اصلاح کے ذریعے پوری جماعت کا معیار بلند کریں۔',
      });
    } else if (status.code === 'AMBER') {
      headline =
        status.shade === 'amber-top-heavy'
          ? 'اوپر کا رجحان — Top-heavy split (نگرانی / مخصوص معاونت)'
          : 'ناہموار تفہیم — Uneven understanding (نگرانی / مخصوص معاونت)';
      whatItReveals = `${className}${peerSnippet} میں ${subjectName} کا اوسط کامیاب (${meanMark}%) ہے لیکن فرق (${A1} بمقابلہ جماعت ${B1 ?? '—'} اور Peer Group ${C1 ?? '—'}) توجہ کا متقاضی ہے۔ ${rangeSnippet} ${strugglingSnippet}`;
      actions.push(
        {
          owner: 'مضمون کے استاد',
          title:
            below50Count > 0
              ? `50% سے کم نمبر والے ${below50Count} طلبہ کو مخصوص معاونت دیں`
              : 'نچلے 35% طلبہ (B.Avg) کی مخصوص دہرائی کروائیں',
          detail:
            'جوابی کاپیوں کا جائزہ لے کر معلوم کریں کہ کن عنوانات میں طلبہ پیچھے رہے، اور سبز نتائج والی ہم عمر جماعتوں سے تدریس کا موازنہ کریں۔',
        }
      );
    } else {
      // RED
      headline =
        status.shade === 'red-critical'
          ? 'شدید صورتحال — Critical (فوری ریمیڈیل تدریس)'
          : status.shade === 'red-failing'
            ? 'کم اوسط اور ناہموار — Failing & uneven (ریمیڈیل تدریس)'
            : 'بڑا فرق — High-risk gap (ریمیڈیل تدریس)';
      whatItReveals = `${className}${peerSnippet} میں ${subjectName} کے نتائج فوری مداخلت کے متقاضی ہیں (اوسط ${meanMark}%، فرق ${A1} بمقابلہ جماعت ${B1 ?? '—'} اور Peer Group ${C1 ?? '—'})۔ ${rangeSnippet} ${strugglingSnippet}`;
      actions.push(
        {
          owner: 'مضمون کے استاد',
          title:
            below50Count > 0
              ? `50% سے کم نمبر والے ${below50Count} طلبہ کے لیے فوری ریمیڈیل گروپ بنائیں`
              : 'نچلے 35% طلبہ (B.Avg) کے لیے ریمیڈیل تدریس شروع کریں',
          detail:
            'Mark Distribution ٹیب میں طلبہ کی تفصیل دیکھیں اور کمزور طلبہ کے لیے آسان مشقی پرچے و اضافی دہرائی کا انتظام کریں۔',
        },
        {
          owner: 'کلاس ٹیچر',
          title: 'حاضری، ہوم ورک اور سیکھنے کی رکاوٹوں کی جانچ کریں',
          detail: `جائزہ لیں کہ ${className} میں کم نمبر لانے والے طلبہ کی غیر حاضری زیادہ تو نہیں رہی یا والدین سے رابطے کی ضرورت ہے۔`,
        },
        {
          owner: 'امتحانی کوآرڈینیٹر',
          title: 'اگلے امتحان میں Exam Comparison میں نگرانی کریں',
          detail: 'اگلے امتحان کے بعد Exam Comparison ٹیب میں اوسط، B.Avg اور فرق میں بہتری کی تصدیق کریں۔',
        }
      );
    }

    if (rowAlert?.severity) {
      actions.push({
        owner: 'کلاس ٹیچر اور پرنسپل',
        title: `پوری جماعت ${className} کا مجموعی جائزہ لیں (${rowAlert.badgeLabelUr})`,
        detail: `چونکہ ${className} کے ${rowAlert.evaluatedCount} میں سے ${rowAlert.riskCount} مضامین سرخ یا جامنی ہیں، اس لیے جماعت کی سطح پر حاضری اور رہنمائی کا جائزہ لیں۔`,
      });
    }

    if (colAlert?.severity) {
      actions.push({
        owner: 'شعبہ / امتحانی کوآرڈینیٹر',
        title: `تمام جماعتوں میں ${subjectName} کا مجموعی جائزہ لیں (${colAlert.badgeLabelUr})`,
        detail: `چونکہ ${subjectName} کئی جماعتوں میں زیادہ توجہ طلب ہے، اس لیے پرچے کی دشواری اور مارکنگ کا شعبہ جاتی جائزہ لیں۔`,
      });
    }

    return { headline, whatItReveals, patternNotes, actions };
  }

  // ── ENGLISH VERSION ──
  const peerSnippet = peerGroupName ? ` (${peerGroupName})` : '';
  const rangeSnippet = hasRange
    ? `Student scores range from ${minMark}% to ${maxMark}% (Avg: ${meanMark}%${
        hasBottom ? `, B.Avg: ${bottomAvg}%` : ''
      }).`
    : `Class Avg is ${meanMark}%${hasBottom ? ` and B.Avg is ${bottomAvg}%` : ''}.`;

  const strugglingSnippet =
    below50Count > 0
      ? `${below50Count} of ${studentCount} present ${studentCount === 1 ? 'student' : 'students'} scored below the 50% pass mark.`
      : `All ${studentCount} present ${studentCount === 1 ? 'student' : 'students'} passed (≥50%).`;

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

  if (status.code === 'PURPLE') {
    headline = 'Re-teach Core Concepts — Fresh Teaching Approach Needed';
    whatItReveals = `${className}${peerSnippet} has a tight Marks Gap (${A1}) in ${subjectName}, but the class average is only ${meanMark}% (below the 50% pass mark). Almost the entire class struggled together, signaling a need for whole-class re-teaching rather than individual remediation. ${rangeSnippet} ${strugglingSnippet}`;
    actions.push(
      {
        owner: 'Subject Teacher',
        title: `Re-teach core ${subjectName} concepts to the whole class`,
        detail:
          'Pause moving forward. Identify the 2–3 most missed concepts from this exam and re-teach them using a fresh, step-by-step approach.',
      },
      {
        owner: 'Subject Teacher',
        title: 'Run a short diagnostic re-test in 1–2 weeks',
        detail: 'Confirm both Class Avg and B.Avg rise above the 50% pass mark before advancing.',
      },
      {
        owner: 'Exam Coordinator / HOD',
        title: 'Check syllabus coverage & paper level',
        detail: `Verify whether all tested ${subjectName} portions were completed for ${className} and matched the Peer Group's level.`,
      }
    );
  } else if (status.shade === 'green-mastery') {
    headline = 'Model Delivery — Continue / Enrich';
    whatItReveals = `${className}${peerSnippet} is excelling together in ${subjectName} with a tight Marks Gap (${A1} vs class ${B1 ?? '—'} and Peer Group ${C1 ?? '—'}) and a strong average (${meanMark}%). ${rangeSnippet} ${above75Count} of ${studentCount} students scored ≥75%.`;
    actions.push(
      {
        owner: 'Principal / Academic Head',
        title: 'Recognize and share teaching best practices',
        detail: `Share ${className}'s ${subjectName} revision sheets and pacing with Amber or Red classes in the same Peer Group.`,
      },
      {
        owner: 'Subject Teacher',
        title: 'Offer enrichment challenges for high achievers',
        detail: 'Keep momentum strong with higher-order application problems while keeping the lower tail supported.',
      }
    );
  } else if (status.shade === 'green-strong-spread') {
    headline = 'Strong Impact — Continue / Enrich';
    whatItReveals = `${className}${peerSnippet} achieved a strong average (${meanMark}%) in ${subjectName} with a moderate Marks Gap (${A1}). ${rangeSnippet} ${strugglingSnippet}`;
    actions.push({
      owner: 'Subject Teacher',
      title: 'Tighten the lower 35% (B.Avg) toward Mastery',
      detail: 'A quick revision of the 1–2 trickier question types will pull the lower tail closer to the top group.',
    });
  } else if (status.code === 'GREEN') {
    headline = 'On Track — Continue / Enrich';
    whatItReveals = `${className}${peerSnippet} has a tight Marks Gap (${A1} vs class ${B1 ?? '—'} and Peer Group ${C1 ?? '—'}) with a steady passing average (${meanMark}%). ${
      isFloorFailing ? `Keep an eye on B.Avg (${bottomAvg}%), which is still below 50%. ` : ''
    }${rangeSnippet} ${strugglingSnippet}`;
    actions.push({
      owner: 'Subject Teacher',
      title: isFloorFailing
        ? `Lift the bottom ${bottomCount} students (B.Avg ${bottomAvg}%) above 50%`
        : 'Push the class from Steady Pass toward 75%+ Mastery',
      detail: 'Focus on structured exam practice and common mid-level mistakes to raise the class average above 75%.',
    });
  } else if (status.code === 'AMBER') {
    headline =
      status.shade === 'amber-top-heavy'
        ? 'Strong Top, Lift Tail — Monitor / Targeted Support'
        : 'Uneven Grasp — Check Pacing';
    whatItReveals = `${className}${peerSnippet} has a passing average (${meanMark}%) in ${subjectName}, but the Marks Gap (${A1} vs class ${B1 ?? '—'} and Peer Group ${C1 ?? '—'}) indicates uneven grasp across learners. ${rangeSnippet} ${strugglingSnippet}`;
    actions.push(
      {
        owner: 'Subject Teacher',
        title:
          below50Count > 0
            ? `Give targeted support to the ${below50Count} student(s) below 50%`
            : 'Provide targeted revision for the bottom 35% (B.Avg)',
        detail:
          'Review answer scripts to pinpoint which specific chapters caused the spread, and compare pacing with Green peer classes.',
      }
    );
  } else {
    // RED
    headline =
      status.shade === 'red-critical'
        ? 'Priority Intervention — Urgent Remedial Teaching'
        : status.shade === 'red-failing'
          ? 'Needs Remedial Support — Simplify & Coach Key Topics'
          : 'Close the Gap — Small-Group Remedial Coaching';
    whatItReveals = `${className}${peerSnippet} requires intervention in ${subjectName} (Avg ${meanMark}%, Gap ${A1} vs class ${B1 ?? '—'} and Peer Group ${C1 ?? '—'}). ${rangeSnippet} ${strugglingSnippet}`;
    actions.push(
      {
        owner: 'Subject Teacher',
        title:
          below50Count > 0
            ? `Form a focused remedial group for the ${below50Count} student(s) below 50%`
            : 'Run remedial coaching for the bottom 35% (B.Avg)',
        detail:
          'Open the Mark Distribution tab to see exact student clusters. Use simplified worksheets and targeted revision without slowing top performers.',
      },
      {
        owner: 'Class Teacher',
        title: 'Check attendance, homework, and learning barriers',
        detail: `Review whether low scorers in ${className} had frequent absences, missed foundational lessons, or need parent outreach.`,
      },
      {
        owner: 'Exam Coordinator',
        title: 'Track recovery in Exam Comparison',
        detail:
          'After the next exam, check the Exam Comparison tab to verify Avg %, B.Avg, and Gap move in the right direction.',
      }
    );
  }

  if (rowAlert?.severity) {
    actions.push({
      owner: 'Class Teacher & Principal',
      title: `Review ${className} as a whole section (${rowAlert.badgeLabel})`,
      detail: `Because ${rowAlert.riskCount} of ${rowAlert.evaluatedCount} subjects in ${className} are Red or Purple, hold a class-level review covering attendance, study mentoring, and section balance.`,
    });
  }

  if (colAlert?.severity) {
    actions.push({
      owner: 'Department / Exam Coordinator',
      title: `Review ${subjectName} across the Peer Group (${colAlert.badgeLabel})`,
      detail: `Because ${subjectName} is flagged across multiple classes, hold a department review on paper fairness, marking rubric, and shared weak topics.`,
    });
  }

  return { headline, whatItReveals, patternNotes, actions };
};
