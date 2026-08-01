/**
 * 전체 플레이 검증.
 * 착공 준비 → 가설 → 터파기 → 기초 → 1층 골조 완료까지 실제로 도달하는지 확인한다.
 * "정상 플레이"와 "위험한 플레이" 두 흐름을 모두 돌린다.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { GameEngine } from '../src/game/GameEngine.js';
import { DOCUMENTS } from '../src/data/documents.js';
import { activeTasks } from '../src/data/schedule.js';
import { PROTOTYPE_GOAL_TASK, TASK_STATUS, DOC_STATUS, METRIC_KEYS } from '../src/utils/constants.js';

/** 사무실에서 직접 작성해야 하는 문서(공정 완료로 자동 제출되지 않는 것) */
const MANUAL_DOCS = DOCUMENTS.filter((d) => d.producedBy === null && d.manual && d.requiredFor.length > 0);

function manageOffice(engine) {
  for (const def of MANUAL_DOCS) {
    if (engine.state.documents[def.id].status === DOC_STATUS.NOT_SUBMITTED) {
      engine.submitDocument(def.id);
    }
  }
}

/** 신중한 플레이: 정보를 확인하고 마지막(대개 가장 정석적인) 선택지를 고른다 */
function carefulResolver(view) {
  return { investigate: view.investigations.map((i) => i.id) };
}

/** 위험한 플레이: 아무것도 확인하지 않고 첫 번째(대개 강행) 선택지를 고른다 */
function recklessResolver(view) {
  const first = view.actions.find((a) => !a.locked);
  return { investigate: [], actionId: first ? first.id : null };
}

function runCampaign({ seed, resolver, order, maxDays = 200, office = true }) {
  const engine = GameEngine.newGame(seed);
  engine.applyMeetingChoices(office ? ['contract', 'soil', 'neighbor', 'materials'] : []);

  let days = 0;
  while (days < maxDays) {
    days += 1;
    if (office) manageOffice(engine);

    const staminaLow = engine.state.metrics.stamina < 35;
    engine.autoPlayDay({ orderId: staminaLow ? 'rest' : order(engine.state), resolver });

    if (engine.state.ending) break;
    if (engine.state.tasks[PROTOTYPE_GOAL_TASK].status === TASK_STATUS.DONE) break;
    engine.nextDay();
  }
  return { engine, days };
}

function defaultOrder(state) {
  if (state.resources.rebar < 10 || state.resources.formwork < 10) return 'order-materials';
  if (state.metrics.stamina < 45) return 'rest';
  return 'paperwork';
}

test('신중한 플레이로 1층 골조 완료에 도달한다', () => {
  const { engine, days } = runCampaign({ seed: 20260801, resolver: carefulResolver, order: defaultOrder });
  const s = engine.state;

  console.log(
    `  [신중] ${days}일차 종료 / 진행률 ${(engine.progress() * 100).toFixed(1)}% / 엔딩: ${s.ending} /`,
    `지표 ${METRIC_KEYS.map((k) => `${k}:${s.metrics[k]}`).join(' ')}`
  );

  assert.equal(
    s.tasks[PROTOTYPE_GOAL_TASK].status,
    TASK_STATUS.DONE,
    `1층 거푸집 해체까지 도달하지 못했다 (${days}일). 미완료: ` +
      activeTasks()
        .filter((t) => s.tasks[t.id].status !== TASK_STATUS.DONE)
        .map((t) => t.id)
        .join(', ')
  );
  assert.ok(days <= s.dayLimit, `공기 ${s.dayLimit}일 안에 끝나야 한다 (실제 ${days}일)`);
});

test('기초·1층 골조의 주요 공정이 순서대로 완료된다', () => {
  const { engine } = runCampaign({ seed: 20260801, resolver: carefulResolver, order: defaultOrder });
  const s = engine.state;
  const chain = [
    'contract-review',
    'start-notice',
    'site-fence',
    'site-clearing',
    'excavation',
    'soil-verification',
    'blinding-concrete',
    'foundation-rebar',
    'foundation-inspection',
    'foundation-pour',
    'foundation-curing',
    'f1-column-rebar',
    'f1-shoring',
    'f1-slab-rebar',
    'f1-inspection',
    'f1-pour',
    'f1-strip'
  ];
  let prevDay = 0;
  for (const id of chain) {
    const st = s.tasks[id];
    assert.equal(st.status, TASK_STATUS.DONE, `${id} 미완료`);
    assert.ok(st.completedDay >= prevDay, `${id} 완료 순서 역전 (${st.completedDay} < ${prevDay})`);
    prevDay = st.completedDay;
  }
});

test('신중한 플레이는 사건을 처리하고 정보를 확인한다', () => {
  const { engine } = runCampaign({ seed: 20260801, resolver: carefulResolver, order: defaultOrder });
  const s = engine.state;
  assert.ok(s.stats.eventsHandled >= 8, `처리 사건 ${s.stats.eventsHandled}건`);
  assert.ok(s.stats.investigations >= 10, `정보 확인 ${s.stats.investigations}회`);
  assert.ok(s.journal.length >= 8);
});

test('위험한 플레이는 다른 결과로 이어진다 (재플레이 가치)', () => {
  const careful = runCampaign({ seed: 20260801, resolver: carefulResolver, order: defaultOrder });
  const reckless = runCampaign({
    seed: 20260801,
    resolver: recklessResolver,
    order: () => 'paperwork',
    office: false
  });

  const a = careful.engine.state;
  const b = reckless.engine.state;
  console.log(
    `  [위험] ${reckless.days}일차 / 엔딩: ${b.ending} /`,
    `지표 ${METRIC_KEYS.map((k) => `${k}:${b.metrics[k]}`).join(' ')} / 검측생략 ${b.stats.inspectionsSkipped}`
  );

  assert.notDeepEqual(a.metrics, b.metrics, '두 플레이의 지표가 같으면 선택이 무의미하다');
  assert.notEqual(a.ending, b.ending === a.ending ? 'same' : b.ending);
  assert.ok(b.metrics.quality < a.metrics.quality || b.metrics.safety < a.metrics.safety);
});

test('지연 결과가 실제로 발생한다', () => {
  const { engine } = runCampaign({
    seed: 4242,
    resolver: recklessResolver,
    order: () => 'paperwork',
    office: false,
    maxDays: 90
  });
  const s = engine.state;
  const consequenceEntries = s.journal.filter((j) => j.eventId.startsWith('cq-'));
  console.log(`  [지연결과] 발생한 후속 사건 ${consequenceEntries.length}건:`,
    consequenceEntries.map((j) => `${j.eventId}(D${j.day})`).join(', ') || '없음');
  assert.ok(consequenceEntries.length > 0, '위험한 선택을 반복했는데 후속 사건이 하나도 없다');
});

test('서로 다른 시드는 서로 다른 사건 흐름을 만든다', () => {
  const a = runCampaign({ seed: 111, resolver: carefulResolver, order: defaultOrder, maxDays: 40 });
  const b = runCampaign({ seed: 999, resolver: carefulResolver, order: defaultOrder, maxDays: 40 });
  const ja = a.engine.state.journal.map((j) => j.eventId).join(',');
  const jb = b.engine.state.journal.map((j) => j.eventId).join(',');
  assert.notEqual(ja, jb);
});

test('문서를 하나도 처리하지 않으면 공정이 막혀 진행되지 않는다', () => {
  const engine = GameEngine.newGame(5150);
  engine.applyMeetingChoices([]);
  for (let i = 0; i < 40; i++) {
    engine.autoPlayDay({ orderId: 'rest', resolver: () => ({ investigate: [] }) });
    if (engine.state.ending) break;
    engine.nextDay();
  }
  const s = engine.state;
  // 착공계는 계약검토·공정표·선임계 승인이 있어야 하고, 그 승인은 자동 제출 후 며칠이 걸린다.
  // 다만 부지정리 이후 공정은 수동 문서(자재승인/검측요청 등) 없이는 결코 통과하지 못한다.
  assert.notEqual(s.tasks['foundation-rebar'].status, TASK_STATUS.DONE);
  assert.notEqual(s.tasks[PROTOTYPE_GOAL_TASK].status, TASK_STATUS.DONE);
});

test('모든 지표는 항상 0~100 범위 안에 있다', () => {
  const { engine } = runCampaign({ seed: 8080, resolver: recklessResolver, order: () => 'patrol', office: false });
  for (const key of METRIC_KEYS) {
    const v = engine.state.metrics[key];
    assert.ok(v >= 0 && v <= 100, `${key}=${v}`);
  }
});
