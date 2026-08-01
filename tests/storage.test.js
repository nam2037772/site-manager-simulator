import test from 'node:test';
import assert from 'node:assert/strict';

import { StorageManager } from '../src/storage/StorageManager.js';
import { GameEngine } from '../src/game/GameEngine.js';
import { SAVE_KEY, SAVE_VERSION } from '../src/utils/constants.js';

function memoryBackend() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _map: map
  };
}

test('저장이 없으면 hasSave 가 false', () => {
  const st = new StorageManager(memoryBackend());
  assert.equal(st.hasSave(), false);
  assert.equal(st.load().ok, false);
});

test('저장 후 불러오면 상태가 복원된다', () => {
  const st = new StorageManager(memoryBackend());
  const engine = GameEngine.newGame(2024);
  engine.chooseDailyOrder('rest');
  engine.runWork();
  engine.settleDay();
  engine.nextDay();

  const saved = st.save(engine.state);
  assert.equal(saved.ok, true);
  assert.equal(st.hasSave(), true);

  const loaded = st.load();
  assert.equal(loaded.ok, true);
  assert.equal(loaded.state.day, engine.state.day);
  assert.deepEqual(loaded.state.metrics, engine.state.metrics);
  assert.deepEqual(loaded.state.tasks['contract-review'], engine.state.tasks['contract-review']);
});

test('복원한 상태로 엔진을 이어서 구동할 수 있다', () => {
  const st = new StorageManager(memoryBackend());
  const engine = GameEngine.newGame(777);
  for (let i = 0; i < 5; i++) engine.autoPlayDay({ orderId: 'rest' }), engine.nextDay();
  st.save(engine.state);

  const loaded = st.load();
  const resumed = new GameEngine(loaded.state);
  const dayBefore = resumed.state.day;
  resumed.autoPlayDay({ orderId: 'rest' });
  resumed.nextDay();
  assert.equal(resumed.state.day, dayBefore + 1);
});

test('저장 버전이 다르면 불러오지 않는다', () => {
  const backend = memoryBackend();
  const st = new StorageManager(backend);
  backend.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION + 99, state: { day: 3 } }));
  const loaded = st.load();
  assert.equal(loaded.ok, false);
  assert.equal(loaded.reason, 'version');
});

test('손상된 저장은 안전하게 실패한다', () => {
  const backend = memoryBackend();
  const st = new StorageManager(backend);
  backend.setItem(SAVE_KEY, '{ not json');
  const loaded = st.load();
  assert.equal(loaded.ok, false);
  assert.equal(loaded.reason, 'parse');
});

test('저장 초기화', () => {
  const st = new StorageManager(memoryBackend());
  const engine = GameEngine.newGame(5);
  st.save(engine.state);
  assert.equal(st.hasSave(), true);
  st.clear();
  assert.equal(st.hasSave(), false);
});

test('저장 메타 정보를 읽을 수 있다', () => {
  const st = new StorageManager(memoryBackend());
  const engine = GameEngine.newGame(5);
  engine.state.day = 12;
  st.save(engine.state, { auto: true });
  const meta = st.meta();
  assert.equal(meta.day, 12);
  assert.equal(meta.auto, true);
  assert.equal(meta.version, SAVE_VERSION);
});

test('설정 저장/불러오기', () => {
  const st = new StorageManager(memoryBackend());
  assert.equal(st.loadSettings().showDebug, false);
  st.saveSettings({ reduceMotion: true, showDebug: true });
  assert.equal(st.loadSettings().reduceMotion, true);
});

test('난수 상태가 저장·복원되어 같은 흐름이 이어진다', () => {
  const st = new StorageManager(memoryBackend());
  const a = GameEngine.newGame(31337);
  a.autoPlayDay({ orderId: 'rest' });
  a.nextDay();
  st.save(a.state);

  const b = new GameEngine(st.load().state);
  const c = new GameEngine(JSON.parse(JSON.stringify(st.load().state)));

  b.autoPlayDay({ orderId: 'rest' });
  c.autoPlayDay({ orderId: 'rest' });

  assert.deepEqual(b.state.metrics, c.state.metrics);
  assert.deepEqual(b.state.todayQueue, c.state.todayQueue);
});
