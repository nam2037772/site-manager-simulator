/**
 * 현장사무실 화면.
 * 서류함 + 검측 현황 + 회의/기록 요약.
 */

import { el } from '../ui/dom.js';
import { documentsPanel } from '../ui/Documents.js';
import { TASK_MAP, activeTasks } from '../data/schedule.js';

const INSPECTION_LABEL = {
  approved: ['승인', 'ok'],
  skipped: ['생략(강행)', 'bad'],
  requested: ['요청', 'info'],
  rejected: ['반려', 'bad']
};

export function officePanel(engine, rerender) {
  const s = engine.state;

  const inspectionTasks = activeTasks().filter((t) => t.inspectionKey);
  const inspections = inspectionTasks.map((t) => {
    const status = s.inspections[t.inspectionKey];
    const [label, cls] = INSPECTION_LABEL[status] || ['미승인', 'warn'];
    return el('div', { class: 'list-row' }, [
      el('span', { text: t.name }),
      el('span', { class: `badge ${cls}`, text: label })
    ]);
  });

  return el('div', {}, [
    el('div', { class: 'section' }, [
      el('h2', { text: '검측 현황' }),
      ...inspections,
      el('p', {
        class: 'faint',
        text: '검측이 승인되지 않은 상태에서 타설하면 은폐부위를 스스로 입증해야 하는 상황이 됩니다.'
      })
    ]),
    documentsPanel(engine, rerender),
    el('div', { class: 'section' }, [
      el('h2', { text: '메모' }),
      el('p', {
        class: 'faint',
        text: '이 프로토타입은 문서의 내용을 작성하지 않습니다. 목적·상태·제출 여부·연관 공정만 관리합니다.'
      })
    ])
  ]);
}

export function schedulePanel(engine) {
  const s = engine.state;
  const rows = activeTasks().map((task) => {
    const st = s.tasks[task.id];
    const cls =
      st.status === 'done' ? 'ok' : st.status === 'active' ? 'info' : st.status === 'blocked' ? 'bad' : 'warn';
    const statusText =
      { done: '완료', active: '진행', ready: '착수 가능', blocked: '정지', locked: '대기' }[st.status] || st.status;

    return el('div', { class: 'card' }, [
      el('div', { class: 'head' }, [
        el('strong', { text: task.name }),
        el('span', { class: `badge ${cls}`, text: statusText })
      ]),
      el('div', { class: 'progress' }, [el('i', { style: { width: `${Math.round(st.progress * 100)}%` } })]),
      el('div', { class: 'faint' }, [
        `${task.duration}일 · 인원 ${task.crew}명`,
        st.completedDay ? ` · D+${st.completedDay} 완료` : '',
        st.forced ? ' · ⚠ 강행' : '',
        st.defects.length ? ` · 결함 ${st.defects.length}건` : ''
      ]),
      st.status === 'blocked' && st.blockedBy && st.blockedBy.length
        ? el('div', { class: 'faint', style: { color: '#ffb4b4' }, text: `정지 사유: ${st.blockedBy.map((b) => b.label).join(', ')}` })
        : null,
      st.status === 'locked' && task.prerequisites.length
        ? el('div', { class: 'faint', text: `선행: ${task.prerequisites.map((p) => TASK_MAP[p]?.name || p).join(', ')}` })
        : null
    ]);
  });

  return el('div', {}, [
    el('div', { class: 'section' }, [
      el('h2', { text: `공정표 (구현 범위: 착공 준비 ~ 1층 골조, ${rows.length}개 공정)` }),
      el('p', { class: 'faint', text: '2층·3층·옥탑 공정은 데이터에 정의되어 있으나 이번 프로토타입에서는 비활성입니다.' })
    ]),
    ...rows
  ]);
}
