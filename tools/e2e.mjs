/**
 * 실제 브라우저 플레이 검증 (Playwright, 데스크톱 + 모바일 뷰포트).
 *
 *   node tools/e2e.mjs [--days=140] [--headed] [--shots]
 *
 * playwright 를 프로젝트 의존성으로 넣지 않기 위해, 설치되어 있으면 그것을 쓰고
 * 없으면 npx 캐시에서 찾아 로드한다. 둘 다 없으면 안내 후 종료한다.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const MAX_DAYS = Number((args.find((a) => a.startsWith('--days=')) || '--days=140').split('=')[1]);
const HEADED = args.includes('--headed');
const SHOTS = args.includes('--shots');
const TARGET_URL = (args.find((a) => a.startsWith('--url=')) || '').slice(6);
const SHOT_DIR = path.join(ROOT, 'screenshots');

// ── playwright 로드 ──────────────────────────────────────────
/** CJS 로 로드되면 실제 export 가 .default 아래에 들어온다 */
function normalizePw(mod) {
  if (!mod) return null;
  if (mod.chromium) return mod;
  if (mod.default && mod.default.chromium) return mod.default;
  return null;
}

async function loadPlaywright() {
  try {
    const m = normalizePw(await import('playwright'));
    if (m) return m;
  } catch {
    /* 계속 */
  }
  const npxCache = path.join(os.homedir(), 'AppData', 'Local', 'npm-cache', '_npx');
  const candidates = [];
  if (fs.existsSync(npxCache)) {
    for (const dir of fs.readdirSync(npxCache)) {
      const p = path.join(npxCache, dir, 'node_modules', 'playwright', 'index.js');
      if (fs.existsSync(p)) candidates.push(p);
    }
  }
  for (const c of candidates) {
    try {
      const m = normalizePw(await import(pathToFileURL(c).href));
      if (m) return m;
    } catch {
      /* 다음 후보 */
    }
  }
  return null;
}

// ── 정적 서버 ────────────────────────────────────────────────
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      const filePath = path.join(ROOT, url === '/' ? 'index.html' : url);
      if (!filePath.startsWith(ROOT)) return res.writeHead(403).end();
      fs.readFile(filePath, (err, data) => {
        if (err) return res.writeHead(404).end('404');
        res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

// ── 시나리오 ─────────────────────────────────────────────────
const log = (...a) => console.log(...a);
let shotIndex = 0;

async function shot(page, name) {
  if (!SHOTS) return;
  if (!fs.existsSync(SHOT_DIR)) fs.mkdirSync(SHOT_DIR, { recursive: true });
  const file = path.join(SHOT_DIR, `${String(++shotIndex).padStart(2, '0')}-${name}.png`);
  await page.screenshot({ path: file });
}

async function fixedShot(page, name) {
  if (!SHOTS) return;
  if (!fs.existsSync(SHOT_DIR)) fs.mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`) });
}

async function readState(page) {
  return page.evaluate(() => {
    const e = window.SITE_COMMANDER?.engine;
    if (!e) return null;
    const s = e.state;
    return {
      day: s.day,
      dayPhase: s.dayPhase,
      queue: s.todayQueue.length,
      metrics: s.metrics,
      ending: s.ending,
      progress: e.progress(),
      stage: window.SITE_COMMANDER.scene?.renderer?.view?.stageLabel ?? null,
      stageIndex: window.SITE_COMMANDER.scene?.renderer?.view?.stageIndex ?? null,
      goal: s.tasks['f1-strip'].status,
      journal: s.journal.length,
      skipped: s.stats.inspectionsSkipped,
      handled: s.stats.eventsHandled,
      blocked: Object.entries(s.tasks)
        .filter(([, t]) => t.status === 'blocked')
        .map(([id, t]) => `${id}:${(t.blockedBy || []).map((b) => b.label).join('/')}`)
    };
  });
}

/** 사무실 탭에서 제출 가능한 문서를 모두 제출한다 (실제 UI 클릭) */
async function doOfficeWork(page) {
  await page.click('[data-tab="office"]');
  if (!doOfficeWork.shotTaken) {
    doOfficeWork.shotTaken = true;
    await shot(page, 'office');
  }
  let submitted = 0;
  for (let i = 0; i < 30; i++) {
    const btn = page.locator('#side-panel [data-action^="submit-doc:"]').first();
    if ((await btn.count()) === 0) break;
    await btn.click();
    submitted += 1;
    await page.waitForTimeout(10);
  }
  await page.click('[data-tab="today"]');
  return submitted;
}

/** 사건 하나를 UI 로 처리한다 */
async function handleEvent(page, { reckless = false } = {}) {
  const card = page.locator('#side-panel .card.clickable[data-event]').first();
  if ((await card.count()) === 0) return false;
  await card.click();
  await page.waitForSelector('#overlay .modal', { state: 'visible' });

  if (!reckless) {
    for (let i = 0; i < 8; i++) {
      const inv = page.locator('#overlay [data-action^="investigate:"]:not([disabled])').first();
      if ((await inv.count()) === 0) break;
      await inv.click();
      await page.waitForTimeout(10);
    }
  }

  if (!handleEvent.shotTaken) {
    handleEvent.shotTaken = true;
    await shot(page, 'event-detail');
  }

  const choices = page.locator('#overlay [data-action^="choose:"]:not([disabled])');
  const n = await choices.count();
  if (n === 0) {
    await page.click('#overlay [data-action="defer"]');
  } else {
    await choices.nth(reckless ? 0 : n - 1).click();
    await page.waitForSelector('#overlay [data-action="result-continue"]', { state: 'visible' });
    if (!handleEvent.resultShotTaken) {
      handleEvent.resultShotTaken = true;
      await fixedShot(page, 'event-result');
    }
    if (reckless && !handleEvent.delayedShotTaken && (await page.locator('#overlay [data-delayed-warning]').count()) > 0) {
      handleEvent.delayedShotTaken = true;
      await fixedShot(page, 'event-delayed-result');
    }
    await page.click('#overlay [data-action="result-continue"]');
  }
  await page.waitForTimeout(20);
  return true;
}

async function playCampaign(page, { reckless = false, processDocs = true, maxDays = MAX_DAYS, takeShots = false } = {}) {
  const stagesSeen = new Map();
  let dayCount = 0;

  while (dayCount < maxDays) {
    dayCount += 1;
    let st = await readState(page);
    if (!st) throw new Error('엔진을 찾을 수 없습니다.');

    // 아침 지시
    if (st.dayPhase === 'briefing') {
      const order =
        st.metrics.stamina < 40
          ? 'rest'
          : dayCount % 5 === 0
            ? 'order-materials'
            : 'paperwork';
      await page.click(`[data-action="order:${order}"]`);
      await page.waitForTimeout(20);
    }

    // 사무실 업무 (문서 제출)
    if (processDocs && dayCount % 3 === 1) await doOfficeWork(page);

    // 사건 처리
    for (let i = 0; i < 4; i++) {
      const more = await handleEvent(page, { reckless });
      if (!more) break;
    }

    // 작업 진행
    await page.click('[data-action="run-work"]');
    await page.waitForSelector('#overlay [data-action="next-day"]', { state: 'visible' });

    st = await readState(page);
    if (takeShots && st.stageIndex !== null && !stagesSeen.has(st.stageIndex)) {
      stagesSeen.set(st.stageIndex, st.stage);
    }

    await page.click('#overlay [data-action="next-day"]');
    await page.waitForTimeout(30);

    const after = await readState(page);
    if (after?.ending || (await page.locator('#scene-ending').isVisible())) break;

    // 시각 단계가 바뀌면 스크린샷
    if (takeShots && after && !stagesSeen.has(`shot-${after.stageIndex}`)) {
      stagesSeen.set(`shot-${after.stageIndex}`, true);
      await shot(page, `stage-${String(after.stageIndex).padStart(2, '0')}`);
    }
  }
  return { dayCount, stagesSeen };
}

// ── 실행 ─────────────────────────────────────────────────────
(async () => {
  const pw = await loadPlaywright();
  if (!pw) {
    console.error('playwright 를 찾지 못했습니다. `npx playwright install chromium` 후 다시 실행하십시오.');
    process.exit(2);
  }
  const { chromium, devices } = pw;
  const local = TARGET_URL ? null : await startServer();
  const server = local?.server || null;
  const base = TARGET_URL || `http://127.0.0.1:${local.port}/`;
  log(`서버: ${base}`);

  const browser = await chromium.launch({ headless: !HEADED });
  const failures = [];
  const results = {};

  try {
    // ── 1. 데스크톱 전체 플레이 ──────────────────────────
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.url()}`);
    });

    await page.goto(base, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-action="new-game"]');
    await shot(page, 'start');
    const startText = await page.locator('#scene-start').innerText();
    if (!startText.includes('조작법') || !startText.includes('작업 진행')) failures.push('시작 화면에서 첫 행동 안내를 찾지 못했습니다.');
    log('✔ 시작 화면 표시 · 조작 안내 확인');

    await page.click('[data-action="new-game"]');
    await page.waitForSelector('[data-action="meeting-done"]');
    for (const id of ['contract', 'soil', 'neighbor', 'materials']) {
      await page.click(`[data-action="meeting:${id}"]`);
    }
    await shot(page, 'meeting');
    await page.click('[data-action="meeting-done"]');
    await page.waitForSelector('#scene-game:not([hidden])');
    log('✔ 첫 미팅 → 현장 진입');
    await shot(page, 'site-day1');

    const startState = await readState(page);
    if (startState.day !== 1) failures.push(`시작 일자가 1이 아님: ${startState.day}`);

    // 저장/이어하기 검증 (며칠 진행 후)
    await playCampaign(page, { maxDays: 6, takeShots: true });
    const beforeReload = await readState(page);
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('[data-action="continue"]:not([disabled])');
    await page.click('[data-action="continue"]');
    await page.waitForSelector('#scene-game:not([hidden])');
    const afterReload = await readState(page);
    if (afterReload.day !== beforeReload.day) {
      failures.push(`이어하기 후 일자 불일치: ${beforeReload.day} → ${afterReload.day}`);
    } else {
      log(`✔ 저장 후 새로고침 → 이어하기 (D+${afterReload.day} 복원)`);
    }

    // 나머지 캠페인 진행
    const run = await playCampaign(page, { maxDays: MAX_DAYS, takeShots: true });
    const final = await readState(page);
    results.desktop = { ...final, days: run.dayCount + 6, stages: [...run.stagesSeen.entries()] };

    const endingVisible = await page.locator('#scene-ending').isVisible();
    if (endingVisible) {
      await shot(page, 'ending');
      const endingTitle = await page.locator('#scene-ending .title-block .sub').textContent();
      results.desktop.endingTitle = endingTitle?.trim();
      results.desktop.adviceCards = await page.locator('#scene-ending [data-advice]').count();
      if (results.desktop.adviceCards < 1) failures.push('엔딩에 다음 플레이 힌트가 없습니다.');
      log(`✔ 엔딩 도달: ${endingTitle?.trim()} · 재도전 힌트 ${results.desktop.adviceCards}건`);
    } else {
      failures.push(`${MAX_DAYS}일 안에 엔딩에 도달하지 못했습니다. 진행률 ${(final.progress * 100).toFixed(1)}%`);
    }

    if (final.goal !== 'done' && !String(results.desktop.endingTitle || '').length) {
      failures.push('1층 골조 완료(f1-strip)에 도달하지 못했습니다.');
    }

    // 시각 단계 수 확인
    const stageCount = new Set([...run.stagesSeen.keys()].filter((k) => typeof k === 'number')).size;
    results.desktop.visualStages = stageCount;
    if (stageCount < 8) failures.push(`시각 단계 변화가 ${stageCount}개로 8개 미만입니다.`);
    else log(`✔ 현장 시각 단계 변화 ${stageCount}단계 확인`);

    results.desktop.consoleErrors = errors;
    if (errors.length) failures.push(`콘솔 오류 ${errors.length}건: ${errors.slice(0, 3).join(' | ')}`);

    await ctx.close();

    // ── 2. 위험 플레이 전체 캠페인 ──────────────────────
    const rctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const rpage = await rctx.newPage();
    const rErrors = [];
    rpage.on('console', (m) => { if (m.type() === 'error') rErrors.push(m.text()); });
    rpage.on('pageerror', (e) => rErrors.push(e.message));
    rpage.on('response', (r) => { if (r.status() >= 400) rErrors.push(`http ${r.status()}: ${r.url()}`); });
    await rpage.goto(base, { waitUntil: 'networkidle' });
    await rpage.click('[data-action="new-game"]');
    await rpage.click('[data-action="meeting-done"]');
    await rpage.waitForSelector('#scene-game:not([hidden])');
    const riskyRun = await playCampaign(rpage, { reckless: true, processDocs: true, maxDays: MAX_DAYS });
    const riskyState = await readState(rpage);
    const riskyEndingVisible = await rpage.locator('#scene-ending').isVisible();
    const riskyEndingTitle = riskyEndingVisible ? (await rpage.locator('#scene-ending .title-block .sub').textContent())?.trim() : '';
    results.reckless = { ...riskyState, days: riskyRun.dayCount, endingTitle: riskyEndingTitle, consoleErrors: rErrors };
    if (!riskyEndingVisible) failures.push('위험 플레이가 엔딩에 도달하지 못했습니다.');
    if (riskyEndingTitle === results.desktop.endingTitle) failures.push('신중·위험 플레이가 같은 엔딩에 도달했습니다.');
    if (rErrors.length) failures.push(`위험 플레이 콘솔/네트워크 오류: ${rErrors.slice(0, 3).join(' | ')}`);
    else log(`✔ 위험 플레이 다른 엔딩: ${riskyEndingTitle}`);
    await rctx.close();

    // ── 3. 모바일 뷰포트 상호작용 ───────────────────────
    const mctx = await browser.newContext({ ...devices['iPhone 13'] });
    const mpage = await mctx.newPage();
    const mErrors = [];
    mpage.on('console', (m) => { if (m.type() === 'error') mErrors.push(m.text()); });
    mpage.on('pageerror', (e) => mErrors.push(e.message));
    mpage.on('response', (r) => { if (r.status() >= 400) mErrors.push(`http ${r.status()}: ${r.url()}`); });
    await mpage.goto(base, { waitUntil: 'networkidle' });
    await mpage.click('[data-action="new-game"]');
    await mpage.click('[data-action="meeting:contract"]');
    await mpage.click('[data-action="meeting-done"]');
    await mpage.waitForSelector('#scene-game:not([hidden])');
    await mpage.click('[data-action="order:patrol"]');
    let mobileEventTested = false;
    if ((await mpage.locator('#side-panel .card.clickable[data-event]').count()) === 0) {
      await mpage.evaluate(() => {
        const app = window.SITE_COMMANDER;
        app.engine.state.todayQueue = ['evt-rock-found'];
        app.scene.refresh();
      });
    }
    await handleEvent(mpage);
    mobileEventTested = true;
    const touchTargets = await mpage.evaluate(() =>
      [...document.querySelectorAll('button:not([disabled])')]
        .map((b) => b.getBoundingClientRect())
        .filter((r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight)
        .map((r) => r.height)
    );
    if (touchTargets.some((height) => height < 40)) failures.push('모바일에서 높이 40px 미만인 보이는 활성 버튼이 있습니다.');
    await mpage.click('[data-action="run-work"]');
    await mpage.waitForSelector('#overlay [data-action="next-day"]');
    await mpage.click('#overlay [data-action="next-day"]');
    await shot(mpage, 'mobile');
    const mState = await readState(mpage);
    const overflow = await mpage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    results.mobile = { day: mState.day, horizontalOverflow: overflow, eventModalTested: mobileEventTested, minButtonHeight: Math.min(...touchTargets), errors: mErrors };
    if (mErrors.length) failures.push(`모바일 오류: ${mErrors.join(' | ')}`);
    log(`✔ 모바일(iPhone 13) 스모크 통과 — 가로 넘침: ${overflow ? '있음' : '없음'}`);
    await mctx.close();
  } catch (err) {
    failures.push(`예외: ${err.stack || err.message}`);
    try {
      const pages = browser.contexts().flatMap((c) => c.pages());
      for (const p of pages) {
        const info = await p.evaluate(() => ({
          scene: document.body.dataset.scene,
          toast: document.getElementById('toast')?.textContent,
          overlayOpen: !document.getElementById('overlay')?.hidden,
          day: window.SITE_COMMANDER?.engine?.state?.day ?? null,
          phase: window.SITE_COMMANDER?.engine?.state?.dayPhase ?? null,
          queue: window.SITE_COMMANDER?.engine?.state?.todayQueue?.length ?? null
        }));
        failures.push(`실패 시점 상태: ${JSON.stringify(info)}`);
      }
    } catch {
      /* 무시 */
    }
  } finally {
    await browser.close();
    server?.close();
  }

  log('\n=== 결과 ===');
  log(JSON.stringify(results, null, 2));
  if (failures.length) {
    log('\n=== 실패 ===');
    failures.forEach((f) => log(`✖ ${f}`));
    process.exit(1);
  }
  log('\n모든 브라우저 검증 통과');
})();
