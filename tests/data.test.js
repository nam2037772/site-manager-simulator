import test from 'node:test';
import assert from 'node:assert/strict';

import {
  validateTasks,
  validateDocuments,
  validateEvents,
  validateStandards,
  validateEndings,
  validateAll,
  validationErrorCount
} from '../src/utils/validation.js';
import { EVENTS, RANDOM_EVENTS, countByCategory } from '../src/data/events/index.js';
import { TASKS, activeTasks } from '../src/data/schedule.js';
import { DOCUMENTS } from '../src/data/documents.js';
import { CHARACTERS } from '../src/data/characters.js';
import { ENDINGS } from '../src/data/endings.js';
import { STANDARDS } from '../src/data/standards.js';

test('공정 데이터 정합성', () => {
  assert.deepEqual(validateTasks(), []);
});

test('문서 데이터 정합성', () => {
  assert.deepEqual(validateDocuments(), []);
});

test('사건 데이터 정합성 (ID/선택지/결과/지연참조/지표명)', () => {
  assert.deepEqual(validateEvents(), []);
});

test('기준 출처 데이터 형식', () => {
  assert.deepEqual(validateStandards(), []);
});

test('엔딩 데이터 정합성', () => {
  assert.deepEqual(validateEndings(), []);
});

test('전체 검증에 오류가 없다', () => {
  const result = validateAll();
  assert.equal(validationErrorCount(result), 0, JSON.stringify(result, null, 2));
});

test('고유 사건이 최소 15개 이상이다 (오늘 목표)', () => {
  assert.ok(EVENTS.length >= 15, `사건 수: ${EVENTS.length}`);
});

test('모든 사건 ID 가 고유하다', () => {
  const ids = EVENTS.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('모든 공정 ID 가 고유하다', () => {
  const ids = TASKS.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('지연 결과 전용 사건은 랜덤 추첨 대상이 아니다', () => {
  const consequenceIds = EVENTS.filter((e) => e.isConsequence).map((e) => e.id);
  assert.ok(consequenceIds.length > 0);
  for (const id of consequenceIds) {
    assert.ok(!RANDOM_EVENTS.some((e) => e.id === id));
  }
});

test('선택지가 없는 사건이 없다', () => {
  for (const e of EVENTS) assert.ok(e.actions.length > 0, e.id);
});

test('결과 텍스트가 없는 선택지가 없다', () => {
  for (const e of EVENTS) {
    for (const a of e.actions) assert.ok(a.result && a.result.length > 0, `${e.id}/${a.id}`);
  }
});

test('구현 범위 공정은 모두 도달 가능하다 (선행공정이 범위 안에 있다)', () => {
  const ids = new Set(activeTasks().map((t) => t.id));
  for (const task of activeTasks()) {
    for (const pre of task.prerequisites) assert.ok(ids.has(pre), `${task.id} → ${pre}`);
  }
});

test('데이터 규모 보고', () => {
  const byCategory = countByCategory();
  assert.ok(DOCUMENTS.length >= 15);
  assert.ok(CHARACTERS.length >= 12);
  assert.ok(ENDINGS.length >= 10);
  assert.ok(Object.keys(STANDARDS).length >= 10);
  // 콘솔 출력은 REVIEW_NOTES 작성 근거로 남긴다
  console.log('  사건 총계:', EVENTS.length, '| 분야별:', JSON.stringify(byCategory));
  console.log(
    '  공정:', TASKS.length, '(구현범위', activeTasks().length, ')',
    '| 문서:', DOCUMENTS.length,
    '| 인물:', CHARACTERS.length,
    '| 엔딩:', ENDINGS.length,
    '| 기준:', Object.keys(STANDARDS).length
  );
});

test('verified:false 기준은 반드시 검토 메모를 갖는다', () => {
  for (const [code, std] of Object.entries(STANDARDS)) {
    if (!std.verified) assert.ok(std.reviewNote.length > 0, code);
  }
});
