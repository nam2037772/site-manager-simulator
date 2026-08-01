/**
 * 엔딩 판정.
 * fail 계열은 언제든, clear 계열은 목표 공정(1층 거푸집 해체) 완료 시에만 검사한다.
 */

import { ENDINGS, ENDING_MAP } from '../data/endings.js';
import { PROTOTYPE_GOAL_TASK, TASK_STATUS } from '../utils/constants.js';

export function goalReached(state) {
  return state.tasks[PROTOTYPE_GOAL_TASK]?.status === TASK_STATUS.DONE;
}

export function checkEnding(state) {
  if (state.pendingEnding && ENDING_MAP[state.pendingEnding]) {
    return ENDING_MAP[state.pendingEnding];
  }

  const clearAvailable = goalReached(state);
  const ordered = [...ENDINGS].sort((a, b) => b.priority - a.priority);

  for (const ending of ordered) {
    if (ending.kind === 'clear' && !clearAvailable) continue;
    try {
      if (ending.condition(state)) return ending;
    } catch {
      // 조건 함수 오류는 무시하고 다음 엔딩을 본다
    }
  }
  return null;
}

/** 엔딩 화면에 보여줄 주요 결정 요약 */
export function endingHighlights(state, limit = 8) {
  const scored = state.journal.map((entry) => {
    const magnitude = Object.values(entry.metrics || {}).reduce((s, v) => s + Math.abs(v), 0);
    const bonus = entry.severity === 'critical' ? 40 : entry.severity === 'high' ? 20 : 0;
    return { entry, score: magnitude + bonus + (entry.actionId === null ? 15 : 0) };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.entry);
}

export function endingStats(state) {
  return {
    day: state.day,
    dayLimit: state.dayLimit,
    metrics: { ...state.metrics },
    incidents: state.stats.incidents,
    inspectionsPassed: state.stats.inspectionsPassed,
    inspectionsSkipped: state.stats.inspectionsSkipped,
    forcedTasks: state.stats.forcedTasks,
    eventsHandled: state.stats.eventsHandled,
    eventsIgnored: state.stats.eventsIgnored,
    investigations: state.stats.investigations
  };
}

/** 결과 화면에서 실패 원인과 다음 플레이 행동을 바로 연결한다. */
export function endingAdvice(state) {
  const advice = [];
  const add = (key, title, reason, hint) => advice.push({ key, title, reason, hint });
  if ((state.stats.seriousIncidents || 0) > 0 || state.metrics.safety <= 45) add('safety', '안전 관리', `안전 ${Math.round(state.metrics.safety)} · 사고 ${state.stats.incidents || 0}건`, '순찰과 작업중지를 활용하고, 안전 관련 사건은 정보를 확인한 뒤 대응하십시오.');
  if (state.metrics.quality <= 50 || (state.stats.inspectionsSkipped || 0) > 0) add('quality', '품질·검측', `품질 ${Math.round(state.metrics.quality)} · 검측 생략 ${state.stats.inspectionsSkipped || 0}건`, '타설 전에 검측과 시험 문서를 승인받고, 강행보다 보완·기록을 선택하십시오.');
  if (state.metrics.cost <= 45) add('cost', '원가 관리', `원가 ${Math.round(state.metrics.cost)}`, '재시공·대기·분쟁을 만드는 싼 선택을 피하고, 추가공사는 착수 전에 근거를 남기십시오.');
  if (state.metrics.trust <= 50 || (state.stats.eventsIgnored || 0) > 2) add('trust', '신뢰·소통', `신뢰 ${Math.round(state.metrics.trust)} · 미처리 사건 ${state.stats.eventsIgnored || 0}건`, '민원과 계약 이슈를 넘기지 말고 도면·공문·회의 기록으로 설명하십시오.');
  if (state.metrics.schedule <= 50 || state.day > state.dayLimit) add('schedule', '공정 관리', `공정 ${Math.round(state.metrics.schedule)} · D+${state.day}`, '정지 사유를 먼저 풀고, 사무실 문서와 자재 발주를 다음 공정 전에 준비하십시오.');
  if (state.metrics.stamina <= 35) add('stamina', '체력 관리', `체력 ${Math.round(state.metrics.stamina)}`, '모든 정보를 매번 확인하지 말고 핵심 위험을 골라 조사하며 휴식 지시를 섞으십시오.');
  if (advice.length === 0) {
    const weakest = Object.entries(state.metrics).sort((a, b) => a[1] - b[1])[0];
    add(weakest[0], '다음 층을 위한 과제', `${weakest[0]} ${Math.round(weakest[1])}`, '이번에 가장 낮았던 지표를 보완하는 선택으로 다른 엔딩을 노려보십시오.');
  }
  return advice.slice(0, 4);
}
