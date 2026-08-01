/**
 * 지연 결과 엔진.
 * 선택의 결과가 며칠 뒤 후속 사건으로 돌아오게 한다.
 * 예약 사실은 플레이어에게 노출하지 않는다(디버그 모드 제외).
 */

import { EVENT_MAP } from '../data/events/index.js';

/**
 * 지연 사건 예약.
 * @param {object} state
 * @param {{eventId:string, dayOffset:number, probability:number, reason:string}} spec
 * @param {string} sourceEventId
 */
export function schedule(state, spec, sourceEventId = null) {
  if (!spec || !spec.eventId) return null;
  if (!EVENT_MAP[spec.eventId]) return null; // 존재하지 않는 사건은 예약하지 않는다
  const entry = {
    eventId: spec.eventId,
    day: state.day + (spec.dayOffset ?? 1),
    probability: spec.probability ?? 1,
    reason: spec.reason ?? '',
    source: sourceEventId
  };
  state.pending.push(entry);
  return entry;
}

export function scheduleMany(state, specs = [], sourceEventId = null) {
  return specs.map((s) => schedule(state, s, sourceEventId)).filter(Boolean);
}

/**
 * 오늘 발현되는 지연 사건을 판정한다.
 * 확률에 실패한 예약은 소멸한다(계속 남아 매일 굴리지 않는다).
 * @returns {string[]} 발생한 사건 id 목록
 */
export function resolveDue(state, rng) {
  const fired = [];
  const remaining = [];

  for (const entry of state.pending) {
    if (entry.day > state.day) {
      remaining.push(entry);
      continue;
    }
    // 이미 같은 사건이 발생했다면 중복 발생시키지 않는다
    if (state.firedEvents[entry.eventId] !== undefined) continue;
    if (rng.chance(entry.probability)) {
      fired.push(entry.eventId);
    }
  }

  state.pending = remaining;
  return fired;
}

/** 디버그/리뷰용: 현재 예약 목록 */
export function pendingSummary(state) {
  return state.pending.map((p) => ({
    eventId: p.eventId,
    title: EVENT_MAP[p.eventId]?.title ?? p.eventId,
    day: p.day,
    probability: p.probability,
    reason: p.reason
  }));
}
