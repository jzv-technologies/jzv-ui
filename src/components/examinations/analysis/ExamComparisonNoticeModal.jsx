// src/components/examinations/analysis/ExamComparisonNoticeModal.jsx
import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const DIRECTION_STYLE = {
  improved: { label: 'Improved', bg: '#DCFCE7', fg: '#166534' },
  dip: { label: 'Slight Dip', bg: '#FEF3C7', fg: '#92400E' },
  'notable-dip': { label: 'Notable Dip', bg: '#FDE68A', fg: '#78350F' },
  'mixed-progress': { label: 'Mixed Progress', bg: '#CCFBF1', fg: '#115E59' },
  'peer-shift': { label: 'Peer Shift', bg: '#FEF3C7', fg: '#92400E' },
  'peer-gain': { label: 'Peer Gain', bg: '#E0F2FE', fg: '#075985' },
  easing: { label: 'Easing (Still Red)', bg: '#FEF3C7', fg: '#92400E' },
  'still-red': { label: 'Still Red', bg: '#FFE4E6', fg: '#9F1239' },
  slipped: { label: 'Slipped', bg: '#FFEDD5', fg: '#9A3412' },
  worsened: { label: 'Worsened', bg: '#FFE4E6', fg: '#9F1239' },
  same: { label: 'Steady', bg: '#F1F5F9', fg: '#475569' },
  incomplete: { label: 'Incomplete', bg: '#F1F5F9', fg: '#64748B' },
};

const getIndicatorBadge = (status) => {
  if (!status || status.code === 'NONE') {
    return { label: 'No Data', bg: '#F1F5F9', fg: '#64748B' };
  }
  return {
    label: status.cellTag || status.label || '—',
    bg: status.bgHex || '#E2E8F0',
    fg: status.textHex || '#0F172A',
  };
};

const ExamComparisonNoticeModal = ({
  isOpen,
  onClose,
  previousSchedule = null,
  currentSchedule = null,
  rows = [],
}) => {
  const classNames = useMemo(() => {
    const set = new Set(rows.map((r) => r.className));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [rows]);

  const [selectedClass, setSelectedClass] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (classNames.length > 0) {
      setSelectedClass((prev) => (prev && classNames.includes(prev) ? prev : classNames[0]));
    }
  }, [isOpen, classNames]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const activeRows = useMemo(
    () => rows.filter((r) => r.className === selectedClass),
    [rows, selectedClass]
  );

  if (!isOpen) return null;

  const buildClassPageHtml = (clsName) => {
    const clsRows = rows.filter((r) => r.className === clsName);
    if (clsRows.length === 0) return '';

    const improved = clsRows.filter((r) => r.direction === 'improved').length;
    const worsened = clsRows.filter(
      (r) => r.direction === 'worsened' || r.direction === 'slipped'
    ).length;

    const trHtml = clsRows
      .map((r) => {
        const prevB = getIndicatorBadge(r.prevStatus);
        const currB = getIndicatorBadge(r.currStatus);
        const dir = DIRECTION_STYLE[r.direction] || DIRECTION_STYLE.same;
        const gapColor =
          r.gapDelta < 0 ? '#15803D' : r.gapDelta > 0 ? '#BE123C' : '#475569';
        const meanColor =
          r.meanDelta > 0 ? '#15803D' : r.meanDelta < 0 ? '#BE123C' : '#475569';

        return `
          <tr>
            <td class="col-sub">${escapeHtml(r.subjectName)}</td>
            <td class="col-num bg-prev">
              ${
                r.prevGap !== null
                  ? `<strong>${r.prevGap} pts</strong><div class="sub-meta">Avg ${r.prevMean}%${r.prevBottomAvg !== null ? ` · B ${r.prevBottomAvg}%` : ''}</div>`
                  : '—'
              }
            </td>
            <td class="col-num bg-curr">
              ${
                r.currGap !== null
                  ? `<strong>${r.currGap} pts</strong><div class="sub-meta">Avg ${r.currMean}%${r.currBottomAvg !== null ? ` · B ${r.currBottomAvg}%` : ''}</div>`
                  : '—'
              }
            </td>
            <td class="col-num">
              ${
                r.gapDelta !== null
                  ? `<strong style="color:${gapColor}">${r.gapDelta > 0 ? `+${r.gapDelta}` : r.gapDelta} pts</strong><div class="sub-meta" style="color:${meanColor}">Avg ${r.meanDelta > 0 ? `+${r.meanDelta}` : r.meanDelta}%</div>`
                  : '—'
              }
            </td>
            <td class="col-ind">
              <div class="ind-wrap">
                <span class="ind-pill" style="background:${prevB.bg};color:${prevB.fg}">${escapeHtml(prevB.label)}</span>
                <span class="arrow">→</span>
                <span class="ind-pill" style="background:${currB.bg};color:${currB.fg}">${escapeHtml(currB.label)}</span>
              </div>
            </td>
            <td class="col-trend">
              <span class="trend-pill" style="background:${dir.bg};color:${dir.fg}">${escapeHtml(dir.label)}</span>
            </td>
          </tr>
        `;
      })
      .join('\n');

    return `
      <section class="poster-page">
        <header class="poster-header">
          <div class="header-left">
            <img src="${window.location.origin}/media/jzv-round-round-white-bg.png" alt="Logo" class="logo" onerror="this.style.display='none'" />
            <div>
              <div class="eyebrow">Classroom Notice Board · Exam Progress Comparison</div>
              <h1 class="title">${escapeHtml(clsName)} — ${escapeHtml(previousSchedule?.name || 'Previous')} → ${escapeHtml(currentSchedule?.name || 'Current')}</h1>
            </div>
          </div>
          <div class="header-stats">
            <div class="stat-box">
              <span class="stat-label">Subjects</span>
              <span class="stat-value">${clsRows.length}</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">Improved</span>
              <span class="stat-value" style="color:#15803D">${improved}</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">Needs Attention</span>
              <span class="stat-value" style="color:#BE123C">${worsened}</span>
            </div>
          </div>
        </header>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Subject</th>
                <th class="num">${escapeHtml(previousSchedule?.name || 'Previous')} (Prev)</th>
                <th class="num">${escapeHtml(currentSchedule?.name || 'Current')} (Curr)</th>
                <th class="num">Gap Δ / Avg Δ</th>
                <th>Indicator Change</th>
                <th>Trend</th>
              </tr>
            </thead>
            <tbody>
              ${trHtml}
            </tbody>
          </table>
        </div>

        <footer class="poster-footer">
          <span>Pass Mark = 50% · B = Bottom 35% Avg (max 15) · Absent students excluded</span>
          <span>Exam Comparison Progress Board</span>
        </footer>
      </section>
    `;
  };

  const openPrintWindow = (targetClassList, docTitle) => {
    const pagesHtml = targetClassList.map(buildClassPageHtml).filter(Boolean).join('\n');
    if (!pagesHtml) return;
    const win = window.open('', '_blank', 'width=1200,height=820');
    if (!win) return;
    win.document.open();
    win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(docTitle)}</title>
  <style>
    @page { size: A4 landscape; margin: 9mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #fff; color: #0f172a; }
    .poster-page { width: 100%; min-height: calc(210mm - 18mm); display: flex; flex-direction: column; gap: 10px; page-break-after: always; break-after: page; }
    .poster-page:last-child { page-break-after: auto; break-after: auto; }
    .poster-header { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0; }
    .header-left { display: flex; align-items: center; gap: 12px; }
    .logo { width: 42px; height: 42px; object-fit: contain; }
    .eyebrow { font-size: 9.5px; font-weight: 800; letter-spacing: 0.08em; color: #4f46e5; text-transform: uppercase; }
    .title { margin: 2px 0 0; font-size: 16px; font-weight: 900; color: #0f172a; }
    .header-stats { display: flex; gap: 8px; }
    .stat-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 5px 12px; text-align: center; min-width: 74px; }
    .stat-label { display: block; font-size: 8.5px; font-weight: 700; text-transform: uppercase; color: #64748b; }
    .stat-value { display: block; font-size: 15px; font-weight: 900; color: #0f172a; }
    .table-wrap { flex: 1; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th { background: #f1f5f9; color: #334155; font-size: 9.5px; font-weight: 800; text-transform: uppercase; padding: 7px 8px; text-align: left; border-bottom: 1.5px solid #cbd5e1; }
    th.num, td.col-num { text-align: right; white-space: nowrap; }
    td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
    td.col-sub { font-weight: 800; white-space: nowrap; }
    .bg-prev { background: #eef2ff40; }
    .bg-curr { background: #fdf2f840; }
    .sub-meta { font-size: 9px; color: #64748b; font-weight: 600; margin-top: 1px; }
    .ind-wrap { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
    .ind-pill { display: inline-block; width: 112px; text-align: center; padding: 3px 6px; border-radius: 6px; font-size: 9.5px; font-weight: 800; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .arrow { color: #64748b; font-weight: 900; }
    .trend-pill { display: inline-block; padding: 3px 8px; border-radius: 6px; font-size: 9.5px; font-weight: 800; white-space: nowrap; }
    .poster-footer { display: flex; justify-content: space-between; font-size: 9.5px; font-weight: 700; color: #64748b; padding-top: 6px; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  ${pagesHtml}
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`);
    win.document.close();
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl border border-light-border shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Controls */}
        <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <i className="fas fa-print text-sm" />
            </div>
            <div>
              <h3 className="text-sm font-black text-dark-primary">
                Notice Board Print — Exam Comparison Progress Board
              </h3>
              <p className="text-[11px] text-dark-muted font-medium">
                A4 Landscape 1-page progress poster per class
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="text-xs font-bold bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-dark-primary outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              {classNames.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                openPrintWindow([selectedClass], `${selectedClass}_Exam_Comparison_Board`)
              }
              disabled={!selectedClass}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <i className="fas fa-print" />
              <span>Print {selectedClass}</span>
            </button>

            <button
              type="button"
              onClick={() => openPrintWindow(classNames, 'All_Classes_Exam_Comparison_Board')}
              disabled={classNames.length === 0}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <i className="fas fa-copy" />
              <span>Print All ({classNames.length})</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-200/70 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
            >
              <i className="fas fa-times text-xs" />
            </button>
          </div>
        </div>

        {/* Live Preview */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-100/70">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <img
                  src="/media/jzv-round-round-white-bg.png"
                  alt="Logo"
                  className="w-11 h-11 object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-indigo-700">
                    Classroom Notice Board · Exam Progress Comparison
                  </div>
                  <h4 className="text-base font-black text-dark-primary">
                    {selectedClass} — {previousSchedule?.name || 'Previous'} →{' '}
                    {currentSchedule?.name || 'Current'}
                  </h4>
                </div>
              </div>
              <div className="flex items-center gap-2 text-center">
                <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="block text-[9px] font-bold uppercase text-dark-muted">
                    Subjects
                  </span>
                  <span className="text-sm font-black text-dark-primary">{activeRows.length}</span>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-black uppercase text-dark-muted border-b border-slate-200">
                    <th className="py-2 px-3">Subject</th>
                    <th className="py-2 px-3 text-right">Previous</th>
                    <th className="py-2 px-3 text-right">Current</th>
                    <th className="py-2 px-3 text-right">Gap Δ / Avg Δ</th>
                    <th className="py-2 px-3">Indicator Change</th>
                    <th className="py-2 px-3">Trend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeRows.map((r) => {
                    const prevB = getIndicatorBadge(r.prevStatus);
                    const currB = getIndicatorBadge(r.currStatus);
                    const dir = DIRECTION_STYLE[r.direction] || DIRECTION_STYLE.same;
                    return (
                      <tr key={r.id}>
                        <td className="py-2 px-3 font-bold text-dark-primary whitespace-nowrap">
                          {r.subjectName}
                        </td>
                        <td className="py-2 px-3 text-right whitespace-nowrap bg-indigo-50/20">
                          {r.prevGap !== null ? (
                            <>
                              <div className="font-extrabold text-indigo-800">{r.prevGap} pts</div>
                              <div className="text-[10px] text-slate-500">
                                Avg {r.prevMean}%
                                {r.prevBottomAvg !== null ? ` · B ${r.prevBottomAvg}%` : ''}
                              </div>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-2 px-3 text-right whitespace-nowrap bg-pink-50/20">
                          {r.currGap !== null ? (
                            <>
                              <div className="font-extrabold text-pink-800">{r.currGap} pts</div>
                              <div className="text-[10px] text-slate-500">
                                Avg {r.currMean}%
                                {r.currBottomAvg !== null ? ` · B ${r.currBottomAvg}%` : ''}
                              </div>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-2 px-3 text-right whitespace-nowrap">
                          {r.gapDelta !== null ? (
                            <>
                              <div
                                className={`font-black ${
                                  r.gapDelta < 0
                                    ? 'text-emerald-700'
                                    : r.gapDelta > 0
                                      ? 'text-rose-700'
                                      : 'text-slate-600'
                                }`}
                              >
                                {r.gapDelta > 0 ? `+${r.gapDelta}` : r.gapDelta} pts
                              </div>
                              <div className="text-[10px] font-bold text-slate-500">
                                Avg {r.meanDelta > 0 ? `+${r.meanDelta}` : r.meanDelta}%
                              </div>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <span
                              className="inline-block w-[116px] text-center px-2 py-0.5 rounded-md text-[10px] font-extrabold truncate"
                              style={{ backgroundColor: prevB.bg, color: prevB.fg }}
                            >
                              {prevB.label}
                            </span>
                            <i className="fas fa-arrow-right text-[9px] text-slate-400" />
                            <span
                              className="inline-block w-[116px] text-center px-2 py-0.5 rounded-md text-[10px] font-extrabold truncate"
                              style={{ backgroundColor: currB.bg, color: currB.fg }}
                            >
                              {currB.label}
                            </span>
                          </div>
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <span
                            className="inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold"
                            style={{ backgroundColor: dir.bg, color: dir.fg }}
                          >
                            {dir.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};

export default ExamComparisonNoticeModal;
