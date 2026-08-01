/**
 * 문서 정의.
 *
 * 이 프로토타입은 문서 "내용"을 작성하지 않는다. 목적/상태/제출여부/연관공정만 관리한다.
 *  - producedBy : 해당 공정이 끝나면 자동으로 '제출' 상태가 된다.
 *  - manual     : 사무실 화면에서 플레이어가 직접 작성/제출할 수 있다(체력 소모).
 *  - requiredFor: 이 문서가 승인되지 않으면 해당 공정이 blocked 된다.
 *  - approvalDays: 제출 후 승인까지 걸리는 기본 일수(감리 신뢰도에 따라 가감).
 */

import { DOC_STATUS } from '../utils/constants.js';

export const DOCUMENTS = [
  // ── 착공 준비 ────────────────────────────────────────────────
  {
    id: 'doc-contract-review',
    title: '계약·설계도서 검토조서',
    category: '공무',
    purpose: '계약조건과 설계도서의 범위·불일치를 착공 전에 정리한다.',
    producedBy: 'contract-review',
    manual: true,
    approvalDays: 1,
    requiredFor: ['start-notice'],
    relatedPhase: 'preconstruction',
    refs: ['설계도서 우선']
  },
  {
    id: 'doc-manager-appointment',
    title: '현장대리인(현장소장) 선임계',
    category: '공무',
    purpose: '현장 책임자를 발주자·인허가기관에 통보한다.',
    producedBy: 'site-organization',
    manual: true,
    approvalDays: 1,
    requiredFor: ['start-notice'],
    relatedPhase: 'preconstruction',
    refs: []
  },
  {
    id: 'doc-baseline-schedule',
    title: '예정공정표',
    category: '공정',
    purpose: '착공~준공의 기준 공정을 정하고 이후 실적과 비교한다.',
    producedBy: 'baseline-schedule',
    manual: true,
    approvalDays: 1,
    requiredFor: ['start-notice'],
    relatedPhase: 'preconstruction',
    refs: []
  },
  {
    id: 'doc-construction-plan',
    title: '시공계획서',
    category: '시공',
    purpose: '주요 공종의 시공 방법·순서·투입 계획을 정리한다.',
    producedBy: 'construction-plan',
    manual: true,
    approvalDays: 2,
    requiredFor: ['start-notice'],
    relatedPhase: 'preconstruction',
    refs: []
  },
  {
    id: 'doc-quality-plan',
    title: '품질시험계획서',
    category: '품질',
    purpose: '공종별 품질시험 종목·빈도·시험실 확보 계획을 정한다.',
    producedBy: 'quality-plan',
    manual: true,
    approvalDays: 2,
    requiredFor: ['foundation-pour'],
    relatedPhase: 'preconstruction',
    refs: ['건설기술 진흥법 제55조']
  },
  {
    id: 'doc-safety-plan',
    title: '안전보건관리계획 및 위험성평가',
    category: '안전',
    purpose: '현장 위험요인을 사전에 도출하고 대책을 정한다.',
    producedBy: 'safety-plan',
    manual: true,
    approvalDays: 2,
    requiredFor: ['safety-signage', 'excavation'],
    relatedPhase: 'preconstruction',
    refs: ['건설기술 진흥법 시행령 제98조', '산업안전보건법 제51조']
  },
  {
    id: 'doc-temp-plan',
    title: '가설계획도',
    category: '가설',
    purpose: '가설울타리·사무실·적치장·동선을 배치한다.',
    producedBy: 'temporary-plan',
    manual: true,
    approvalDays: 1,
    requiredFor: ['site-fence'],
    relatedPhase: 'preconstruction',
    refs: []
  },
  {
    id: 'doc-material-plan',
    title: '자재승인 계획',
    category: '공무',
    purpose: '주요 자재의 승인 요청 시점을 공정에 맞춰 배치한다.',
    producedBy: 'material-approval-plan',
    manual: true,
    approvalDays: 1,
    requiredFor: [],
    relatedPhase: 'preconstruction',
    refs: []
  },
  {
    id: 'doc-inspection-plan',
    title: '검측 및 시험 계획',
    category: '품질',
    purpose: '검측 포인트와 입회 시험 시점을 감리와 사전 합의한다.',
    producedBy: 'inspection-plan',
    manual: true,
    approvalDays: 1,
    requiredFor: [],
    relatedPhase: 'preconstruction',
    refs: []
  },
  {
    id: 'doc-start-notice',
    title: '착공신고 서류',
    category: '인허가',
    purpose: '공사 착수를 허가권자에게 신고한다.',
    producedBy: 'start-notice',
    manual: true,
    approvalDays: 3,
    requiredFor: ['site-clearing'],
    relatedPhase: 'preconstruction',
    refs: ['건축법 제21조']
  },

  // ── 자재·품질 ────────────────────────────────────────────────
  {
    id: 'doc-material-rebar',
    title: '철근 자재승인서',
    category: '자재',
    purpose: '반입 전 철근의 규격·제조사를 승인받는다.',
    producedBy: null,
    manual: true,
    approvalDays: 2,
    requiredFor: ['foundation-rebar'],
    relatedPhase: 'foundation',
    refs: ['KCS 14 20 11']
  },
  {
    id: 'doc-mill-sheet',
    title: '철근 시험성적서(밀시트)',
    category: '품질',
    purpose: '반입 철근의 기계적 성질을 확인한다.',
    producedBy: null,
    manual: true,
    approvalDays: 1,
    requiredFor: [],
    relatedPhase: 'foundation',
    refs: ['KCS 14 20 11']
  },
  {
    id: 'doc-mix-design',
    title: '콘크리트 배합설계 승인서',
    category: '자재',
    purpose: '설계기준강도에 맞는 배합을 사전에 승인받는다.',
    producedBy: null,
    manual: true,
    approvalDays: 2,
    requiredFor: ['foundation-pour'],
    relatedPhase: 'foundation',
    refs: ['KS F 4009', 'KCS 14 20 10']
  },
  {
    id: 'doc-pour-plan',
    title: '콘크리트 타설 작업계획서',
    category: '시공',
    purpose: '타설 순서·펌프카 배치·인원·비상조치를 정한다.',
    producedBy: null,
    manual: true,
    approvalDays: 1,
    requiredFor: ['foundation-pour', 'f1-pour'],
    relatedPhase: 'foundation',
    refs: ['KCS 14 20 10']
  },
  {
    id: 'doc-insp-foundation',
    title: '기초 철근 검측요청서',
    category: '검측',
    purpose: '타설 전 배근 상태를 감리에게 확인받는다.',
    producedBy: null,
    manual: true,
    approvalDays: 1,
    requiredFor: ['foundation-inspection'],
    relatedPhase: 'foundation',
    refs: ['KCS 14 20 11', 'KDS 14 20 50']
  },
  {
    id: 'doc-insp-f1',
    title: '1층 골조 검측요청서',
    category: '검측',
    purpose: '1층 슬래브 타설 전 배근·매립·거푸집 상태를 확인받는다.',
    producedBy: null,
    manual: true,
    approvalDays: 1,
    requiredFor: ['f1-inspection'],
    relatedPhase: 'frame_1f',
    refs: ['KCS 14 20 11', 'KCS 14 20 12']
  },
  {
    id: 'doc-concrete-test',
    title: '콘크리트 품질시험 성적서',
    category: '품질',
    purpose: '슬럼프·공기량·압축강도 시험 결과를 기록한다.',
    producedBy: null,
    manual: true,
    approvalDays: 1,
    requiredFor: [],
    relatedPhase: 'foundation',
    refs: ['KS F 2402', 'KS F 2421', 'KS F 2405']
  },

  // ── 안전·기록 ────────────────────────────────────────────────
  {
    id: 'doc-risk-assessment-shoring',
    title: '거푸집·동바리 작업 위험성평가',
    category: '안전',
    purpose: '동바리 조립·해체 작업의 위험요인과 대책을 정리한다.',
    producedBy: null,
    manual: true,
    approvalDays: 1,
    requiredFor: ['f1-shoring'],
    relatedPhase: 'frame_1f',
    refs: ['안전보건규칙 제332조', 'KCS 21 50 05']
  },
  {
    id: 'doc-minutes',
    title: '착수 및 정기 회의록',
    category: '공무',
    purpose: '구두 협의를 기록으로 남긴다.',
    producedBy: null,
    manual: true,
    approvalDays: 0,
    requiredFor: [],
    relatedPhase: 'preconstruction',
    refs: []
  },
  {
    id: 'doc-photo-log',
    title: '현장사진대장',
    category: '기록',
    purpose: '은폐되는 부위의 시공 상태를 사진으로 남긴다.',
    producedBy: null,
    manual: true,
    approvalDays: 0,
    requiredFor: [],
    relatedPhase: 'foundation',
    refs: []
  },
  {
    id: 'doc-progress-billing',
    title: '기성 청구자료',
    category: '공무',
    purpose: '기성 인정을 위한 실적·사진·검측 기록을 정리한다.',
    producedBy: null,
    manual: true,
    approvalDays: 2,
    requiredFor: [],
    relatedPhase: 'foundation',
    refs: []
  }
];

export const DOCUMENT_MAP = Object.fromEntries(DOCUMENTS.map((d) => [d.id, d]));
export const DOCUMENT_IDS = DOCUMENTS.map((d) => d.id);

/** 초기 문서 상태 */
export function createInitialDocuments() {
  const out = {};
  for (const doc of DOCUMENTS) {
    out[doc.id] = {
      status: DOC_STATUS.NOT_SUBMITTED,
      submittedDay: null,
      approvedDay: null,
      rejectedReason: null
    };
  }
  return out;
}

/** taskId 를 막고 있는 문서 목록 */
export function documentsBlocking(taskId) {
  return DOCUMENTS.filter((d) => d.requiredFor.includes(taskId));
}
