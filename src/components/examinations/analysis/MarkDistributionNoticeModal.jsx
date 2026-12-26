// src/components/examinations/analysis/MarkDistributionNoticeModal.jsx
import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const MarkDistributionNoticeModal = ({
  isOpen,
  onClose,
  schedule = null,
  classCards = [],
}) => {
  const [selectedClassId, setSelectedClassId] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (classCards.length > 0) {
      setSelectedClassId((prev) =>
        prev && classCards.some((c) => String(c.id) === String(prev))
          ? prev
          : String(classCards[0].id)
      );
    }
  }, [isOpen, classCards]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const activeCard = useMemo(
    () => classCards.find((c) => String(c.id) === String(selectedClassId)) || classCards[0] || null,
    [classCards, selectedClassId]
  );

  if (!isOpen) return null;

  const buildClassPageHtml = (card) => {
    if (!card || !card.subjectRows || card.subjectRows.length === 0) return '';

    const rowsHtml = card.subjectRows
      .map((r) => {
        const total = r.presentCount || 1;
        const remPct = Math.round((r.remedialCount / total) * 100);
        const qwPct = Math.round((r.quickWinCount / total) * 100);
        const passPct = Math.round((r.passMidCount / total) * 100);
        const mastPct = Math.round((r.masteryCount / total) * 100);

        return `
          <tr>
            <td class="col-sub">${escapeHtml(r.subjectName)}</td>
            <td class="col-bar">
              <div class="bar-track">
                ${remPct > 0 ? `<div class="seg seg-rem" style="width:${remPct}%" title="<40%: ${r.remedialCount}">${remPct >= 10 ? r.remedialCount : ''}</div>` : ''}
                ${qwPct > 0 ? `<div class="seg seg-qw" style="width:${qwPct}%" title="40-49%: ${r.quickWinCount}">${qwPct >= 10 ? r.quickWinCount : ''}</div>` : ''}
                ${passPct > 0 ? `<div class="seg seg-pass" style="width:${passPct}%" title="50-74%: ${r.passMidCount}">${passPct >= 10 ? r.passMidCount : ''}</div>` : ''}
                ${mastPct > 0 ? `<div class="seg seg-mast" style="width:${mastPct}%" title=">=75%: ${r.masteryCount}">${mastPct >= 10 ? r.masteryCount : ''}</div>` : ''}
              </div>
            </td>
            <td class="col-num">${r.presentCount}</td>
            <td class="col-num ${r.failCount > 0 ? 'txt-red' : 'txt-muted'}">${r.failCount}</td>
            <td class="col-num ${r.passRate >= 85 ? 'txt-green' : r.passRate < 60 ? 'txt-red' : ''}"><strong>${r.passRate}%</strong></td>
            <td class="col-num"><strong>${r.avgPct}%</strong></td>
            <td class="col-num ${r.bottomAvg !== null && r.bottomAvg < 50 ? 'txt-red' : ''}">${r.bottomAvg !== null ? `${r.bottomAvg}%` : '—'}</td>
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
              <div class="eyebrow">Classroom Notice Board · Mark Distribution Review</div>
              <h1 class="title">${escapeHtml(card.className)} — ${escapeHtml(schedule?.name || 'Examination')}</h1>
            </div>
          </div>
          <div class="header-stats">
            <div class="stat-box">
              <span class="stat-label">Pass Rate</span>
              <span class="stat-value" style="color:${card.passRate >= 85 ? '#15803D' : card.passRate < 60 ? '#BE123C' : '#0F172A'}">${card.passRate}%</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">Class Avg</span>
              <span class="stat-value">${card.overallAvg}%</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">Subjects</span>
              <span class="stat-value">${card.subjectCount}</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">Students</span>
              <span class="stat-value">${card.uniqueStudents}</span>
            </div>
          </div>
        </header>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Subject</th>
                <th style="width:42%">Score Band Distribution (&lt;40% · 40–49% · 50–74% · ≥75%)</th>
                <th class="num">Present</th>
                <th class="num">&lt;50%</th>
                <th class="num">Pass %</th>
                <th class="num">Avg %</th>
                <th class="num">B.Avg</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>

        <footer class="poster-footer">
          <div class="legend">
            <span class="leg"><i style="background:#DC2626"></i>Remedial (&lt;40%)</span>
            <span class="leg"><i style="background:#F59E0B"></i>Quick Wins (40–49%)</span>
            <span class="leg"><i style="background:#84CC16"></i>Pass (50–74%)</span>
            <span class="leg"><i style="background:#15803D"></i>Mastery (≥75%)</span>
          </div>
          <div class="meta">Pass Mark = 50% · B.Avg = Bottom 35% (max 15) · Absent students excluded</div>
        </footer>
      </section>
    `;
  };

  const openPrintWindow = (cardsToPrint, docTitle) => {
    const pagesHtml = cardsToPrint.map(buildClassPageHtml).filter(Boolean).join('\n');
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
    .poster-page { width: 100%; height: calc(210mm - 18mm); display: flex; flex-direction: column; justify-content: space-between; gap: 10px; page-break-after: always; break-after: page; }
    .poster-page:last-child { page-break-after: auto; break-after: auto; }
    .poster-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0; }
    .header-left { display: flex; align-items: center; gap: 12px; }
    .logo { width: 42px; height: 42px; object-fit: contain; }
    .eyebrow { font-size: 10px; font-weight: 800; letter-spacing: 0.08em; color: #6d28d9; text-transform: uppercase; }
    .title { margin: 2px 0 0; font-size: 19px; font-weight: 900; color: #0f172a; }
    .header-stats { display: flex; gap: 8px; }
    .stat-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 6px 12px; text-align: center; min-width: 76px; }
    .stat-label { display: block; font-size: 9px; font-weight: 700; text-transform: uppercase; color: #64748b; }
    .stat-value { display: block; font-size: 15px; font-weight: 900; color: #0f172a; margin-top: 1px; }
    .table-wrap { flex: 1; min-height: 0; overflow: hidden; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th { background: #f1f5f9; color: #334155; font-size: 9.5px; font-weight: 800; text-transform: uppercase; padding: 7px 8px; text-align: left; border-bottom: 1.5px solid #cbd5e1; }
    th.num, td.col-num { text-align: right; white-space: nowrap; }
    td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
    td.col-sub { font-weight: 800; white-space: nowrap; }
    .txt-red { color: #be123c; font-weight: 800; }
    .txt-green { color: #15803d; }
    .txt-muted { color: #94a3b8; }
    .bar-track { display: flex; width: 100%; height: 18px; border-radius: 6px; overflow: hidden; background: #f1f5f9; }
    .seg { display: flex; align-items: center; justify-content: center; font-size: 9px; font-weight: 800; color: #fff; }
    .seg-rem { background: #DC2626; }
    .seg-qw { background: #F59E0B; color: #422006; }
    .seg-pass { background: #84CC16; color: #1A2E05; }
    .seg-mast { background: #15803D; }
    .poster-footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 6px; border-top: 1px solid #e2e8f0; font-size: 9.5px; font-weight: 700; color: #475569; }
    .legend { display: flex; flex-wrap: wrap; gap: 12px; }
    .leg { display: inline-flex; align-items: center; gap: 5px; }
    .leg i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; }
    .meta { color: #64748b; }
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
        {/* Top Controls with Close at Top-Right */}
        <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
              <i className="fas fa-print text-sm" />
            </div>
            <div>
              <h3 className="text-sm font-black text-dark-primary">
                Notice Board Print — Class-Wise Subject Review
              </h3>
              <p className="text-[11px] text-dark-muted font-medium">
                1-page A4 Landscape per class · Student names omitted for notice board
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <select
              value={activeCard ? String(activeCard.id) : ''}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="text-xs font-bold bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-dark-primary outline-none focus:ring-2 focus:ring-violet-500 cursor-pointer"
            >
              {classCards.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.className}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                activeCard &&
                openPrintWindow([activeCard], `${activeCard.className}_Mark_Distribution_Board`)
              }
              disabled={!activeCard}
              className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <i className="fas fa-print" />
              <span>Print {activeCard?.className}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                openPrintWindow(classCards, `All_Classes_Mark_Distribution_Board`)
              }
              disabled={classCards.length === 0}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <i className="fas fa-copy" />
              <span>Print All ({classCards.length})</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-200/70 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
              title="Close"
            >
              <i className="fas fa-times text-xs" />
            </button>
          </div>
        </div>

        {/* Live Preview */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-100/70">
          {!activeCard ? (
            <div className="text-center py-16 text-xs text-dark-muted font-semibold">
              No class data available to preview.
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
              {/* Header matching Deviation Heatmap Print */}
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
                    <div className="text-[10px] font-black uppercase tracking-wider text-violet-700">
                      Classroom Notice Board · Mark Distribution Review
                    </div>
                    <h4 className="text-base font-black text-dark-primary">
                      {activeCard.className} — {schedule?.name || 'Examination'}
                    </h4>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-center">
                  <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="block text-[9px] font-bold uppercase text-dark-muted">
                      Pass Rate
                    </span>
                    <span className="text-sm font-black text-emerald-700">
                      {activeCard.passRate}%
                    </span>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="block text-[9px] font-bold uppercase text-dark-muted">
                      Class Avg
                    </span>
                    <span className="text-sm font-black text-dark-primary">
                      {activeCard.overallAvg}%
                    </span>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="block text-[9px] font-bold uppercase text-dark-muted">
                      Subjects
                    </span>
                    <span className="text-sm font-black text-dark-primary">
                      {activeCard.subjectCount}
                    </span>
                  </div>
                </div>
              </div>

              {/* Preview Table (No student names at bottom) */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-black uppercase text-dark-muted border-b border-slate-200">
                      <th className="py-2 px-3">Subject</th>
                      <th className="py-2 px-3 w-[40%]">Score Band Distribution</th>
                      <th className="py-2 px-2 text-right">Present</th>
                      <th className="py-2 px-2 text-right">&lt;50%</th>
                      <th className="py-2 px-2 text-right">Pass %</th>
                      <th className="py-2 px-2 text-right">Avg %</th>
                      <th className="py-2 px-2 text-right">B.Avg</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeCard.subjectRows.map((r) => {
                      const total = r.presentCount || 1;
                      const remPct = (r.remedialCount / total) * 100;
                      const qwPct = (r.quickWinCount / total) * 100;
                      const passPct = (r.passMidCount / total) * 100;
                      const mastPct = (r.masteryCount / total) * 100;
                      return (
                        <tr key={r.id}>
                          <td className="py-2 px-3 font-bold text-dark-primary whitespace-nowrap">
                            {r.subjectName}
                          </td>
                          <td className="py-2 px-3">
                            <div className="flex w-full h-4 rounded-md overflow-hidden bg-slate-100">
                              {remPct > 0 && (
                                <div
                                  style={{ width: `${remPct}%` }}
                                  className="bg-[#DC2626] text-[9px] font-black text-white flex items-center justify-center"
                                >
                                  {remPct >= 10 ? r.remedialCount : ''}
                                </div>
                              )}
                              {qwPct > 0 && (
                                <div
                                  style={{ width: `${qwPct}%` }}
                                  className="bg-[#F59E0B] text-[9px] font-black text-[#422006] flex items-center justify-center"
                                >
                                  {qwPct >= 10 ? r.quickWinCount : ''}
                                </div>
                              )}
                              {passPct > 0 && (
                                <div
                                  style={{ width: `${passPct}%` }}
                                  className="bg-[#84CC16] text-[9px] font-black text-[#1A2E05] flex items-center justify-center"
                                >
                                  {passPct >= 10 ? r.passMidCount : ''}
                                </div>
                              )}
                              {mastPct > 0 && (
                                <div
                                  style={{ width: `${mastPct}%` }}
                                  className="bg-[#15803D] text-[9px] font-black text-white flex items-center justify-center"
                                >
                                  {mastPct >= 10 ? r.masteryCount : ''}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="py-2 px-2 text-right font-semibold">{r.presentCount}</td>
                          <td
                            className={`py-2 px-2 text-right font-bold ${
                              r.failCount > 0 ? 'text-rose-600' : 'text-slate-400'
                            }`}
                          >
                            {r.failCount}
                          </td>
                          <td className="py-2 px-2 text-right font-black text-emerald-700">
                            {r.passRate}%
                          </td>
                          <td className="py-2 px-2 text-right font-black text-dark-primary">
                            {r.avgPct}%
                          </td>
                          <td
                            className={`py-2 px-2 text-right font-bold ${
                              r.bottomAvg !== null && r.bottomAvg < 50
                                ? 'text-rose-600'
                                : 'text-slate-600'
                            }`}
                          >
                            {r.bottomAvg !== null ? `${r.bottomAvg}%` : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Legend Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[10px]">
                <div className="flex flex-wrap items-center gap-3 font-bold text-slate-700">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#DC2626] inline-block" /> Remedial (&lt;40%)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#F59E0B] inline-block" /> Quick Wins (40–49%)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#84CC16] inline-block" /> Pass (50–74%)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#15803D] inline-block" /> Mastery (≥75%)
                  </span>
                </div>
                <span className="text-dark-muted font-bold">
                  Pass Mark = 50% · B.Avg = Bottom 35% (max 15)
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};

export default MarkDistributionNoticeModal;
