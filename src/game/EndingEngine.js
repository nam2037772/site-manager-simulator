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
