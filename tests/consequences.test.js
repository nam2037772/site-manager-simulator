import test from 'node:test';
import assert from 'node:assert/strict';

import { createRng } from '../src/utils/random.js';
import { createInitialState } from '../src/game/GameState.js';
import { schedule, scheduleMany, resolveDue, pendingSummary } from '../src/game/ConsequenceEngine.js';
import { checkEnding, goalReached } from '../src/game/EndingEngine.js';
import { completeTask } from '../src/game/ScheduleEngine.js';
import { settleDay } from '../src/game/DayCycle.js';
import { CRITICAL_DAYS_LIMIT } from '../src/data/endings.js';
import { PROTOTYPE_GOAL_TASK } from '../src/utils/constants.js';

test('지연 사건을 예약하면 목표 일자가 계산된다', () => {
  const s = createInitialState(1);
  s.day = 10;
  const entry = schedule(s, { eventId: 'cq-unapproved-pour', dayOffset: 5, probability: 0.8, reason: 'test' });
  assert.equal(entry.day, 15);
  assert.equal(s.pending.length, 1);
});

test('존재하지 않는 사건은 예약되지 않는다', () => {
  const s = createInitialState(1);
  const entry = schedule(s, { eventId: 'no-such-event', dayOffset: 3, probability: 1 });
  assert.equal(entry, null);
  assert.equal(s.pending.length, 0);
});

test('예약일 이전에는 발생하지 않는다', () => {
  const s = createInitialState(1);
  const rng = createRng(5);
  s.day = 1;
  schedule(s, { eventId: 'cq-cover-defect', dayOffset: 3, probability: 1 });
  s.day = 2;
  assert.deepEqual(resolveDue(s, rng), []);
  assert.equal(s.pending.length, 1);
});

test('예약일에 확률 1 이면 반드시 발생하고 큐에서 제거된다', () => {
  const s = createInitialState(1);
  const rng = createRng(5);
  s.day = 1;
  schedule(s, { eventId: 'cq-cover-defect', dayOffset: 3, probability: 1 });
  s.day = 4;
  const fired = resolveDue(s, rng);
  assert.deepEqual(fired, ['cq-cover-defect']);
  assert.equal(s.pending.length, 0);
});

test('확률 0.0001 이면 대부분 발생하지 않고 예약이 소멸한다', () => {
  const s = createInitialState(1);
  const rng = createRng(5);
  s.day = 1;
  schedule(s, { eventId: 'cq-cover-defect', dayOffset: 1, probability: 0.0001 });
  s.day = 2;
  const fired = resolveDue(s, rng);
  assert.deepEqual(fired, []);
  assert.equal(s.pending.length, 0, '실패한 예약은 매일 다시 굴리지 않는다');
});

test('이미 발생한 사건은 중복 발생하지 않는다', () => {
  const s = createInitialState(1);
  const rng = createRng(5);
  s.day = 1;
  s.firedEvents['cq-cover-defect'] = 1;
  schedule(s, { eventId: 'cq-cover-defect', dayOffset: 1, probability: 1 });
  s.day = 2;
  assert.deepEqual(resolveDue(s, rng), []);
});

test('여러 지연 사건을 한 번에 예약할 수 있다', () => {
  const s = createInitialState(1);
  const created = scheduleMany(s, [
    { eventId: 'cq-cover-defect', dayOffset: 2, probability: 1 },
    { eventId: 'cq-strength-fail', dayOffset: 4, probability: 0.5 }
  ]);
  assert.equal(created.length, 2);
  assert.equal(pendingSummary(s).length, 2);
  assert.ok(pendingSummary(s)[0].title.length > 0);
});

test('엔딩: 목표 공정 전에는 clear 엔딩이 나오지 않는다', () => {
  const s = createInitialState(1);
  assert.equal(goalReached(s), false);
  assert.equal(checkEnding(s), null);
});

test('엔딩: 목표 공정 완료 시 clear 엔딩이 판정된다', () => {
  const s = createInitialState(1);
  completeTask(s, PROTOTYPE_GOAL_TASK);
  const ending = checkEnding(s);
  assert.ok(ending);
  assert.equal(ending.kind, 'clear');
});

test('엔딩: 안전 붕괴는 목표 완료 전에도 즉시 fail 로 판정된다', () => {
  const s = createInitialState(1);
  s.stats.seriousIncidents = 1;
  const ending = checkEnding(s);
  assert.equal(ending.id, 'ending-accident');
});

test('엔딩: 기한 초과는 timeout 엔딩', () => {
  const s = createInitialState(1);
  s.day = s.dayLimit + 1;
  const ending = checkEnding(s);
  assert.equal(ending.id, 'ending-timeout');
});

test('엔딩: 체력이 잠깐 바닥나도 즉시 게임오버가 아니다 (회복 기회)', () => {
  const s = createInitialState(1);
  s.metrics.stamina = 2;
  s.criticalDays.stamina = 1;
  assert.equal(checkEnding(s), null, '1일차 위험만으로 끝나면 안 된다');
  s.criticalDays.stamina = 2;
  assert.equal(checkEnding(s), null);
});

test('엔딩: 체력 위험이 3일 이어지면 번아웃', () => {
  const s = createInitialState(1);
  s.metrics.stamina = 2;
  s.criticalDays.stamina = CRITICAL_DAYS_LIMIT;
  assert.equal(checkEnding(s).id, 'ending-burnout');
});

test('하루 결산이 위험 지표 연속 일수를 세고 회복 시 초기화한다', () => {
  const s = createInitialState(1);
  const rng = createRng(3);
  s.metrics.trust = 5;
  settleDay(s, rng);
  assert.equal(s.criticalDays.trust, 1);
  settleDay(s, rng);
  assert.equal(s.criticalDays.trust, 2);
  s.metrics.trust = 60;
  settleDay(s, rng);
  assert.equal(s.criticalDays.trust, 0);
});

test('엔딩: 검측을 건너뛴 채 완료하면 품질 문제 엔딩 계열로 빠진다', () => {
  const s = createInitialState(1);
  completeTask(s, PROTOTYPE_GOAL_TASK);
  s.stats.inspectionsSkipped = 2;
  s.metrics.quality = 50;
  s.metrics.safety = 60;
  s.metrics.trust = 60;
  s.metrics.schedule = 55;
  s.metrics.cost = 60;
  const ending = checkEnding(s);
  assert.equal(ending.id, 'ending-defects');
});
