/**
 * 밸런스 진단 도구 (개발용).
 *   node tools/diagnose.mjs [seed]
 * 자동 플레이를 돌려 공정별 완료일, 유휴 사유, 사건 발생을 출력한다.
 */

import { GameEngine } from '../src/game/GameEngine.js';
import { DOCUMENTS } from '../src/data/documents.js';
import { activeTasks } from '../src/data/schedule.js';
import { DOC_STATUS, TASK_STATUS, PROTOTYPE_GOAL_TASK } from '../src/utils/constants.js';

const seed = Number(process.argv[2] || 20260801);
const MANUAL_DOCS = DOCUMENTS.filter((d) => d.producedBy === null && d.manual && d.requiredFor.length > 0);

const engine = GameEngine.newGame(seed);
engine.applyMeetingChoices(['contract', 'soil', 'neighbor', 'materials']);

const idleCount = {};
let days = 0;

while (days < 200) {
  days += 1;
  for (const def of MANUAL_DOCS) {
    if (engine.state.documents[def.id].status === DOC_STATUS.NOT_SUBMITTED) engine.submitDocument(def.id);
  }

  const s = engine.state;
  const order =
    s.resources.rebar < 10 || s.resources.formwork < 10
      ? 'order-materials'
      : s.metrics.stamina < 45
        ? 'rest'
        : 'paperwork';

  const { work } = engine.autoPlayDay({
    orderId: order,
    resolver: (view) => ({ investigate: view.investigations.map((i) => i.id) })
  });

  for (const r of work.idleReasons) {
    const key = `${r.taskId} / ${r.reason}`;
    idleCount[key] = (idleCount[key] || 0) + 1;
  }
  if (work.progressed.length === 0) {
    idleCount['__NO_WORK_AT_ALL__'] = (idleCount['__NO_WORK_AT_ALL__'] || 0) + 1;
  }

  if (s.ending) break;
  if (s.tasks[PROTOTYPE_GOAL_TASK].status === TASK_STATUS.DONE) break;
  engine.nextDay();
}

const s = engine.state;
console.log(`seed=${seed}  종료일=${days}  엔딩=${s.ending}  진행률=${(engine.progress() * 100).toFixed(1)}%`);
console.log('지표:', JSON.stringify(s.metrics));
console.log('\n--- 공정 완료일 ---');
for (const t of activeTasks()) {
  const st = s.tasks[t.id];
  const mark = st.status === TASK_STATUS.DONE ? String(st.completedDay).padStart(4) : `  ${st.status}`;
  console.log(`${mark}  ${t.id}  (${t.name})`);
}
console.log('\n--- 유휴 사유 상위 15 ---');
Object.entries(idleCount)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 15)
  .forEach(([k, v]) => console.log(`  ${String(v).padStart(3)}일  ${k}`));

console.log('\n--- 발생 사건 ---');
for (const j of s.journal) console.log(`  D${String(j.day).padStart(3)}  ${j.eventId} → ${j.actionLabel}`);
