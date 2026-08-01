/** 거푸집 · 동바리 · 안전 계열 사건 */

export const FORMWORK_EVENTS = [
  {
    id: 'evt-shoring-defect',
    category: 'formwork',
    title: '동바리 설치 상태가 불량하다',
    description:
      '1층 슬래브 동바리를 둘러보니 밑에 깔목 없이 흙 위에 바로 선 것이 여럿이고, 수평 연결재가 빠진 열도 있다. 내일이 타설일이다.',
    actors: ['safety', 'formForeman', 'supervisor'],
    weight: 26,
    once: true,
    conditions: { tasksActiveOrDone: ['f1-shoring'], tasksNotDone: ['f1-pour'] },
    investigations: [
      {
        id: 'inv-walk-shoring',
        label: '동바리를 한 열씩 직접 확인한다',
        staminaCost: 5,
        reveal:
          '침하 방지 조치가 없는 지점 12개소, 수평 연결재 누락 1개 열, 전용철물 대신 철선으로 묶은 교차부 3개소를 확인했다.',
        setFlags: { 'known.shoringDefects': true },
        unlocks: ['act-fix-all', 'act-partial-fix'],
        refs: ['안전보건규칙 제332조']
      },
      {
        id: 'inv-check-rule',
        label: '거푸집동바리 안전 기준을 확인한다',
        staminaCost: 3,
        reveal:
          '안전보건규칙 제332조는 깔목 사용 등 침하 방지 조치, 상하 고정 및 미끄러짐 방지, 강재 접속부·교차부의 전용철물 사용을 요구한다. 지금 상태는 이 항목들에 어긋난다.',
        unlocks: ['act-fix-all', 'act-stop-work'],
        refs: ['안전보건규칙 제332조', 'KCS 21 50 05']
      },
      {
        id: 'inv-ask-safety-manager',
        label: '안전관리자의 판단을 듣는다',
        staminaCost: 3,
        reveal:
          '최수진: "이 상태로 타설하면 처짐 정도가 아니라 붕괴입니다. 저는 작업중지 요청을 올릴 겁니다."',
        trust: { safety: 5 },
        unlocks: ['act-stop-work', 'act-fix-all']
      }
    ],
    actions: [
      {
        id: 'act-pour-tomorrow',
        label: '눈에 띄는 몇 개만 고치고 예정대로 타설한다',
        effects: {
          metrics: { schedule: 4, safety: -20, quality: -8, trust: -10 },
          trust: { safety: -15, supervisor: -10, formForeman: 3 },
          flags: { 'risk.shoring': true },
          tasks: [{ id: 'f1-shoring', op: 'addDefect', value: 'shoring-defect' }]
        },
        result:
          '안전관리자가 서면으로 이의를 남겼다. 타설 준비는 그대로 진행된다.',
        delayed: [
          { eventId: 'cq-shoring-failure', dayOffset: 2, probability: 0.55, reason: '동바리 불량 상태 타설' }
        ]
      },
      {
        id: 'act-partial-fix',
        label: '침하 방지와 연결재만 우선 보완한다',
        requires: ['inv-walk-shoring'],
        effects: {
          metrics: { schedule: -1, safety: 8, quality: 3, stamina: -3 },
          trust: { safety: 4, formForeman: 2, supervisor: 3 },
          flags: { 'partial.shoringFix': true }
        },
        result: '가장 위험한 항목은 잡았다. 전용철물 교체는 남았다.',
        delayed: [
          { eventId: 'cq-shoring-failure', dayOffset: 2, probability: 0.15, reason: '동바리 일부만 보완' }
        ]
      },
      {
        id: 'act-fix-all',
        label: '타설을 하루 미루고 전 구간을 보완한다',
        requires: ['inv-check-rule'],
        effects: {
          metrics: { schedule: -4, safety: 14, quality: 8, trust: 8, stamina: -5 },
          trust: { safety: 12, supervisor: 9, formForeman: -2, hq: -2 },
          docs: [{ id: 'doc-risk-assessment-shoring', status: 'approved' }],
          flags: { 'resolved.shoring': true }
        },
        result:
          '깔목을 깔고 연결재를 채우고 전용철물로 교체했다. 하루를 잃었지만 슬래브 밑에서 잠을 잘 수 있게 됐다.'
      },
      {
        id: 'act-stop-work',
        label: '작업중지하고 동바리를 재검토한다',
        requires: ['inv-ask-safety-manager'],
        effects: {
          metrics: { schedule: -7, safety: 18, quality: 10, trust: 6, cost: -4 },
          trust: { safety: 15, supervisor: 10, hq: -6, formForeman: -5 },
          flags: { 'resolved.shoring': true, 'record.workStop': true }
        },
        result:
          '작업을 멈추고 동바리 계획부터 다시 봤다. 본사는 불만이지만 안전관리자와 감리는 확실히 내 편이 됐다.'
      }
    ],
    knowledge: {
      title: '거푸집동바리 안전조치',
      body:
        '산업안전보건기준에 관한 규칙 제332조는 거푸집동바리 조립 시 깔목 사용 등 침하 방지 조치, 개구부 상부 받침대 설치, 상하 고정 및 미끄러짐 방지, 맞댄이음·장부이음과 동일 품질 재료 사용, 강재 접속부·교차부의 전용철물 체결 등을 요구한다. 시스템 동바리는 제332조의2에 유형별 추가 조치가 있다. 동바리 붕괴는 건설현장 중대재해의 대표 유형이다.',
      refs: ['안전보건규칙 제332조', 'KCS 21 50 05']
    }
  },

  {
    id: 'evt-early-strip-request',
    category: 'formwork',
    title: '형틀반장이 거푸집 조기 해체를 요구한다',
    description:
      '타설 이틀째 아침, 형틀반장 오현식이 왔다. "기초 측면 거푸집 오늘 뜯어야 다음 층 자재가 돕니다. 이 정도면 굳었어요."',
    actors: ['formForeman', 'quality', 'supervisor'],
    weight: 20,
    once: true,
    conditions: { tasksActiveOrDone: ['foundation-curing'] },
    investigations: [
      {
        id: 'inv-check-strength',
        label: '현장 봉함 공시체 압축강도를 확인한다',
        staminaCost: 4,
        reveal: '현재 재령에서 확인된 압축강도는 해체 판단 기준을 아직 넘지 못했다.',
        setFlags: { 'known.stripStrength': true },
        unlocks: ['act-wait-one-day', 'act-test-based-strip'],
        refs: ['KCS 14 20 12', 'KS F 2405']
      },
      {
        id: 'inv-check-strip-standard',
        label: '거푸집 존치 기준을 확인한다',
        staminaCost: 3,
        reveal:
          'KCS 14 20 12는 기초·보·기둥·벽의 측면 거푸집을 콘크리트 압축강도가 5MPa 이상일 때 해체할 수 있도록 하고, 존치기간 중 평균기온이 10℃ 이상이면 표에 정한 재령 경과 시 압축강도시험 없이 해체할 수 있게 하고 있다. 슬래브·보 하부 동바리는 이보다 엄격하다.',
        unlocks: ['act-test-based-strip', 'act-wait-one-day'],
        refs: ['KCS 14 20 12']
      },
      {
        id: 'inv-check-temperature',
        label: '존치기간 중 평균기온 기록을 본다',
        staminaCost: 2,
        reveal: '평균기온이 10℃를 넉넉히 넘는다. 재령 기준을 적용할 여지가 있다.',
        setFlags: { 'known.curingTemp': true },
        unlocks: ['act-test-based-strip']
      }
    ],
    actions: [
      {
        id: 'act-strip-now',
        label: '반장 말대로 지금 해체한다',
        effects: {
          metrics: { schedule: 4, quality: -12, trust: -6 },
          trust: { formForeman: 8, supervisor: -9, quality: -8 },
          flags: { 'risk.earlyStrip': true },
          tasks: [{ id: 'foundation-curing', op: 'addDefect', value: 'early-strip' }]
        },
        result: '거푸집이 떨어져 나오면서 모서리 콘크리트가 함께 뜯겨 나왔다.',
        delayed: [{ eventId: 'cq-strength-fail', dayOffset: 12, probability: 0.5, reason: '조기 해체' }]
      },
      {
        id: 'act-wait-one-day',
        label: '기준을 만족할 때까지 존치한다',
        requires: ['inv-check-strength'],
        effects: {
          metrics: { schedule: -3, quality: 9, trust: 5 },
          trust: { supervisor: 7, quality: 7, formForeman: -4 },
          flags: { 'resolved.strip': true }
        },
        result: '반장은 불만이었지만 하루 더 뒀다. 해체면이 깨끗했다.'
      },
      {
        id: 'act-test-based-strip',
        label: '강도·기온 기록을 근거로 해체 시점을 정한다',
        requires: ['inv-check-strip-standard', 'inv-check-temperature'],
        effects: {
          metrics: { schedule: 2, quality: 8, trust: 8, stamina: -3 },
          trust: { supervisor: 9, quality: 8, formForeman: 4 },
          docs: [{ id: 'doc-concrete-test', status: 'submitted' }],
          flags: { 'resolved.strip': true, 'record.stripEvidence': true }
        },
        result:
          '강도 확인과 기온 기록을 근거로 해체 계획을 잡았다. 반장도 납득했고 감리도 서명했다.'
      }
    ],
    knowledge: {
      title: '거푸집 존치기간',
      body:
        'KCS 14 20 12에 따르면 기초·보·기둥·벽의 측면 거푸집은 콘크리트 압축강도가 5MPa 이상일 때 해체할 수 있고, 존치기간 중 평균기온이 10℃ 이상이면 정해진 재령을 넘길 경우 압축강도시험 없이 해체할 수 있다. 슬래브 하부·보 하부의 거푸집과 동바리는 별도의 더 엄격한 기준이 적용되므로 혼동하지 않아야 한다. 실제 적용값은 해당 시방서와 배합·부재 조건을 확인해야 한다.',
      refs: ['KCS 14 20 12', 'KS F 2405']
    }
  },

  {
    id: 'evt-guardrail-missing',
    category: 'safety',
    title: '슬래브 단부에 안전난간이 없다',
    description:
      '1층 슬래브 거푸집이 깔렸는데 외부 단부에 난간이 없다. 작업자들이 그 위를 오간다. 아래는 기초 되메우기 전 구간이라 단차가 크다.',
    actors: ['safety', 'formForeman'],
    weight: 24,
    once: true,
    conditions: { tasksActiveOrDone: ['f1-slab-formwork'] },
    investigations: [
      {
        id: 'inv-check-guardrail-standard',
        label: '안전난간 설치 기준을 확인한다',
        staminaCost: 3,
        reveal:
          '안전보건규칙 제13조는 안전난간을 상부 난간대·중간 난간대·발끝막이판·난간기둥으로 구성하고, 상부 난간대는 바닥면등으로부터 90cm 이상 지점에 설치하며 발끝막이판은 10cm 이상 높이를 유지하도록 하고 있다.',
        unlocks: ['act-install-guardrail', 'act-stop-until-safe'],
        refs: ['안전보건규칙 제13조']
      },
      {
        id: 'inv-check-materials',
        label: '난간 자재 재고를 확인한다',
        staminaCost: 2,
        reveal: '난간 기둥과 파이프는 있다. 발끝막이판이 부족해 일부 구간은 방망으로 대체해야 한다.',
        setFlags: { 'known.guardrailStock': true },
        unlocks: ['act-install-guardrail']
      },
      {
        id: 'inv-observe-workers',
        label: '작업자 동선을 관찰한다',
        staminaCost: 3,
        reveal: '단부 1.5m 이내로 자재를 나르는 동선이 두 곳 있다. 실제로 위험한 구간이다.',
        trust: { safety: 3 },
        unlocks: ['act-stop-until-safe']
      }
    ],
    actions: [
      {
        id: 'act-verbal-warning',
        label: '조심하라고 주의만 주고 진행한다',
        effects: {
          metrics: { schedule: 2, safety: -16, trust: -6 },
          trust: { safety: -12, supervisor: -6 },
          flags: { 'risk.noGuardrail': true }
        },
        result: '"조심하세요"라는 말로 추락이 막히지는 않는다.',
        delayed: [{ eventId: 'cq-fall-incident', dayOffset: 3, probability: 0.45, reason: '단부 안전난간 미설치' }]
      },
      {
        id: 'act-install-guardrail',
        label: '단부 전 구간에 안전난간을 설치한다',
        requires: ['inv-check-guardrail-standard'],
        effects: {
          metrics: { schedule: -2, cost: -2, safety: 14, trust: 6 },
          trust: { safety: 12, supervisor: 6, formForeman: -2 },
          flags: { 'resolved.guardrail': true }
        },
        result: '반나절을 써서 난간을 둘렀다. 작업자들의 걸음이 눈에 띄게 편해졌다.'
      },
      {
        id: 'act-stop-until-safe',
        label: '해당 구간 작업을 중지하고 조치 후 재개한다',
        requires: ['inv-observe-workers'],
        effects: {
          metrics: { schedule: -4, safety: 18, trust: 5, cost: -2 },
          trust: { safety: 15, supervisor: 8, hq: -3 },
          flags: { 'resolved.guardrail': true, 'record.workStop': true }
        },
        result:
          '단부 작업을 세우고 난간과 방망을 설치한 뒤 재개했다. 안전관리자가 처음으로 웃었다.'
      }
    ],
    knowledge: {
      title: '안전난간',
      body:
        '산업안전보건기준에 관한 규칙 제13조는 안전난간의 구성(상부 난간대, 중간 난간대, 발끝막이판, 난간기둥)과 설치요건을 정하고 있다. 상부 난간대는 바닥면·발판 또는 경사로 표면으로부터 90cm 이상 지점에 설치하고, 발끝막이판은 바닥면등으로부터 10cm 이상 높이를 유지한다(낙하 위험이 없거나 방망 등 예방조치를 한 장소는 제외).',
      refs: ['안전보건규칙 제13조', 'KCS 21 70 10']
    }
  },

  {
    id: 'evt-safety-stop-request',
    category: 'safety',
    title: '안전관리자가 작업중지를 요청한다',
    description:
      '강풍 주의보가 내린 오후, 안전관리자 최수진이 무전으로 연락했다. "펌프카 붐 세워둔 상태로는 안 됩니다. 지금 작업 세워야 합니다."',
    actors: ['safety', 'hq', 'concreteSupplier'],
    weight: 22,
    conditions: { weatherIn: ['wind', 'storm'], tasksReadyOrActive: ['foundation-pour', 'f1-pour'], chance: 0.9 },
    investigations: [
      {
        id: 'inv-check-wind',
        label: '풍속과 장비 제원을 확인한다',
        staminaCost: 3,
        reveal: '순간 최대풍속이 장비 제작사가 정한 작업 한계에 근접했다.',
        setFlags: { 'known.windSpeed': true },
        unlocks: ['act-stop-now', 'act-partial-pour']
      },
      {
        id: 'inv-check-law-stop',
        label: '작업중지 관련 규정을 확인한다',
        staminaCost: 2,
        reveal:
          '산업안전보건법 제51조는 산업재해 발생의 급박한 위험이 있을 때 사업주가 즉시 작업을 중지시키고 근로자를 대피시키도록 하고 있다. 제52조는 근로자가 스스로 작업을 중지하고 대피할 수 있게 하며, 이를 이유로 불리한 처우를 금지한다.',
        unlocks: ['act-stop-now'],
        refs: ['산업안전보건법 제51조', '산업안전보건법 제52조']
      },
      {
        id: 'inv-call-supplier',
        label: '레미콘 업체에 배차 조정을 문의한다',
        staminaCost: 3,
        reveal: '노형준: "지금 3대 출발했습니다. 회차하면 위약금이 붙는데, 내일 오전 재배차는 가능합니다."',
        trust: { concreteSupplier: 2 },
        unlocks: ['act-partial-pour', 'act-stop-now']
      }
    ],
    actions: [
      {
        id: 'act-ignore-stop',
        label: '오늘 타설을 마쳐야 한다며 강행한다',
        effects: {
          metrics: { schedule: 5, safety: -22, trust: -12, quality: -6 },
          trust: { safety: -18, supervisor: -8, hq: 4 },
          flags: { 'risk.ignoredStop': true }
        },
        result:
          '붐이 흔들리는 것을 모두가 봤다. 안전관리자는 그 자리에서 기록을 남기고 본사에 보고했다.',
        delayed: [{ eventId: 'cq-equipment-incident', dayOffset: 1, probability: 0.5, reason: '작업중지 요청 무시' }]
      },
      {
        id: 'act-stop-now',
        label: '즉시 작업을 중지하고 장비를 안전 조치한다',
        requires: ['inv-check-law-stop'],
        effects: {
          metrics: { schedule: -5, safety: 16, trust: 8, cost: -4 },
          trust: { safety: 16, supervisor: 8, hq: -4, concreteSupplier: -3 },
          flags: { 'resolved.windStop': true, 'record.workStop': true }
        },
        result: '붐을 접고 인원을 대피시켰다. 30분 뒤 인접 현장에서 가설재가 날아갔다는 소식이 들렸다.'
      },
      {
        id: 'act-partial-pour',
        label: '출발한 차량분만 안전 구간에 타설하고 종료한다',
        requires: ['inv-check-wind', 'inv-call-supplier'],
        effects: {
          metrics: { schedule: -2, safety: 8, cost: 2, quality: -2, stamina: -4 },
          trust: { safety: 6, concreteSupplier: 4, hq: 2 },
          flags: { 'resolved.windStop': true, 'risk.coldJoint': true }
        },
        result:
          '이미 출발한 3대만 저층부에 붓고 종료했다. 이어치기 계획을 감리와 협의해 두었다.'
      }
    ],
    knowledge: {
      title: '작업중지',
      body:
        '산업안전보건법 제51조는 산업재해 발생의 급박한 위험이 있을 때 사업주가 즉시 작업을 중지시키고 근로자를 대피시키도록 하고 있고, 제52조는 근로자의 작업중지권과 그에 따른 불리한 처우 금지를 규정한다. 작업중지는 현장소장의 재량이 아니라 법적 의무가 될 수 있는 영역이다.',
      refs: ['산업안전보건법 제51조', '산업안전보건법 제52조']
    }
  }
];
