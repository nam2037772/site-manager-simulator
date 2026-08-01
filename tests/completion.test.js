import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialState } from '../src/game/GameState.js';
import { endingAdvice } from '../src/game/EndingEngine.js';
import { DAILY_ORDERS } from '../src/game/ResourceEngine.js';
import { STANDARDS } from '../src/data/standards.js';

test('엔딩 조언은 취약 지표를 실패 원인과 다음 행동으로 연결한다', () => {
  const state = createInitialState(101);
  state.metrics.safety = 8;
  state.metrics.quality = 35;
  state.stats.incidents = 1;
  state.stats.inspectionsSkipped = 2;
  const advice = endingAdvice(state);
  assert.ok(advice.some((item) => item.key === 'safety' && item.hint.includes('작업중지')));
  assert.ok(advice.some((item) => item.key === 'quality' && item.hint.includes('검측')));
});

test('좋은 엔딩에도 가장 낮은 지표를 보완하는 재도전 힌트가 있다', () => {
  const state = createInitialState(102);
  Object.assign(state.metrics, { schedule: 88, cost: 70, quality: 91, safety: 93, trust: 86, stamina: 78 });
  const advice = endingAdvice(state);
  assert.equal(advice.length, 1);
  assert.equal(advice[0].key, 'cost');
});

test('아침 지시는 선택 전에 지표 영향을 모두 공개한다', () => {
  assert.equal(DAILY_ORDERS.length, 4);
  for (const order of DAILY_ORDERS) {
    assert.ok(order.impact && Object.keys(order.impact).length > 0, order.id);
  }
});

test('원문 미대조 기준 3건은 verified false와 검토 메모를 유지한다', () => {
  const expected = ['KCS 21 50 05', 'KCS 21 70 10', '토공사 표준시방서'];
  const unverified = Object.values(STANDARDS).filter((item) => !item.verified).map((item) => item.code).sort();
  assert.deepEqual(unverified, expected.sort());
  for (const code of expected) assert.ok(STANDARDS[code].reviewNote);
});
