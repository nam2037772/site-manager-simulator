import test from 'node:test';
import assert from 'node:assert/strict';

import { createRng } from '../src/utils/random.js';
import { createInitialState } from '../src/game/GameState.js';
import { completeTask, refreshStatuses } from '../src/game/ScheduleEngine.js';
import {
  matchesConditions,
  candidateEvents,
  pickDailyEvents,
  openEvent,
  investigate,
  availableActions,
  chooseAction,
  deferEvent
} from '../src/game/EventEngine.js';
import { EVENT_MAP } from '../src/data/events/index.js';
import { DOC_STATUS } from '../src/utils/constants.js';

function fresh(seed = 7) {
  const s = createInitialState(seed);
  refreshStatuses(s);
  return s;
}

test('조건 판정: 일자 범위', () => {
  const s = fresh();
  const e = EVENT_MAP['evt-contract-scope-mismatch'];
  s.tasks['contract-review'].status = 'active';
  s.day = 1;
  assert.equal(matchesConditions(s, e), true);
  s.day = 30;
  assert.equal(matchesConditions(s, e), false);
});

test('조건 판정: 공정 상태', () => {
  const s = fresh();
  const e = EVENT_MAP['evt-rock-found'];
  s.day = 15;
  assert.equal(matchesConditions(s, e), false, '터파기 전에는 발생하지 않아야 한다');
  completeTask(s, 'excavation');
  assert.equal(matchesConditions(s, e), true);
});

test('조건 판정: 검측 미승인', () => {
  const s = fresh();
  const e = EVENT_MAP['evt-concrete-before-inspection'];
  s.tasks['foundation-inspection'].status = 'ready';
  assert.equal(matchesConditions(s, e), true);
  s.inspections.foundation = 'approved';
  assert.equal(matchesConditions(s, e), false);
});

test('조건 판정: 날씨와 예보', () => {
  const s = fresh();
  const e = EVENT_MAP['evt-rain-before-excavation'];
  s.tasks['excavation'].status = 'active';
  s.weather.forecast = 'clear';
  assert.equal(matchesConditions(s, e), false);
  s.weather.forecast = 'rain';
  assert.equal(matchesConditions(s, e), true);
});

test('once 사건은 한 번 발생하면 후보에서 빠진다', () => {
  const s = fresh();
  s.day = 2;
  s.tasks['contract-review'].status = 'active';
  assert.ok(candidateEvents(s).some((e) => e.id === 'evt-contract-scope-mismatch'));
  s.firedEvents['evt-contract-scope-mismatch'] = 2;
  assert.ok(!candidateEvents(s).some((e) => e.id === 'evt-contract-scope-mismatch'));
});

test('하루 사건은 최대 3개까지 선정된다', () => {
  const s = fresh();
  const rng = createRng(1);
  s.day = 20;
  for (const id of ['contract-review', 'site-fence', 'excavation']) completeTask(s, id);
  refreshStatuses(s);
  for (let i = 0; i < 20; i++) {
    const picked = pickDailyEvents(s, rng, []);
    assert.ok(picked.length <= 3);
  }
});

test('정보를 확인하지 않으면 상위 선택지가 잠겨 있다', () => {
  const s = fresh();
  const event = openEvent(s, 'evt-concrete-before-inspection');
  const before = availableActions(s, event, s.activeEvent.investigated);
  const gated = before.find((a) => a.id === 'act-hold-trucks');
  assert.equal(gated.locked, true);

  investigate(s, 'inv-check-batch-time');
  const after = availableActions(s, event, s.activeEvent.investigated);
  assert.equal(after.find((a) => a.id === 'act-hold-trucks').locked, false);
});

test('정보 확인은 체력을 소모하고 플래그를 남긴다', () => {
  const s = fresh();
  openEvent(s, 'evt-concrete-before-inspection');
  const before = s.metrics.stamina;
  const r = investigate(s, 'inv-check-batch-time');
  assert.equal(r.ok, true);
  assert.ok(s.metrics.stamina < before);
  assert.equal(s.flags['known.batchTime'], true);
  assert.equal(s.stats.investigations, 1);
});

test('같은 정보를 두 번 확인할 수 없다', () => {
  const s = fresh();
  openEvent(s, 'evt-concrete-before-inspection');
  investigate(s, 'inv-check-batch-time');
  const second = investigate(s, 'inv-check-batch-time');
  assert.equal(second.ok, false);
});

test('잠긴 선택지는 실행할 수 없다', () => {
  const s = fresh();
  const rng = createRng(3);
  openEvent(s, 'evt-concrete-before-inspection');
  const r = chooseAction(s, 'act-hold-trucks', rng);
  assert.equal(r.ok, false);
});

test('선택 결과가 지표·검측·플래그·기록에 반영된다', () => {
  const s = fresh();
  const rng = createRng(3);
  openEvent(s, 'evt-concrete-before-inspection');
  const qualityBefore = s.metrics.quality;

  const r = chooseAction(s, 'act-pour-anyway', rng);
  assert.equal(r.ok, true);
  assert.ok(s.metrics.quality < qualityBefore);
  assert.equal(s.inspections.foundation, 'skipped');
  assert.equal(s.flags['risk.unapprovedPour'], true);
  assert.equal(s.tasks['foundation-inspection'].forced, true);
  assert.equal(s.journal.length, 1);
  assert.equal(s.journal[0].actionId, 'act-pour-anyway');
  assert.equal(s.activeEvent, null);
});

test('선택은 지연 결과를 예약한다', () => {
  const s = fresh();
  const rng = createRng(3);
  openEvent(s, 'evt-concrete-before-inspection');
  chooseAction(s, 'act-pour-anyway', rng);
  assert.ok(s.pending.length >= 1);
  assert.equal(s.pending[0].eventId, 'cq-unapproved-pour');
  assert.equal(s.pending[0].day, s.day + 5);
});

test('선택 효과로 문서 상태가 바뀐다', () => {
  const s = fresh();
  const rng = createRng(3);
  s.day = 5;
  openEvent(s, 'evt-start-notice-missing');
  investigate(s, 'inv-check-checklist');
  const r = chooseAction(s, 'act-complete-docs', rng);
  assert.equal(r.ok, true);
  assert.equal(s.documents['doc-manager-appointment'].status, DOC_STATUS.APPROVED);
  assert.equal(s.documents['doc-start-notice'].status, DOC_STATUS.SUBMITTED);
});

test('인물 신뢰도 변화가 전체 신뢰 지표에 반영된다', () => {
  const s = fresh();
  const rng = createRng(3);
  const trustBefore = s.metrics.trust;
  const supervisorBefore = s.characters.supervisor.trust;

  openEvent(s, 'evt-concrete-before-inspection');
  chooseAction(s, 'act-pour-anyway', rng);

  assert.ok(s.characters.supervisor.trust < supervisorBefore);
  assert.ok(s.metrics.trust < trustBefore);
});

test('미처리 사건은 위험이 누적되고 기록에 남는다', () => {
  const s = fresh();
  const rng = createRng(9);
  s.todayQueue = ['evt-guardrail-missing'];
  const safetyBefore = s.metrics.safety;
  deferEvent(s, 'evt-guardrail-missing', rng);
  assert.ok(s.metrics.safety < safetyBefore);
  assert.equal(s.stats.eventsIgnored, 1);
  assert.equal(s.journal[0].actionLabel, '미처리');
  assert.equal(s.todayQueue.length, 0);
});

test('지표는 0~100 범위를 벗어나지 않는다', () => {
  const s = fresh();
  const rng = createRng(11);
  s.metrics.quality = 3;
  openEvent(s, 'evt-concrete-before-inspection');
  chooseAction(s, 'act-pour-anyway', rng);
  assert.ok(s.metrics.quality >= 0);
  assert.ok(s.metrics.quality <= 100);
});
