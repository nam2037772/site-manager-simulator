/** 철근 계열 사건 */

export const REBAR_EVENTS = [
  {
    id: 'evt-rebar-spec-mismatch',
    category: 'rebar',
    title: '반입된 철근 규격이 배근도와 다르다',
    description:
      '기초 하부근으로 D19를 쓰기로 되어 있는데, 야적장에 내려진 다발 일부가 D16이다. 반장은 "D16이 더 촘촘하게 들어가니 괜찮지 않냐"고 한다.',
    actors: ['rebarForeman', 'supervisor', 'quality'],
    weight: 22,
    once: true,
    conditions: { tasksReadyOrActive: ['foundation-rebar'] },
    investigations: [
      {
        id: 'inv-check-bar-list',
        label: '배근도와 철근상세를 확인한다',
        staminaCost: 4,
        reveal:
          '기초 하부근은 D19@200으로 명시되어 있다. 철근 규격 변경은 구조 검토 대상이지 현장 판단 사항이 아니다.',
        setFlags: { 'known.rebarSpec': true },
        unlocks: ['act-return-material', 'act-partial-use'],
        refs: ['KCS 14 20 11', 'KDS 14 20 50']
      },
      {
        id: 'inv-check-mill-sheet',
        label: '납품서와 시험성적서(밀시트)를 대조한다',
        staminaCost: 3,
        reveal:
          '납품서에는 D19로 되어 있는데 실물 일부가 D16이다. 공급사 출하 착오로 보인다. 승인된 자재 목록과도 다르다.',
        setFlags: { 'known.millSheet': true },
        unlocks: ['act-return-material'],
        refs: ['KCS 14 20 11']
      },
      {
        id: 'inv-count-quantity',
        label: '실제 수량을 세어 본다',
        staminaCost: 3,
        reveal: '전체의 약 20%다. 나머지 80%는 규격이 맞다. 맞는 자재만으로 이틀은 작업할 수 있다.',
        setFlags: { 'known.rebarQtySplit': true },
        unlocks: ['act-partial-use']
      }
    ],
    actions: [
      {
        id: 'act-use-anyway',
        label: '반장 말대로 간격을 좁혀 사용한다',
        effects: {
          metrics: { schedule: 3, quality: -15, trust: -8, safety: -2 },
          trust: { supervisor: -12, quality: -10, rebarForeman: 4 },
          flags: { 'risk.rebarSpec': true },
          tasks: [{ id: 'foundation-rebar', op: 'addDefect', value: 'spec-mismatch' }]
        },
        result:
          '작업은 멈추지 않았다. 그러나 배근도와 다른 철근이 기초에 들어갔고, 그 사실은 기록되지 않았다.',
        delayed: [
          { eventId: 'cq-inspection-reject', dayOffset: 4, probability: 0.75, reason: '배근도와 다른 철근 사용' }
        ]
      },
      {
        id: 'act-return-material',
        label: '해당 자재를 반품하고 재납품을 요구한다',
        requires: ['inv-check-mill-sheet'],
        effects: {
          metrics: { schedule: -4, quality: 8, trust: 6, cost: 1 },
          trust: { supervisor: 8, quality: 8, rebarForeman: -3 },
          docs: [{ id: 'doc-material-rebar', status: 'approved' }],
          flags: { 'resolved.rebarSpec': true }
        },
        result: '규격 미달분을 반출하고 재납품을 받았다. 이틀 늦어졌지만 배근은 도면대로 간다.'
      },
      {
        id: 'act-partial-use',
        label: '규격이 맞는 자재부터 시공하고 나머지는 반품한다',
        requires: ['inv-count-quantity', 'inv-check-bar-list'],
        effects: {
          metrics: { schedule: 1, quality: 7, trust: 6, stamina: -3 },
          trust: { supervisor: 7, quality: 7, rebarForeman: 3 },
          docs: [{ id: 'doc-material-rebar', status: 'approved' }],
          flags: { 'resolved.rebarSpec': true }
        },
        result:
          '맞는 자재로 하부근을 먼저 깔면서 재납품을 요청했다. 공정 손실을 거의 없앴고 품질도 지켰다.'
      }
    ],
    knowledge: {
      title: '철근 규격과 자재 승인',
      body:
        '철근공사(KCS 14 20 11)는 가공·조립·이음의 시공 기준을 정하고 있고, 철근 상세와 배근 조건은 설계기준(KDS 14 20 50 등)과 구조도면을 따른다. 규격 변경은 구조 검토 없이 현장에서 판단할 사항이 아니다. 승인된 자재와 실제 반입 자재가 다르면 반입 단계에서 걸러야 한다.',
      refs: ['KCS 14 20 11', 'KDS 14 20 50']
    }
  },

  {
    id: 'evt-rebar-cover-short',
    category: 'rebar',
    title: '피복두께가 부족해 보인다',
    description:
      '기초 측면 배근을 보니 스페이서가 몇 군데 빠져 있고 철근이 거푸집에 거의 닿아 있다. 감리 순찰이 오후에 예정되어 있다.',
    actors: ['supervisor', 'rebarForeman', 'quality'],
    weight: 22,
    once: true,
    conditions: { tasksActiveOrDone: ['foundation-rebar'], tasksNotDone: ['foundation-pour'] },
    investigations: [
      {
        id: 'inv-measure-cover',
        label: '실제 피복두께를 측정한다',
        staminaCost: 4,
        reveal:
          '측정 결과 남측 4개소에서 설계 피복두께에 미달한다. 나머지는 확보되어 있다. 위치를 표시했다.',
        setFlags: { 'known.coverMeasured': true },
        unlocks: ['act-fix-spacers', 'act-report-and-fix'],
        refs: ['KDS 14 20 50']
      },
      {
        id: 'inv-check-cover-standard',
        label: '설계 피복두께 기준을 확인한다',
        staminaCost: 3,
        reveal:
          '피복두께는 철근 표면에서 콘크리트 표면까지의 최단거리다. 부재와 노출 환경에 따라 최소값이 다르므로 구조도면·시방서의 값을 확인해야 한다.',
        unlocks: ['act-report-and-fix'],
        refs: ['KDS 14 20 50', 'KCS 14 20 11']
      },
      {
        id: 'inv-ask-foreman-spacer',
        label: '철근반장에게 스페이서 수급을 확인한다',
        staminaCost: 2,
        reveal: '장태호: "스페이서가 모자라서 일부 뺐습니다. 오늘 저녁에 들어옵니다."',
        trust: { rebarForeman: 2 },
        unlocks: ['act-fix-spacers']
      }
    ],
    actions: [
      {
        id: 'act-hide-it',
        label: '눈에 띄는 곳만 손보고 넘어간다',
        effects: {
          metrics: { schedule: 2, quality: -14, trust: -6 },
          trust: { supervisor: -10, quality: -9 },
          flags: { 'risk.coverShort': true },
          tasks: [{ id: 'foundation-rebar', op: 'addDefect', value: 'cover-short' }]
        },
        result: '거푸집이 닫히면 아무도 보지 못한다. 그것이 문제다.',
        delayed: [{ eventId: 'cq-cover-defect', dayOffset: 26, probability: 0.65, reason: '피복두께 부족 은폐' }]
      },
      {
        id: 'act-fix-spacers',
        label: '스페이서를 보충하고 전 구간을 정리한다',
        requires: ['inv-measure-cover'],
        effects: {
          metrics: { schedule: -2, quality: 10, trust: 5, stamina: -3 },
          trust: { supervisor: 6, quality: 7, rebarForeman: 3 },
          flags: { 'resolved.cover': true }
        },
        result: '스페이서를 채우고 간격을 다시 잡았다. 오후 순찰에서 지적이 없었다.'
      },
      {
        id: 'act-report-and-fix',
        label: '측정 결과를 기록하고 시정 후 사진으로 남긴다',
        requires: ['inv-measure-cover', 'inv-check-cover-standard'],
        effects: {
          metrics: { schedule: -3, quality: 12, trust: 8, stamina: -4 },
          trust: { supervisor: 10, quality: 9 },
          docs: [{ id: 'doc-photo-log', status: 'submitted' }],
          flags: { 'resolved.cover': true, 'record.coverEvidence': true }
        },
        result:
          '시정 전후를 측정값과 함께 사진대장에 남겼다. 감리가 "이렇게 관리하면 검측이 빠르다"고 했다.'
      }
    ],
    knowledge: {
      title: '피복두께',
      body:
        '피복두께는 철근 표면에서 이를 감싸는 콘크리트 표면까지의 최단거리다(KDS 14 20 50). 부족하면 내구성·부착·내화 성능에 영향을 준다. 최소 피복두께 값은 부재 종류와 노출 환경에 따라 다르므로 반드시 해당 프로젝트의 구조도면과 시방서를 확인해야 한다.',
      refs: ['KDS 14 20 50', 'KCS 14 20 11']
    }
  },

  {
    id: 'evt-rebar-splice-position',
    category: 'rebar',
    title: '철근 이음 위치가 한 곳에 몰려 있다',
    description:
      '1층 기둥 주근 이음이 같은 높이에 모두 모여 있다. 반장은 "자재 길이가 그래서 어쩔 수 없다"고 한다.',
    actors: ['rebarForeman', 'supervisor', 'designer'],
    weight: 20,
    once: true,
    conditions: { tasksActiveOrDone: ['f1-column-rebar'] },
    investigations: [
      {
        id: 'inv-check-splice-detail',
        label: '구조도면의 이음 상세를 확인한다',
        staminaCost: 4,
        reveal:
          '도면에 이음 위치와 엇갈림 조건이 표기되어 있다. 현재 시공은 그 조건과 다르다.',
        setFlags: { 'known.spliceDetail': true },
        unlocks: ['act-restagger', 'act-query-designer'],
        refs: ['KCS 14 20 11', 'KDS 14 20 50']
      },
      {
        id: 'inv-check-stock',
        label: '남은 철근 길이 재고를 확인한다',
        staminaCost: 3,
        reveal: '길이 조합을 바꾸면 엇갈림 배치가 가능하다. 손실률이 조금 올라갈 뿐이다.',
        setFlags: { 'known.rebarStock': true },
        unlocks: ['act-restagger']
      }
    ],
    actions: [
      {
        id: 'act-leave-splice',
        label: '그대로 두고 거푸집을 세운다',
        effects: {
          metrics: { schedule: 3, quality: -12, trust: -6 },
          trust: { supervisor: -9, rebarForeman: 2 },
          flags: { 'risk.spliceCluster': true },
          tasks: [{ id: 'f1-column-rebar', op: 'addDefect', value: 'splice-cluster' }]
        },
        result: '작업은 진행됐다. 검측에서 걸릴 가능성이 크다.',
        delayed: [{ eventId: 'cq-inspection-reject', dayOffset: 3, probability: 0.7, reason: '이음 위치 부적합' }]
      },
      {
        id: 'act-restagger',
        label: '이음 위치를 엇갈리게 재배치한다',
        requires: ['inv-check-splice-detail'],
        effects: {
          metrics: { schedule: -2, cost: -2, quality: 10, trust: 6 },
          trust: { supervisor: 7, quality: 5, rebarForeman: -2 },
          flags: { 'resolved.splice': true }
        },
        result: '길이 조합을 바꿔 이음을 엇갈리게 배치했다. 반장은 투덜댔지만 도면대로 됐다.'
      },
      {
        id: 'act-query-designer',
        label: '설계자에게 이음 조건을 질의한다',
        requires: ['inv-check-splice-detail'],
        effects: {
          metrics: { schedule: -3, quality: 6, trust: 6, stamina: -3 },
          trust: { designer: 7, supervisor: 6 },
          docs: [{ id: 'doc-minutes', status: 'submitted' }],
          flags: { 'resolved.splice': true }
        },
        result: '회신으로 허용 조건을 확인받았다. 문서가 남았으니 검측에서 다툴 일이 없다.'
      }
    ],
    knowledge: {
      title: '철근 이음 위치',
      body:
        '철근 이음은 위치·길이·엇갈림 조건이 구조 성능에 직접 영향을 준다. 시공은 KCS 14 20 11, 상세 조건은 설계기준과 구조도면을 따른다. 자재 길이 사정만으로 현장에서 이음 위치를 결정해서는 안 된다.',
      refs: ['KCS 14 20 11', 'KDS 14 20 50']
    }
  }
];
