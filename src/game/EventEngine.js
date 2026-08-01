/**
 * 사건 엔진.
 *
 * 핵심 설계
 *  - 사건은 코드가 아니라 데이터(src/data/events/*)에 있다.
 *  - 처음에는 기본 선택지만 보이고, 정보를 확인(investigate)해야 더 나은 선택지가 열린다.
 *  - 선택은 즉시 결과(effects)와 지연 결과(delayed)를 함께 만든다.
 */

import { TASK_STATUS, clamp } from '../utils/constants.js';
import { EVENTS, EVENT_MAP, RANDOM_EVENTS } from '../data/events/index.js';
import { applyMetrics, applyResources, applyTrust, setFlags, bumpStats, log } from './GameState.js';
import { applyTaskOps } from './ScheduleEngine.js';
import { applyDocOps } from './DocumentEngine.js';
import { scheduleMany } from './ConsequenceEngine.js';
import { weatherRecent } from './WeatherEngine.js';

const READY_LIKE = [TASK_STATUS.READY, TASK_STATUS.ACTIVE, TASK_STATUS.BLOCKED];

function taskStatus(state, id) {
  return state.tasks[id]?.status ?? null;
}

/** 사건 발생 조건 판정 (확률은 제외 — pickDailyEvents 에서 별도로 굴린다) */
export function matchesConditions(state, event) {
  const c = event.conditions || {};

  if (c.minDay !== undefined && state.day < c.minDay) return false;
  if (c.maxDay !== undefined && state.day > c.maxDay) return false;

  if (c.tasksDone && !c.tasksDone.every((id) => taskStatus(state, id) === TASK_STATUS.DONE)) return false;
  if (c.tasksNotDone && c.tasksNotDone.some((id) => taskStatus(state, id) === TASK_STATUS.DONE)) return false;
  if (c.tasksActive && !c.tasksActive.some((id) => taskStatus(state, id) === TASK_STATUS.ACTIVE)) return false;
  if (
    c.tasksActiveOrDone &&
    !c.tasksActiveOrDone.some((id) => [TASK_STATUS.ACTIVE, TASK_STATUS.DONE].includes(taskStatus(state, id)))
  ) {
    return false;
  }
  if (c.tasksReadyOrActive && !c.tasksReadyOrActive.some((id) => READY_LIKE.includes(taskStatus(state, id)))) {
    return false;
  }

  if (c.inspectionNotApproved && c.inspectionNotApproved.some((k) => state.inspections[k] === 'approved')) {
    return false;
  }

  if (c.flags) {
    for (const [key, value] of Object.entries(c.flags)) {
      if (Boolean(state.flags[key]) !== Boolean(value)) return false;
    }
  }

  if (c.weatherIn && !c.weatherIn.includes(state.weather.today)) return false;
  if (c.forecastIn && !c.forecastIn.includes(state.weather.forecast)) return false;
  if (c.weatherRecent && !weatherRecent(state, c.weatherRecent, 2)) return false;

  if (c.metricBelow) {
    for (const [key, value] of Object.entries(c.metricBelow)) {
      if (!(state.metrics[key] < value)) return false;
    }
  }
  if (c.metricAbove) {
    for (const [key, value] of Object.entries(c.metricAbove)) {
      if (!(state.metrics[key] > value)) return false;
    }
  }

  return true;
}

/** 오늘 발생 가능한 랜덤 사건 후보 */
export function candidateEvents(state) {
  return RANDOM_EVENTS.filter((e) => {
    if (e.once && state.firedEvents[e.id] !== undefined) return false;
    return matchesConditions(state, e);
  });
}

/**
 * 하루치 사건 선정.
 * @param {string[]} forcedIds 지연 결과로 확정된 사건 (조건 판정 없이 발생)
 * @returns {string[]}
 */
export function pickDailyEvents(state, rng, forcedIds = []) {
  const picked = [];

  for (const id of forcedIds) {
    if (EVENT_MAP[id] && state.firedEvents[id] === undefined && !picked.includes(id)) {
      picked.push(id);
    }
  }

  const maxToday = picked.length >= 3 ? 0 : rng.int(1, 3) - picked.length;
  if (maxToday > 0) {
    let pool = candidateEvents(state);
    for (let i = 0; i < maxToday && pool.length > 0; i++) {
      const chosen = rng.pickWeighted(pool);
      if (!chosen) break;
      pool = pool.filter((e) => e.id !== chosen.id);
      const chance = chosen.conditions?.chance ?? 1;
      if (!rng.chance(chance)) continue;
      picked.push(chosen.id);
    }
  }

  return picked.slice(0, 3);
}

/** 사건 열기 */
export function openEvent(state, eventId) {
  const event = EVENT_MAP[eventId];
  if (!event) return null;
  state.activeEvent = {
    eventId,
    investigated: [],
    reveals: [],
    openedDay: state.day
  };
  return event;
}

/** 정보 확인 */
export function investigate(state, investigationId) {
  const active = state.activeEvent;
  if (!active) return { ok: false, message: '진행 중인 사건이 없습니다.' };
  const event = EVENT_MAP[active.eventId];
  const inv = (event.investigations || []).find((i) => i.id === investigationId);
  if (!inv) return { ok: false, message: '알 수 없는 확인 항목입니다.' };
  if (active.investigated.includes(investigationId)) {
    return { ok: false, message: '이미 확인했습니다.' };
  }

  // 체력이 바닥이면 확인 효율이 떨어진다(비용 증가)
  const fatigueMultiplier = state.metrics.stamina < 30 ? 1.5 : 1;
  const cost = Math.round((inv.staminaCost ?? 2) * fatigueMultiplier);

  applyMetrics(state, { stamina: -cost });
  if (inv.trust) applyTrust(state, inv.trust);
  if (inv.setFlags) setFlags(state, inv.setFlags);
  bumpStats(state, { investigations: 1 });

  active.investigated.push(investigationId);
  active.reveals.push({ id: investigationId, label: inv.label, text: inv.reveal, refs: inv.refs || [] });

  return { ok: true, reveal: inv.reveal, refs: inv.refs || [], staminaCost: cost };
}

/** 현재 선택 가능한 행동 */
export function availableActions(state, event, investigated) {
  return (event.actions || []).map((a) => {
    const missing = (a.requires || []).filter((r) => !investigated.includes(r));
    return { ...a, locked: missing.length > 0, missing };
  });
}

/** 사건 효과 적용 */
export function applyEffects(state, effects = {}) {
  const applied = {};
  if (effects.metrics) applied.metrics = applyMetrics(state, effects.metrics);
  if (effects.resources) applyResources(state, effects.resources);
  if (effects.trust) applyTrust(state, effects.trust);
  if (effects.flags) setFlags(state, effects.flags);
  if (effects.docs) applyDocOps(state, effects.docs);
  if (effects.tasks) applyTaskOps(state, effects.tasks);
  if (effects.stats) bumpStats(state, effects.stats);
  if (effects.inspections) {
    for (const [key, value] of Object.entries(effects.inspections)) {
      state.inspections[key] = value;
      if (value === 'skipped') state.stats.inspectionsSkipped += 1;
    }
  }
  return applied;
}

/**
 * 선택 실행.
 * @returns {{ok:boolean, result?:string, delayed?:Array, message?:string}}
 */
export function chooseAction(state, actionId, rng) {
  const active = state.activeEvent;
  if (!active) return { ok: false, message: '진행 중인 사건이 없습니다.' };
  const event = EVENT_MAP[active.eventId];
  const action = (event.actions || []).find((a) => a.id === actionId);
  if (!action) return { ok: false, message: '알 수 없는 선택입니다.' };

  const missing = (action.requires || []).filter((r) => !active.investigated.includes(r));
  if (missing.length > 0) return { ok: false, message: '먼저 확인해야 할 정보가 있습니다.' };

  const applied = applyEffects(state, action.effects);
  const delayed = scheduleMany(state, action.delayed, event.id);

  state.firedEvents[event.id] = state.day;
  bumpStats(state, { eventsHandled: 1 });

  state.journal.push({
    day: state.day,
    eventId: event.id,
    category: event.category,
    title: event.title,
    actionId: action.id,
    actionLabel: action.label,
    result: action.result,
    investigated: active.investigated.slice(),
    metrics: applied.metrics || {},
    severity: event.severity || null
  });

  log(state, `[사건] ${event.title} → ${action.label}`, event.severity === 'critical' ? 'bad' : 'info');

  if (event.forcesEnding) {
    state.pendingEnding = event.forcesEnding;
  }

  state.activeEvent = null;
  state.todayQueue = state.todayQueue.filter((id) => id !== event.id);

  return { ok: true, result: action.result, delayed, applied };
}

/**
 * 사건을 처리하지 않고 넘긴 경우.
 * 미처리 사건은 위험이 누적되고, 일부는 후속 사건으로 이어진다.
 */
export function deferEvent(state, eventId, rng) {
  const event = EVENT_MAP[eventId];
  if (!event) return { ok: false };

  applyMetrics(state, { safety: -2, quality: -2, trust: -2 });
  setFlags(state, { [`ignored.${eventId}`]: true });
  bumpStats(state, { eventsIgnored: 1 });
  state.firedEvents[eventId] = state.day;
  state.todayQueue = state.todayQueue.filter((id) => id !== eventId);

  state.journal.push({
    day: state.day,
    eventId,
    category: event.category,
    title: event.title,
    actionId: null,
    actionLabel: '미처리',
    result: '대응하지 않고 넘어갔다. 문제는 사라지지 않는다.',
    investigated: [],
    metrics: {},
    severity: event.severity || null
  });

  // 미처리는 첫 번째 선택지(대개 방치형)의 지연 결과를 낮은 확률로 물려받는다
  const fallback = (event.actions || [])[0];
  const delayed = [];
  if (fallback && fallback.delayed) {
    for (const d of fallback.delayed) {
      delayed.push(
        ...scheduleMany(state, [{ ...d, probability: clamp((d.probability ?? 0.5) * 0.6, 0, 1) }], event.id)
      );
    }
  }

  log(state, `[미처리] ${event.title}`, 'bad');
  state.activeEvent = null;
  return { ok: true, delayed };
}

/** 사건 총계 (보고용) */
export function eventCounts() {
  return {
    total: EVENTS.length,
    random: RANDOM_EVENTS.length,
    consequence: EVENTS.length - RANDOM_EVENTS.length
  };
}
