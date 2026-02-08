/* ═══════════════════════════════════════════════════════
   CollatzPrime — Canvas Visualizer
   Draws trajectories, heatmaps, trees, distributions.
   ═══════════════════════════════════════════════════════ */

const Visualizer = (() => {

  const COLORS = {
    bg: '#12121a',
    grid: '#1e1e2e',
    gridLabel: '#5a5a72',
    axis: '#3a3a55',
    accent: '#7c6aff',
    accentBright: '#9d8cff',
    green: '#4ade80',
    red: '#f87171',
    orange: '#fb923c',
    cyan: '#22d3ee',
    yellow: '#fbbf24',
    pink: '#f472b6',
    text: '#e8e8f0',
    textDim: '#8888a0',
    palette: [
      '#7c6aff', '#22d3ee', '#4ade80', '#fb923c',
      '#f472b6', '#fbbf24', '#a78bfa', '#34d399',
      '#f87171', '#60a5fa'
    ]
  };

  function setupCanvas(canvas) {
    const parent = canvas.parentElement;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(rect.width, 400);
    const h = Math.max(rect.height, 300);
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  // ─── Draw Grid + Axes ───
  function drawGrid(ctx, w, h, padding, xRange, yRange, opts = {}) {
    const { logY = false, xLabel = '', yLabel = '' } = opts;
    const plotW = w - padding.left - padding.right;
    const plotH = h - padding.top - padding.bottom;

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, w, h);

    // Grid lines
    const xTicks = 8;
    const yTicks = 6;

    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillStyle = COLORS.gridLabel;
    ctx.textAlign = 'center';

    // Vertical grid + x labels
    for (let i = 0; i <= xTicks; i++) {
      const x = padding.left + (plotW * i / xTicks);
      ctx.beginPath();
      ctx.moveTo(x, padding.top);
      ctx.lineTo(x, h - padding.bottom);
      ctx.stroke();

      const val = xRange[0] + (xRange[1] - xRange[0]) * i / xTicks;
      ctx.fillText(formatNum(val), x, h - padding.bottom + 16);
    }

    // Horizontal grid + y labels
    ctx.textAlign = 'right';
    for (let i = 0; i <= yTicks; i++) {
      const y = h - padding.bottom - (plotH * i / yTicks);
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(w - padding.right, y);
      ctx.stroke();

      let val;
      if (logY) {
        val = Math.exp(yRange[0] + (yRange[1] - yRange[0]) * i / yTicks);
        ctx.fillText(formatNum(val), padding.left - 8, y + 4);
      } else {
        val = yRange[0] + (yRange[1] - yRange[0]) * i / yTicks;
        ctx.fillText(formatNum(val), padding.left - 8, y + 4);
      }
    }

    // Axis lines
    ctx.strokeStyle = COLORS.axis;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padding.left, padding.top);
    ctx.lineTo(padding.left, h - padding.bottom);
    ctx.lineTo(w - padding.right, h - padding.bottom);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '12px "Inter", sans-serif';
    ctx.textAlign = 'center';
    if (xLabel) ctx.fillText(xLabel, padding.left + plotW / 2, h - 4);

    ctx.save();
    ctx.translate(14, padding.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    if (yLabel) ctx.fillText(yLabel, 0, 0);
    ctx.restore();

    return { plotW, plotH, padding };
  }

  function formatNum(n) {
    if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(1) + 'B';
    if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e4) return (n / 1e3).toFixed(1) + 'K';
    if (Math.abs(n) >= 100) return Math.round(n).toString();
    if (Number.isInteger(n)) return n.toString();
    return n.toFixed(1);
  }

  // ─── Plot Trajectory ───
  function drawTrajectory(canvas, sequences, scale = 'log') {
    const { ctx, w, h } = setupCanvas(canvas);
    const padding = { top: 20, right: 30, bottom: 40, left: 70 };
    const logY = scale === 'log';

    const maxLen = Math.max(...sequences.map(s => s.length));
    let allVals = sequences.flat();
    if (logY) allVals = allVals.map(v => Math.log(Math.max(v, 1)));

    const yMin = logY ? 0 : 0;
    const yMax = Math.max(...allVals) * 1.05;

    drawGrid(ctx, w, h, padding, [0, maxLen - 1], [yMin, yMax], {
      logY, xLabel: 'Step', yLabel: logY ? 'Value (log scale)' : 'Value'
    });

    const plotW = w - padding.left - padding.right;
    const plotH = h - padding.top - padding.bottom;

    sequences.forEach((seq, si) => {
      const color = COLORS.palette[si % COLORS.palette.length];
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();

      seq.forEach((val, i) => {
        const x = padding.left + (i / (maxLen - 1 || 1)) * plotW;
        const yVal = logY ? Math.log(Math.max(val, 1)) : val;
        const y = h - padding.bottom - ((yVal - yMin) / (yMax - yMin || 1)) * plotH;

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Start point dot
      ctx.fillStyle = color;
      ctx.globalAlpha = 1;
      ctx.beginPath();
      const startY = logY ? Math.log(Math.max(seq[0], 1)) : seq[0];
      ctx.arc(
        padding.left,
        h - padding.bottom - ((startY - yMin) / (yMax - yMin || 1)) * plotH,
        5, 0, Math.PI * 2
      );
      ctx.fill();

      // Label
      ctx.fillStyle = color;
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`n=${seq[0]}`, padding.left + 10, h - padding.bottom - ((startY - yMin) / (yMax - yMin || 1)) * plotH - 8);
    });

    ctx.globalAlpha = 1;
  }

  // ─── Stopping Time Scatter / Histogram ───
  function drawStoppingTimes(canvas, data, mode = 'scatter') {
    const { ctx, w, h } = setupCanvas(canvas);
    const padding = { top: 20, right: 30, bottom: 40, left: 70 };

    if (mode === 'scatter') {
      const xMax = Math.max(...data.map(d => d.n));
      const yMax = Math.max(...data.map(d => d.steps)) * 1.05;

      drawGrid(ctx, w, h, padding, [1, xMax], [0, yMax], {
        xLabel: 'Starting Number', yLabel: 'Steps to reach 1'
      });

      const plotW = w - padding.left - padding.right;
      const plotH = h - padding.top - padding.bottom;

      data.forEach(d => {
        const x = padding.left + ((d.n - 1) / (xMax - 1 || 1)) * plotW;
        const y = h - padding.bottom - (d.steps / yMax) * plotH;
        // Color by parity of starting number
        ctx.fillStyle = d.n % 2 === 0 ? COLORS.cyan + '60' : COLORS.accent + '60';
        ctx.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
      });

    } else {
      // Histogram
      const steps = data.map(d => d.steps);
      const maxStep = Math.max(...steps);
      const bins = Math.min(80, maxStep + 1);
      const binWidth = (maxStep + 1) / bins;
      const counts = new Array(bins).fill(0);
      for (const s of steps) {
        const bin = Math.min(Math.floor(s / binWidth), bins - 1);
        counts[bin]++;
      }
      const maxCount = Math.max(...counts);

      drawGrid(ctx, w, h, padding, [0, maxStep], [0, maxCount], {
        xLabel: 'Steps to reach 1', yLabel: 'Count'
      });

      const plotW = w - padding.left - padding.right;
      const plotH = h - padding.top - padding.bottom;
      const barW = plotW / bins;

      counts.forEach((count, i) => {
        const x = padding.left + i * barW;
        const barH = (count / maxCount) * plotH;
        const gradient = ctx.createLinearGradient(x, h - padding.bottom, x, h - padding.bottom - barH);
        gradient.addColorStop(0, COLORS.accent + 'cc');
        gradient.addColorStop(1, COLORS.accentBright + 'cc');
        ctx.fillStyle = gradient;
        ctx.fillRect(x + 1, h - padding.bottom - barH, barW - 2, barH);
      });
    }
  }

  // ─── Inverse Tree ───
  function drawTree(canvas, nodes) {
    const { ctx, w, h } = setupCanvas(canvas);
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, w, h);

    if (!nodes.length) return;

    const maxDepth = Math.max(...nodes.map(n => n.depth));
    const padding = { top: 40, bottom: 40, left: 40, right: 40 };
    const plotW = w - padding.left - padding.right;
    const plotH = h - padding.top - padding.bottom;

    // Layout: group by depth, distribute horizontally
    const byDepth = {};
    for (const node of nodes) {
      if (!byDepth[node.depth]) byDepth[node.depth] = [];
      byDepth[node.depth].push(node);
    }

    // Assign positions
    const positions = {};
    for (let d = 0; d <= maxDepth; d++) {
      const layer = byDepth[d] || [];
      const y = padding.top + (d / (maxDepth || 1)) * plotH;
      layer.forEach((node, i) => {
        const x = padding.left + ((i + 0.5) / (layer.length || 1)) * plotW;
        positions[node.id] = { x, y };
      });
    }

    // Draw edges
    ctx.lineWidth = 1;
    for (const node of nodes) {
      if (node.parent !== null && positions[node.parent] && positions[node.id]) {
        const from = positions[node.parent];
        const to = positions[node.id];
        ctx.strokeStyle = node.type === 'triple' ? COLORS.orange + '60' : COLORS.accent + '40';
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        // Curved line
        const midY = (from.y + to.y) / 2;
        ctx.bezierCurveTo(from.x, midY, to.x, midY, to.x, to.y);
        ctx.stroke();
      }
    }

    // Draw nodes
    for (const node of nodes) {
      const pos = positions[node.id];
      if (!pos) continue;

      const radius = Math.max(3, 14 - node.depth);
      const isRoot = node.depth === 0;

      // Node circle
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
      if (isRoot) {
        ctx.fillStyle = COLORS.cyan;
        ctx.shadowColor = COLORS.cyan;
        ctx.shadowBlur = 12;
      } else if (node.type === 'triple') {
        ctx.fillStyle = COLORS.orange;
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = COLORS.accent;
        ctx.shadowBlur = 0;
      }
      ctx.fill();
      ctx.shadowBlur = 0;

      // Label (only for first few depths)
      if (node.depth <= 6 || nodes.length < 200) {
        ctx.fillStyle = COLORS.text;
        ctx.font = `${Math.max(8, 12 - node.depth)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(node.value, pos.x, pos.y - radius - 4);
      }
    }

    // Legend
    ctx.font = '12px "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.accent;
    ctx.fillRect(w - 170, 15, 10, 10);
    ctx.fillStyle = COLORS.text;
    ctx.fillText('×2 (doubling)', w - 155, 24);
    ctx.fillStyle = COLORS.orange;
    ctx.fillRect(w - 170, 32, 10, 10);
    ctx.fillStyle = COLORS.text;
    ctx.fillText('(n-1)/3 (triple)', w - 155, 41);
  }

  // ─── Syracuse Valuation Plot ───
  function drawSyracuse(canvas, sequence) {
    const { ctx, w, h } = setupCanvas(canvas);
    const padding = { top: 20, right: 30, bottom: 40, left: 70 };

    const values = sequence.map(s => s.value || s.next || 1);
    const logValues = values.map(v => Math.log(Math.max(v, 1)));
    const yMax = Math.max(...logValues) * 1.05;

    drawGrid(ctx, w, h, padding, [0, values.length - 1], [0, yMax], {
      logY: true, xLabel: 'Syracuse Step (odd → odd)', yLabel: 'Value (log scale)'
    });

    const plotW = w - padding.left - padding.right;
    const plotH = h - padding.top - padding.bottom;

    // Trend line (expected decay)
    ctx.strokeStyle = COLORS.green + '40';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    const startLog = logValues[0];
    const decay = Math.log(3) - 2 * Math.log(2); // ≈ -0.288
    for (let i = 0; i < values.length; i++) {
      const x = padding.left + (i / (values.length - 1 || 1)) * plotW;
      const expected = Math.max(startLog + decay * i, 0);
      const y = h - padding.bottom - (expected / yMax) * plotH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Actual trajectory
    ctx.strokeStyle = COLORS.cyan;
    ctx.lineWidth = 2;
    ctx.beginPath();
    logValues.forEach((lv, i) => {
      const x = padding.left + (i / (values.length - 1 || 1)) * plotW;
      const y = h - padding.bottom - (lv / yMax) * plotH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Points colored by valuation
    sequence.forEach((s, i) => {
      if (i === 0) return;
      const x = padding.left + (i / (values.length - 1 || 1)) * plotW;
      const lv = logValues[i];
      const y = h - padding.bottom - (lv / yMax) * plotH;
      const v = s.valuation || 1;

      ctx.beginPath();
      ctx.arc(x, y, Math.min(v + 2, 8), 0, Math.PI * 2);
      ctx.fillStyle = v >= 3 ? COLORS.green : v >= 2 ? COLORS.yellow : COLORS.orange;
      ctx.globalAlpha = 0.8;
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    // Legend
    ctx.font = '11px "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.cyan;
    ctx.fillText('— Actual trajectory', padding.left + 10, padding.top + 16);
    ctx.fillStyle = COLORS.green + '80';
    ctx.fillText('--- Expected decay (log3 - 2·log2)', padding.left + 10, padding.top + 32);
  }

  // ─── Density: Valuation Distribution ───
  function drawValuationDist(canvas, vDist) {
    const { ctx, w, h } = setupCanvas(canvas);
    const padding = { top: 30, right: 30, bottom: 40, left: 70 };

    const maxV = vDist.length;
    const maxY = Math.max(...vDist.map(d => Math.max(d.observed, d.expected))) * 1.2;

    drawGrid(ctx, w, h, padding, [0, maxV], [0, maxY], {
      xLabel: '2-adic valuation v', yLabel: 'Probability'
    });

    const plotW = w - padding.left - padding.right;
    const plotH = h - padding.top - padding.bottom;
    const barW = plotW / maxV;

    vDist.forEach((d, i) => {
      const x = padding.left + i * barW;

      // Expected (theoretical)
      const expH = (d.expected / maxY) * plotH;
      ctx.fillStyle = COLORS.green + '40';
      ctx.fillRect(x + 2, h - padding.bottom - expH, barW / 2 - 2, expH);

      // Observed
      const obsH = (d.observed / maxY) * plotH;
      ctx.fillStyle = COLORS.accent + 'cc';
      ctx.fillRect(x + barW / 2, h - padding.bottom - obsH, barW / 2 - 2, obsH);
    });

    // Title
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 13px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('2-adic Valuation Distribution of 3n+1', w / 2, 18);

    // Legend
    ctx.font = '11px "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.green + '80';
    ctx.fillRect(w - 200, 8, 10, 10);
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText('Expected (geometric)', w - 186, 17);
    ctx.fillStyle = COLORS.accent;
    ctx.fillRect(w - 200, 24, 10, 10);
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText('Observed', w - 186, 33);
  }

  // ─── Density: Excursion Ratios ───
  function drawExcursionDist(canvas, ratios) {
    const { ctx, w, h } = setupCanvas(canvas);
    const padding = { top: 30, right: 30, bottom: 40, left: 70 };

    // Log-histogram of excursion ratios
    const logRatios = ratios.map(r => Math.log10(Math.max(r, 0.01)));
    const minLR = Math.min(...logRatios);
    const maxLR = Math.max(...logRatios);
    const bins = 60;
    const binW = (maxLR - minLR) / bins;
    const counts = new Array(bins).fill(0);
    for (const lr of logRatios) {
      const bin = Math.min(Math.floor((lr - minLR) / binW), bins - 1);
      if (bin >= 0) counts[bin]++;
    }
    const maxCount = Math.max(...counts);

    drawGrid(ctx, w, h, padding, [minLR, maxLR], [0, maxCount], {
      xLabel: 'log₁₀(peak / start)', yLabel: 'Count'
    });

    const plotW = w - padding.left - padding.right;
    const plotH = h - padding.top - padding.bottom;
    const bW = plotW / bins;

    counts.forEach((count, i) => {
      const x = padding.left + i * bW;
      const barH = (count / maxCount) * plotH;
      const t = i / bins;
      ctx.fillStyle = `hsl(${260 + t * 60}, 70%, 60%)`;
      ctx.globalAlpha = 0.8;
      ctx.fillRect(x + 1, h - padding.bottom - barH, bW - 2, barH);
    });
    ctx.globalAlpha = 1;

    // Mark ratio = 1 line
    const oneX = padding.left + ((0 - minLR) / (maxLR - minLR)) * plotW;
    ctx.strokeStyle = COLORS.red + 'aa';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(oneX, padding.top);
    ctx.lineTo(oneX, h - padding.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = COLORS.red;
    ctx.font = '11px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('peak = start', oneX, padding.top - 4);

    // Title
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 13px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Peak Excursion Distribution', w / 2, 18);
  }

  return {
    COLORS,
    setupCanvas,
    drawTrajectory,
    drawStoppingTimes,
    drawTree,
    drawSyracuse,
    drawValuationDist,
    drawExcursionDist
  };

})();
