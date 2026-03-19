import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import GIFEncoder from 'gif-encoder-2';
import { PNG } from 'pngjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const screenshotsDir = path.join(__dirname, '../test-screenshots');
const outputFile     = path.join(__dirname, '../test-report/index.html');

const PENDING_FRAMES = 14;
const FRAME_DELAY_MS = 100;

// --- GIF assembly ---

function makeAnimatedGif(framePaths, outputPath) {
  const existing = framePaths.filter(fp => fs.existsSync(fp));
  if (existing.length === 0) return false;

  const firstPng = PNG.sync.read(fs.readFileSync(existing[0]));
  const { width, height } = firstPng;

  const encoder = new GIFEncoder(width, height, 'neuquant', true);
  encoder.setDelay(FRAME_DELAY_MS);
  encoder.setRepeat(0);
  encoder.setQuality(20);
  encoder.start();

  for (const fp of existing) {
    const png = PNG.sync.read(fs.readFileSync(fp));
    encoder.addFrame(png.data);
  }

  encoder.finish();

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, encoder.out.getData());

  // Clean up frame PNGs
  for (const fp of existing) fs.unlinkSync(fp);

  return true;
}

// --- Screenshot lookup ---

function screenshotFor(title) {
  if (/pending/i.test(title)) return 'pending.gif';
  const m = title.match(/result state\s*[—-]\s*(\S+)/i);
  if (m) return `result-${m[1]}.png`;
  return null;
}

function loadScreenshot(filename) {
  if (!filename) return null;
  const p = path.join(screenshotsDir, filename);
  if (!fs.existsSync(p)) return null;
  const b64  = fs.readFileSync(p).toString('base64');
  const mime = filename.endsWith('.gif') ? 'image/gif' : 'image/png';
  return { b64, mime };
}

// --- HTML generation ---

const STATUS_CONFIG = {
  passed:  { label: 'PASSED',  color: '#2e7d32', bg: '#e8f5e9', icon: '✓' },
  failed:  { label: 'FAILED',  color: '#c62828', bg: '#ffebee', icon: '✗' },
  skipped: { label: 'SKIPPED', color: '#f57f17', bg: '#fff8e1', icon: '~' },
};

function statusChip(status) {
  const c = STATUS_CONFIG[status] ?? STATUS_CONFIG.skipped;
  return `<span class="chip" style="color:${c.color};background:${c.bg}">${c.icon} ${c.label}</span>`;
}

function duration(ms) {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`;
}

function generateHTML(tests) {
  const passed  = tests.filter(t => t.status === 'passed').length;
  const failed  = tests.filter(t => t.status === 'failed').length;
  const totalMs = tests.reduce((s, t) => s + t.duration, 0);
  const pct     = tests.length ? Math.round((passed / tests.length) * 100) : 0;

  const scenarioCards = tests.map((t, i) => {
    const imgFile = screenshotFor(t.title);
    const shot    = loadScreenshot(imgFile);
    const imgTag  = shot
      ? `<div class="screenshot"><img src="data:${shot.mime};base64,${shot.b64}" alt="${t.title}" /></div>`
      : `<div class="no-screenshot">No screenshot captured</div>`;

    return `
  <section class="scenario">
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
          <span class="step-keyword">And</span> Redux store is preloaded with
          <code>${t.title.includes('pending') ? 'status: pending' : 'status: success'}</code>
        </div>
        <div class="step">
          <span class="step-keyword">Then</span> capture ${imgFile?.endsWith('.gif') ? 'animated GIF' : 'screenshot'}
          <code>${imgFile ?? 'n/a'}</code>
        </div>
      </div>
      ${imgTag}
    </div>
  </section>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Screenshot Test Report</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; background: #f4f6f8; color: #1a1a1a; }
    header { background: #1a237e; color: #fff; padding: 24px 40px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; }
    header h1 { font-size: 20px; font-weight: 700; }
    header .subtitle { font-size: 12px; opacity: 0.7; margin-top: 4px; }
    .summary { background: #fff; border-bottom: 1px solid #e0e0e0; padding: 16px 40px; display: flex; align-items: center; gap: 32px; }
    .stat { display: flex; flex-direction: column; align-items: center; gap: 2px; }
    .stat-value { font-size: 26px; font-weight: 700; line-height: 1; }
    .stat-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #666; }
    .stat.total  .stat-value { color: #1a237e; }
    .stat.passed .stat-value { color: #2e7d32; }
    .stat.failed .stat-value { color: #c62828; }
    .progress-bar { flex: 1; height: 8px; background: #ffebee; border-radius: 4px; overflow: hidden; }
    .progress-bar-fill { height: 100%; background: #43a047; border-radius: 4px; width: ${pct}%; }
    main { max-width: 1400px; margin: 0 auto; padding: 32px 40px; display: flex; flex-direction: column; gap: 20px; }
    .scenario { background: #fff; border-radius: 8px; border: 1px solid #e0e0e0; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
    .scenario-header { padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; background: #fafafa; border-bottom: 1px solid #e0e0e0; gap: 12px; }
    .scenario-meta { display: flex; align-items: center; gap: 10px; }
    .scenario-index { background: #1a237e; color: #fff; font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 4px; }
    .scenario-title { font-weight: 600; font-size: 14px; }
    .scenario-badges { display: flex; align-items: center; gap: 10px; }
    .chip { padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 700; }
    .duration { font-size: 12px; color: #888; }
    .scenario-body { display: grid; grid-template-columns: 280px 1fr; }
    .steps { padding: 20px; border-right: 1px solid #e0e0e0; display: flex; flex-direction: column; gap: 10px; background: #fdfeff; }
    .step { display: flex; align-items: flex-start; gap: 6px; padding: 8px 10px; border-radius: 4px; background: #f0f4ff; font-size: 13px; line-height: 1.4; }
    .step-keyword { font-weight: 700; color: #1a237e; white-space: nowrap; }
    code { background: #e8eaf6; color: #283593; padding: 1px 5px; border-radius: 3px; font-size: 12px; font-family: 'SF Mono', 'Fira Code', monospace; }
    .screenshot { background: #000; display: flex; align-items: center; justify-content: center; overflow: hidden; max-height: 540px; }
    .screenshot img { width: 100%; height: 100%; object-fit: contain; }
    .no-screenshot { padding: 40px; color: #999; text-align: center; font-style: italic; }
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
    <div class="stat total"><span class="stat-value">${tests.length}</span><span class="stat-label">Total</span></div>
    <div class="stat passed"><span class="stat-value">${passed}</span><span class="stat-label">Passed</span></div>
    <div class="stat failed"><span class="stat-value">${failed}</span><span class="stat-label">Failed</span></div>
    <div class="progress-bar"><div class="progress-bar-fill"></div></div>
  </div>
  <main>${scenarioCards}</main>
</body>
</html>`;
}

// --- Vitest Reporter class ---

export default class ScreenshotReporter {
  results = [];

  onTestCaseResult(test) {
    this.results.push({
      title:    test.name,
      status:   test.result()?.state ?? 'unknown',
      duration: Math.round(test.result()?.duration ?? 0),
    });
  }

  onTestRunEnd() {
    if (this.results.length === 0) return;

    // Assemble pending spinner frames into animated GIF
    const framePaths = Array.from({ length: PENDING_FRAMES }, (_, i) =>
      path.join(screenshotsDir, `pending-frame-${i}.png`)
    );
    makeAnimatedGif(framePaths, path.join(screenshotsDir, 'pending.gif'));

    const html = generateHTML(this.results);
    fs.mkdirSync(path.dirname(outputFile), { recursive: true });
    fs.writeFileSync(outputFile, html, 'utf8');

    // Delete screenshots dir — images are embedded as base64 in the report
    fs.rmSync(screenshotsDir, { recursive: true, force: true });

    console.log('\nReport written → test-report/index.html');
  }
}
