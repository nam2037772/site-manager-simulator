/**
 * 데이터 정합성 검증.
 * 테스트에서 호출하지만, 개발 중 브라우저 콘솔에서도 실행할 수 있다.
 */

import { METRIC_KEYS, PHASE_IDS, DOC_STATUS } from './constants.js';
import { TASKS, TASK_MAP, activeTasks } from '../data/schedule.js';
import { DOCUMENTS, DOCUMENT_MAP } from '../data/documents.js';
import { EVENTS, EVENT_MAP } from '../data/events/index.js';
import { CHARACTER_MAP } from '../data/characters.js';
import { STANDARDS } from '../data/standards.js';
import { ENDINGS } from '../data/endings.js';
import { INITIAL_RESOURCES } from '../data/project.js';

const DOC_STATUS_VALUES = Object.values(DOC_STATUS);
const RESOURCE_KEYS = Object.keys(INITIAL_RESOURCES);
const TASK_OPS = ['markForced', 'addDefect', 'addProgress', 'reset', 'complete'];
const INSPECTION_VALUES = ['requested', 'approved', 'skipped', 'rejected'];

export function validateTasks() {
  const errors = [];
  const seen = new Set();

  for (const task of TASKS) {
    if (seen.has(task.id)) errors.push(`중복 공정 ID: ${task.id}`);
    seen.add(task.id);

    if (!PHASE_IDS.includes(task.phase)) errors.push(`${task.id}: 알 수 없는 phase "${task.phase}"`);
    if (!(task.duration > 0)) errors.push(`${task.id}: duration 이 0 이하`);

    for (const pre of task.prerequisites) {
      if (!TASK_MAP[pre]) errors.push(`${task.id}: 존재하지 않는 선행공정 "${pre}"`);
    }
    for (const docId of task.requiredDocs) {
      if (!DOCUMENT_MAP[docId]) errors.push(`${task.id}: 존재하지 않는 문서 "${docId}"`);
    }
    for (const key of Object.keys(task.consumes || {})) {
      if (!RESOURCE_KEYS.includes(key)) errors.push(`${task.id}: 알 수 없는 자원 "${key}"`);
    }
  }

  // 구현 범위 안에서 선행공정이 범위 밖을 참조하면 영원히 잠긴다
  const activeIds = new Set(activeTasks().map((t) => t.id));
  for (const task of activeTasks()) {
    for (const pre of task.prerequisites) {
      if (!activeIds.has(pre)) {
        errors.push(`${task.id}: 구현 범위 밖 공정 "${pre}" 을 선행으로 참조 (진행 불가)`);
      }
    }
  }

  // 순환 참조 검사
  const state = {};
  const visit = (id, stack) => {
    if (state[id] === 'done') return;
    if (stack.includes(id)) {
      errors.push(`공정 순환 참조: ${[...stack, id].join(' → ')}`);
      return;
    }
    const task = TASK_MAP[id];
    if (!task) return;
    for (const pre of task.prerequisites) visit(pre, [...stack, id]);
    state[id] = 'done';
  };
  for (const task of TASKS) visit(task.id, []);

  return errors;
}

export function validateDocuments() {
  const errors = [];
  const seen = new Set();

  for (const doc of DOCUMENTS) {
    if (seen.has(doc.id)) errors.push(`중복 문서 ID: ${doc.id}`);
    seen.add(doc.id);

    if (doc.producedBy && !TASK_MAP[doc.producedBy]) {
      errors.push(`${doc.id}: producedBy 가 존재하지 않는 공정 "${doc.producedBy}"`);
    }
    for (const taskId of doc.requiredFor) {
      if (!TASK_MAP[taskId]) errors.push(`${doc.id}: requiredFor 가 존재하지 않는 공정 "${taskId}"`);
    }
    for (const ref of doc.refs || []) {
      if (!STANDARDS[ref]) errors.push(`${doc.id}: 알 수 없는 기준 참조 "${ref}"`);
    }
    if (!doc.producedBy && !doc.manual) {
      errors.push(`${doc.id}: producedBy 도 없고 manual 도 아니면 영원히 제출할 수 없다`);
    }
  }
  return errors;
}

export function validateEvents() {
  const errors = [];
  const seen = new Set();

  for (const event of EVENTS) {
    if (seen.has(event.id)) errors.push(`중복 사건 ID: ${event.id}`);
    seen.add(event.id);

    if (!event.title) errors.push(`${event.id}: 제목 없음`);
    if (!event.actions || event.actions.length === 0) errors.push(`${event.id}: 선택지가 없다`);

    for (const actor of event.actors || []) {
      if (!CHARACTER_MAP[actor]) errors.push(`${event.id}: 알 수 없는 인물 "${actor}"`);
    }

    const invIds = new Set((event.investigations || []).map((i) => i.id));
    for (const inv of event.investigations || []) {
      if (!inv.reveal) errors.push(`${event.id}/${inv.id}: reveal 텍스트 없음`);
      for (const unlocked of inv.unlocks || []) {
        if (!(event.actions || []).some((a) => a.id === unlocked)) {
          errors.push(`${event.id}/${inv.id}: 존재하지 않는 선택지 "${unlocked}" 를 unlock`);
        }
      }
      for (const ref of inv.refs || []) {
        if (!STANDARDS[ref]) errors.push(`${event.id}/${inv.id}: 알 수 없는 기준 참조 "${ref}"`);
      }
      for (const id of Object.keys(inv.trust || {})) {
        if (!CHARACTER_MAP[id]) errors.push(`${event.id}/${inv.id}: 알 수 없는 인물 신뢰도 "${id}"`);
      }
    }

    const actionIds = new Set();
    for (const action of event.actions || []) {
      if (actionIds.has(action.id)) errors.push(`${event.id}: 중복 선택지 ID "${action.id}"`);
      actionIds.add(action.id);

      if (!action.result) errors.push(`${event.id}/${action.id}: 결과 텍스트가 없다`);

      for (const req of action.requires || []) {
        if (!invIds.has(req)) errors.push(`${event.id}/${action.id}: 존재하지 않는 확인 항목 "${req}" 요구`);
      }

      const fx = action.effects || {};
      for (const key of Object.keys(fx.metrics || {})) {
        if (!METRIC_KEYS.includes(key)) errors.push(`${event.id}/${action.id}: 잘못된 지표명 "${key}"`);
      }
      for (const key of Object.keys(fx.resources || {})) {
        if (!RESOURCE_KEYS.includes(key)) errors.push(`${event.id}/${action.id}: 잘못된 자원명 "${key}"`);
      }
      for (const key of Object.keys(fx.trust || {})) {
        if (!CHARACTER_MAP[key]) errors.push(`${event.id}/${action.id}: 잘못된 인물 "${key}"`);
      }
      for (const d of fx.docs || []) {
        if (!DOCUMENT_MAP[d.id]) errors.push(`${event.id}/${action.id}: 알 수 없는 문서 "${d.id}"`);
        if (!DOC_STATUS_VALUES.includes(d.status)) {
          errors.push(`${event.id}/${action.id}: 잘못된 문서 상태 "${d.status}"`);
        }
      }
      for (const t of fx.tasks || []) {
        if (!TASK_MAP[t.id]) errors.push(`${event.id}/${action.id}: 알 수 없는 공정 "${t.id}"`);
        if (!TASK_OPS.includes(t.op)) errors.push(`${event.id}/${action.id}: 잘못된 공정 op "${t.op}"`);
      }
      for (const v of Object.values(fx.inspections || {})) {
        if (!INSPECTION_VALUES.includes(v)) {
          errors.push(`${event.id}/${action.id}: 잘못된 검측 상태 "${v}"`);
        }
      }

      for (const d of action.delayed || []) {
        if (!EVENT_MAP[d.eventId]) {
          errors.push(`${event.id}/${action.id}: 존재하지 않는 지연 사건 "${d.eventId}"`);
        }
        if (!(d.dayOffset > 0)) errors.push(`${event.id}/${action.id}: dayOffset 이 0 이하`);
        if (!(d.probability > 0 && d.probability <= 1)) {
          errors.push(`${event.id}/${action.id}: probability 범위 오류 (${d.probability})`);
        }
      }
    }

    // 조건에서 참조하는 공정 id 유효성
    const c = event.conditions || {};
    for (const key of ['tasksDone', 'tasksNotDone', 'tasksActive', 'tasksActiveOrDone', 'tasksReadyOrActive']) {
      for (const id of c[key] || []) {
        if (!TASK_MAP[id]) errors.push(`${event.id}: 조건 ${key} 에 존재하지 않는 공정 "${id}"`);
      }
    }
    for (const key of Object.keys(c.metricBelow || {})) {
      if (!METRIC_KEYS.includes(key)) errors.push(`${event.id}: 조건 metricBelow 에 잘못된 지표 "${key}"`);
    }
    for (const key of Object.keys(c.metricAbove || {})) {
      if (!METRIC_KEYS.includes(key)) errors.push(`${event.id}: 조건 metricAbove 에 잘못된 지표 "${key}"`);
    }

    for (const ref of event.knowledge?.refs || []) {
      if (!STANDARDS[ref]) errors.push(`${event.id}: 알 수 없는 기준 참조 "${ref}"`);
    }
  }

  return errors;
}

export function validateStandards() {
  const errors = [];
  for (const [code, std] of Object.entries(STANDARDS)) {
    if (std.code !== code) errors.push(`${code}: code 필드 불일치 (${std.code})`);
    if (!std.title) errors.push(`${code}: title 없음`);
    if (!std.sourceKey) errors.push(`${code}: sourceKey 없음`);
    if (typeof std.verified !== 'boolean') errors.push(`${code}: verified 가 boolean 이 아님`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(std.checkedDate || '')) {
      errors.push(`${code}: checkedDate 형식 오류 (${std.checkedDate})`);
    }
    if (std.verified === false && !std.reviewNote) {
      errors.push(`${code}: verified:false 인데 reviewNote 가 비어 있다`);
    }
  }
  return errors;
}

export function validateEndings() {
  const errors = [];
  const seen = new Set();
  for (const ending of ENDINGS) {
    if (seen.has(ending.id)) errors.push(`중복 엔딩 ID: ${ending.id}`);
    seen.add(ending.id);
    if (typeof ending.condition !== 'function') errors.push(`${ending.id}: condition 이 함수가 아님`);
    if (!['fail', 'clear'].includes(ending.kind)) errors.push(`${ending.id}: 잘못된 kind "${ending.kind}"`);
    if (!ending.title) errors.push(`${ending.id}: 제목 없음`);
  }
  // 사건이 강제하는 엔딩이 실재하는가
  for (const event of EVENTS) {
    if (event.forcesEnding && !seen.has(event.forcesEnding)) {
      errors.push(`${event.id}: 존재하지 않는 엔딩 "${event.forcesEnding}" 강제`);
    }
  }
  return errors;
}

export function validateAll() {
  return {
    tasks: validateTasks(),
    documents: validateDocuments(),
    events: validateEvents(),
    standards: validateStandards(),
    endings: validateEndings()
  };
}

export function validationErrorCount(result = validateAll()) {
  return Object.values(result).reduce((sum, list) => sum + list.length, 0);
}
