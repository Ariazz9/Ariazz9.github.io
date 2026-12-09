(() => {
  'use strict';

  /* ========================================================================
     1. Delova Phase 2 Weighted S-Curve Data (S1–S16, exact CSV realization)
     ======================================================================== */
  const SPRINTS = [
    'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8',
    'S9', 'S10', 'S11', 'S12', 'S13', 'S14', 'S15', 'S16'
  ];
  const PLAN_DATA = [
    8.0, 18.0, 22.5, 26.0, 32.5, 39.0, 43.5, 49.0,
    54.5, 64.5, 76.0, 85.5, 91.0, 98.0, 99.0, 100.0
  ];
  const ACTUAL_DATA = [
    0.0, 7.5, 18.0, 18.4, 24.2, 40.2, 46.7, 56.0,
    60.0, 64.0, 73.0, 82.0, 87.0, 92.0, 98.0, 100.0
  ];

  let sCurveChart = null;

  function drawCallout(ctx, x, y, boxX, boxY, lines, color, bgColor, borderColor, chartArea) {
    ctx.save();
    ctx.font = '600 11px "Public Sans", system-ui, sans-serif';
    const paddingX = 8;
    const paddingY = 6;
    const lineH = 14;
    const maxW = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const w = maxW + paddingX * 2;
    const h = lines.length * lineH + paddingY * 2 - 2;

    // Keep box strictly within chart bounds
    const clampedX = Math.max(chartArea.left + 4, Math.min(boxX, chartArea.right - w - 4));
    const clampedY = Math.max(chartArea.top + 4, Math.min(boxY, chartArea.bottom - h - 4));

    // Connector line
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([3, 2]);
    const anchorX = clampedX + w / 2;
    const anchorY = clampedY > y ? clampedY : clampedY + h;
    ctx.moveTo(x, y);
    ctx.lineTo(anchorX, anchorY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Highlight ring on data point
    ctx.beginPath();
    ctx.arc(x, y, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = bgColor;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.stroke();

    // Label pill (full border, clean radius)
    ctx.fillStyle = bgColor;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    roundRect(ctx, clampedX, clampedY, w, h, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.textBaseline = 'top';
    lines.forEach((line, idx) => {
      ctx.font = idx === 0
        ? '700 11px "Public Sans", system-ui, sans-serif'
        : '500 10.5px "Public Sans", system-ui, sans-serif';
      ctx.fillText(line, clampedX + paddingX, clampedY + paddingY + idx * lineH);
    });
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  const sCurveAnnotationPlugin = {
    id: 'sCurveAnnotations',
    afterDatasetsDraw(chart) {
      const { ctx, chartArea } = chart;
      const actualMeta = chart.getDatasetMeta(1);
      if (!actualMeta || !actualMeta.data || actualMeta.data.length < 16) return;

      const s4 = actualMeta.data[3];  // S4 (W6): 18.4% vs 26.0%
      const s6 = actualMeta.data[5];  // S6 (W8): 40.2% vs 39.0%
      const s16 = actualMeta.data[15]; // S16: 100.0%

      const compact = chartArea.width < 520;

      // S4 Bottleneck callout (below-right)
      drawCallout(
        ctx,
        s4.x,
        s4.y,
        s4.x + (compact ? -10 : 12),
        s4.y + (compact ? 18 : 22),
        compact ? ['S4 Bottleneck (−7.6%)', '18.4% vs 26.0%'] : ['S4 Bottleneck (−7.6%)', '18.4% vs 26.0% Plan'],
        '#A61B1B',
        '#FEF2F2',
        '#F5C2C2',
        chartArea
      );

      // S6 Recovery callout (above-left)
      drawCallout(
        ctx,
        s6.x,
        s6.y,
        s6.x - (compact ? 75 : 125),
        s6.y - (compact ? 58 : 66),
        compact ? ['S6 Recovery (+1.2%)', '40.2% vs 39.0%'] : ['S6 Recovery (+1.2%)', '40.2% vs 39.0% Plan'],
        '#0B6140',
        '#ECFDF3',
        '#B5E4CC',
        chartArea
      );

      // S16 Close callout (below-left of top-right corner)
      drawCallout(
        ctx,
        s16.x,
        s16.y,
        s16.x - 138,
        s16.y + 24,
        ['S16 Close: 100.0%', 'On-Schedule Delivery'],
        '#0F5C63',
        '#E8F3F4',
        '#B6D3D6',
        chartArea
      );
    }
  };

  function renderWithChartJS(canvas) {
    const ctx = canvas.getContext('2d');
    if (sCurveChart) {
      sCurveChart.destroy();
    }
    sCurveChart = new window.Chart(ctx, {
      type: 'line',
      data: {
        labels: SPRINTS,
        datasets: [
          {
            label: 'Planned (%)',
            data: PLAN_DATA,
            borderColor: '#6B7E8C',
            backgroundColor: 'transparent',
            borderWidth: 2,
            borderDash: [6, 4],
            tension: 0.25,
            pointRadius: 3,
            pointHoverRadius: 5,
            pointBackgroundColor: '#FFFFFF',
            pointBorderColor: '#6B7E8C',
            pointBorderWidth: 1.75
          },
          {
            label: 'Actual Realization (%)',
            data: ACTUAL_DATA,
            borderColor: '#0F5C63',
            backgroundColor: 'rgba(15, 92, 99, 0.08)',
            fill: true,
            borderWidth: 2.75,
            tension: 0.25,
            pointRadius: (context) => ([3, 5, 15].includes(context.dataIndex) ? 5 : 3.25),
            pointHoverRadius: 6,
            pointBackgroundColor: (context) => {
              if (context.dataIndex === 3) return '#A61B1B';
              if (context.dataIndex === 5) return '#0B6140';
              return '#0F5C63';
            },
            pointBorderColor: '#FFFFFF',
            pointBorderWidth: 1.75
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 450 },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0F1B24',
            titleColor: '#FFFFFF',
            bodyColor: '#E3ECEF',
            padding: 10,
            cornerRadius: 4,
            displayColors: true,
            callbacks: {
              title: (items) => `Sprint ${items[0].label.replace('S', '')} (${items[0].label})`,
              afterBody: (items) => {
                const idx = items[0].dataIndex;
                const diff = (ACTUAL_DATA[idx] - PLAN_DATA[idx]).toFixed(1);
                const sign = Number(diff) > 0 ? '+' : '';
                return `\nVariance: ${sign}${diff}%`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            border: { color: '#B9C6D2' },
            ticks: {
              color: '#3B4E5C',
              font: { family: '"Public Sans", system-ui, sans-serif', size: 11.5, weight: '600' }
            }
          },
          y: {
            min: 0,
            max: 108,
            border: { display: false },
            grid: { color: '#E6ECF1' },
            ticks: {
              stepSize: 20,
              color: '#556977',
              font: { family: '"Public Sans", system-ui, sans-serif', size: 11 },
              callback: (v) => (v <= 100 ? `${v}%` : '')
            }
          }
        }
      },
      plugins: [sCurveAnnotationPlugin]
    });
  }

  /* Zero-dependency Canvas 2D fallback so offline / sandboxed prints still render crisp S-Curve */
  function renderCanvasFallback(canvas) {
    const parent = canvas.parentElement;
    const width = Math.max(320, parent.clientWidth || 920);
    const height = Math.max(240, parent.clientHeight || 340);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const pad = { top: 20, right: 24, bottom: 34, left: 46 };
    const area = {
      left: pad.left,
      right: width - pad.right,
      top: pad.top,
      bottom: height - pad.bottom,
      width: width - pad.left - pad.right,
      height: height - pad.top - pad.bottom
    };

    const xAt = (i) => area.left + (i / (SPRINTS.length - 1)) * area.width;
    const yAt = (val) => area.bottom - (val / 108) * area.height;

    // Horizontal grid & Y labels
    ctx.font = '500 11px "Public Sans", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let v = 0; v <= 100; v += 20) {
      const y = yAt(v);
      ctx.beginPath();
      ctx.strokeStyle = v === 0 ? '#B9C6D2' : '#E6ECF1';
      ctx.lineWidth = 1;
      ctx.moveTo(area.left, y);
      ctx.lineTo(area.right, y);
      ctx.stroke();

      ctx.fillStyle = '#556977';
      ctx.fillText(`${v}%`, area.left - 8, y);
    }

    // X labels
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#3B4E5C';
    ctx.font = '600 11px "Public Sans", system-ui, sans-serif';
    SPRINTS.forEach((label, i) => {
      ctx.fillText(label, xAt(i), area.bottom + 10);
    });

    // Actual fill area
    ctx.beginPath();
    ctx.moveTo(xAt(0), area.bottom);
    ACTUAL_DATA.forEach((v, i) => ctx.lineTo(xAt(i), yAt(v)));
    ctx.lineTo(xAt(SPRINTS.length - 1), area.bottom);
    ctx.closePath();
    ctx.fillStyle = 'rgba(15, 92, 99, 0.08)';
    ctx.fill();

    // Planned dashed line
    ctx.beginPath();
    ctx.strokeStyle = '#6B7E8C';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    PLAN_DATA.forEach((v, i) => (i === 0 ? ctx.moveTo(xAt(i), yAt(v)) : ctx.lineTo(xAt(i), yAt(v))));
    ctx.stroke();
    ctx.setLineDash([]);

    // Planned dots
    PLAN_DATA.forEach((v, i) => {
      ctx.beginPath();
      ctx.arc(xAt(i), yAt(v), 3, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#6B7E8C';
      ctx.stroke();
    });

    // Actual solid line
    ctx.beginPath();
    ctx.strokeStyle = '#0F5C63';
    ctx.lineWidth = 2.75;
    ACTUAL_DATA.forEach((v, i) => (i === 0 ? ctx.moveTo(xAt(i), yAt(v)) : ctx.lineTo(xAt(i), yAt(v))));
    ctx.stroke();

    // Actual dots
    ACTUAL_DATA.forEach((v, i) => {
      ctx.beginPath();
      ctx.arc(xAt(i), yAt(v), [3, 5, 15].includes(i) ? 4.8 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = i === 3 ? '#A61B1B' : i === 5 ? '#0B6140' : '#0F5C63';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
    });

    // Callout annotations
    ctx.textAlign = 'left';
    const compact = area.width < 520;
    drawCallout(
      ctx, xAt(3), yAt(ACTUAL_DATA[3]),
      xAt(3) + (compact ? -10 : 12), yAt(ACTUAL_DATA[3]) + 20,
      ['S4 Bottleneck (−7.6%)', '18.4% vs 26.0% Plan'],
      '#A61B1B', '#FEF2F2', '#F5C2C2', area
    );
    drawCallout(
      ctx, xAt(5), yAt(ACTUAL_DATA[5]),
      xAt(5) - (compact ? 75 : 130), yAt(ACTUAL_DATA[5]) - 64,
      ['S6 Recovery (+1.2%)', '40.2% vs 39.0% Plan'],
      '#0B6140', '#ECFDF3', '#B5E4CC', area
    );
    drawCallout(
      ctx, xAt(15), yAt(ACTUAL_DATA[15]),
      xAt(15) - 142, yAt(ACTUAL_DATA[15]) + 24,
      ['S16 Close: 100.0%', 'On-Schedule Delivery'],
      '#0F5C63', '#E8F3F4', '#B6D3D6', area
    );
  }

  function initSCurve() {
    const canvas = document.getElementById('delovaSCurve');
    if (!canvas) return;
    if (typeof window.Chart === 'function') {
      renderWithChartJS(canvas);
    } else {
      renderCanvasFallback(canvas);
    }
  }

  /* ========================================================================
     2. Accessible Lightbox with 100% Inspect Zoom & Keyboard Navigation
     ======================================================================== */
  function initLightbox() {
    const triggers = Array.from(document.querySelectorAll('[data-lightbox]'));
    const lightbox = document.getElementById('lightbox');
    const captionEl = document.getElementById('lightboxCaption');
    const stageEl = document.getElementById('lightboxStage');
    const zoomBtn = document.getElementById('lightboxZoomBtn');
    const prevBtn = document.getElementById('lightboxPrevBtn');
    const nextBtn = document.getElementById('lightboxNextBtn');
    const closeBtn = document.getElementById('lightboxCloseBtn');

    if (!lightbox || !stageEl || triggers.length === 0) return;

    let imgEl = null;
    let activeIndex = 0;
    let lastFocused = null;

    function showIndex(idx) {
      activeIndex = (idx + triggers.length) % triggers.length;
      const trigger = triggers[activeIndex];
      const src = trigger.getAttribute('data-lightbox');
      const caption = trigger.getAttribute('data-caption') || '';
      const thumbImg = trigger.querySelector('img');

      if (!imgEl) {
        imgEl = document.createElement('img');
        imgEl.id = 'lightboxImg';
        stageEl.appendChild(imgEl);
      }

      imgEl.src = src;
      imgEl.alt = thumbImg ? thumbImg.alt : caption;
      captionEl.textContent = `${activeIndex + 1} / ${triggers.length} | ${caption}`;
      setZoom(false);
    }

    function setZoom(zoomed) {
      stageEl.classList.toggle('is-zoomed', zoomed);
      zoomBtn.setAttribute('aria-pressed', String(zoomed));
      zoomBtn.textContent = zoomed ? 'Fit to Screen' : '100% Inspect';
      stageEl.scrollTop = 0;
      stageEl.scrollLeft = 0;
    }

    function openLightbox(idx, triggerEl) {
      lastFocused = triggerEl;
      showIndex(idx);
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    }

    function closeLightbox() {
      lightbox.hidden = true;
      document.body.style.overflow = '';
      setZoom(false);
      if (lastFocused) {
        lastFocused.focus();
        lastFocused = null;
      }
    }

    triggers.forEach((btn, idx) => {
      btn.addEventListener('click', () => openLightbox(idx, btn));
    });

    zoomBtn.addEventListener('click', () => {
      const next = zoomBtn.getAttribute('aria-pressed') !== 'true';
      setZoom(next);
    });

    prevBtn.addEventListener('click', () => showIndex(activeIndex - 1));
    nextBtn.addEventListener('click', () => showIndex(activeIndex + 1));
    closeBtn.addEventListener('click', closeLightbox);

    lightbox.addEventListener('click', (e) => {
      if (e.target && e.target.getAttribute('data-close') === 'true') {
        closeLightbox();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        showIndex(activeIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        showIndex(activeIndex - 1);
      }
    });
  }

  /* ========================================================================
     3. Print-to-PDF Controls & Scroll Spy
     ======================================================================== */
  function initPrint() {
    const printButtons = [
      document.getElementById('printBtn'),
      document.getElementById('printBtnFooter')
    ].filter(Boolean);

    printButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        window.print();
      });
    });

    window.addEventListener('beforeprint', () => {
      if (sCurveChart) {
        sCurveChart.resize();
      } else {
        const canvas = document.getElementById('delovaSCurve');
        if (canvas) renderCanvasFallback(canvas);
      }
    });

    window.addEventListener('afterprint', () => {
      if (sCurveChart) {
        sCurveChart.resize();
      } else {
        const canvas = document.getElementById('delovaSCurve');
        if (canvas) renderCanvasFallback(canvas);
      }
    });
  }

  function initScrollSpy() {
    const links = Array.from(document.querySelectorAll('.site-nav a')).filter((a) => {
      const href = a.getAttribute('href') || '';
      return href.startsWith('#');
    });
    const sections = links
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    if (!('IntersectionObserver' in window) || sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = `#${entry.target.id}`;
            links.forEach((link) => {
              link.setAttribute('aria-current', link.getAttribute('href') === id ? 'true' : 'false');
            });
          }
        });
      },
      { rootMargin: '-25% 0px -65% 0px', threshold: 0 }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  /* ========================================================================
     Boot
     ======================================================================== */
  window.addEventListener('DOMContentLoaded', () => {
    initSCurve();
    initLightbox();
    initPrint();
    initScrollSpy();
  });

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    if (sCurveChart) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const canvas = document.getElementById('delovaSCurve');
      if (canvas) renderCanvasFallback(canvas);
    }, 150);
  });
})();
