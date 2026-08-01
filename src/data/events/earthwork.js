/** 터파기 · 지반 · 기초 하부 계열 사건 */

export const EARTHWORK_EVENTS = [
  {
    id: 'evt-rock-found',
    category: 'earthwork',
    title: '터파기 중 예상하지 못한 암반이 나왔다',
    description:
      '터파기 3일차, 굴착기 버킷이 더 이상 들어가지 않는다. 계획고까지 1.2m 남았는데 풍화암으로 보이는 층이 나타났다. 지반조사서에는 이 위치에 대한 시추공이 없다.',
    actors: ['supervisor', 'owner', 'hqAdmin'],
    weight: 22,
    once: true,
    conditions: { tasksActiveOrDone: ['excavation'], minDay: 12 },
    investigations: [
      {
        id: 'inv-read-soil-report',
        label: '지반조사보고서를 다시 본다',
        staminaCost: 4,
        reveal:
          '시추공은 3공뿐이고 모두 대지 남측에 있다. 문제가 난 북측은 조사 범위 밖이다. 설계 지내력의 근거가 이 3공이다.',
        setFlags: { 'known.soilReport': true },
        unlocks: ['act-notify-formally', 'act-partial-blasting-free']
      },
      {
        id: 'inv-check-level',
        label: '측량으로 실제 굴착 레벨을 확인한다',
        staminaCost: 3,
        reveal: '북측 약 1/3 구간에서만 암반이 계획고보다 높다. 전체는 아니다.',
        setFlags: { 'known.rockExtent': true },
        unlocks: ['act-partial-blasting-free', 'act-notify-formally']
      },
      {
        id: 'inv-ask-supervisor',
        label: '감리에게 현장 확인을 요청한다',
        staminaCost: 3,
        reveal:
          '박정담 감리: "지반이 설계와 다르면 설계자 확인이 필요합니다. 사진과 레벨 기록부터 남기세요."',
        trust: { supervisor: 5 },
        unlocks: ['act-notify-formally'],
        refs: ['설계도서 우선']
      }
    ],
    actions: [
      {
        id: 'act-force-dig',
        label: '브레이커로 계획고까지 깨고 진행한다',
        effects: {
          metrics: { schedule: -3, cost: -8, quality: -3, safety: -5, trust: -4 },
          trust: { supervisor: -6, neighbor: -8, owner: -2 },
          flags: { 'risk.unreportedRock': true }
        },
        result:
          '이틀간 브레이커 소리가 이어졌다. 계획고는 맞췄지만 추가 비용을 청구할 근거는 남기지 못했다.',
        delayed: [{ eventId: 'cq-complaint-escalation', dayOffset: 5, probability: 0.6, reason: '브레이커 소음' }]
      },
      {
        id: 'act-notify-formally',
        label: '현황을 기록하고 설계자·발주자에게 통보한다',
        requires: ['inv-read-soil-report'],
        effects: {
          metrics: { schedule: -4, cost: 5, quality: 4, trust: 7, stamina: -4 },
          trust: { supervisor: 8, owner: 3, hqAdmin: 6, designer: 4 },
          docs: [
            { id: 'doc-photo-log', status: 'submitted' },
            { id: 'doc-minutes', status: 'submitted' }
          ],
          flags: { 'resolved.rock': true }
        },
        result:
          '레벨·사진·수량을 정리해 공문으로 보냈다. 공사는 나흘 멈췄지만 추가공사 정산의 근거가 생겼다.'
      },
      {
        id: 'act-partial-blasting-free',
        label: '암반 구간만 기초 레벨 조정을 검토 요청한다',
        requires: ['inv-check-level', 'inv-read-soil-report'],
        effects: {
          metrics: { schedule: 2, cost: 6, quality: 3, trust: 5, stamina: -6 },
          trust: { designer: 7, supervisor: 6, owner: 4, hqAdmin: 5 },
          flags: { 'resolved.rock': true }
        },
        result:
          '암반 구간은 지지력이 충분하니 해당 부분만 기초 저면 레벨을 올리는 안을 제시했다. 설계자가 검토 후 승인했다. 굴착량도 줄었다.'
      }
    ],
    knowledge: {
      title: '지반이 설계와 다를 때',
      body:
        '터파기 중 지반 상태가 설계도서·지반조사와 다르게 확인되면 임의 판단으로 진행하지 않고 사진·레벨·범위를 기록해 설계자와 발주자에게 통보하는 것이 원칙이다. 이 기록은 지지력 재확인의 근거이자 추가공사 정산의 근거가 된다.',
      refs: ['토공사 표준시방서', '설계도서 우선']
    }
  },

  {
    id: 'evt-soil-bearing-mismatch',
    category: 'earthwork',
    title: '지반 확인 결과 설계 지내력이 의심된다',
    description:
      '굴착 저면을 확인하니 예상보다 무른 실트질 흙이 넓게 분포한다. 감리가 평판재하시험을 요구한다.',
    actors: ['supervisor', 'designer', 'quality'],
    weight: 20,
    once: true,
    conditions: { tasksActiveOrDone: ['soil-verification'] },
    investigations: [
      {
        id: 'inv-check-design-bearing',
        label: '구조계산서의 설계 지내력을 확인한다',
        staminaCost: 4,
        reveal: '설계 지내력이 명시되어 있다. 현재 저면 상태로 이 값이 나올지는 시험 없이 알 수 없다.',
        unlocks: ['act-plate-load-test'],
        refs: ['설계도서 우선']
      },
      {
        id: 'inv-dig-test-pit',
        label: '시험굴을 파서 하부 상태를 본다',
        staminaCost: 5,
        reveal: '무른 층은 30~50cm 두께이고 그 아래는 조밀한 모래자갈층이다. 치환이 가능해 보인다.',
        setFlags: { 'known.softLayer': true },
        unlocks: ['act-replace-soil', 'act-plate-load-test']
      }
    ],
    actions: [
      {
        id: 'act-pour-anyway',
        label: '일정이 급하니 그대로 잡석 지정에 들어간다',
        effects: {
          metrics: { schedule: 4, quality: -12, trust: -8, safety: -3 },
          trust: { supervisor: -12, quality: -8 },
          flags: { 'risk.weakSubgrade': true },
          tasks: [{ id: 'gravel-base', op: 'markForced' }]
        },
        result:
          '감리가 강하게 반대했지만 진행했다. 기록에는 "이의 제기 후 시공"으로 남았다.',
        delayed: [{ eventId: 'cq-settlement-crack', dayOffset: 24, probability: 0.6, reason: '연약 지반 미처리' }]
      },
      {
        id: 'act-plate-load-test',
        label: '평판재하시험을 실시한다',
        requires: ['inv-check-design-bearing'],
        effects: {
          metrics: { schedule: -4, cost: -3, quality: 8, trust: 7, stamina: -3 },
          trust: { supervisor: 9, quality: 8, designer: 3 },
          docs: [{ id: 'doc-concrete-test', status: 'draft' }],
          flags: { 'resolved.subgrade': true }
        },
        result: '시험 결과 설계 지내력에 미달했다. 근거가 확보되어 대책 협의로 넘어갔다.'
      },
      {
        id: 'act-replace-soil',
        label: '무른 층을 걷어내고 양질토로 치환·다짐한다',
        requires: ['inv-dig-test-pit'],
        effects: {
          metrics: { schedule: -3, cost: -6, quality: 10, trust: 6, stamina: -4 },
          trust: { supervisor: 8, designer: 4, quality: 5 },
          flags: { 'resolved.subgrade': true }
        },
        result: '무른 층을 제거하고 치환·다짐했다. 감리가 저면 상태를 확인하고 서명했다.'
      }
    ],
    knowledge: {
      title: '기초 저면 확인',
      body:
        '기초 저면의 지지력이 설계 조건과 다를 가능성이 있으면 시험 등으로 확인하고 그 결과를 근거로 대책을 정한다. 확인 없이 진행한 기초는 나중에 부등침하와 균열로 되돌아온다.',
      refs: ['토공사 표준시방서', '설계도서 우선']
    }
  },

  {
    id: 'evt-rain-before-excavation',
    category: 'earthwork',
    title: '내일 비 예보. 터파기를 계속할 것인가',
    description:
      '내일 강우 예보가 나왔다. 굴착면은 아직 절반이고 법면 보호도 안 되어 있다. 반장은 "오늘 최대한 파두자"고 한다.',
    actors: ['safety', 'rebarForeman'],
    weight: 16,
    conditions: { tasksActive: ['excavation'], forecastIn: ['rain', 'storm'], chance: 0.9 },
    investigations: [
      {
        id: 'inv-check-slope',
        label: '법면 기울기와 토질을 확인한다',
        staminaCost: 3,
        reveal: '사질토 구간의 법면이 가파르다. 비가 오면 붕괴 가능성이 낮지 않다.',
        setFlags: { 'known.slopeRisk': true },
        unlocks: ['act-protect-slope', 'act-stop-and-cover']
      },
      {
        id: 'inv-check-drainage',
        label: '배수 계획과 집수정 위치를 확인한다',
        staminaCost: 3,
        reveal: '집수정이 한 곳뿐이고 펌프 용량이 작다. 물이 고이면 저면이 교란된다.',
        setFlags: { 'known.drainage': true },
        unlocks: ['act-protect-slope']
      }
    ],
    actions: [
      {
        id: 'act-push-through',
        label: '오늘 최대한 굴착을 진행한다',
        effects: {
          metrics: { schedule: 5, safety: -8, quality: -5 },
          trust: { safety: -8, rebarForeman: 3 },
          flags: { 'risk.openPit': true }
        },
        result: '굴착은 크게 진척됐다. 하늘이 무겁다.',
        delayed: [{ eventId: 'cq-pit-water', dayOffset: 2, probability: 0.8, reason: '강우 전 굴착면 무방비' }]
      },
      {
        id: 'act-stop-and-cover',
        label: '굴착을 멈추고 법면을 보호한다',
        requires: ['inv-check-slope'],
        effects: {
          metrics: { schedule: -3, safety: 8, quality: 4 },
          trust: { safety: 8, supervisor: 4 },
          flags: { 'resolved.slopeProtected': true }
        },
        result: '방수포와 흙마대로 법면을 덮었다. 진행은 늦췄지만 다음 날 굴착면은 멀쩡했다.'
      },
      {
        id: 'act-protect-slope',
        label: '배수로·집수정을 보강하고 부분만 굴착한다',
        requires: ['inv-check-drainage'],
        effects: {
          metrics: { schedule: 1, safety: 5, quality: 5, cost: -3, stamina: -3 },
          trust: { safety: 6, supervisor: 5, quality: 3 },
          flags: { 'resolved.slopeProtected': true, 'resolved.drainage': true }
        },
        result:
          '펌프를 추가하고 배수로를 파둔 뒤 안전한 구간만 굴착했다. 비가 와도 저면이 살아 있었다.'
      }
    ],
    knowledge: {
      title: '강우와 굴착면 관리',
      body:
        '강우 시 굴착 법면 붕괴와 저면 교란은 흔한 사고 원인이다. 예보를 확인해 법면 보호와 배수 계획을 미리 조치하는 것이 굴착 계획의 일부다.',
      refs: ['토공사 표준시방서']
    }
  },

  {
    id: 'evt-water-in-pit',
    category: 'earthwork',
    title: '기초 하부에 물이 고였다',
    description:
      '밤새 내린 비로 굴착 저면에 물이 고였다. 잡석 지정을 시작해야 하는데 저면이 진창이다.',
    actors: ['supervisor', 'quality', 'formForeman'],
    weight: 18,
    conditions: { tasksReadyOrActive: ['gravel-base', 'blinding-concrete'], weatherRecent: ['rain', 'storm'], chance: 0.85 },
    investigations: [
      {
        id: 'inv-measure-water',
        label: '고인 물의 깊이와 범위를 확인한다',
        staminaCost: 2,
        reveal: '평균 8cm, 남측 저지대는 20cm. 저면 흙이 물을 먹어 물렁해졌다.',
        unlocks: ['act-pump-and-remove']
      },
      {
        id: 'inv-ask-quality',
        label: '품질관리자에게 저면 처리 방법을 묻는다',
        staminaCost: 3,
        reveal:
          '윤재민: "배수하고 교란된 흙은 걷어내야 합니다. 물 위에 그냥 잡석 깔면 다짐이 안 나옵니다."',
        trust: { quality: 4 },
        unlocks: ['act-pump-and-remove', 'act-replace-disturbed']
      }
    ],
    actions: [
      {
        id: 'act-just-cover',
        label: '물 위에 잡석을 부어 덮는다',
        effects: {
          metrics: { schedule: 3, quality: -14, trust: -6 },
          trust: { supervisor: -8, quality: -10 },
          flags: { 'risk.disturbedSubgrade': true },
          tasks: [{ id: 'gravel-base', op: 'markForced' }]
        },
        result: '겉보기에는 정리됐다. 밑에 무엇이 있는지는 아무도 모른다.',
        delayed: [{ eventId: 'cq-settlement-crack', dayOffset: 20, probability: 0.7, reason: '교란 저면 위 지정' }]
      },
      {
        id: 'act-pump-and-remove',
        label: '배수 후 교란된 흙을 제거한다',
        requires: ['inv-measure-water'],
        effects: {
          metrics: { schedule: -2, cost: -3, quality: 8, trust: 5 },
          trust: { supervisor: 6, quality: 7 },
          flags: { 'resolved.pitWater': true }
        },
        result: '펌프로 물을 빼고 물먹은 흙 15cm를 걷어냈다. 저면이 단단해졌다.'
      },
      {
        id: 'act-replace-disturbed',
        label: '배수·제거 후 잡석 치환과 재다짐까지 한다',
        requires: ['inv-ask-quality'],
        effects: {
          metrics: { schedule: -4, cost: -5, quality: 12, trust: 7, stamina: -3 },
          trust: { supervisor: 8, quality: 9 },
          flags: { 'resolved.pitWater': true, 'resolved.subgrade': true }
        },
        result:
          '교란층을 걷고 잡석으로 치환해 다짐까지 마쳤다. 감리가 다짐 상태를 확인하고 사진을 남겼다.'
      }
    ],
    knowledge: {
      title: '저면 교란과 지정',
      body:
        '고인 물과 교란된 저면 위에 그대로 지정을 시공하면 다짐도가 확보되지 않는다. 배수 → 교란층 제거 → 치환·다짐 순으로 처리하고 그 과정을 사진으로 남기는 것이 실무 원칙이다.',
      refs: ['토공사 표준시방서']
    }
  }
];
