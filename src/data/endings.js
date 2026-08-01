/**
 * 엔딩 정의.
 * priority 가 높은 것부터 검사하고, 조건을 만족하는 첫 엔딩을 채택한다.
 *
 * kind: 'fail'  진행 불가로 조기 종료
 *       'clear' 1층 골조 완료 도달
 */

/** 지표가 위험 수준(<=10)에 이 일수 이상 머물면 파국으로 본다 */
export const CRITICAL_DAYS_LIMIT = 3;

const criticalFor = (key) => (s) => (s.criticalDays?.[key] ?? 0) >= CRITICAL_DAYS_LIMIT;

export const ENDINGS = [
  // ── 조기 종료(실패) 계열 ────────────────────────────────────
  {
    id: 'ending-accident',
    kind: 'fail',
    priority: 100,
    title: '중대재해로 공사가 중단되었다',
    summary: '현장에서 중대재해가 발생해 공사가 전면 중지되고, 현장소장은 교체되었다.',
    body:
      '무엇을 얼마나 빨리 지었는지는 더 이상 중요하지 않게 되었다. 안전은 공정·원가와 나란히 놓고 저울질할 수 있는 항목이 아니었다.',
    condition: (s) => (s.stats.seriousIncidents || 0) > 0 || criticalFor('safety')(s)
  },
  {
    id: 'ending-burnout',
    kind: 'fail',
    priority: 90,
    title: '체력이 바닥나 현장을 떠났다',
    summary: '판단이 무뎌지고 실수가 잦아졌다. 결국 병가를 내고 현장에서 내려왔다.',
    body:
      '모든 것을 직접 확인하려 했고, 그래서 아무것도 제대로 확인하지 못하게 되었다. 현장소장의 체력은 자원이다. 경고가 3일 이어지는 동안 쉬지 않은 결과다.',
    condition: criticalFor('stamina')
  },
  {
    id: 'ending-dismissed',
    kind: 'fail',
    priority: 85,
    title: '신뢰를 잃고 교체되었다',
    summary: '감리·건축주·본사 모두와 관계가 무너져 현장소장이 교체되었다.',
    body: '기술적으로 옳은 판단을 했더라도, 그것을 설명하고 기록하지 못하면 현장에서는 옳은 판단이 아니게 된다.',
    condition: criticalFor('trust')
  },
  {
    id: 'ending-bankrupt',
    kind: 'fail',
    priority: 80,
    title: '자금이 막혀 공사가 멈췄다',
    summary: '누적된 손실과 기성 삭감으로 현장 운영자금이 끊겼다.',
    body: '원가는 자재를 싸게 사는 문제가 아니라, 손실이 생길 상황을 미리 막는 문제였다.',
    condition: criticalFor('cost')
  },
  {
    id: 'ending-timeout',
    kind: 'fail',
    priority: 70,
    title: '기한 내 1층 골조를 완료하지 못했다',
    summary: '계약 공기의 상당 부분을 소진했지만 1층 골조가 끝나지 않았다.',
    body: '프로토타입 목표 구간(1층 골조 완료)에 도달하지 못했다. 어떤 판단이 시간을 잡아먹었는지 사건 기록에서 확인할 수 있다.',
    condition: (s) => s.day > s.dayLimit
  },

  // ── 골조 완료(클리어) 계열 ──────────────────────────────────
  {
    id: 'ending-perfect',
    kind: 'clear',
    priority: 60,
    title: '모범 현장 — 1층 골조 완료',
    summary: '안전·품질·신뢰 어느 하나 놓치지 않고 1층 골조를 마쳤다.',
    body:
      '검측을 건너뛰지 않았고, 사고가 없었고, 기록이 남았다. 감리와 건축주 모두 다음 층 공정에 대해 이견이 없다.',
    condition: (s) =>
      s.metrics.safety >= 70 &&
      s.metrics.quality >= 70 &&
      s.metrics.trust >= 70 &&
      (s.stats.incidents || 0) === 0
  },
  {
    id: 'ending-safety-first',
    kind: 'clear',
    priority: 55,
    title: '무재해 골조 완료',
    summary: '단 한 건의 사고도 없이 1층 골조를 마쳤다.',
    body: '공정은 다소 밀렸지만, 아무도 다치지 않았다. 안전관리자가 처음으로 소장 자리에 커피를 놓고 갔다.',
    condition: (s) => (s.stats.incidents || 0) === 0 && s.metrics.safety >= 65
  },
  {
    id: 'ending-quality',
    kind: 'clear',
    priority: 50,
    title: '품질 우수 골조 완료',
    summary: '검측과 시험을 빠짐없이 거쳐 기록이 완벽한 골조를 만들었다.',
    body: '감리가 "다음 층도 이렇게만 해주십시오"라고 했다. 그 말이 이 현장에서 나오기는 쉽지 않다.',
    condition: (s) => s.metrics.quality >= 75 && (s.stats.inspectionsSkipped || 0) === 0
  },
  {
    id: 'ending-fast',
    kind: 'clear',
    priority: 45,
    title: '공기 단축 성공',
    summary: '예정보다 빠르게 1층 골조를 완료했다.',
    body: '본사는 만족했다. 다만 이 속도가 다음 층에서도 가능할지는 다른 문제다.',
    condition: (s) => s.metrics.schedule >= 72
  },
  {
    id: 'ending-deficit',
    kind: 'clear',
    priority: 40,
    title: '적자 골조 완료',
    summary: '골조는 올라갔지만 실행 예산이 무너졌다.',
    body: '재시공, 대기 비용, 회차 위약금. 하나하나는 작았지만 합계는 작지 않았다.',
    condition: (s) => s.metrics.cost <= 40
  },
  {
    id: 'ending-conflict',
    kind: 'clear',
    priority: 38,
    title: '감리와 등진 채 골조 완료',
    summary: '공정은 마쳤지만 감리·발주처와의 관계가 남지 않았다.',
    body: '남은 두 개 층을 이 관계로 올려야 한다는 사실이 더 무겁다.',
    condition: (s) => s.metrics.trust <= 40
  },
  {
    id: 'ending-defects',
    kind: 'clear',
    priority: 36,
    title: '품질 문제를 안고 골조 완료',
    summary: '덮어둔 문제들이 그대로 구조체에 남았다.',
    body: '지금은 보이지 않는다. 보이기 시작하는 시점은 대개 준공 이후다.',
    condition: (s) => s.metrics.quality <= 45 || (s.stats.inspectionsSkipped || 0) > 0
  },
  {
    id: 'ending-delayed',
    kind: 'clear',
    priority: 34,
    title: '공정 지연 속 골조 완료',
    summary: '계획보다 늦었지만 1층 골조를 마쳤다.',
    body: '남은 층을 어떻게 회복할지가 다음 과제다.',
    condition: (s) => s.metrics.schedule <= 45
  },
  {
    id: 'ending-balanced',
    kind: 'clear',
    priority: 10,
    title: '균형 잡힌 1층 골조 완료',
    summary: '큰 사고도 큰 실패도 없이 1층 골조를 마쳤다.',
    body: '현장은 대체로 잘 굴러갔다. 다음 층에서 시험받게 될 습관들이 이미 만들어졌다.',
    condition: () => true
  }
];

export const ENDING_MAP = Object.fromEntries(ENDINGS.map((e) => [e.id, e]));
export const ENDING_IDS = ENDINGS.map((e) => e.id);
