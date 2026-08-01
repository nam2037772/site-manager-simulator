/**
 * 현장사무실 - 문서 패널.
 * 문서 내용을 작성하지는 않는다. 목적/상태/제출/연관 공정만 다룬다.
 */

import { el } from './dom.js';
import { openModal, closeModal, toast } from './Dialog.js';
import { knowledgeEl } from './KnowledgePanel.js';
import { DOCUMENTS } from '../data/documents.js';
import { TASK_MAP } from '../data/schedule.js';
import { DOC_STATUS, DOC_STATUS_LABELS } from '../utils/constants.js';

const STATUS_CLASS = {
  'not-submitted': 'bad',
  draft: 'warn',
  submitted: 'info',
  approved: 'ok',
  rejected: 'bad'
};

const CATEGORY_ORDER = ['인허가', '공무', '공정', '시공', '품질', '검측', '자재', '안전', '기록'];

function docRow(doc, docState, engine, rerender) {
  const blockedTasks = doc.requiredFor
    .map((id) => TASK_MAP[id])
    .filter(Boolean)
    .map((t) => t.name);

  const canSubmit = doc.manual && docState.status === DOC_STATUS.NOT_SUBMITTED;

  return el('div', { class: 'card' }, [
    el('div', { class: 'head' }, [
      el('strong', { text: doc.title }),
      el('span', { class: `badge ${STATUS_CLASS[docState.status] || ''}`, text: DOC_STATUS_LABELS[docState.status] })
    ]),
    el('div', { class: 'desc', text: doc.purpose }),
    blockedTasks.length
      ? el('div', { class: 'faint', text: `필요 공정: ${blockedTasks.join(', ')}` })
      : null,
    docState.status === DOC_STATUS.SUBMITTED
      ? el('div', { class: 'faint', text: `D+${docState.submittedDay} 제출 · 승인 대기` })
      : null,
    docState.status === DOC_STATUS.APPROVED
      ? el('div', { class: 'faint', text: `D+${docState.approvedDay} 승인` })
      : null,
    el('div', { class: 'row', style: { marginTop: '0.45rem' } }, [
      canSubmit
        ? el('button', {
            text: '작성·제출 (체력 -2)',
            'data-action': `submit-doc:${doc.id}`,
            onClick: () => {
              const r = engine.submitDocument(doc.id);
              toast(r.message);
              rerender();
            }
          })
        : null,
      !doc.manual && docState.status === DOC_STATUS.NOT_SUBMITTED
        ? el('span', { class: 'faint', text: '해당 공정이 끝나면 자동 제출됩니다.' })
        : null,
      doc.refs && doc.refs.length
        ? el('button', {
            class: 'btn-ghost',
            text: '관련 기준',
            onClick: () =>
              openModal({
                title: doc.title,
                body: [
                  el('p', { class: 'muted', text: doc.purpose }),
                  knowledgeEl({ title: '관련 기준·법령', body: '', refs: doc.refs })
                ],
                actions: [el('button', { text: '확인', onClick: closeModal })]
              })
          })
        : null
    ])
  ]);
}

export function documentsPanel(engine, rerender) {
  const state = engine.state;
  const groups = new Map();
  for (const doc of DOCUMENTS) {
    if (!groups.has(doc.category)) groups.set(doc.category, []);
    groups.get(doc.category).push(doc);
  }

  const counts = { approved: 0, submitted: 0, pending: 0 };
  for (const doc of DOCUMENTS) {
    const s = state.documents[doc.id].status;
    if (s === DOC_STATUS.APPROVED) counts.approved += 1;
    else if (s === DOC_STATUS.SUBMITTED) counts.submitted += 1;
    else counts.pending += 1;
  }

  const sortedCategories = [...groups.keys()].sort(
    (a, b) => (CATEGORY_ORDER.indexOf(a) + 99) % 999 - ((CATEGORY_ORDER.indexOf(b) + 99) % 999)
  );

  return el('div', {}, [
    el('div', { class: 'section' }, [
      el('h2', { text: '현장사무실 · 서류함' }),
      el('div', { class: 'row' }, [
        el('span', { class: 'badge ok', text: `승인 ${counts.approved}` }),
        el('span', { class: 'badge info', text: `대기 ${counts.submitted}` }),
        el('span', { class: 'badge bad', text: `미작성 ${counts.pending}` })
      ]),
      el('p', {
        class: 'faint',
        text: '미승인 문서는 관련 공정을 정지시킵니다. 검측요청서·자재승인서·타설계획서는 직접 작성해야 합니다.'
      })
    ]),
    ...sortedCategories.map((cat) =>
      el('div', { class: 'section' }, [
        el('h2', { text: cat }),
        ...groups.get(cat).map((doc) => docRow(doc, state.documents[doc.id], engine, rerender))
      ])
    )
  ]);
}
