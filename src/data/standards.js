/**
 * 공식 출처 레지스트리 + 사건에서 참조하는 기준/법령 항목.
 *
 * 원칙
 *  - 공식 출처(국가건설기준센터, 국가법령정보센터, 국토교통부, 고용노동부, 국가기술표준원)만 등록한다.
 *  - 확인이 끝난 항목만 verified: true. 확인이 덜 된 항목은 verified: false + reviewNote.
 *  - verified:false 항목은 게임에서 "법적 정답"으로 단정하지 않고 참고 정보로만 표시한다.
 *
 * 확인일자: 2026-08-01 (checkedDate)
 */

export const SOURCES = {
  KCSC: {
    key: 'KCSC',
    title: '국가건설기준센터 (KDS/KCS)',
    organization: '국토교통부 · 한국건설기술연구원',
    url: 'https://www.kcsc.re.kr/',
    tier: 'official'
  },
  LAW: {
    key: 'LAW',
    title: '국가법령정보센터',
    organization: '법제처',
    url: 'https://www.law.go.kr/',
    tier: 'official'
  },
  KATS: {
    key: 'KATS',
    title: 'e나라 표준인증 (한국산업표준 KS)',
    organization: '산업통상자원부 국가기술표준원',
    url: 'https://www.standard.go.kr/',
    tier: 'official'
  },
  MOLIT: {
    key: 'MOLIT',
    title: '국토교통부',
    organization: '국토교통부',
    url: 'https://www.molit.go.kr/',
    tier: 'official'
  },
  MOEL: {
    key: 'MOEL',
    title: '고용노동부',
    organization: '고용노동부',
    url: 'https://www.moel.go.kr/',
    tier: 'official'
  },
  PRACTICE: {
    key: 'PRACTICE',
    title: '현장 시공·공무 관행 (공식 기준 아님)',
    organization: '건설현장 실무',
    url: '',
    tier: 'practice'
  }
};

/** 프로젝트마다 달라질 수 있는 항목에 붙이는 표준 문구 */
export const PROJECT_DEPENDENT_NOTE =
  '실제 적용은 해당 프로젝트의 설계도서, 계약조건, 인허가 조건과 최신 기준을 우선 확인해야 합니다.';

const CHECKED = '2026-08-01';

/**
 * 기준 항목.
 * code 를 키로 사용하고, 사건 데이터는 knowledge.refs 에 code 배열을 담는다.
 */
export const STANDARDS = {
  'KCS 14 20 11': {
    code: 'KCS 14 20 11',
    title: '콘크리트공사 표준시방서 - 철근공사',
    kind: 'standard',
    sourceKey: 'KCSC',
    url: 'https://www.kcsc.re.kr/',
    summary:
      '철근의 가공·조립·이음·간격 등 시공 기준을 규정한다. 피복두께와 정착·이음의 세부 수치 기준은 설계기준(KDS 14 20 50 등)을 따르도록 하고 있다.',
    checkedDate: CHECKED,
    verified: true,
    reviewNote: ''
  },
  'KDS 14 20 50': {
    code: 'KDS 14 20 50',
    title: '콘크리트구조 철근상세 설계기준',
    kind: 'standard',
    sourceKey: 'KCSC',
    url: 'https://www.kcsc.re.kr/',
    summary:
      '피복두께(철근 표면에서 콘크리트 표면까지의 최단거리), 철근 간격, 정착·이음 상세의 설계 기준. 부재와 노출 환경에 따라 최소 피복두께가 달라진다.',
    checkedDate: CHECKED,
    verified: true,
    reviewNote: '개별 부재별 최소 피복두께 수치는 게임 내에서 단정하지 않고 "도면·구조계산서 확인"으로 유도한다.'
  },
  'KCS 14 20 10': {
    code: 'KCS 14 20 10',
    title: '콘크리트공사 표준시방서 - 일반콘크리트',
    kind: 'standard',
    sourceKey: 'KCSC',
    url: 'https://www.kcsc.re.kr/',
    summary: '레미콘 운반·타설·다짐·이어치기·양생 등 일반 콘크리트 시공 전반의 표준시방 기준.',
    checkedDate: CHECKED,
    verified: true,
    reviewNote: '기준의 존재와 대상 범위는 확인. 개별 조문 수치는 Codex 리뷰 시 원문 대조 필요.'
  },
  'KCS 14 20 12': {
    code: 'KCS 14 20 12',
    title: '콘크리트공사 표준시방서 - 거푸집 및 동바리',
    kind: 'standard',
    sourceKey: 'KCSC',
    url: 'https://www.kcsc.re.kr/',
    summary:
      '거푸집·동바리의 설치와 해체 기준. 기초·보·기둥·벽의 측면 거푸집은 콘크리트 압축강도가 5MPa 이상일 때 해체할 수 있으며, 존치기간 중 평균기온이 10℃ 이상이면 표에 정한 재령을 넘길 경우 압축강도시험 없이 해체할 수 있다.',
    checkedDate: CHECKED,
    verified: true,
    reviewNote: '슬래브 하부·보 하부 동바리는 별도(더 엄격한) 기준이 적용되므로 사건 문구에서 혼동하지 않도록 주의.'
  },
  'KS F 4009': {
    code: 'KS F 4009',
    title: '레디믹스트 콘크리트',
    kind: 'standard',
    sourceKey: 'KATS',
    url: 'https://www.standard.go.kr/',
    summary:
      '레미콘의 품질·운반 기준. 비비기 시작부터 현장 도착(배출)까지의 시간을 90분 이내로 규정하고 있다.',
    checkedDate: CHECKED,
    verified: true,
    reviewNote: '90분은 KS 기준값. 실제 현장에서는 기온·타설시간을 고려해 더 짧게 관리하는 경우가 많다는 점을 게임 해설에 반영.'
  },
  'KS F 2402': {
    code: 'KS F 2402',
    title: '콘크리트의 슬럼프 시험 방법',
    kind: 'standard',
    sourceKey: 'KATS',
    url: 'https://www.standard.go.kr/',
    summary: '굳지 않은 콘크리트의 반죽질기(슬럼프)를 측정하는 표준 시험 방법.',
    checkedDate: CHECKED,
    verified: true,
    reviewNote: '허용오차는 호칭 슬럼프 값에 따라 달라지므로 게임에서는 "규격 허용범위 확인"으로 처리한다.'
  },
  'KS F 2421': {
    code: 'KS F 2421',
    title: '압력법에 의한 굳지 않은 콘크리트의 공기량 시험 방법',
    kind: 'standard',
    sourceKey: 'KATS',
    url: 'https://www.standard.go.kr/',
    summary: '압력법으로 굳지 않은 콘크리트의 공기량을 측정하는 표준 시험 방법.',
    checkedDate: CHECKED,
    verified: true,
    reviewNote: ''
  },
  'KS F 2405': {
    code: 'KS F 2405',
    title: '콘크리트의 압축강도 시험 방법',
    kind: 'standard',
    sourceKey: 'KATS',
    url: 'https://www.standard.go.kr/',
    summary: '콘크리트 공시체의 압축강도를 측정하는 표준 시험 방법.',
    checkedDate: CHECKED,
    verified: true,
    reviewNote: 'e나라 표준인증에서 표준번호·표준명과 2022-12-23 개정일을 확인했다. 시험값의 해석은 프로젝트 품질계획과 최신 표준 원문을 따른다.'
  },
  '건축법 제21조': {
    code: '건축법 제21조',
    title: '착공신고 등',
    kind: 'law',
    lawName: '건축법',
    article: '제21조',
    sourceKey: 'LAW',
    url: 'https://www.law.go.kr/법령/건축법',
    summary:
      '허가를 받거나 신고를 한 건축물의 공사를 착수하려는 건축주는 국토교통부령으로 정하는 바에 따라 허가권자에게 공사계획을 신고해야 한다.',
    checkedDate: CHECKED,
    verified: true,
    reviewNote: '신고 의무자는 건축주. 게임에서는 현장소장이 건축주를 대행해 서류를 준비하는 실무 상황으로 다룬다.'
  },
  '건설기술 진흥법 제55조': {
    code: '건설기술 진흥법 제55조',
    title: '건설공사의 품질관리',
    kind: 'law',
    lawName: '건설기술 진흥법',
    article: '제55조',
    sourceKey: 'LAW',
    url: 'https://www.law.go.kr/법령/건설기술진흥법',
    summary:
      '건설사업자와 주택건설등록업자는 대통령령으로 정하는 건설공사에 대하여 품질관리계획 또는 품질시험계획을 수립하여 발주자에게 제출하고 승인을 받아야 한다.',
    checkedDate: CHECKED,
    verified: true,
    reviewNote: '대상 공사 규모는 시행령에서 정한다. 이 캠페인(연면적 약 900㎡)의 해당 여부는 게임 내에서 단정하지 않는다.'
  },
  '건설기술 진흥법 시행령 제98조': {
    code: '건설기술 진흥법 시행령 제98조',
    title: '안전관리계획의 수립',
    kind: 'law',
    lawName: '건설기술 진흥법 시행령',
    article: '제98조',
    sourceKey: 'LAW',
    url: 'https://www.law.go.kr/법령/건설기술진흥법시행령',
    summary:
      '1종·2종시설물 건설공사, 지하 10미터 이상 굴착 공사 등 시행령이 정한 공사가 안전관리계획 수립 대상이다. 산업안전보건법상 유해위험방지계획 대상인 경우 통합 작성할 수 있다.',
    checkedDate: CHECKED,
    verified: true,
    reviewNote:
      '이 캠페인은 지상 3층·지하 없음이라 시행령 제98조 대상이 아닐 가능성이 크다. 그래도 산업안전보건법상 안전보건 조치와 위험성평가는 별도로 적용된다는 점을 사건에서 구분해 다룬다.'
  },
  '산업안전보건법 제51조': {
    code: '산업안전보건법 제51조',
    title: '사업주의 작업중지',
    kind: 'law',
    lawName: '산업안전보건법',
    article: '제51조',
    sourceKey: 'LAW',
    url: 'https://www.law.go.kr/법령/산업안전보건법',
    summary:
      '사업주는 산업재해가 발생할 급박한 위험이 있을 때에는 즉시 작업을 중지시키고 근로자를 작업장소에서 대피시키는 등 필요한 안전·보건 조치를 하여야 한다.',
    checkedDate: CHECKED,
    verified: true,
    reviewNote: ''
  },
  '산업안전보건법 제52조': {
    code: '산업안전보건법 제52조',
    title: '근로자의 작업중지',
    kind: 'law',
    lawName: '산업안전보건법',
    article: '제52조',
    sourceKey: 'LAW',
    url: 'https://www.law.go.kr/법령/산업안전보건법',
    summary:
      '근로자는 산업재해가 발생할 급박한 위험이 있는 경우 작업을 중지하고 대피할 수 있다. 사업주는 합리적 이유가 있는 작업중지·대피를 이유로 해고나 불리한 처우를 해서는 안 된다.',
    checkedDate: CHECKED,
    verified: true,
    reviewNote: ''
  },
  '안전보건규칙 제13조': {
    code: '안전보건규칙 제13조',
    title: '안전난간의 구조 및 설치요건',
    kind: 'law',
    lawName: '산업안전보건기준에 관한 규칙',
    article: '제13조',
    sourceKey: 'LAW',
    url: 'https://www.law.go.kr/법령/산업안전보건기준에관한규칙',
    summary:
      '안전난간은 상부 난간대, 중간 난간대, 발끝막이판 및 난간기둥으로 구성한다. 상부 난간대는 바닥면·발판 또는 경사로 표면으로부터 90cm 이상 지점에 설치하고, 발끝막이판은 바닥면등으로부터 10cm 이상의 높이를 유지한다(방망 설치 등 예외 있음).',
    checkedDate: CHECKED,
    verified: true,
    reviewNote: ''
  },
  '안전보건규칙 제332조': {
    code: '안전보건규칙 제332조',
    title: '거푸집동바리등의 안전조치',
    kind: 'law',
    lawName: '산업안전보건기준에 관한 규칙',
    article: '제332조',
    sourceKey: 'LAW',
    url: 'https://www.law.go.kr/법령/산업안전보건기준에관한규칙',
    summary:
      '거푸집동바리 조립 시 깔목 사용 등 침하 방지 조치, 개구부 상부 받침대 설치, 상하 고정 및 미끄러짐 방지, 맞댄이음·장부이음과 동일 품질 재료 사용, 강재 접속부·교차부의 전용철물 체결 등을 준수하여야 한다. 제332조의2는 시스템 동바리 등 유형별 추가 조치를 규정한다.',
    checkedDate: CHECKED,
    verified: true,
    reviewNote: ''
  },
  'KCS 21 50 05': {
    code: 'KCS 21 50 05',
    title: '가설공사 표준시방서 - 거푸집 및 동바리',
    kind: 'standard',
    sourceKey: 'KCSC',
    url: 'https://www.kcsc.re.kr/',
    summary: '가설구조물로서의 거푸집 및 동바리 설치·검토에 관한 시방 기준.',
    checkedDate: CHECKED,
    verified: false,
    reviewNote: '기준 번호는 검색 결과 제목에서 확인했으나 본문을 대조하지 못했다. Codex 리뷰 시 국가건설기준센터 원문 확인 필요.'
  },
  'KCS 21 70 10': {
    code: 'KCS 21 70 10',
    title: '가설공사 표준시방서 - 추락재해 방지시설',
    kind: 'standard',
    sourceKey: 'KCSC',
    url: 'https://www.kcsc.re.kr/',
    summary: '작업발판, 안전난간, 추락방호망 등 추락재해 방지시설의 설치 기준.',
    checkedDate: CHECKED,
    verified: false,
    reviewNote: '기준 번호만 확인. 본문 미대조.'
  },
  '토공사 표준시방서': {
    code: '토공사 표준시방서',
    title: '토공사 관련 국가건설기준 (KCS 11 계열)',
    kind: 'standard',
    sourceKey: 'KCSC',
    url: 'https://www.kcsc.re.kr/',
    summary: '터파기, 흙막이, 되메우기 및 다짐 등 토공사 시공 기준 계열.',
    checkedDate: CHECKED,
    verified: false,
    reviewNote:
      '터파기에 정확히 대응하는 KCS 번호를 확정하지 못했다. (KCS 11 20 20 은 확인 결과 "흙쌓기"에 가까움) 게임에서는 구체적 번호를 단정하지 않고 계열로만 표시한다.'
  },
  '설계도서 우선': {
    code: '설계도서 우선',
    title: '설계도서·계약조건 우선 확인',
    kind: 'practice',
    sourceKey: 'PRACTICE',
    url: '',
    summary:
      '기준과 법령은 최저 요구조건이며, 실제 적용 수치와 절차는 해당 현장의 설계도서·시방서·계약조건·인허가 조건을 먼저 확인해야 한다.',
    checkedDate: CHECKED,
    verified: true,
    reviewNote: '공식 기준이 아니라 실무 원칙임을 명시(tier: practice).'
  }
};

export const STANDARD_CODES = Object.keys(STANDARDS);

export function resolveStandard(code) {
  return STANDARDS[code] || null;
}

export function resolveSource(key) {
  return SOURCES[key] || null;
}

/** 사건 지식 패널에 넘길 표시용 객체로 변환 */
export function describeStandard(code) {
  const std = STANDARDS[code];
  if (!std) return null;
  const src = SOURCES[std.sourceKey] || null;
  return {
    code: std.code,
    title: std.title,
    kind: std.kind,
    summary: std.summary,
    verified: std.verified,
    checkedDate: std.checkedDate,
    reviewNote: std.reviewNote,
    sourceTitle: src ? src.title : '',
    sourceOrganization: src ? src.organization : '',
    sourceUrl: std.url || (src ? src.url : ''),
    tier: src ? src.tier : 'unknown'
  };
}
