import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialState } from '../src/game/GameState.js';
import {
  refreshStatuses,
  workableTasks,
  runWorkDay,
  completeTask,
  blockingReasons,
  prerequisitesMet,
  scheduleProgress
} from '../src/game/ScheduleEngine.js';
import { TASK_MAP } from '../src/data/schedule.js';
import { TASK_STATUS, DOC_STATUS } from '../src/utils/constants.js';

function fresh() {
  const s = createInitialState(42);
  refreshStatuses(s);
  return s;
}

test('초기 상태에서 선행공정이 없는 공정만 착수 가능하다', () => {
  const s = fresh();
  const ready = workableTasks(s).map((t) => t.id);
  assert.ok(ready.includes('contract-review'));
  assert.ok(!ready.includes('excavation'), '터파기는 선행공정 때문에 착수 불가여야 한다');
});

test('선행공정이 완료되지 않으면 후속 공정은 locked 이다', () => {
  const s = fresh();
  assert.equal(s.tasks['site-organization'].status, TASK_STATUS.LOCKED);
  assert.equal(prerequisitesMet(s, TASK_MAP['site-organization']), false);

  completeTask(s, 'contract-review');
  refreshStatuses(s);
  assert.equal(prerequisitesMet(s, TASK_MAP['site-organization']), true);
});

test('필수 문서가 승인되지 않으면 blocked 이고 사유가 기록된다', () => {
  const s = fresh();
  completeTask(s, 'contract-review');
  completeTask(s, 'baseline-schedule');
  completeTask(s, 'temporary-plan');
  refreshStatuses(s);

  const st = s.tasks['site-fence'];
  assert.equal(st.status, TASK_STATUS.BLOCKED);
  const reasons = blockingReasons(s, TASK_MAP['site-fence']);
  assert.ok(reasons.some((r) => r.type === 'document' && r.id === 'doc-temp-plan'));

  s.documents['doc-temp-plan'].status = DOC_STATUS.APPROVED;
  refreshStatuses(s);
  assert.notEqual(s.tasks['site-fence'].status, TASK_STATUS.BLOCKED);
});

test('검측이 승인되지 않으면 타설 공정이 막힌다', () => {
  const s = fresh();
  const pour = TASK_MAP['foundation-pour'];
  const reasons = blockingReasons(s, pour);
  assert.ok(reasons.some((r) => r.type === 'inspection' && r.id === 'foundation'));

  s.inspections.foundation = 'approved';
  const after = blockingReasons(s, pour);
  assert.ok(!after.some((r) => r.type === 'inspection'));
});

test('강행(forced) 하면 게이트를 무시하고 진행할 수 있다', () => {
  const s = fresh();
  completeTask(s, 'contract-review');
  completeTask(s, 'baseline-schedule');
  completeTask(s, 'temporary-plan');
  refreshStatuses(s);
  assert.equal(s.tasks['site-fence'].status, TASK_STATUS.BLOCKED);

  s.tasks['site-fence'].forced = true;
  refreshStatuses(s);
  assert.notEqual(s.tasks['site-fence'].status, TASK_STATUS.BLOCKED);
});

test('하루 작업으로 진행률이 오르고 duration 만큼 지나면 완료된다', () => {
  const s = fresh();
  s.metrics.stamina = 100;
  s.weather.today = 'clear';

  const before = s.tasks['contract-review'].progress;
  runWorkDay(s);
  assert.ok(s.tasks['contract-review'].progress > before);

  for (let i = 0; i < 10; i++) runWorkDay(s);
  assert.equal(s.tasks['contract-review'].status, TASK_STATUS.DONE);
  assert.ok(s.tasks['contract-review'].completedDay !== null);
});

test('공정이 완료되면 산출 문서가 자동으로 제출된다', () => {
  const s = fresh();
  assert.equal(s.documents['doc-contract-review'].status, DOC_STATUS.NOT_SUBMITTED);
  completeTask(s, 'contract-review');
  assert.equal(s.documents['doc-contract-review'].status, DOC_STATUS.SUBMITTED);
});

test('검측 공정 완료 시 검측이 승인 처리된다', () => {
  const s = fresh();
  completeTask(s, 'foundation-inspection');
  assert.equal(s.inspections.foundation, 'approved');
  assert.equal(s.stats.inspectionsPassed, 1);
});

test('강행된 검측 공정은 skipped 로 남는다', () => {
  const s = fresh();
  s.tasks['foundation-inspection'].forced = true;
  completeTask(s, 'foundation-inspection');
  assert.equal(s.inspections.foundation, 'skipped');
  assert.equal(s.stats.inspectionsSkipped, 1);
});

test('폭우에는 타설 공정이 진행되지 않는다', () => {
  const s = fresh();
  // 타설 직전 상태를 만든다
  for (const id of [
    'contract-review','site-organization','baseline-schedule','construction-plan','quality-plan',
    'safety-plan','temporary-plan','material-approval-plan','inspection-plan','start-notice',
    'site-fence','site-gate','site-office','temp-power','temp-water','material-yard','safety-signage',
    'site-clearing','survey','excavation','soil-verification','gravel-base','blinding-concrete',
    'foundation-rebar','foundation-embedded','foundation-formwork','foundation-inspection'
  ]) {
    completeTask(s, id);
  }
  s.documents['doc-quality-plan'].status = DOC_STATUS.APPROVED;
  s.documents['doc-mix-design'].status = DOC_STATUS.APPROVED;
  s.documents['doc-pour-plan'].status = DOC_STATUS.APPROVED;
  s.resources.concrete = 5;
  refreshStatuses(s);
  assert.equal(s.tasks['foundation-pour'].status, TASK_STATUS.READY);

  s.weather.today = 'storm';
  const result = runWorkDay(s);
  assert.ok(result.idleReasons.some((r) => r.taskId === 'foundation-pour' && r.reason === 'weather'));
  assert.equal(s.tasks['foundation-pour'].progress, 0);

  s.weather.today = 'clear';
  runWorkDay(s);
  assert.ok(s.tasks['foundation-pour'].progress > 0);
});

test('진행률 계산은 0~1 범위를 유지한다', () => {
  const s = fresh();
  assert.equal(scheduleProgress(s), 0);
  completeTask(s, 'contract-review');
  const p = scheduleProgress(s);
  assert.ok(p > 0 && p < 1);
});
