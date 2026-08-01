/** 현장 개설 · 가설 · 민원 계열 사건 */

export const SITE_EVENTS = [
  {
    id: 'evt-fence-position-complaint',
    category: 'siteSetup',
    title: '가설울타리 위치로 민원이 들어왔다',
    description:
      '가설울타리를 세우자 인접 상가 주인이 찾아왔다. "여기 인도까지 막으면 우리 가게 손님은 어디로 다니냐"며 항의한다. 도로점용 구간과 실제 설치선이 조금 다르다.',
    actors: ['neighbor', 'owner'],
    weight: 18,
    once: true,
    conditions: { tasksActiveOrDone: ['site-fence'], minDay: 4 },
    investigations: [
      {
        id: 'inv-check-occupancy',
        label: '도로점용 허가 도면을 확인한다',
        staminaCost: 4,
        reveal:
          '점용 허가 범위보다 울타리가 60cm 바깥으로 나가 있다. 허가 범위 안으로만 넣으면 인도 폭이 확보된다.',
        setFlags: { 'known.fenceLine': true },
        unlocks: ['act-adjust-fence']
      },
      {
        id: 'inv-talk-neighbor',
        label: '상가 주인의 요구를 직접 듣는다',
        staminaCost: 3,
        reveal:
          '핵심은 통행로다. 안전한 가설통로만 확보되면 공사 자체는 문제 삼지 않겠다고 한다.',
        trust: { neighbor: 5 },
        unlocks: ['act-adjust-fence', 'act-build-walkway']
      }
    ],
    actions: [
      {
        id: 'act-ignore-complaint',
        label: '허가받은 공사라고 설명하고 그대로 둔다',
        effects: {
          metrics: { schedule: 2, trust: -5 },
          trust: { neighbor: -12, owner: -4 },
          flags: { 'risk.complaint': true }
        },
        result: '상가 주인이 사진을 찍어 갔다. 구청 민원으로 갈 분위기다.',
        delayed: [{ eventId: 'cq-complaint-escalation', dayOffset: 8, probability: 0.7, reason: '민원 방치' }]
      },
      {
        id: 'act-adjust-fence',
        label: '허가 범위대로 울타리를 다시 세운다',
        requires: ['inv-check-occupancy'],
        effects: {
          metrics: { schedule: -3, cost: -3, trust: 4, safety: 2 },
          trust: { neighbor: 8, owner: 3, supervisor: 3 }
        },
        result: '하루 반을 다시 썼지만 점용 범위가 정리됐다. 나중에 지적받을 여지가 사라졌다.'
      },
      {
        id: 'act-build-walkway',
        label: '가설통로와 안전휀스를 설치해 통행을 보장한다',
        requires: ['inv-talk-neighbor'],
        effects: {
          metrics: { cost: -5, safety: 5, trust: 6, schedule: -2 },
          trust: { neighbor: 12, owner: 4, safety: 4 },
          flags: { 'resolved.fenceComplaint': true }
        },
        result:
          '보행자용 가설통로를 만들자 항의가 멎었다. 오히려 "제대로 하는 현장"이라는 말이 돌기 시작했다.'
      }
    ],
    knowledge: {
      title: '가설울타리와 도로점용',
      body:
        '가설울타리·가설통로는 가설계획도와 도로점용 허가 범위에 맞춰 설치해야 한다. 보행 동선을 차단하는 경우 대체 통로 확보가 필요하며, 세부 요건은 해당 지자체 점용 조건과 가설공사 기준을 확인해야 한다.',
      refs: ['KCS 21 70 10']
    }
  },

  {
    id: 'evt-temp-power-delay',
    category: 'siteSetup',
    title: '임시전력 인입이 늦어진다',
    description:
      '한전 신청은 했지만 인입 공사가 일주일 밀렸다. 사무실 전기, 양수기, 절단기 모두 발이 묶였다. 터파기 착수일이 코앞이다.',
    actors: ['mep', 'hq'],
    weight: 16,
    once: true,
    conditions: { tasksActiveOrDone: ['temp-power'] },
    investigations: [
      {
        id: 'inv-check-schedule-impact',
        label: '공정표에서 영향 범위를 확인한다',
        staminaCost: 3,
        reveal: '터파기는 장비 위주라 당장은 영향이 작다. 문제는 사무실과 야간 조명, 양수기다.',
        unlocks: ['act-generator', 'act-reorder']
      },
      {
        id: 'inv-ask-mep',
        label: '전기 담당에게 대안을 묻는다',
        staminaCost: 3,
        reveal:
          '서동혁: "임시 발전기 렌탈이 가능합니다. 대신 소음과 연료비가 듭니다. 야간엔 민원 나올 수 있어요."',
        trust: { mep: 3 },
        unlocks: ['act-generator']
      }
    ],
    actions: [
      {
        id: 'act-wait',
        label: '인입 완료까지 기다린다',
        effects: { metrics: { schedule: -6, cost: 3, stamina: -2 } },
        result: '일주일이 흘렀다. 공정표가 그만큼 밀렸다.'
      },
      {
        id: 'act-generator',
        label: '임시 발전기를 투입한다',
        requires: ['inv-ask-mep'],
        effects: {
          metrics: { cost: -5, schedule: 4, safety: -2 },
          trust: { hq: 2, neighbor: -3, mep: 3 }
        },
        result: '발전기가 돌기 시작했다. 공정은 살렸지만 연료비와 소음이 남았다.'
      },
      {
        id: 'act-reorder',
        label: '전기가 필요 없는 작업을 앞당겨 순서를 바꾼다',
        requires: ['inv-check-schedule-impact'],
        effects: {
          metrics: { schedule: 3, cost: 1, stamina: -4, quality: 1 },
          trust: { hq: 4, supervisor: 2 }
        },
        result: '부지 정리와 측량을 먼저 돌렸다. 손실을 절반으로 줄였다.'
      }
    ],
    knowledge: {
      title: '가설전력 계획',
      body:
        '임시전력은 신청부터 인입까지 리드타임이 길다. 가설계획 단계에서 신청 시점을 공정표에 반영해 두지 않으면 착공 직후 병목이 된다.',
      refs: []
    }
  },

  {
    id: 'evt-noise-complaint',
    category: 'management',
    title: '인근 주민이 소음 민원을 제기했다',
    description:
      '아침 7시부터 브레이커 소리가 났다며 주민 여러 명이 항의했다. 구청에서도 확인 전화가 왔다.',
    actors: ['neighbor', 'owner', 'hq'],
    weight: 15,
    conditions: { minDay: 15, tasksActiveOrDone: ['excavation'], chance: 0.8 },
    investigations: [
      {
        id: 'inv-check-worktime',
        label: '실제 작업 시작 시간을 확인한다',
        staminaCost: 2,
        reveal: '장비 기사가 예열 겸 6시 50분부터 시동을 걸고 있었다. 작업 개시 자체는 8시였다.',
        unlocks: ['act-adjust-worktime']
      },
      {
        id: 'inv-visit-neighbors',
        label: '주민들을 직접 찾아가 설명한다',
        staminaCost: 5,
        reveal:
          '소음보다 "언제까지 이러는지 모르겠다"는 불안이 크다. 공정 안내문 하나면 상당 부분 해소될 것 같다.',
        trust: { neighbor: 6 },
        unlocks: ['act-adjust-worktime', 'act-notice-board']
      }
    ],
    actions: [
      {
        id: 'act-ignore-noise',
        label: '법정 시간 내라고 답하고 계속한다',
        effects: { metrics: { trust: -5, schedule: 2 }, trust: { neighbor: -12, owner: -3 } },
        result: '민원이 반복되기 시작했다.',
        delayed: [{ eventId: 'cq-complaint-escalation', dayOffset: 7, probability: 0.65, reason: '소음 민원 방치' }]
      },
      {
        id: 'act-adjust-worktime',
        label: '소음 작업 시작 시각을 늦춘다',
        requires: ['inv-check-worktime'],
        effects: { metrics: { schedule: -3, trust: 4 }, trust: { neighbor: 8, owner: 2 } },
        result: '브레이커 작업을 9시 이후로 옮겼다. 항의가 줄었다.'
      },
      {
        id: 'act-notice-board',
        label: '공정 안내문과 민원 연락창구를 만든다',
        requires: ['inv-visit-neighbors'],
        effects: {
          metrics: { trust: 6, cost: -1, stamina: -3 },
          trust: { neighbor: 14, owner: 5, hq: 3 },
          flags: { 'resolved.noise': true }
        },
        result:
          '주요 공정 일정과 담당자 연락처를 게시했다. 주민 대표가 "미리 알려주니 낫다"고 했다.'
      }
    ],
    knowledge: {
      title: '공사 소음 민원',
      body:
        '생활소음 규제 기준과 작업 가능 시간은 소음·진동 관련 법령과 지자체 조건에 따라 다르다. 현장에서는 규정 준수와 별개로 사전 안내와 창구 개설이 민원 확대를 막는 데 효과적이다.',
      refs: []
    }
  }
];
