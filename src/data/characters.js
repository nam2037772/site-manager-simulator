/**
 * 등장인물.
 * 개별 신뢰도(0~100)를 관리하고, 전체 trust 지표는 주요 인물의 가중 평균으로 갱신한다.
 * 선악 구도가 아니라 서로 다른 목표를 갖게 한다.
 */

export const CHARACTERS = [
  {
    id: 'player',
    name: '나 (현장소장)',
    role: '현장소장',
    org: '한도건설㈜',
    goal: '공정·원가·품질·안전의 균형과 최종 책임',
    stance: '균형',
    initialTrust: 60,
    coreWeight: 0,
    color: '#f2b632',
    note: '플레이어 캐릭터. 신뢰도는 표시하지 않는다.'
  },
  {
    id: 'owner',
    name: '김성호',
    role: '건축주',
    org: '대성디앤씨',
    goal: '비용과 품질을 중시하지만 준공을 앞당기고 싶어 한다.',
    stance: '비용·공기',
    initialTrust: 55,
    coreWeight: 1.2,
    color: '#7fb2ff',
    note: '구두 요구가 많다. 문서화하지 않으면 나중에 분쟁이 된다.'
  },
  {
    id: 'supervisor',
    name: '박정담',
    role: '책임감리원',
    org: '건축사사무소 정담',
    goal: '기준 준수와 기록을 최우선으로 본다.',
    stance: '기준·기록',
    initialTrust: 60,
    coreWeight: 1.4,
    color: '#5fd0a8',
    note: '검측 절차를 건너뛰면 강하게 반응한다. 절차를 지키면 든든한 우군.'
  },
  {
    id: 'hq',
    name: '이규환',
    role: '본사 임원',
    org: '한도건설㈜ 건축본부',
    goal: '공정과 원가. 손익에 민감하다.',
    stance: '공정·원가',
    initialTrust: 60,
    coreWeight: 1.1,
    color: '#ff9d76',
    note: '공기 단축을 지시하지만 사고가 나면 책임을 현장에 묻는다.'
  },
  {
    id: 'safety',
    name: '최수진',
    role: '안전관리자',
    org: '한도건설㈜ 현장',
    goal: '안전 확보와 필요 시 작업중지.',
    stance: '안전 우선',
    initialTrust: 65,
    coreWeight: 1.3,
    color: '#ff6b6b',
    note: '작업중지 요청을 반복해서 무시하면 이탈하거나 본사에 직보한다.'
  },
  {
    id: 'rebarForeman',
    name: '장태호',
    role: '철근반장',
    org: '태호철근',
    goal: '작업 효율과 추가비용 정산.',
    stance: '효율·정산',
    initialTrust: 55,
    coreWeight: 0.8,
    color: '#c6a1ff',
    note: '현장 사정을 가장 먼저 안다. 관계가 좋으면 사전에 알려준다.'
  },
  {
    id: 'formForeman',
    name: '오현식',
    role: '형틀반장',
    org: '현식폼웍',
    goal: '해체 회전율. 자재 반출입이 빠를수록 이익.',
    stance: '효율',
    initialTrust: 55,
    coreWeight: 0.8,
    color: '#a0c98a',
    note: '거푸집 조기 해체를 요구하는 경우가 많다.'
  },
  {
    id: 'designer',
    name: '한지우',
    role: '설계자',
    org: '건축사사무소 정담',
    goal: '설계 의도 유지. 질의회신은 문서로.',
    stance: '설계 의도',
    initialTrust: 55,
    coreWeight: 0.6,
    color: '#88d8e8',
    note: '구두 답변은 나중에 근거가 되지 않는다.'
  },
  {
    id: 'quality',
    name: '윤재민',
    role: '품질관리자',
    org: '한도건설㈜ 현장',
    goal: '시험 성적과 기록 관리.',
    stance: '품질·기록',
    initialTrust: 60,
    coreWeight: 0.7,
    color: '#ffd166',
    note: ''
  },
  {
    id: 'concreteSupplier',
    name: '노형준',
    role: '레미콘 업체 담당',
    org: '동방레미콘',
    goal: '배차 효율. 대기시간이 길어지면 손해.',
    stance: '배차·정산',
    initialTrust: 50,
    coreWeight: 0.5,
    color: '#9aa5b1',
    note: ''
  },
  {
    id: 'mep',
    name: '서동혁',
    role: '전기·설비 담당',
    org: '동혁이엔지',
    goal: '매립 슬리브·박스 누락 방지.',
    stance: '선행 협의',
    initialTrust: 50,
    coreWeight: 0.5,
    color: '#b0e0a8',
    note: ''
  },
  {
    id: 'neighbor',
    name: '인근 주민 대표',
    role: '민원인',
    org: '한강로 2가 주민',
    goal: '소음·분진·통행 불편 최소화.',
    stance: '생활권',
    initialTrust: 50,
    coreWeight: 0.4,
    color: '#e0a3a3',
    note: ''
  },
  {
    id: 'hqAdmin',
    name: '정미래',
    role: '본사 공무 담당',
    org: '한도건설㈜ 공무팀',
    goal: '기성·계약변경 근거 확보.',
    stance: '문서·정산',
    initialTrust: 60,
    coreWeight: 0.6,
    color: '#d4b8ff',
    note: ''
  }
];

export const CHARACTER_MAP = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));

export const CHARACTER_IDS = CHARACTERS.map((c) => c.id);

/** 전체 신뢰 지표 계산에 반영되는 인물 */
export const CORE_CHARACTER_IDS = CHARACTERS.filter((c) => c.coreWeight > 0).map((c) => c.id);

export function characterName(id) {
  const c = CHARACTER_MAP[id];
  return c ? `${c.name}(${c.role})` : id;
}
