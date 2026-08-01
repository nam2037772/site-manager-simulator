/** 콘크리트 · 품질시험 계열 사건 */

export const CONCRETE_EVENTS = [
  {
    id: 'evt-concrete-before-inspection',
    category: 'concrete',
    title: '검측 전에 레미콘이 도착했다',
    description:
      '기초 철근 검측이 아직 승인되지 않았는데 레미콘 1호차가 게이트 앞에 섰다. 배차는 이미 다섯 대가 잡혀 있고, 감리는 오전 중 다른 현장에 있다고 한다.',
    actors: ['supervisor', 'concreteSupplier', 'quality', 'rebarForeman'],
    weight: 30,
    once: true,
    conditions: {
      tasksReadyOrActive: ['foundation-pour', 'foundation-inspection'],
      inspectionNotApproved: ['foundation']
    },
    investigations: [
      {
        id: 'inv-check-inspection-status',
        label: '검측요청 상태를 확인한다',
        staminaCost: 2,
        reveal:
          '검측요청서는 어제 제출됐지만 감리 승인은 나지 않았다. 승인 없이 타설하면 은폐 부위 확인 기회가 사라진다.',
        setFlags: { 'known.inspStatus': true },
        unlocks: ['act-stop-and-request', 'act-inspect-partial'],
        refs: ['KCS 14 20 11']
      },
      {
        id: 'inv-call-supervisor',
        label: '감리에게 전화해 도착 가능 시간을 확인한다',
        staminaCost: 3,
        reveal:
          '박정담: "11시까지는 갑니다. 그 전에 타설 시작하면 저는 승인 못 합니다."',
        trust: { supervisor: 4 },
        unlocks: ['act-stop-and-request', 'act-inspect-partial']
      },
      {
        id: 'inv-check-batch-time',
        label: '레미콘 송장의 비빔 시각을 확인한다',
        staminaCost: 3,
        reveal:
          '1호차 비빔 시각은 40분 전. KS F 4009는 비비기 시작부터 현장 도착(배출)까지 90분 이내로 규정한다. 아직 여유가 있다.',
        setFlags: { 'known.batchTime': true },
        unlocks: ['act-hold-trucks', 'act-inspect-partial'],
        refs: ['KS F 4009']
      },
      {
        id: 'inv-call-supplier-reschedule',
        label: '레미콘 업체에 배차 조정을 요청한다',
        staminaCost: 3,
        reveal:
          '노형준: "2호차부터는 출발 늦출 수 있습니다. 1호차는 이미 왔으니 대기하거나 회차입니다."',
        trust: { concreteSupplier: 3 },
        unlocks: ['act-hold-trucks', 'act-return-truck']
      }
    ],
    actions: [
      {
        id: 'act-pour-anyway',
        label: '기다릴 수 없다. 타설을 시작한다',
        effects: {
          metrics: { schedule: 6, quality: -14, trust: -14, safety: -3 },
          trust: { supervisor: -20, quality: -12, concreteSupplier: 5, rebarForeman: 3 },
          flags: { 'risk.unapprovedPour': true },
          inspections: { foundation: 'skipped' },
          tasks: [{ id: 'foundation-inspection', op: 'markForced' }]
        },
        result:
          '콘크리트가 들어가기 시작했다. 11시에 도착한 감리는 이미 덮인 배근을 보고 아무 말 없이 사진을 찍었다.',
        delayed: [
          { eventId: 'cq-unapproved-pour', dayOffset: 5, probability: 0.85, reason: '검측 승인 없이 타설' }
        ]
      },
      {
        id: 'act-stop-and-request',
        label: '타설을 중지하고 검측 승인을 먼저 받는다',
        requires: ['inv-check-inspection-status'],
        effects: {
          metrics: { schedule: -5, quality: 8, trust: 10, cost: -4 },
          trust: { supervisor: 14, quality: 10, concreteSupplier: -5 },
          flags: { 'resolved.inspectionOrder': true }
        },
        result:
          '차량을 대기시키고 감리를 기다렸다. 대기 비용이 붙었지만 검측은 정상적으로 승인됐다.'
      },
      {
        id: 'act-inspect-partial',
        label: '검측 가능한 구간부터 확인받고 그 구간만 타설한다',
        requires: ['inv-call-supervisor', 'inv-check-inspection-status'],
        effects: {
          metrics: { schedule: 2, quality: 6, trust: 8, stamina: -5, cost: -1 },
          trust: { supervisor: 12, quality: 8, concreteSupplier: 2, rebarForeman: 2 },
          flags: { 'resolved.inspectionOrder': true, 'risk.coldJoint': true },
          docs: [{ id: 'doc-photo-log', status: 'submitted' }]
        },
        result:
          '감리와 통화해 사진·영상으로 1구간을 선확인받고, 도착 후 나머지를 검측하기로 했다. 이어치기 위치를 협의해 기록에 남겼다.'
      },
      {
        id: 'act-hold-trucks',
        label: '비빔 시각을 관리하며 차량을 대기시킨다',
        requires: ['inv-check-batch-time'],
        effects: {
          metrics: { schedule: -2, quality: 5, trust: 6, cost: -3, stamina: -3 },
          trust: { supervisor: 8, quality: 6, concreteSupplier: -2 },
          flags: { 'resolved.inspectionOrder': true },
          docs: [{ id: 'doc-concrete-test', status: 'draft' }]
        },
        result:
          '송장 시각을 표로 정리해 90분 한도를 관리하며 대기시켰다. 감리 도착 후 바로 타설에 들어갔다.'
      },
      {
        id: 'act-return-truck',
        label: '차량을 회차시키고 내일 재배차한다',
        requires: ['inv-call-supplier-reschedule'],
        effects: {
          metrics: { schedule: -6, cost: -7, quality: 6, trust: 5 },
          trust: { supervisor: 8, concreteSupplier: -8, hq: -4 },
          flags: { 'resolved.inspectionOrder': true }
        },
        result: '회차 위약금이 발생했다. 검측은 다음 날 여유 있게 진행됐다.'
      }
    ],
    knowledge: {
      title: '타설 전 검측',
      body:
        '철근 배근은 콘크리트에 덮이면 확인할 수 없다. 그래서 타설 전 검측은 되돌릴 수 없는 절차다. 승인 없이 타설한 부위는 나중에 확인 요구, 비파괴 검사, 최악의 경우 재시공 요구로 이어질 수 있다. 한편 레미콘은 KS F 4009에 따라 비비기 시작부터 현장 도착(배출)까지 90분 이내로 관리해야 하므로, 검측 지연과 배차 관리는 함께 풀어야 하는 문제다.',
      refs: ['KCS 14 20 11', 'KS F 4009', 'KCS 14 20 10']
    }
  },

  {
    id: 'evt-slump-fail',
    category: 'concrete',
    title: '슬럼프 시험 결과가 규격을 벗어났다',
    description:
      '타설 직전 반입 검사에서 슬럼프가 주문 값보다 크게 나왔다. 운전기사는 "현장에서 물 좀 탔다"고 말한다.',
    actors: ['quality', 'supervisor', 'concreteSupplier'],
    weight: 24,
    once: true,
    conditions: { tasksReadyOrActive: ['foundation-pour', 'f1-pour'] },
    investigations: [
      {
        id: 'inv-retest-slump',
        label: '재시험을 실시한다',
        staminaCost: 3,
        reveal:
          '슬럼프 시험은 KS F 2402에 따른다. 재시험에서도 허용범위를 벗어났다. 가수(加水) 정황이 확인된다.',
        setFlags: { 'known.slumpRetest': true },
        unlocks: ['act-return-load', 'act-report-supplier'],
        refs: ['KS F 2402']
      },
      {
        id: 'inv-check-air',
        label: '공기량도 함께 측정한다',
        staminaCost: 3,
        reveal: '공기량 시험(KS F 2421 압력법) 결과도 규격 범위를 벗어났다. 단순 실수가 아니다.',
        setFlags: { 'known.airTest': true },
        unlocks: ['act-return-load', 'act-report-supplier'],
        refs: ['KS F 2421']
      },
      {
        id: 'inv-ask-driver',
        label: '기사에게 가수 여부를 확인한다',
        staminaCost: 2,
        reveal: '"앞 현장에서 대기가 길어서 굳을까봐 좀 넣었다"고 한다. 명백한 가수다.',
        unlocks: ['act-report-supplier']
      }
    ],
    actions: [
      {
        id: 'act-use-anyway',
        label: '한 대뿐이니 그냥 붓는다',
        effects: {
          metrics: { schedule: 3, quality: -16, trust: -8 },
          trust: { quality: -12, supervisor: -10, concreteSupplier: 3 },
          flags: { 'risk.badMix': true }
        },
        result: '기초 한쪽에 물을 더 탄 콘크리트가 들어갔다. 강도 결과는 4주 뒤에 나온다.',
        delayed: [{ eventId: 'cq-strength-fail', dayOffset: 14, probability: 0.75, reason: '가수 콘크리트 타설' }]
      },
      {
        id: 'act-return-load',
        label: '해당 차량을 반품한다',
        requires: ['inv-retest-slump'],
        effects: {
          metrics: { schedule: -2, cost: -3, quality: 10, trust: 7 },
          trust: { quality: 10, supervisor: 9, concreteSupplier: -6 },
          docs: [{ id: 'doc-concrete-test', status: 'submitted' }],
          flags: { 'resolved.slump': true }
        },
        result: '차량을 돌려보냈다. 시험 기록을 남겼다.'
      },
      {
        id: 'act-report-supplier',
        label: '반품 후 업체에 재발방지를 공식 요구한다',
        requires: ['inv-ask-driver', 'inv-retest-slump'],
        effects: {
          metrics: { schedule: -3, cost: -2, quality: 12, trust: 9, stamina: -3 },
          trust: { quality: 12, supervisor: 11, concreteSupplier: -3, hqAdmin: 4 },
          docs: [{ id: 'doc-concrete-test', status: 'submitted' }],
          flags: { 'resolved.slump': true, 'record.supplierWarning': true }
        },
        result:
          '시험 성적서와 함께 공문을 보냈다. 이후 반입 차량의 송장 관리가 눈에 띄게 좋아졌다.'
      }
    ],
    knowledge: {
      title: '반입 검사 (슬럼프·공기량)',
      body:
        '슬럼프 시험은 KS F 2402, 압력법 공기량 시험은 KS F 2421에 따른다. 현장 가수는 물-시멘트비를 높여 압축강도와 내구성을 떨어뜨린다. 규격을 벗어난 콘크리트는 반품이 원칙이며, 시험 기록은 나중에 강도 문제가 생겼을 때 책임 소재를 가르는 근거가 된다. 허용범위 값은 호칭 강도·슬럼프와 시방 조건에 따라 다르므로 해당 프로젝트 시방서를 확인해야 한다.',
      refs: ['KS F 2402', 'KS F 2421', 'KS F 4009']
    }
  },

  {
    id: 'evt-pour-heavy-rain',
    category: 'concrete',
    title: '타설 도중 폭우가 쏟아진다',
    description:
      '기초 타설을 절반쯤 진행했는데 갑자기 폭우가 시작됐다. 타설면에 빗물이 고이기 시작한다. 레미콘은 세 대가 남았다.',
    actors: ['quality', 'supervisor', 'formForeman', 'concreteSupplier'],
    weight: 26,
    conditions: { tasksActive: ['foundation-pour', 'f1-pour'], weatherIn: ['storm', 'rain'], chance: 0.95 },
    investigations: [
      {
        id: 'inv-check-forecast-duration',
        label: '강우 지속 시간을 확인한다',
        staminaCost: 2,
        reveal: '레이더상 30~40분 뒤 소강 상태가 예상된다. 길게 가지는 않을 것 같다.',
        setFlags: { 'known.rainDuration': true },
        unlocks: ['act-cover-and-wait', 'act-partial-finish']
      },
      {
        id: 'inv-check-joint-position',
        label: '이어치기가 가능한 위치를 찾는다',
        staminaCost: 4,
        reveal:
          '지금 타설면 앞쪽에 구조적으로 이어치기해도 되는 구획 경계가 있다. 여기서 끊으면 콜드조인트를 계획적으로 관리할 수 있다.',
        setFlags: { 'known.jointPosition': true },
        unlocks: ['act-partial-finish'],
        refs: ['KCS 14 20 10']
      },
      {
        id: 'inv-ask-quality-rain',
        label: '품질관리자에게 강우 중 타설 영향을 묻는다',
        staminaCost: 3,
        reveal:
          '윤재민: "표면에 물이 고인 상태로 계속 부으면 표층 물-시멘트비가 올라갑니다. 덮개 없이는 안 됩니다."',
        trust: { quality: 4 },
        unlocks: ['act-cover-and-wait']
      }
    ],
    actions: [
      {
        id: 'act-keep-pouring',
        label: '멈추면 콜드조인트다. 계속 붓는다',
        effects: {
          metrics: { schedule: 4, quality: -16, trust: -7 },
          trust: { quality: -12, supervisor: -9 },
          flags: { 'risk.rainPour': true }
        },
        result: '빗물과 콘크리트가 섞였다. 표면이 하얗게 들뜬다.',
        delayed: [{ eventId: 'cq-strength-fail', dayOffset: 15, probability: 0.7, reason: '강우 중 타설 강행' }]
      },
      {
        id: 'act-cover-and-wait',
        label: '타설면을 덮고 소강 상태를 기다린다',
        requires: ['inv-check-forecast-duration'],
        effects: {
          metrics: { schedule: -2, quality: 8, trust: 6, cost: -2, stamina: -3 },
          trust: { quality: 8, supervisor: 7, concreteSupplier: -2 },
          flags: { 'resolved.rainPour': true }
        },
        result:
          '비닐과 천막으로 타설면을 덮고 40분을 기다렸다. 고인 물을 걷어내고 재개했다.'
      },
      {
        id: 'act-partial-finish',
        label: '계획된 위치에서 끊고 이어치기로 관리한다',
        requires: ['inv-check-joint-position'],
        effects: {
          metrics: { schedule: -3, quality: 10, trust: 8, cost: -3, stamina: -4 },
          trust: { quality: 10, supervisor: 10, formForeman: 2 },
          docs: [{ id: 'doc-photo-log', status: 'submitted' }],
          flags: { 'resolved.rainPour': true, 'record.plannedJoint': true }
        },
        result:
          '구획 경계에서 끊고 이어치기면 처리를 계획대로 했다. 감리가 "판단 좋았다"고 했다.'
      }
    ],
    knowledge: {
      title: '강우 중 타설과 이어치기',
      body:
        '강우 중 타설은 표층의 물-시멘트비를 높여 강도와 내구성을 떨어뜨린다. 무리하게 이어 붓기보다 타설면을 보호하거나 구조적으로 허용되는 위치에서 계획적으로 이어치기하는 것이 낫다. 이어치기 위치와 처리 방법은 일반콘크리트 시방(KCS 14 20 10)과 구조 조건을 확인해야 한다.',
      refs: ['KCS 14 20 10']
    }
  },

  {
    id: 'evt-embedded-conduit-missing',
    category: 'concrete',
    title: '전기 매립 배관이 빠졌다',
    description:
      '1층 슬래브 검측 직전, 전기 담당 서동혁이 달려왔다. "엘리베이터 홀 쪽 소방 배관 슬리브가 안 들어갔습니다. 도면에는 있어요."',
    actors: ['mep', 'supervisor', 'designer'],
    weight: 22,
    once: true,
    conditions: { tasksActiveOrDone: ['f1-embedded'], tasksNotDone: ['f1-pour'] },
    investigations: [
      {
        id: 'inv-compare-mep-drawing',
        label: '전기·소방 도면과 현장을 대조한다',
        staminaCost: 4,
        reveal: '슬리브 3개소가 누락됐다. 위치는 모두 슬래브 관통부다.',
        setFlags: { 'known.sleeveMissing': true },
        unlocks: ['act-install-now', 'act-report-and-plan']
      },
      {
        id: 'inv-check-core-option',
        label: '나중에 코어 천공이 가능한지 확인한다',
        staminaCost: 4,
        reveal:
          '해당 위치는 슬래브 주근이 지나간다. 사후 코어 천공은 철근 절단 위험이 있어 구조 검토가 필요하다.',
        setFlags: { 'known.coreRisk': true },
        unlocks: ['act-install-now', 'act-report-and-plan'],
        refs: ['설계도서 우선']
      }
    ],
    actions: [
      {
        id: 'act-pour-and-core-later',
        label: '일정대로 타설하고 나중에 뚫는다',
        effects: {
          metrics: { schedule: 4, quality: -12, cost: -6, trust: -6 },
          trust: { mep: -8, supervisor: -8, designer: -4 },
          flags: { 'risk.missingSleeve': true }
        },
        result: '슬래브가 덮였다. 나중에 뚫을 자리에 철근이 있다는 사실도 함께 덮였다.',
        delayed: [{ eventId: 'cq-core-drilling-damage', dayOffset: 10, probability: 0.6, reason: '슬리브 누락 후 사후 천공' }]
      },
      {
        id: 'act-install-now',
        label: '지금 슬리브를 설치하고 검측을 미룬다',
        requires: ['inv-compare-mep-drawing'],
        effects: {
          metrics: { schedule: -2, quality: 9, trust: 6, stamina: -3 },
          trust: { mep: 8, supervisor: 6, quality: 4 },
          flags: { 'resolved.sleeve': true }
        },
        result: '반나절 만에 슬리브를 넣고 배근을 정리했다. 검측은 오후로 미뤘다.'
      },
      {
        id: 'act-report-and-plan',
        label: '누락 사실을 기록하고 협력업체 간 사전협의 체계를 만든다',
        requires: ['inv-compare-mep-drawing', 'inv-check-core-option'],
        effects: {
          metrics: { schedule: -3, quality: 11, trust: 8, stamina: -5 },
          trust: { mep: 10, supervisor: 9, designer: 5, quality: 5 },
          docs: [{ id: 'doc-minutes', status: 'submitted' }],
          flags: { 'resolved.sleeve': true, 'record.mepCoordination': true }
        },
        result:
          '슬리브를 넣으면서 타설 전 합동 확인 절차를 만들었다. 다음 층부터는 같은 일이 반복되지 않을 것이다.'
      }
    ],
    knowledge: {
      title: '매립 슬리브와 사후 천공',
      body:
        '슬래브·벽체 관통부의 슬리브는 타설 전에 설치하는 것이 원칙이다. 사후 코어 천공은 철근 절단 위험이 있어 구조 검토가 필요하며, 위치에 따라 허용되지 않을 수 있다. 타설 전 전기·통신·소방·기계 담당과의 합동 확인이 가장 확실한 예방책이다.',
      refs: ['설계도서 우선']
    }
  }
];
