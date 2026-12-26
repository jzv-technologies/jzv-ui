// src/components/examinations/analysis/ClassTreemapNoticeModal.jsx
import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { evaluateStdDevStatus } from './stdDevActionPlan';

/**
 * Bruls–Huizing–van Wijk Squarified Treemap layout algorithm
 * (same squarified layout algorithm used by Highcharts treemap).
 * Produces crisp, balanced rectangles inside [x, y, width, height].
 */
const computeSquarifiedLayout = (items, x, y, width, height) => {
  if (!items || items.length === 0 || width <= 0 || height <= 0) return [];

  const valid = items
    .map((item) => ({ ...item, _val: Math.max(0.01, Number(item.value) || 0.01) }))
    .sort((a, b) => b._val - a._val);

  const totalValue = valid.reduce((sum, d) => sum + d._val, 0);
  const totalArea = width * height;
  const scaled = valid.map((d) => ({ ...d, _area: (d._val / totalValue) * totalArea }));

  const results = [];

  const worstAspectRatio = (row, sideLen) => {
    if (row.length === 0 || sideLen <= 0) return Infinity;
    const sumArea = row.reduce((s, d) => s + d._area, 0);
    const maxArea = Math.max(...row.map((d) => d._area));
    const minArea = Math.min(...row.map((d) => d._area));
    if (minArea <= 0 || sumArea <= 0) return Infinity;
    const s2 = sideLen * sideLen;
    return Math.max((s2 * maxArea) / (sumArea * sumArea), (sumArea * sumArea) / (s2 * minArea));
  };

  let curX = x;
  let curY = y;
  let curW = width;
  let curH = height;
  let remaining = [...scaled];

  const layoutRow = (row) => {
    const rowArea = row.reduce((s, d) => s + d._area, 0);
    if (curW >= curH) {
      // Lay out vertically along the left edge
      const rowW = curH > 0 ? rowArea / curH : 0;
      let offsetY = curY;
      row.forEach((d) => {
        const rectH = rowW > 0 ? d._area / rowW : 0;
        results.push({ ...d, rx: curX, ry: offsetY, rw: rowW, rh: rectH });
        offsetY += rectH;
      });
      curX += rowW;
      curW -= rowW;
    } else {
      // Lay out horizontally along the top edge
      const rowH = curW > 0 ? rowArea / curW : 0;
      let offsetX = curX;
      row.forEach((d) => {
        const rectW = rowH > 0 ? d._area / rowH : 0;
        results.push({ ...d, rx: offsetX, ry: curY, rw: rectW, rh: rowH });
        offsetX += rectW;
      });
      curY += rowH;
      curH -= rowH;
    }
  };

  while (remaining.length > 0) {
    const shortSide = Math.min(curW, curH);
    const row = [remaining[0]];
    remaining = remaining.slice(1);

    while (remaining.length > 0) {
      const candidate = remaining[0];
      const currentWorst = worstAspectRatio(row, shortSide);
      const nextWorst = worstAspectRatio([...row, candidate], shortSide);
      if (nextWorst <= currentWorst) {
        row.push(candidate);
        remaining = remaining.slice(1);
      } else {
        break;
      }
    }

    layoutRow(row);
  }

  return results;
};

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * Render a pure vector SVG string for a single class's treemap (works identically
 * in live React preview and A4 print output).
 */
const buildTreemapSvgMarkup = (rects, svgW, svgH, showDetails = true) => {
  const gap = 4;
  const tiles = rects
    .map((r) => {
      const tx = r.rx + gap / 2;
      const ty = r.ry + gap / 2;
      const tw = Math.max(0, r.rw - gap);
      const th = Math.max(0, r.rh - gap);
      if (tw < 4 || th < 4) return '';

      const bg = r.status.bgHex || '#E2E8F0';
      const fg = r.status.textHex || '#0F172A';
      const cx = tx + tw / 2;
      const cy = ty + th / 2;

      const minDim = Math.min(tw, th);
      const isTiny = minDim < 62 || tw < 84;
      const isCompact = minDim < 96 || tw < 130;

      const tagSize = isTiny ? 8.5 : isCompact ? 9.5 : 11;
      const titleSize = isTiny ? 10 : isCompact ? 11.5 : Math.min(15, Math.max(11.5, tw / 12));
      const gapSize = isTiny ? 16 : isCompact ? 21 : Math.min(32, Math.max(22, minDim / 3.8));
      const metaSize = isTiny ? 8.5 : isCompact ? 9.5 : 11;

      // Truncate long subject name cleanly if box is narrow
      const maxChars = Math.max(8, Math.floor((tw - 14) / (titleSize * 0.58)));
      const subjectLabel =
        r.subjectName.length > maxChars
          ? `${r.subjectName.slice(0, maxChars - 1)}…`
          : r.subjectName;

      const lines = [];
      if (isTiny) {
        // Order: Short Cell Tag -> Subject Name -> Big Gap
        lines.push(
          `<text x="${cx}" y="${cy - gapSize * 0.65 - 7}" text-anchor="middle" fill="${fg}" fill-opacity="0.88" font-size="${tagSize}" font-weight="800" font-family="Inter, system-ui, sans-serif">${escapeHtml(r.status.cellTag.toUpperCase())}</text>`
        );
        lines.push(
          `<text x="${cx}" y="${cy - gapSize * 0.2}" text-anchor="middle" fill="${fg}" font-size="${titleSize}" font-weight="800" font-family="Inter, system-ui, sans-serif">${escapeHtml(subjectLabel)}</text>`
        );
        lines.push(
          `<text x="${cx}" y="${cy + gapSize * 0.85}" text-anchor="middle" fill="${fg}" font-size="${gapSize}" font-weight="900" font-family="Inter, system-ui, sans-serif">${r.A1}</text>`
        );
      } else {
        // Exact order: 1. Short Cell Tag -> 2. Subject Name -> 3. Big Gap -> 4. Avg % -> 5. B.Avg %
        const showBottomLine =
          showDetails && r.bottomAvg !== null && r.bottomAvg !== undefined;
        const canStackTwoMeta = th >= 118;

        const blockCenterShift = showDetails ? (canStackTwoMeta ? -6 : -3) : 4;
        const yGap = cy + gapSize * 0.25 + blockCenterShift;
        const ySubject = yGap - gapSize * 0.85 - 4;
        const yTag = ySubject - titleSize - 3;
        const yMeta1 = yGap + metaSize + 6;
        const yMeta2 = yMeta1 + metaSize + 4;

        lines.push(
          `<text x="${cx}" y="${yTag}" text-anchor="middle" fill="${fg}" fill-opacity="0.88" font-size="${tagSize}" font-weight="800" letter-spacing="0.04em" font-family="Inter, system-ui, sans-serif">${escapeHtml(r.status.cellTag.toUpperCase())}</text>`
        );
        lines.push(
          `<text x="${cx}" y="${ySubject}" text-anchor="middle" fill="${fg}" font-size="${titleSize}" font-weight="800" font-family="Inter, system-ui, sans-serif">${escapeHtml(subjectLabel)}</text>`
        );
        lines.push(
          `<text x="${cx}" y="${yGap}" text-anchor="middle" fill="${fg}" font-size="${gapSize}" font-weight="900" font-family="Inter, system-ui, sans-serif">${r.A1}</text>`
        );

        if (showDetails) {
          if (canStackTwoMeta && showBottomLine) {
            lines.push(
              `<text x="${cx}" y="${yMeta1}" text-anchor="middle" fill="${fg}" fill-opacity="0.92" font-size="${metaSize}" font-weight="800" font-family="Inter, system-ui, sans-serif">Avg ${r.meanMark}%</text>`
            );
            lines.push(
              `<text x="${cx}" y="${yMeta2}" text-anchor="middle" fill="${fg}" fill-opacity="0.82" font-size="${Math.max(9, metaSize - 0.5)}" font-weight="700" font-family="Inter, system-ui, sans-serif">B.Avg ${r.bottomAvg}%</text>`
            );
          } else {
            const combined = showBottomLine
              ? `Avg ${r.meanMark}% · B.Avg ${r.bottomAvg}%`
              : `Avg ${r.meanMark}%`;
            lines.push(
              `<text x="${cx}" y="${yMeta1}" text-anchor="middle" fill="${fg}" fill-opacity="0.9" font-size="${Math.max(9, metaSize - 0.5)}" font-weight="800" font-family="Inter, system-ui, sans-serif">${escapeHtml(combined)}</text>`
            );
          }
        }
      }

      // Low Bottom Avg (<50% B.Avg) identification pill at bottom of Treemap box
      const isLowFloor =
        r.bottomAvg !== null && r.bottomAvg !== undefined && Number(r.bottomAvg) < 50;
      if (isLowFloor && tw >= 56 && th >= 48) {
        const pillW = Math.min(tw - 10, isTiny ? 66 : 92);
        const pillH = isTiny ? 13 : 16;
        const pillX = cx - pillW / 2;
        const pillY = ty + th - pillH - 4;
        const pillFont = isTiny ? 7 : 8.5;
        lines.push(
          `<rect x="${pillX}" y="${pillY}" width="${pillW}" height="${pillH}" rx="${pillH / 2}" ry="${pillH / 2}" fill="#FFFFFF" stroke="#DC2626" stroke-width="1.25" />`
        );
        lines.push(
          `<text x="${cx}" y="${pillY + pillH * 0.72}" text-anchor="middle" fill="#DC2626" font-size="${pillFont}" font-weight="900" font-family="Inter, system-ui, sans-serif">Low Bottom Avg</text>`
        );
      }

      return `
        <g>
          <rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="10" ry="10" fill="${bg}" stroke="#FFFFFF" stroke-width="2" />
          ${lines.join('\n')}
        </g>
      `;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="100%" height="100%" style="display:block; width:100%; height:100%;">${tiles}</svg>`;
};

const ClassTreemapNoticeModal = ({
  isOpen,
  onClose,
  schedule = null,
  classes = [],
  subjects = [],
  matrixData = null,
  allowThresholdOverride = true,
  peerResolution = null,
  initialClassId = '',
}) => {
  const [selectedClassId, setSelectedClassId] = useState('');
  const [sizeBy, setSizeBy] = useState('gap'); // 'gap' | 'avg' | 'equal'
  const [showDetails, setShowDetails] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    if (initialClassId && classes.some((c) => String(c.id) === String(initialClassId))) {
      setSelectedClassId(String(initialClassId));
    } else if (classes.length > 0) {
      setSelectedClassId((prev) =>
        prev && classes.some((c) => String(c.id) === String(prev)) ? prev : String(classes[0].id)
      );
    }
  }, [isOpen, initialClassId, classes]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const buildClassPosterData = (cls) => {
    if (!cls || !matrixData) return null;
    const B1 = matrixData.classStdDevs?.[String(cls.id)] ?? null;
    const peerGroupName = peerResolution?.classToGroupMap?.[String(cls.id)]?.name || null;

    const items = [];
    subjects.forEach((sub) => {
      const cell = matrixData.cells?.[`${cls.id}_${sub.id}`];
      if (!cell || cell.A1 === null || cell.A1 === undefined) return;
      const C1 =
        typeof matrixData.getSubjectC1 === 'function'
          ? matrixData.getSubjectC1(cls.id, sub.id)
          : matrixData.subjectStdDevs?.[String(sub.id)] ?? null;
      const status = evaluateStdDevStatus(
        cell.A1,
        B1,
        C1,
        allowThresholdOverride,
        cell.meanMark,
        cell.bottomAvg
      );

      let value = 1;
      if (sizeBy === 'avg') value = Math.max(12, Number(cell.meanMark) || 12);
      else if (sizeBy === 'gap') value = Math.max(4, Number(cell.A1) || 4);
      else value = 1;

      items.push({
        id: `${cls.id}_${sub.id}`,
        subjectId: sub.id,
        subjectName: sub.name,
        A1: cell.A1,
        meanMark: cell.meanMark,
        bottomAvg: cell.bottomAvg,
        studentCount: cell.studentCount,
        status,
        value,
      });
    });

    const overallAvg =
      items.length > 0
        ? Math.round((items.reduce((s, d) => s + (d.meanMark || 0), 0) / items.length) * 10) / 10
        : 0;
    const maxStudents = items.reduce((m, d) => Math.max(m, d.studentCount || 0), 0);

    return {
      cls,
      B1,
      peerGroupName,
      items,
      overallAvg,
      maxStudents,
    };
  };

  const activeClass = useMemo(
    () => classes.find((c) => String(c.id) === String(selectedClassId)) || classes[0] || null,
    [classes, selectedClassId]
  );

  const activePoster = useMemo(
    () => buildClassPosterData(activeClass),
    [activeClass, subjects, matrixData, allowThresholdOverride, peerResolution, sizeBy]
  );

  const SVG_W = 1000;
  const SVG_H = 540;

  const activeRects = useMemo(() => {
    if (!activePoster || activePoster.items.length === 0) return [];
    return computeSquarifiedLayout(activePoster.items, 0, 0, SVG_W, SVG_H);
  }, [activePoster]);

  if (!isOpen) return null;

  const buildPrintablePageHtml = (poster) => {
    if (!poster || poster.items.length === 0) return '';
    const rects = computeSquarifiedLayout(poster.items, 0, 0, SVG_W, SVG_H);
    const svg = buildTreemapSvgMarkup(rects, SVG_W, SVG_H, showDetails);
    const sizeLabel =
      sizeBy === 'avg'
        ? 'Tile size = Class Avg %'
        : sizeBy === 'gap'
          ? 'Tile size = Marks Gap (A1)'
          : 'Equal tile size';

    return `
      <section class="poster-page">
        <header class="poster-header">
          <div class="header-left">
            <img src="${window.location.origin}/media/jzv-round-round-white-bg.png" alt="Logo" class="logo" onerror="this.style.display='none'" />
            <div>
              <div class="eyebrow">CLASSROOM NOTICE BOARD · SUBJECT PERFORMANCE TREEMAP</div>
              <h1 class="title">${escapeHtml(poster.cls.name)} — ${escapeHtml(schedule?.name || 'Examination')}</h1>
            </div>
          </div>
          <div class="header-stats">
            <div class="stat-box">
              <span class="stat-label">Overall Avg</span>
              <span class="stat-value">${poster.overallAvg}%</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">Class Gap (B1)</span>
              <span class="stat-value">${poster.B1 ?? '—'}</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">Subjects</span>
              <span class="stat-value">${poster.items.length}</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">Students</span>
              <span class="stat-value">${poster.maxStudents}</span>
            </div>
          </div>
        </header>

        <div class="treemap-frame">
          ${svg}
        </div>

        <footer class="poster-footer">
          <div class="legend">
            <span class="leg"><i style="background:#008000"></i>Model Delivery</span>
            <span class="leg"><i style="background:#00B050"></i>Strong Impact</span>
            <span class="leg"><i style="background:#92D050"></i>On Track</span>
            <span class="leg"><i style="background:#FFC000"></i>Coach Strugglers / Check Pacing</span>
            <span class="leg"><i style="background:#FF9999"></i>Subject Gap</span>
            <span class="leg"><i style="background:#FF0000"></i>Needs Support</span>
            <span class="leg"><i style="background:#C00000"></i>Priority Review</span>
            <span class="leg"><i style="background:#3399FF"></i>Re-teach Class</span>
          </div>
          <div class="meta">${escapeHtml(sizeLabel)} · Pass = 50%${poster.peerGroupName ? ` · ${escapeHtml(poster.peerGroupName)}` : ''}</div>
        </footer>
      </section>
    `;
  };

  const openPrintWindow = (postersList, docTitle) => {
    const pagesHtml = postersList.map(buildPrintablePageHtml).filter(Boolean).join('\n');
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
    .poster-page {
      width: 100%;
      height: calc(210mm - 18mm);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 10px;
      page-break-after: always;
      break-after: page;
    }
    .poster-page:last-child { page-break-after: auto; break-after: auto; }
    .poster-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding-bottom: 8px;
      border-bottom: 2px solid #e2e8f0;
    }
    .header-left { display: flex; align-items: center; gap: 12px; }
    .logo { width: 42px; height: 42px; object-fit: contain; }
    .eyebrow { font-size: 10px; font-weight: 800; letter-spacing: 0.08em; color: #6d28d9; text-transform: uppercase; }
    .title { margin: 2px 0 0; font-size: 20px; font-weight: 900; color: #0f172a; }
    .header-stats { display: flex; gap: 8px; }
    .stat-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 6px 12px; text-align: center; min-width: 78px; }
    .stat-label { display: block; font-size: 9px; font-weight: 700; text-transform: uppercase; color: #64748b; }
    .stat-value { display: block; font-size: 16px; font-weight: 900; color: #0f172a; margin-top: 1px; }
    .treemap-frame { flex: 1; min-height: 0; border-radius: 14px; overflow: hidden; background: #ffffff; }
    .poster-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-top: 6px;
      border-top: 1px solid #e2e8f0;
      font-size: 10px;
    }
    .legend { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    .leg { display: inline-flex; align-items: center; gap: 4px; font-weight: 700; color: #334155; }
    .leg i { display: inline-block; width: 11px; height: 11px; border-radius: 3px; border: 1px solid rgba(0,0,0,0.12); }
    .meta { font-weight: 700; color: #64748b; white-space: nowrap; }
    @media screen {
      body { background: #f1f5f9; padding: 16px; }
      .poster-page { max-width: 279mm; margin: 0 auto 24px; background: #fff; padding: 16px; border-radius: 16px; box-shadow: 0 8px 24px rgba(15,23,42,0.1); }
    }
  </style>
</head>
<body>
  ${pagesHtml}
  <script>
    window.onload = function() { setTimeout(function() { window.print(); }, 250); };
  </script>
</body>
</html>`);
    win.document.close();
  };

  const handlePrintCurrent = () => {
    if (!activePoster) return;
    openPrintWindow(
      [activePoster],
      `${activePoster.cls.name} — ${schedule?.name || 'Exam'} Treemap Poster`
    );
  };

  const handlePrintAllClasses = () => {
    const allPosters = classes
      .map((c) => buildClassPosterData(c))
      .filter((p) => p && p.items.length > 0);
    openPrintWindow(allPosters, `All Classes — ${schedule?.name || 'Exam'} Treemap Posters`);
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl border border-light-border shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150 relative">
        {/* Top-Right Pinned Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-4 z-20 w-8 h-8 rounded-xl bg-slate-200/80 hover:bg-slate-300 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
          title="Close"
        >
          <i className="fas fa-times text-xs" />
        </button>

        {/* Top Controls Header */}
        <div className="px-5 pr-14 py-3.5 border-b border-slate-100 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
              <i className="fas fa-th-large text-sm" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-dark-primary">
                Classroom Notice Board Treemap
              </h3>
              <p className="text-[11px] text-dark-muted">
                A4 Landscape printable subject performance poster for classroom display.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Class Selector */}
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="text-xs font-bold bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-dark-primary outline-none focus:ring-2 focus:ring-violet-500 cursor-pointer"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {/* Size By Toggle */}
            <div className="inline-flex items-center p-0.5 bg-slate-200/70 rounded-xl text-[11px] font-bold">
              {[
                { id: 'avg', label: 'Size: Avg %' },
                { id: 'gap', label: 'Size: Gap' },
                { id: 'equal', label: 'Equal' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSizeBy(opt.id)}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    sizeBy === opt.id
                      ? 'bg-white text-violet-700 shadow-2xs font-extrabold'
                      : 'text-slate-600 hover:text-dark-primary'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Show Details Toggle */}
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-dark-primary bg-white border border-slate-200 px-2.5 py-1.5 rounded-xl cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showDetails}
                onChange={(e) => setShowDetails(e.target.checked)}
                className="w-3.5 h-3.5 rounded text-violet-600 cursor-pointer"
              />
              <span>Labels &amp; B.Avg</span>
            </label>

            <button
              type="button"
              onClick={handlePrintCurrent}
              disabled={!activePoster || activePoster.items.length === 0}
              className="px-3.5 py-1.5 rounded-xl bg-violet-600 text-white text-xs font-bold hover:bg-violet-700 transition-all cursor-pointer shadow-xs disabled:opacity-40 flex items-center gap-1.5"
            >
              <i className="fas fa-print text-[11px]" />
              <span>Print {activeClass?.name || 'Class'} (A4)</span>
            </button>

            {classes.length > 1 && (
              <button
                type="button"
                onClick={handlePrintAllClasses}
                className="px-3 py-1.5 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-900 transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                title="Print one A4 landscape poster per class"
              >
                <i className="fas fa-copy text-[11px]" />
                <span>Print All ({classes.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Poster Preview Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100/70">
          {!activePoster || activePoster.items.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-20 text-center">
              <p className="text-sm font-bold text-dark-primary">
                No evaluated subjects found for {activeClass?.name || 'this class'}
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-3 max-w-5xl mx-auto">
              {/* Poster Header Preview */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  <img
                    src="/media/jzv-round-round-white-bg.png"
                    alt="JZV"
                    className="w-10 h-10 object-contain shrink-0"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                  <div>
                    <div className="text-[10px] font-black tracking-wider uppercase text-violet-700">
                      Classroom Notice Board · Subject Performance Treemap
                    </div>
                    <h4 className="text-base sm:text-lg font-black text-dark-primary">
                      {activePoster.cls.name} — {schedule?.name || 'Examination'}
                    </h4>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                    <span className="block text-[9px] font-bold uppercase text-dark-muted">
                      Overall Avg
                    </span>
                    <span className="text-sm font-black text-dark-primary">
                      {activePoster.overallAvg}%
                    </span>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                    <span className="block text-[9px] font-bold uppercase text-dark-muted">
                      Class Gap
                    </span>
                    <span className="text-sm font-black text-dark-primary">
                      {activePoster.B1 ?? '—'}
                    </span>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                    <span className="block text-[9px] font-bold uppercase text-dark-muted">
                      Subjects
                    </span>
                    <span className="text-sm font-black text-dark-primary">
                      {activePoster.items.length}
                    </span>
                  </div>
                </div>
              </div>

              {/* Squarified Treemap SVG */}
              <div
                className="w-full aspect-[1000/540] rounded-xl overflow-hidden bg-white"
                dangerouslySetInnerHTML={{
                  __html: buildTreemapSvgMarkup(activeRects, SVG_W, SVG_H, showDetails),
                }}
              />

              {/* Poster Legend Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[10px]">
                <div className="flex flex-wrap items-center gap-2.5 font-bold text-slate-700">
                  {[
                    { bg: '#008000', label: 'Model Delivery' },
                    { bg: '#00B050', label: 'Strong Impact' },
                    { bg: '#92D050', label: 'On Track' },
                    { bg: '#FFC000', label: 'Coach Strugglers / Check Pacing' },
                    { bg: '#FF9999', label: 'Subject Gap' },
                    { bg: '#FF0000', label: 'Needs Support' },
                    { bg: '#C00000', label: 'Priority Review' },
                    { bg: '#3399FF', label: 'Re-teach Class' },
                  ].map((item) => (
                    <span key={item.label} className="inline-flex items-center gap-1">
                      <span
                        className="w-2.5 h-2.5 rounded-xs border border-black/10 inline-block"
                        style={{ backgroundColor: item.bg }}
                      />
                      <span>{item.label}</span>
                    </span>
                  ))}
                </div>
                <span className="text-dark-muted font-bold">
                  Pass = 50%
                  {activePoster.peerGroupName ? ` · ${activePoster.peerGroupName}` : ''}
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

export default ClassTreemapNoticeModal;
