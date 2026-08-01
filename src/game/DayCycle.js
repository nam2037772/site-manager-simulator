/**
 * 하루 진행 사이클.
 *
 *  아침 현황판 → 하루 지시 선택 → 사건 처리 → 공정 실행 → 하루 결산 → 다음 날
 *
 * 모든 함수는 state 를 직접 변경하고 요약 객체를 반환한다.
 */

import { DAY_PHASE, METRIC_KEYS, clamp } from '../utils/constants.js';
import { applyMetrics, log } from './GameState.js';
import { commitTodayWeather, rollNextWeather } from './WeatherEngine.js';
import { refreshStatuses, runWorkDay, scheduleProgress } from './ScheduleEngine.js';
import { resolveDue } from './ConsequenceEngine.js';
import { pickDailyEvents, deferEvent } from './EventEngine.js';
import { tickApprovals } from './DocumentEngine.js';
import { dailyUpkeep, DAILY_ORDER_MAP, resourceWarnings } from './ResourceEngine.js';
import { checkEnding } from './EndingEngine.js';

/** 아침: 날씨 확정, 지연 사건 판정, 오늘의 사건 선정 */
export function startDay(state, rng) {
  state.dayPhase = DAY_PHASE.BRIEFING;
  state.todayLog = [];
  state.dailyOrder = null;
  state.activeEvent = null;

  // 하루 한정 플래그 정리
  for (const key of Object.keys(state.flags)) {
    if (key.startsWith('today.')) delete state.flags[key];
  }

  commitTodayWeather(state);
  refreshStatuses(state);

  const dueEventIds = resolveDue(state, rng);
  state.todayQueue = pickDailyEvents(state, rng, dueEventIds);

  return {
    day: state.day,
    weather: state.weather.today,
    forecast: state.weather.forecast,
    events: state.todayQueue.slice(),
    warnings: resourceWarnings(state)
  };
}

/** 하루 지시 선택 → 사건 단계로 이동 */
export function chooseDailyOrder(state, orderId) {
  const order = DAILY_ORDER_MAP[orderId];
  if (!order) return { ok: false, message: '알 수 없는 지시입니다.' };
  if (state.dailyOrder) return { ok: false, message: '오늘 지시는 이미 정했습니다.' };

  order.apply(state);
  state.dailyOrder = orderId;
  state.dayPhase = DAY_PHASE.EVENTS;
  return { ok: true, order };
}

/** 남은 사건을 모두 미처리로 넘긴다 */
export function skipRemainingEvents(state, rng) {
  const remaining = state.todayQueue.slice();
  for (const id of remaining) deferEvent(state, id, rng);
  state.todayQueue = [];
  return remaining;
}

/** 공정 실행 단계 */
export function runWork(state) {
  state.dayPhase = DAY_PHASE.WORK;
  const result = runWorkDay(state);

  for (const taskId of result.completed) {
    log(state, `[공정 완료] ${taskId}`, 'good');
  }
  if (result.progressed.length === 0) {
    log(state, '오늘은 진행된 공정이 없다.', 'bad');
  }

  state.dayPhase = DAY_PHASE.SETTLEMENT;
  return result;
}

/** 위험 플래그 누적 효과 (며칠에 한 번 갉아먹는다) */
function applyRiskDrain(state) {
  const risks = Object.keys(state.flags).filter((k) => k.startsWith('risk.') && state.flags[k]);
  if (risks.length === 0) return { risks: [], applied: null };
  if (state.day % 4 !== 0) return { risks, applied: null };

  const magnitude = Math.min(3, risks.length);
  const applied = applyMetrics(state, { quality: -magnitude, safety: -Math.ceil(magnitude / 2) });
  log(state, `미해결 위험요인 ${risks.length}건이 현장을 갉아먹고 있다.`, 'bad');
  return { risks, applied };
}

/** 위험 수준(<=10)에 머문 연속 일수를 갱신한다. 즉시 게임오버 대신 회복 기회를 준다. */
const CRITICAL_LEVEL = 10;
function updateCriticalDays(state) {
  if (!state.criticalDays) {
    state.criticalDays = { stamina: 0, safety: 0, trust: 0, cost: 0, quality: 0, schedule: 0 };
  }
  const hit = [];
  for (const key of METRIC_KEYS) {
    if (state.metrics[key] <= CRITICAL_LEVEL) {
      state.criticalDays[key] = (state.criticalDays[key] || 0) + 1;
      hit.push({ key, days: state.criticalDays[key] });
    } else {
      state.criticalDays[key] = 0;
    }
  }
  for (const h of hit) {
    log(
      state,
      `${h.key} 지표가 위험 수준입니다 (${h.days}일째). 3일 이상 이어지면 현장을 지킬 수 없습니다.`,
      'bad'
    );
  }
  return hit;
}

/** 하루 결산 */
export function settleDay(state, rng) {
  const upkeep = dailyUpkeep(state);
  const approvedDocs = tickApprovals(state, { boost: state.flags['today.paperworkBoost'] ? 1 : 0 });
  for (const id of approvedDocs) log(state, `[문서 승인] ${id}`, 'good');

  const risk = applyRiskDrain(state);

  // 공정 지표는 실제 진행률과 경과일 비교로 보정한다
  const progress = scheduleProgress(state);
  const expected = clamp(state.day / state.dayLimit, 0, 1);
  const gap = progress - expected;
  const scheduleAdjust = clamp(Math.round(gap * 12), -2, 2);
  if (scheduleAdjust !== 0) applyMetrics(state, { schedule: scheduleAdjust });

  const criticalHits = updateCriticalDays(state);
  rollNextWeather(state, rng);

  const summary = {
    critical: criticalHits,
    day: state.day,
    weather: state.weather.today,
    forecast: state.weather.forecast,
    metrics: { ...state.metrics },
    progress,
    approvedDocs,
    risks: risk.risks,
    upkeep,
    log: state.todayLog.slice()
  };

  state.dailyLog.push(summary);
  if (state.dailyLog.length > 200) state.dailyLog.shift();

  const ending = checkEnding(state);
  if (ending) state.ending = ending.id;

  return { summary, ending };
}

/** 다음 날로 넘어간다 */
export function advanceDay(state, rng) {
  state.day += 1;
  state.rngState = rng.getState();
  return startDay(state, rng);
}

/** 아침 현황판 데이터 */
export function briefing(state) {
  const metrics = {};
  for (const key of METRIC_KEYS) metrics[key] = state.metrics[key];
  return {
    day: state.day,
    dayLimit: state.dayLimit,
    weather: state.weather.today,
    forecast: state.weather.forecast,
    metrics,
    resources: { ...state.resources },
    events: state.todayQueue.length,
    warnings: resourceWarnings(state)
  };
}
