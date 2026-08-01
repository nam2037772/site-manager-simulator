/**
 * 문서 엔진.
 * 문서 내용은 만들지 않는다. 상태 전이(미작성 → 제출 → 승인/반려)와 공정 게이트만 담당한다.
 */

import { DOC_STATUS } from '../utils/constants.js';
import { DOCUMENTS, DOCUMENT_MAP } from '../data/documents.js';

/** 감리 신뢰도가 높으면 승인이 빨라진다 */
function approvalDelayFor(state, def) {
  const supervisorTrust = state.characters.supervisor?.trust ?? 50;
  let days = def.approvalDays ?? 1;
  if (supervisorTrust >= 75) days = Math.max(0, days - 1);
  else if (supervisorTrust <= 35) days += 1;
  return days;
}

/** 플레이어가 사무실에서 문서를 작성·제출한다 */
export function submitDocument(state, docId) {
  const def = DOCUMENT_MAP[docId];
  const st = state.documents[docId];
  if (!def || !st) return { ok: false, message: '알 수 없는 문서입니다.' };
  if (st.status === DOC_STATUS.APPROVED) return { ok: false, message: '이미 승인된 문서입니다.' };
  if (st.status === DOC_STATUS.SUBMITTED) return { ok: false, message: '제출 후 승인 대기 중입니다.' };
  if (!def.manual) return { ok: false, message: '이 문서는 공정 완료 시 자동으로 제출됩니다.' };

  st.status = DOC_STATUS.SUBMITTED;
  st.submittedDay = state.day;
  st.rejectedReason = null;
  return { ok: true, message: `${def.title} 을(를) 제출했습니다.`, staminaCost: 2 };
}

/** 사건 효과로 문서 상태를 직접 바꾼다 */
export function applyDocOps(state, ops = []) {
  for (const op of ops) {
    const st = state.documents[op.id];
    if (!st) continue;
    st.status = op.status;
    if (op.status === DOC_STATUS.SUBMITTED) st.submittedDay = state.day;
    if (op.status === DOC_STATUS.APPROVED) {
      st.approvedDay = state.day;
      state.stats.docsApproved += 1;
    }
  }
}

/**
 * 하루 종료 시 승인 심사.
 * @returns 승인된 문서 id 배열
 */
export function tickApprovals(state, { boost = 0 } = {}) {
  const approved = [];
  for (const def of DOCUMENTS) {
    const st = state.documents[def.id];
    if (!st || st.status !== DOC_STATUS.SUBMITTED) continue;
    const need = approvalDelayFor(state, def);
    const elapsed = state.day - (st.submittedDay ?? state.day) + boost;
    if (elapsed >= need) {
      st.status = DOC_STATUS.APPROVED;
      st.approvedDay = state.day;
      state.stats.docsApproved += 1;
      approved.push(def.id);
    }
  }
  return approved;
}

/** 현재 미승인 상태로 공정을 막고 있는 문서 */
export function blockingDocuments(state) {
  return DOCUMENTS.filter((def) => {
    if (def.requiredFor.length === 0) return false;
    const st = state.documents[def.id];
    return st && st.status !== DOC_STATUS.APPROVED;
  });
}

export function documentSummary(state) {
  const counts = { 'not-submitted': 0, draft: 0, submitted: 0, approved: 0, rejected: 0 };
  for (const def of DOCUMENTS) {
    const st = state.documents[def.id];
    if (st) counts[st.status] = (counts[st.status] || 0) + 1;
  }
  return counts;
}
