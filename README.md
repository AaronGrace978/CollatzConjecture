# CollatzPrime — Infinity Engine

A browser-based exploration tool for the **Collatz conjecture** (3n+1 problem). Visualize trajectories, residue classes, stopping times, the inverse tree, the Syracuse map, and density-style analysis. The conjecture remains unproven; this app explores — it does not claim to solve.

## What is the Collatz conjecture?

Start with any positive integer *n*:

- If *n* is **even**, replace it with *n* / 2.
- If *n* is **odd**, replace it with 3*n* + 1.

Repeat. The conjecture: you always eventually reach 1. Nobody has proved it (or found a counterexample).

## Run it

1. Clone or download this repo.
2. Open `index.html` in a modern browser (no server required).

Or host it on [GitHub Pages](https://pages.github.com/) or any static host for a live link.

## Features

| Tab | What it does |
|-----|----------------|
| **Trajectories** | Plot the Collatz sequence for a starting number (e.g. 27). Linear or log scale; compare multiple sequences. |
| **Residue Classes** | Analyze whole infinite classes mod 2^k. See how many classes are “proven” to decrease within deterministic steps — without testing individual numbers. |
| **Stopping Times** | For a range of integers, compute how many steps until 1. View as scatter plot or histogram. |
| **Inverse Tree** | Build the tree backwards from 1: which numbers eventually reduce to 1? (Predecessors: 2*n* and, when valid, (*n*−1)/3.) |
| **Syracuse Map** | Compressed Collatz on odd numbers only (odd → odd). See step lengths, 2-adic valuations, and average shrinkage. |
| **Density Analysis** | Empirical check of ideas like “almost all” orbits: valuation distribution, excursion ratios, sample statistics. |

## Tech

- Vanilla HTML, CSS, and JavaScript.
- No build step, no frameworks. `collatz-engine.js` does the math; `visualizer.js` draws; `app.js` wires the UI.

## License

Use and modify as you like. The Collatz conjecture is a mathematical open problem; this tool is for education and experimentation.
