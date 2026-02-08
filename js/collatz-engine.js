/* ═══════════════════════════════════════════════════════
   CollatzPrime — Core Engine
   Pure computation: sequences, residue classes, trees,
   Syracuse map, density analysis.
   ═══════════════════════════════════════════════════════ */

const CollatzEngine = (() => {

  // ─── Basic Collatz sequence ───
  function trajectory(n) {
    if (n < 1) return [];
    const seq = [n];
    let current = n;
    const limit = 1_000_000; // safety
    let steps = 0;
    while (current !== 1 && steps < limit) {
      if (current % 2 === 0) {
        current = current / 2;
      } else {
        current = 3 * current + 1;
      }
      seq.push(current);
      steps++;
    }
    return seq;
  }

  // ─── Stopping time (steps to reach 1) ───
  function stoppingTime(n) {
    if (n <= 0) return -1;
    if (n === 1) return 0;
    let current = n;
    let steps = 0;
    const limit = 100_000_000;
    while (current !== 1 && steps < limit) {
      current = current % 2 === 0 ? current / 2 : 3 * current + 1;
      steps++;
    }
    return current === 1 ? steps : -1;
  }

  // ─── Batch stopping times ───
  function stoppingTimes(start, end) {
    const results = [];
    for (let n = start; n <= end; n++) {
      results.push({ n, steps: stoppingTime(n) });
    }
    return results;
  }

  // ─── Trajectory stats ───
  function trajectoryStats(seq) {
    if (!seq.length) return {};
    const max = Math.max(...seq);
    const maxIdx = seq.indexOf(max);
    let oddSteps = 0, evenSteps = 0;
    for (let i = 0; i < seq.length - 1; i++) {
      if (seq[i] % 2 === 0) evenSteps++;
      else oddSteps++;
    }
    return {
      start: seq[0],
      length: seq.length - 1,
      peak: max,
      peakStep: maxIdx,
      oddSteps,
      evenSteps,
      ratio: evenSteps / (oddSteps || 1)
    };
  }

  // ─── Residue Class Analysis ───
  // For numbers ≡ r (mod 2^k), the last k binary digits are known.
  // This fully determines the first several Collatz steps (we know
  // whether each intermediate value is even or odd). We trace these
  // "deterministic" steps, which proves behavior for the ENTIRE
  // infinite class simultaneously.
  //
  // Method: represent the class as { a, b } meaning all numbers of
  // the form a*t + b for t = 0, 1, 2, ... We track a (the "stride")
  // and b (the "offset"). Parity is uniform iff a is even.
  function analyzeResidueClass(r, modulus, maxSteps) {
    const chain = [];
    let a = modulus;  // stride
    let b = r;        // offset / representative
    let reachedOne = false;
    let reachedBelow = false;
    const startVal = r;

    chain.push({
      offset: b, stride: a,
      parity: a % 2 === 0 ? (b % 2 === 0 ? 'even' : 'odd') : 'mixed',
      label: `${b} mod ${a}`
    });

    for (let step = 0; step < maxSteps; step++) {
      // Can we determine parity uniformly?
      // All members: b, b+a, b+2a, ... have same parity iff a is even.
      if (a % 2 !== 0) {
        // Mixed parity — can't proceed further with this class as a whole
        break;
      }

      if (b % 2 === 0) {
        // ALL members are even → halve
        b = b / 2;
        a = a / 2;
      } else {
        // ALL members are odd → 3n+1, then halve (3n+1 is always even)
        b = (3 * b + 1) / 2;
        a = (3 * a) / 2;
        // Note: a was even, so 3*a is even, and 3*a/2 is an integer
      }

      const parity = (a % 2 === 0) ? (b % 2 === 0 ? 'even' : 'odd') : 'mixed';
      chain.push({
        offset: b, stride: a, parity,
        label: a > 0 ? `${b} mod ${a}` : `${b}`
      });

      if (b === 1 && a <= 1) { reachedOne = true; break; }
      if (b < startVal && startVal > 4) reachedBelow = true;
    }

    // Verify with a few concrete examples from the class
    const examples = [];
    for (let t = 0; t < 3; t++) {
      const n = modulus * t + r;
      if (n > 0) {
        const st = stoppingTime(n);
        examples.push({ n, steps: st });
      }
    }

    return { r, modulus, chain, reachedOne, reachedBelow, examples };
  }

  // Analyze all residue classes mod 2^k
  function analyzeAllResidueClasses(k, maxSteps) {
    const modulus = Math.pow(2, k);
    const results = [];
    for (let r = 0; r < modulus; r++) {
      const startR = r === 0 ? modulus : r;
      results.push(analyzeResidueClass(startR, modulus, maxSteps));
    }
    return results;
  }

  // ─── Inverse Collatz Tree ───
  // From a root, build the tree backwards
  function inverseTree(root, maxDepth) {
    const nodes = [{ value: root, depth: 0, parent: null, id: 0 }];
    let nextId = 1;
    const queue = [nodes[0]];
    const seen = new Set([root]);

    while (queue.length > 0) {
      const node = queue.shift();
      if (node.depth >= maxDepth) continue;

      // Predecessor 1: 2n (always valid)
      const p1 = node.value * 2;
      if (!seen.has(p1) && p1 < 1e12) {
        const child = { value: p1, depth: node.depth + 1, parent: node.id, id: nextId++, type: 'double' };
        nodes.push(child);
        seen.add(p1);
        queue.push(child);
      }

      // Predecessor 2: (n-1)/3 if n ≡ 1 (mod 3) and result is odd and > 0
      if (node.value > 1 && (node.value - 1) % 3 === 0) {
        const p2 = (node.value - 1) / 3;
        if (p2 > 0 && p2 % 2 === 1 && !seen.has(p2)) {
          const child = { value: p2, depth: node.depth + 1, parent: node.id, id: nextId++, type: 'triple' };
          nodes.push(child);
          seen.add(p2);
          queue.push(child);
        }
      }
    }

    return nodes;
  }

  // ─── Syracuse (compressed Collatz on odd numbers) ───
  function syracuseStep(n) {
    // n must be odd
    let val = 3 * n + 1;
    let v = 0; // 2-adic valuation
    while (val % 2 === 0) {
      val /= 2;
      v++;
    }
    return { next: val, valuation: v, factor: 3 / Math.pow(2, v) };
  }

  function syracuseSequence(n) {
    if (n % 2 === 0) n = n + 1; // ensure odd
    const seq = [{ value: n, valuation: 0, factor: 1 }];
    let current = n;
    const limit = 10000;
    let steps = 0;
    while (current !== 1 && steps < limit) {
      const step = syracuseStep(current);
      seq.push(step);
      current = step.next;
      steps++;
    }
    return seq;
  }

  // Batch Syracuse analysis
  function syracuseBatch(maxN) {
    const valuations = [];
    const factors = [];
    let totalLogFactor = 0;
    let count = 0;

    for (let n = 1; n <= maxN; n += 2) {
      const seq = syracuseSequence(n);
      for (let i = 1; i < seq.length; i++) {
        valuations.push(seq[i].valuation);
        const lf = Math.log(seq[i].factor);
        factors.push(lf);
        totalLogFactor += lf;
        count++;
      }
    }

    // Distribution of valuations
    const vDist = {};
    for (const v of valuations) {
      vDist[v] = (vDist[v] || 0) + 1;
    }

    const avgLogFactor = totalLogFactor / (count || 1);
    const avgValuation = valuations.reduce((a, b) => a + b, 0) / (valuations.length || 1);

    return {
      avgLogFactor,
      avgValuation,
      expectedLogFactor: Math.log(3) - 2 * Math.log(2), // theoretical: ≈ -0.2877
      expectedValuation: 2, // geometric distribution with p=1/2
      valuationDist: vDist,
      totalSteps: count,
      shrinkPct: (1 - Math.exp(avgLogFactor)) * 100
    };
  }

  // ─── Density Analysis ───
  function densityAnalysis(sampleSize) {
    // For random odd numbers, compute the distribution of:
    // 1. Stopping times (normalized)
    // 2. Maximum excursion / starting value ratio
    // 3. 2-adic valuations of 3n+1
    const stoppingDist = [];
    const excursionRatios = [];
    const valuationCounts = new Array(20).fill(0);
    let totalValuations = 0;

    for (let i = 0; i < sampleSize; i++) {
      // Random odd number in [1, 10*sampleSize]
      const n = 2 * Math.floor(Math.random() * 5 * sampleSize) + 1;
      if (n < 1) continue;

      const seq = trajectory(n);
      const st = seq.length - 1;
      stoppingDist.push(st);

      const peak = Math.max(...seq);
      excursionRatios.push(peak / n);

      // 2-adic valuation of 3n+1
      let val = 3 * n + 1;
      let v = 0;
      while (val % 2 === 0 && v < 19) { val /= 2; v++; }
      if (v < 20) valuationCounts[v]++;
      totalValuations++;
    }

    // Normalize valuation distribution
    const vDist = valuationCounts.map((c, i) => ({
      v: i,
      observed: c / totalValuations,
      expected: Math.pow(0.5, i + 1) // geometric distribution
    }));

    return {
      stoppingDist,
      excursionRatios,
      valuationDist: vDist,
      avgStopping: stoppingDist.reduce((a, b) => a + b, 0) / stoppingDist.length,
      avgExcursion: excursionRatios.reduce((a, b) => a + b, 0) / excursionRatios.length,
      sampleSize
    };
  }

  return {
    trajectory,
    stoppingTime,
    stoppingTimes,
    trajectoryStats,
    analyzeResidueClass,
    analyzeAllResidueClasses,
    inverseTree,
    syracuseStep,
    syracuseSequence,
    syracuseBatch,
    densityAnalysis
  };

})();
