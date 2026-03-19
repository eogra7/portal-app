import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const screenshotsDir = path.join(__dirname, '../test-screenshots');
const resultsFile  = path.join(__dirname, '../test-report/results.json');
const outputFile   = path.join(__dirname, '../test-report/index.html');

// --- Parse Vitest JSON results ---
const results = JSON.parse(fs.readFileSync(resultsFile, 'utf8'));

const suite = results.testResults?.[0];
const tests = (suite?.assertionResults ?? []).map(t => ({
  title:    t.title,
  fullName: t.fullName,
  status:   t.status,          // 'passed' | 'failed' | 'pending'
  duration: Math.round(t.duration ?? 0),
}));

const totalMs   = tests.reduce((s, t) => s + t.duration, 0);
const passed    = tests.filter(t => t.status === 'passed').length;
const failed    = tests.filter(t => t.status === 'failed').length;

// --- Map test title → screenshot filename ---
function screenshotFor(title) {
  if (/pending/i.test(title)) return 'pending.png';
  const m = title.match(/result state\s*[—-]\s*(\S+)/i);
  if (m) return `result-${m[1]}.png`;
  return null;
}

function loadScreenshot(filename) {
  if (!filename) return null;
  const p = path.join(screenshotsDir, filename);
  if (!fs.existsSync(p)) return null;
  return fs.readFileSync(p).toString('base64');
}

// --- Helpers ---
const STATUS_CONFIG = {
  passed:  { label: 'PASSED',  color: '#2e7d32', bg: '#e8f5e9', icon: '✓' },
  failed:  { label: 'FAILED',  color: '#c62828', bg: '#ffebee', icon: '✗' },
  pending: { label: 'SKIPPED', color: '#f57f17', bg: '#fff8e1', icon: '~' },
};

function statusChip(status) {
  const c = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;
  return `<span class="chip" style="color:${c.color};background:${c.bg}">${c.icon} ${c.label}</span>`;
}

function duration(ms) {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`;
}

// --- Build scenario cards ---
const scenarioCards = tests.map((t, i) => {
  const imgFile = screenshotFor(t.title);
  const b64     = loadScreenshot(imgFile);
  const imgTag  = b64
    ? `<div class="screenshot"><img src="data:image/png;base64,${b64}" alt="${t.title}" /></div>`
    : `<div class="no-screenshot">No screenshot captured</div>`;

  return `
  <section class="scenario" id="scenario-${i}">
    <div class="scenario-header">
      <div class="scenario-meta">
        <span class="scenario-index">#${i + 1}</span>
        <span class="scenario-title">${t.title}</span>
      </div>
      <div class="scenario-badges">
        ${statusChip(t.status)}
        <span class="duration">${duration(t.duration)}</span>
      </div>
    </div>
    <div class="scenario-body">
      <div class="steps">
        <div class="step">
          <span class="step-keyword">Given</span> the modal is open
        </div>
        <div class="step">
          <span class="step-keyword">And</span> Redux store is preloaded with <code>${t.title.includes('pending') ? 'status: pending' : 'status: success'}</code>
        </div>
        <div class="step">
          <span class="step-keyword">Then</span> capture screenshot <code>${imgFile ?? 'n/a'}</code>
        </div>
      </div>
      ${imgTag}
    </div>
  </section>`;
}).join('\n');

// --- Full HTML ---
const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Screenshot Test Report</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      background: #f4f6f8;
      color: #1a1a1a;
    }

    /* ── Header ── */
    header {
      background: #1a237e;
      color: #fff;
      padding: 24px 40px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
    }
    header h1 { font-size: 20px; font-weight: 700; letter-spacing: -0.2px; }
    header .subtitle { font-size: 12px; opacity: 0.7; margin-top: 4px; }

    /* ── Summary bar ── */
    .summary {
      background: #fff;
      border-bottom: 1px solid #e0e0e0;
      padding: 16px 40px;
      display: flex;
      align-items: center;
      gap: 32px;
    }
    .stat { display: flex; flex-direction: column; align-items: center; gap: 2px; }
    .stat-value { font-size: 26px; font-weight: 700; line-height: 1; }
    .stat-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #666; }
    .stat.total  .stat-value { color: #1a237e; }
    .stat.passed .stat-value { color: #2e7d32; }
    .stat.failed .stat-value { color: #c62828; }

    .progress-bar {
      flex: 1;
      height: 8px;
      background: #ffebee;
      border-radius: 4px;
      overflow: hidden;
    }
    .progress-bar-fill {
      height: 100%;
      background: #43a047;
      border-radius: 4px;
      width: ${passed === 0 ? 0 : Math.round((passed / tests.length) * 100)}%;
      transition: width 0.5s ease;
    }

    /* ── Main layout ── */
    main { max-width: 1400px; margin: 0 auto; padding: 32px 40px; display: flex; flex-direction: column; gap: 20px; }

    /* ── Scenario card ── */
    .scenario {
      background: #fff;
      border-radius: 8px;
      border: 1px solid #e0e0e0;
      overflow: hidden;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06);
    }

    .scenario-header {
      padding: 14px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #fafafa;
      border-bottom: 1px solid #e0e0e0;
      gap: 12px;
    }
    .scenario-meta { display: flex; align-items: center; gap: 10px; }
    .scenario-index {
      background: #1a237e;
      color: #fff;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 4px;
    }
    .scenario-title { font-weight: 600; font-size: 14px; }
    .scenario-badges { display: flex; align-items: center; gap: 10px; }

    .chip {
      padding: 3px 10px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.3px;
    }
    .duration { font-size: 12px; color: #888; font-variant-numeric: tabular-nums; }

    /* ── Scenario body ── */
    .scenario-body {
      display: grid;
      grid-template-columns: 280px 1fr;
    }

    /* ── Steps ── */
    .steps {
      padding: 20px;
      border-right: 1px solid #e0e0e0;
      display: flex;
      flex-direction: column;
      gap: 10px;
      background: #fdfeff;
    }
    .step {
      display: flex;
      align-items: flex-start;
      gap: 6px;
      padding: 8px 10px;
      border-radius: 4px;
      background: #f0f4ff;
      font-size: 13px;
      line-height: 1.4;
    }
    .step-keyword {
      font-weight: 700;
      color: #1a237e;
      white-space: nowrap;
    }
    code {
      background: #e8eaf6;
      color: #283593;
      padding: 1px 5px;
      border-radius: 3px;
      font-size: 12px;
      font-family: 'SF Mono', 'Fira Code', monospace;
    }

    /* ── Screenshot ── */
    .screenshot {
      background: #000;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      max-height: 540px;
    }
    .screenshot img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .no-screenshot {
      padding: 40px;
      color: #999;
      text-align: center;
      font-style: italic;
    }
  </style>
</head>
<body>

  <header>
    <div>
      <h1>Screenshot Test Report</h1>
      <div class="subtitle">Modal screenshots · ${new Date().toLocaleString()}</div>
    </div>
    <div class="subtitle">Total duration: ${duration(totalMs)}</div>
  </header>

  <div class="summary">
    <div class="stat total">
      <span class="stat-value">${tests.length}</span>
      <span class="stat-label">Total</span>
    </div>
    <div class="stat passed">
      <span class="stat-value">${passed}</span>
      <span class="stat-label">Passed</span>
    </div>
    <div class="stat failed">
      <span class="stat-value">${failed}</span>
      <span class="stat-label">Failed</span>
    </div>
    <div class="progress-bar"><div class="progress-bar-fill"></div></div>
  </div>

  <main>
    ${scenarioCards}
  </main>

</body>
</html>`;

fs.mkdirSync(path.dirname(outputFile), { recursive: true });
fs.writeFileSync(outputFile, html, 'utf8');
console.log(`Report written → test-report/index.html`);
