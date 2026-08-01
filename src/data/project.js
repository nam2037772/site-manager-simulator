/**
 * 첫 캠페인 정의.
 * 값 자체가 게임 밸런스와 사건 문구에 인용되므로 한 곳에서만 관리한다.
 */

export const CAMPAIGN = {
  id: 'campaign-office-3f',
  title: '3층 철근콘크리트 업무시설 신축공사',
  subtitle: '한강대로 소규모 업무시설 신축공사',
  client: '대성디앤씨(건축주)',
  owner: '대성디앤씨 대표 김성호',
  contractor: '한도건설㈜',
  supervisor: '건축사사무소 정담 (책임감리)',
  use: '업무시설',
  structure: '철근콘크리트조',
  floors: { above: 3, below: 0 },
  grossArea: 900, // ㎡
  floorArea: 300, // ㎡
  foundation: '독립기초 + 지중보 (설계도서 기준)',
  roofStructure: '옥탑 계단실 및 물탱크실',
  durationDays: 120,
  contractAmount: '28억 원 (게임 내 가상 금액)',
  season: '봄~여름 착공 (강우·폭염 이벤트 발생)',
  /** 오늘 프로토타입에서 실제 플레이 가능한 범위 */
  prototypeScope: {
    fromPhase: 'preconstruction',
    toPhase: 'frame_1f',
    goalTaskId: 'f1-strip',
    note: '2층 이상 골조와 마감공사는 후속 단계에서 구현한다.'
  }
};

/** 초기 지표 */
export const INITIAL_METRICS = {
  schedule: 60,
  cost: 70,
  quality: 70,
  safety: 70,
  trust: 60,
  stamina: 80
};

/** 초기 자원. 이번 범위에서는 세분화하지 않는다. */
export const INITIAL_RESOURCES = {
  cash: 100, // 자금 여유도 0~100 (원가 지표와 별개로 현금 흐름 표현)
  workers: 22, // 투입 가능 인원
  rebar: 30, // 철근 재고(일 단위 소요 기준)
  formwork: 30, // 거푸집 재고
  concrete: 0, // 당일 반입된 레미콘 (타설일에만 확보)
  equipment: 2 // 가용 중장비 수
};

export const DISCLAIMER =
  '본 게임의 건설기준, 법령 및 현장 판단 내용은 교육과 시뮬레이션을 위한 것이며, 실제 공사에서는 최신 법령, 국가건설기준, 설계도서, 계약조건, 감리 및 관계 전문가의 검토를 우선해야 합니다.';
