/**
 * 공정 엔진.
 *  - 선후행 관계, 문서 게이트, 검측 게이트, 자원, 날씨를 종합해 매일 진행률을 올린다.
 *  - "강행"은 별도의 사건 효과(markForced)로만 가능하며, 엔진이 스스로 게이트를 무시하지 않는다.
 */

import { TASK_STATUS, DOC_STATUS, clamp, phaseOrder } from '../utils/constants.js';
import { activeTasks, TASK_MAP } from '../data/schedule.js';
import { DOCUMENT_MAP } from '../data/documents.js';
import { weatherWorkFactor } from './WeatherEngine.js';

/** 선행공정이 모두 완료되었는가 */
export function prerequisitesMet(state, task) {
  return task.prerequisites.every((id) => state.tasks[id]?.status === TASK_STATUS.DONE);
}

/**
 * 진행을 막고 있는 사유 목록.
 * 비어 있으면 착수 가능.
 */
export function blockingReasons(state, task) {
  const reasons = [];

  for (const docId of task.requiredDocs) {
    const doc = state.documents[docId];
    const def = DOCUMENT_MAP[docId];
    if (!doc || doc.status !== DOC_STATUS.APPROVED) {
      reasons.push({ type: 'document', id: docId, label: `${def ? def.title : docId} 미승인` });
    }
  }

  if (task.gateInspection) {
    const insp = state.inspections[task.gateInspection];
    if (insp !== 'approved' && insp !== 'skipped') {
      reasons.push({ type: 'inspection', id: task.gateInspection, label: '선행 검측 미승인' });
    }
  }

  for (const [key, perDay] of Object.entries(task.consumes || {})) {
    if ((state.resources[key] ?? 0) < perDay) {
      reasons.push({ type: 'resource', id: key, label: `${resourceLabel(key)} 부족` });
    }
  }

  return reasons;
}

export function resourceLabel(key) {
  return (
    {
      cash: '자금',
      workers: '인원',
      rebar: '철근',
      formwork: '거푸집',
      concrete: '레미콘',
      equipment: '장비'
    }[key] || key
  );
}

/** 모든 공정의 status 를 현재 상태에 맞게 재계산 */
export function refreshStatuses(state) {
  for (const task of activeTasks()) {
    const st = state.tasks[task.id];
    if (!st || st.status === TASK_STATUS.DONE) continue;

    if (!prerequisitesMet(state, task)) {
      st.status = TASK_STATUS.LOCKED;
      continue;
    }

    const reasons = blockingReasons(state, task);
    if (reasons.length > 0 && !st.forced) {
      st.status = TASK_STATUS.BLOCKED;
      st.blockedBy = reasons;
      continue;
    }

    st.blockedBy = [];
    st.status = st.progress > 0 ? TASK_STATUS.ACTIVE : TASK_STATUS.READY;
  }
  return state;
}

/** 오늘 진행 가능한 공정 (정렬됨) */
export function workableTasks(state) {
  refreshStatuses(state);
  return activeTasks()
    .filter((task) => {
      const st = state.tasks[task.id];
      return st && (st.status === TASK_STATUS.READY || st.status === TASK_STATUS.ACTIVE);
    })
    .sort((a, b) => phaseOrder(a.phase) - phaseOrder(b.phase));
}

/** 체력·품질에 따른 생산성 보정 */
export function crewEfficiency(state) {
  const stamina = state.metrics.stamina;
  const safety = state.metrics.safety;
  let f = 0.8 + 0.35 * (stamina / 100);
  if (safety < 30) f *= 0.85; // 안전 문제로 작업이 자주 멈춤
  return clamp(f, 0.4, 1.25);
}

/**
 * 하루치 작업 실행.
 * @returns {{progressed: Array, completed: Array, idleReasons: Array}}
 */
export function runWorkDay(state) {
  refreshStatuses(state);

  const candidates = workableTasks(state);
  let workersLeft = state.resources.workers;
  let equipmentLeft = state.resources.equipment;
  const efficiency = crewEfficiency(state);

  const progressed = [];
  const completed = [];
  const idleReasons = [];

  for (const task of candidates) {
    const st = state.tasks[task.id];

    const wFactor = weatherWorkFactor(task, state.weather.today);
    if (wFactor <= 0) {
      idleReasons.push({ taskId: task.id, reason: 'weather', label: '기상 악화로 작업 불가' });
      continue;
    }

    if (task.crew > 0) {
      if (workersLeft < task.crew) {
        idleReasons.push({ taskId: task.id, reason: 'workers', label: '투입 인원 부족' });
        continue;
      }
      if (task.equipment > equipmentLeft) {
        idleReasons.push({ taskId: task.id, reason: 'equipment', label: '장비 부족' });
        continue;
      }
      workersLeft -= task.crew;
      equipmentLeft -= task.equipment;
    }

    // 자원 소모
    for (const [key, perDay] of Object.entries(task.consumes || {})) {
      state.resources[key] = Math.max(0, (state.resources[key] ?? 0) - perDay);
    }

    // 타설일에는 레미콘이 배차된다(재고가 아니라 당일 자원). 표시용.
    if ((task.weatherTags || []).includes('pour')) {
      state.resources.concrete = Math.max(state.resources.concrete, 6);
    }

    const gain = (1 / Math.max(1, task.duration)) * wFactor * (task.crew > 0 ? efficiency : 1);
    const before = st.progress;
    st.progress = Math.min(1, st.progress + gain);
    st.workedDays += 1;
    if (st.startedDay === null) st.startedDay = state.day;
    st.status = TASK_STATUS.ACTIVE;

    progressed.push({ taskId: task.id, from: before, to: st.progress, weatherFactor: wFactor });

    if (st.progress >= 0.999) {
      completeTask(state, task.id);
      completed.push(task.id);
    }
  }

  refreshStatuses(state);
  return { progressed, completed, idleReasons };
}

/** 공정 완료 처리 (검측 승인, 문서 자동 제출 포함) */
export function completeTask(state, taskId) {
  const task = TASK_MAP[taskId];
  const st = state.tasks[taskId];
  if (!task || !st) return;

  st.progress = 1;
  st.status = TASK_STATUS.DONE;
  st.completedDay = state.day;

  // 검측 공정이면 승인 처리 (강행된 경우는 skipped 로 남는다)
  if (task.inspectionKey) {
    if (st.forced) {
      state.inspections[task.inspectionKey] = 'skipped';
      state.stats.inspectionsSkipped += 1;
    } else if (state.inspections[task.inspectionKey] !== 'skipped') {
      state.inspections[task.inspectionKey] = 'approved';
      state.stats.inspectionsPassed += 1;
    }
  }

  // 산출 문서 자동 제출
  for (const doc of Object.values(DOCUMENT_MAP)) {
    if (doc.producedBy === taskId) {
      const dst = state.documents[doc.id];
      if (dst && dst.status === DOC_STATUS.NOT_SUBMITTED) {
        dst.status = DOC_STATUS.SUBMITTED;
        dst.submittedDay = state.day;
      }
    }
  }
}

/** 공정 관련 사건 효과 적용 */
export function applyTaskOps(state, ops = []) {
  for (const op of ops) {
    const st = state.tasks[op.id];
    if (!st) continue;
    switch (op.op) {
      case 'markForced':
        st.forced = true;
        state.stats.forcedTasks += 1;
        break;
      case 'addDefect':
        if (op.value && !st.defects.includes(op.value)) st.defects.push(op.value);
        break;
      case 'addProgress':
        st.progress = clamp(st.progress + (op.value ?? 0), 0, 1);
        if (st.progress >= 0.999) completeTask(state, op.id);
        break;
      case 'reset':
        st.progress = 0;
        st.status = TASK_STATUS.READY;
        st.completedDay = null;
        break;
      case 'complete':
        completeTask(state, op.id);
        break;
      default:
        break;
    }
  }
}

/** 구현 범위 전체 진행률 0~1 */
export function scheduleProgress(state) {
  const list = activeTasks();
  let sum = 0;
  for (const task of list) {
    const st = state.tasks[task.id];
    if (!st) continue;
    sum += st.status === TASK_STATUS.DONE ? 1 : st.progress;
  }
  return list.length ? sum / list.length : 0;
}

/** 현재 진행 중인 대표 공정 */
export function currentTask(state) {
  const list = workableTasks(state);
  const active = list.find((t) => state.tasks[t.id].progress > 0);
  return active || list[0] || null;
}
