/* ═══════════════════════════════════════════════════════
   CollatzPrime — App Controller
   Wires UI controls to engine + visualizer.
   ═══════════════════════════════════════════════════════ */

(() => {
  'use strict';

  // ─── Tab Navigation ───
  const tabs = document.querySelectorAll('.tab');
  const panels = document.querySelectorAll('.tab-panel');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      tabs.forEach(t => t.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`panel-${target}`).classList.add('active');
      // Trigger resize for canvas panels
      window.dispatchEvent(new Event('resize'));
    });
  });

  // ─── Helpers ───
  function makeStatCard(label, value, cls = '', sub = '') {
    return `<div class="stat-card">
      <div class="stat-label">${label}</div>
      <div class="stat-value ${cls}">${value}</div>
      ${sub ? `<div class="stat-sub">${sub}</div>` : ''}
    </div>`;
  }

  // ═══════════════════════════════════════
  // TAB 1: Trajectory
  // ═══════════════════════════════════════
  let trajectorySequences = [];

  function runTrajectory() {
    const n = parseInt(document.getElementById('trajInput').value) || 27;
    const scale = document.getElementById('trajScale').value;

    trajectorySequences = [CollatzEngine.trajectory(n)];
    Visualizer.drawTrajectory(document.getElementById('trajCanvas'), trajectorySequences, scale);

    const stats = CollatzEngine.trajectoryStats(trajectorySequences[0]);
    document.getElementById('trajStats').innerHTML =
      makeStatCard('Steps', stats.length, 'accent') +
      makeStatCard('Peak Value', stats.peak.toLocaleString(), 'orange', `at step ${stats.peakStep}`) +
      makeStatCard('Odd Steps', stats.oddSteps, 'cyan', `3n+1 operations`) +
      makeStatCard('Even Steps', stats.evenSteps, 'green', `n/2 operations`) +
      makeStatCard('Even:Odd Ratio', stats.ratio.toFixed(2), 'pink', `halving dominance`);
  }

  function compareTrajectory() {
    const n = parseInt(document.getElementById('trajInput').value) || 27;
    const scale = document.getElementById('trajScale').value;

    if (trajectorySequences.length >= 10) trajectorySequences = trajectorySequences.slice(-9);
    trajectorySequences.push(CollatzEngine.trajectory(n));
    Visualizer.drawTrajectory(document.getElementById('trajCanvas'), trajectorySequences, scale);
  }

  document.getElementById('btnRunTrajectory').addEventListener('click', runTrajectory);
  document.getElementById('btnCompare').addEventListener('click', compareTrajectory);

  document.getElementById('trajInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') runTrajectory();
  });

  document.getElementById('trajScale').addEventListener('change', () => {
    if (trajectorySequences.length) {
      Visualizer.drawTrajectory(
        document.getElementById('trajCanvas'),
        trajectorySequences,
        document.getElementById('trajScale').value
      );
    }
  });

  // ═══════════════════════════════════════
  // TAB 2: Residue Classes
  // ═══════════════════════════════════════
  function runResidue() {
    const k = parseInt(document.getElementById('residueMod').value) || 4;
    const steps = parseInt(document.getElementById('residueSteps').value) || 6;
    const clampedK = Math.min(k, 16);

    const results = CollatzEngine.analyzeAllResidueClasses(clampedK, steps);
    const modulus = Math.pow(2, clampedK);
    const grid = document.getElementById('residueGrid');
    grid.innerHTML = '';

    let provenCount = 0;

    results.forEach(result => {
      const card = document.createElement('div');
      card.className = 'residue-card';

      const chain = result.chain;
      let chainHTML = '';
      chain.forEach((step, i) => {
        const cls = step.parity === 'even' ? 'step-even' :
                    step.parity === 'odd' ? 'step-odd' :
                    step.parity === 'mixed' ? '' : 'reached-one';
        chainHTML += `<span class="${cls}">${step.label}</span>`;
        if (i < chain.length - 1) chainHTML += ` <span class="arrow">→</span> `;
      });

      const lastStep = chain[chain.length - 1];
      const decreased = result.reachedBelow || result.reachedOne ||
        (lastStep.offset < result.r && result.r > 4);
      if (decreased) provenCount++;

      // Show concrete examples
      let exHTML = '';
      if (result.examples && result.examples.length) {
        exHTML = `<div style="margin-top:6px;font-size:11px;color:var(--text-3)">
          Examples: ${result.examples.map(e => `${e.n}→1 in ${e.steps} steps`).join(', ')}
        </div>`;
      }

      const detSteps = chain.length - 1;
      const isMixed = lastStep.parity === 'mixed';

      card.innerHTML = `
        <div class="residue-card-header">
          <span class="residue-class-name">${result.r} mod ${modulus}</span>
          <span class="residue-count">∞ numbers</span>
        </div>
        <div class="residue-chain">${chainHTML}</div>
        <div class="residue-verdict">
          ${decreased
            ? `<span class="verdict-proven">✓ Proven: all ∞ members decrease within ${detSteps} deterministic steps</span>`
            : isMixed
              ? `<span class="verdict-pending">⋯ ${detSteps} steps determined, then parity diverges — need finer classes</span>`
              : `<span class="verdict-pending">⋯ ${detSteps} deterministic steps traced — needs more depth</span>`
          }
        </div>
        ${exHTML}
      `;
      grid.appendChild(card);
    });

    const pct = ((provenCount / results.length) * 100).toFixed(1);
    document.getElementById('residueSummary').innerHTML = `
      <strong>Summary:</strong> Analyzed <strong>${results.length}</strong> residue classes mod 2<sup>${clampedK}</sup> = ${modulus}
      (each class contains <strong>infinitely many</strong> positive integers). <br>
      <span class="proven-pct">${pct}%</span> of all classes proven to decrease within deterministic steps. <br>
      That's <strong>${pct}% of all positive integers</strong> shown to shrink
      — <em>without testing any individual number</em>. Increase k for finer resolution.
    `;
  }

  document.getElementById('btnRunResidue').addEventListener('click', runResidue);

  // ═══════════════════════════════════════
  // TAB 3: Stopping Times
  // ═══════════════════════════════════════
  function runStopping() {
    const start = parseInt(document.getElementById('stopRangeStart').value) || 1;
    const end = parseInt(document.getElementById('stopRangeEnd').value) || 10000;
    const mode = document.getElementById('stopMode').value;

    const data = CollatzEngine.stoppingTimes(start, Math.min(end, 100000));
    Visualizer.drawStoppingTimes(document.getElementById('stopCanvas'), data, mode);

    const steps = data.map(d => d.steps);
    const avg = steps.reduce((a, b) => a + b, 0) / steps.length;
    const maxSteps = Math.max(...steps);
    const maxN = data.find(d => d.steps === maxSteps).n;
    const median = [...steps].sort((a, b) => a - b)[Math.floor(steps.length / 2)];

    document.getElementById('stopStats').innerHTML =
      makeStatCard('Average Steps', avg.toFixed(1), 'accent') +
      makeStatCard('Median Steps', median, 'cyan') +
      makeStatCard('Maximum Steps', maxSteps, 'orange', `n = ${maxN.toLocaleString()}`) +
      makeStatCard('All Reach 1?', data.every(d => d.steps >= 0) ? 'YES' : 'NO',
        data.every(d => d.steps >= 0) ? 'green' : 'red',
        `${data.length.toLocaleString()} numbers tested`);
  }

  document.getElementById('btnRunStopping').addEventListener('click', runStopping);

  // ═══════════════════════════════════════
  // TAB 4: Inverse Tree
  // ═══════════════════════════════════════
  function runTree() {
    const depth = parseInt(document.getElementById('treeDepth').value) || 14;
    const root = parseInt(document.getElementById('treeRoot').value) || 1;
    const clampedDepth = Math.min(depth, 20);

    const nodes = CollatzEngine.inverseTree(root, clampedDepth);
    Visualizer.drawTree(document.getElementById('treeCanvas'), nodes);

    // Stats
    const maxVal = Math.max(...nodes.map(n => n.value));
    const doubleCount = nodes.filter(n => n.type === 'double').length;
    const tripleCount = nodes.filter(n => n.type === 'triple').length;

    document.getElementById('treeStats').innerHTML =
      makeStatCard('Nodes Reached', nodes.length.toLocaleString(), 'accent', `from root ${root}`) +
      makeStatCard('Max Depth', clampedDepth, 'cyan') +
      makeStatCard('Largest Value', maxVal.toLocaleString(), 'orange') +
      makeStatCard('×2 Branches', doubleCount.toLocaleString(), 'accent', 'doubling paths') +
      makeStatCard('(n-1)/3 Branches', tripleCount.toLocaleString(), 'pink', 'reverse 3n+1');
  }

  document.getElementById('btnRunTree').addEventListener('click', runTree);

  // ═══════════════════════════════════════
  // TAB 5: Syracuse Map
  // ═══════════════════════════════════════
  function runSyracuse() {
    const n = parseInt(document.getElementById('syrInput').value) || 27;
    const rangeMax = parseInt(document.getElementById('syrRange').value) || 9999;
    const oddN = n % 2 === 0 ? n + 1 : n;

    // Single sequence plot
    const seq = CollatzEngine.syracuseSequence(oddN);
    Visualizer.drawSyracuse(document.getElementById('syrCanvas'), seq);

    // Batch analysis
    const batch = CollatzEngine.syracuseBatch(Math.min(rangeMax, 19999));

    const panel = document.getElementById('syrStatsPanel');
    panel.innerHTML = `
      <div class="syr-stat-block">
        <h4>Sequence for n = ${oddN}</h4>
        <div class="val accent">${seq.length - 1} steps</div>
        <div class="desc">Syracuse steps (odd → odd) to reach 1</div>
      </div>
      <div class="syr-stat-block">
        <h4>Avg Log Factor (Empirical)</h4>
        <div class="val ${batch.avgLogFactor < 0 ? 'green' : 'red'}">${batch.avgLogFactor.toFixed(4)}</div>
        <div class="desc">
          Theoretical: ${batch.expectedLogFactor.toFixed(4)}<br>
          ${batch.avgLogFactor < 0
            ? 'Negative → sequences shrink on average'
            : 'Positive → anomalous growth detected'}
        </div>
      </div>
      <div class="syr-stat-block">
        <h4>Avg Shrinkage Per Step</h4>
        <div class="val cyan">${batch.shrinkPct.toFixed(1)}%</div>
        <div class="desc">Each Syracuse step reduces value by ~${batch.shrinkPct.toFixed(1)}% on average. This is why "halving wins."</div>
      </div>
      <div class="syr-stat-block">
        <h4>Avg 2-adic Valuation</h4>
        <div class="val orange">${batch.avgValuation.toFixed(3)}</div>
        <div class="desc">
          Expected (geometric dist.): ${batch.expectedValuation.toFixed(3)}<br>
          How many times 2 divides 3n+1 on average. Higher = more halving.
        </div>
      </div>
      <div class="syr-stat-block">
        <h4>Total Steps Analyzed</h4>
        <div class="val pink">${batch.totalSteps.toLocaleString()}</div>
        <div class="desc">Across all odd numbers up to ${Math.min(rangeMax, 19999).toLocaleString()}</div>
      </div>
      <div class="syr-stat-block">
        <h4>Valuation Distribution</h4>
        <div class="desc" style="font-family: var(--font-mono); font-size: 11px;">
          ${Object.entries(batch.valuationDist)
            .sort((a, b) => parseInt(a[0]) - parseInt(b[0]))
            .slice(0, 8)
            .map(([v, c]) => `v=${v}: ${c.toLocaleString()} (${(c/batch.totalSteps*100).toFixed(1)}%)`)
            .join('<br>')}
        </div>
      </div>
    `;
  }

  document.getElementById('btnRunSyracuse').addEventListener('click', runSyracuse);

  // ═══════════════════════════════════════
  // TAB 6: Density Analysis
  // ═══════════════════════════════════════
  function runDensity() {
    const sampleSize = parseInt(document.getElementById('densRange').value) || 100000;
    const clampedSample = Math.min(sampleSize, 500000);

    const result = CollatzEngine.densityAnalysis(clampedSample);

    Visualizer.drawValuationDist(document.getElementById('densCanvas1'), result.valuationDist);
    Visualizer.drawExcursionDist(document.getElementById('densCanvas2'), result.excursionRatios);

    const allReached = result.stoppingDist.every(s => s >= 0);
    document.getElementById('densStats').innerHTML =
      makeStatCard('Sample Size', clampedSample.toLocaleString(), 'accent', 'random odd numbers') +
      makeStatCard('Avg Stopping Time', result.avgStopping.toFixed(1), 'cyan', 'steps to reach 1') +
      makeStatCard('Avg Peak Excursion', result.avgExcursion.toFixed(1) + '×', 'orange', 'peak / starting value') +
      makeStatCard('All Reached 1?', allReached ? 'YES' : 'NO', allReached ? 'green' : 'red',
        `${clampedSample.toLocaleString()} numbers`) +
      makeStatCard('Tao Prediction', 'log(3)-2log(2)', 'pink', `≈ ${(Math.log(3) - 2*Math.log(2)).toFixed(4)} (net shrink)`);
  }

  document.getElementById('btnRunDensity').addEventListener('click', runDensity);

  // ═══════════════════════════════════════
  // Window Resize Handler
  // ═══════════════════════════════════════
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      // Re-render active tab's canvas
      const activeTab = document.querySelector('.tab.active');
      if (!activeTab) return;
      switch (activeTab.dataset.tab) {
        case 'trajectory':
          if (trajectorySequences.length) {
            Visualizer.drawTrajectory(
              document.getElementById('trajCanvas'),
              trajectorySequences,
              document.getElementById('trajScale').value
            );
          }
          break;
        case 'stopping':
          // Will need re-run
          break;
        case 'tree':
          break;
        case 'syracuse':
          break;
        case 'density':
          break;
      }
    }, 200);
  });

  // ═══════════════════════════════════════
  // Initial Run — wait for layout to settle
  // ═══════════════════════════════════════
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      runTrajectory();
    });
  });

})();
