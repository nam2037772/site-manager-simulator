/**
 * 지연 결과(후속 사건).
 *
 * isConsequence: true 인 사건은 일상적인 랜덤 추첨 대상이 아니며,
 * 오직 ConsequenceEngine 이 예약한 경우에만 발생한다.
 * 플레이어에게 예약 사실은 공개하지 않는다.
 */

export const CONSEQUENCE_EVENTS = [
  {
    id: 'cq-unapproved-pour',
    isConsequence: true,
    category: 'concrete',
    title: '감리가 무단 타설 부위의 확인을 요구한다',
    description:
      '검측 없이 타설한 기초 부위에 대해 감리가 공문을 보냈다. "확인되지 않은 은폐부위입니다. 배근 상태를 입증하거나 확인 가능한 방법을 제시하십시오."',
    actors: ['supervisor', 'owner', 'hq'],
    investigations: [
      {
        id: 'inv-find-photos',
        label: '타설 전 현장사진을 찾아본다',
        staminaCost: 4,
        reveal:
          '급하게 찍은 사진 몇 장이 있지만 전 구간을 덮지 못한다. 사진대장이 정리돼 있었다면 달랐을 것이다.',
        unlocks: ['act-submit-evidence']
      },
      {
        id: 'inv-ask-ndt',
        label: '비파괴 검사 방법을 알아본다',
        staminaCost: 4,
        reveal: '철근탐사기로 배근 간격과 피복은 확인 가능하다. 비용과 일정이 든다.',
        unlocks: ['act-ndt', 'act-submit-evidence']
      }
    ],
    actions: [
      {
        id: 'act-argue',
        label: '문제 없다고 회신하고 버틴다',
        effects: {
          metrics: { trust: -14, quality: -6, schedule: 2 },
          trust: { supervisor: -18, owner: -8, hq: -5 },
          flags: { 'risk.supervisorConflict': true }
        },
        result: '감리는 기성 확인을 보류했다. 관계가 완전히 틀어졌다.',
        delayed: [{ eventId: 'cq-billing-rejected', dayOffset: 7, probability: 0.8, reason: '감리와 정면 충돌' }]
      },
      {
        id: 'act-submit-evidence',
        label: '가진 사진과 시공 기록을 정리해 제출한다',
        requires: ['inv-find-photos'],
        effects: {
          metrics: { trust: 2, quality: 1, stamina: -4, schedule: -1 },
          trust: { supervisor: 3 },
          docs: [{ id: 'doc-photo-log', status: 'submitted' }]
        },
        result: '부분적으로 인정받았다. 일부 구간은 여전히 확인 불가로 남았다.'
      },
      {
        id: 'act-ndt',
        label: '비파괴 검사를 실시해 배근 상태를 입증한다',
        requires: ['inv-ask-ndt'],
        effects: {
          metrics: { cost: -8, trust: 7, quality: 5, schedule: -3, stamina: -4 },
          trust: { supervisor: 10, quality: 6, owner: 2, hq: -3 },
          docs: [{ id: 'doc-concrete-test', status: 'submitted' }],
          flags: { 'resolved.unapprovedPour': true }
        },
        result:
          '철근탐사 결과 배근은 도면과 대체로 일치했다. 비용은 나갔지만 문제는 닫혔다.'
      }
    ],
    knowledge: {
      title: '은폐부위와 입증 책임',
      body:
        '검측 없이 덮인 부위는 나중에 시공자가 스스로 상태를 입증해야 하는 상황이 된다. 사진대장·검측기록이 부실하면 비파괴 검사나 국부 해체까지 요구될 수 있다. 검측 절차는 규제가 아니라 시공자의 방어 수단이기도 하다.',
      refs: ['KCS 14 20 11']
    }
  },

  {
    id: 'cq-inspection-reject',
    isConsequence: true,
    category: 'rebar',
    title: '검측에서 시정 요구가 나왔다',
    description:
      '감리 검측 결과 배근 상태에 대한 시정 요구가 나왔다. "도면과 다른 부분을 정리하고 재검측을 요청하십시오."',
    actors: ['supervisor', 'rebarForeman'],
    investigations: [
      {
        id: 'inv-read-punch-list',
        label: '지적사항 목록을 확인한다',
        staminaCost: 3,
        reveal: '지적은 6건. 이 중 4건은 반나절이면 되고, 2건은 자재 재납품이 필요하다.',
        unlocks: ['act-fix-and-recheck']
      }
    ],
    actions: [
      {
        id: 'act-partial-fix-only',
        label: '쉬운 것만 고치고 재검측을 요청한다',
        effects: {
          metrics: { schedule: 1, quality: -8, trust: -8 },
          trust: { supervisor: -10, rebarForeman: 2 }
        },
        result: '재검측에서 같은 항목이 또 지적됐다. 감리의 신뢰가 더 떨어졌다.',
        delayed: [{ eventId: 'cq-billing-rejected', dayOffset: 9, probability: 0.5, reason: '반복 지적' }]
      },
      {
        id: 'act-fix-and-recheck',
        label: '전 항목을 시정하고 재검측을 받는다',
        requires: ['inv-read-punch-list'],
        effects: {
          metrics: { schedule: -4, quality: 10, trust: 7, cost: -3, stamina: -4 },
          trust: { supervisor: 9, quality: 6, rebarForeman: -3 },
          flags: { 'resolved.inspectionPunch': true }
        },
        result: '이틀을 썼지만 전 항목이 정리되어 검측이 승인됐다.'
      }
    ],
    knowledge: {
      title: '검측 시정 요구',
      body:
        '검측 지적사항은 재검측 전에 전부 정리하는 것이 결과적으로 빠르다. 부분 시정 후 재요청은 감리의 확인 부담을 늘리고 신뢰를 떨어뜨린다.',
      refs: ['KCS 14 20 11']
    }
  },

  {
    id: 'cq-cover-defect',
    isConsequence: true,
    category: 'rebar',
    title: '해체 후 철근이 비쳐 보인다',
    description:
      '거푸집을 뜯자 기초 측면 몇 군데에서 철근 자국이 그대로 드러나고 일부는 녹물이 배어 나온다. 피복이 부족했던 그 구간이다.',
    actors: ['supervisor', 'quality', 'owner'],
    investigations: [
      {
        id: 'inv-survey-extent',
        label: '노출 범위를 조사한다',
        staminaCost: 4,
        reveal: '4개소, 총 1.8㎡. 구조적으로 치명적이진 않지만 내구성상 방치할 수 없다.',
        unlocks: ['act-repair-properly']
      }
    ],
    actions: [
      {
        id: 'act-skim-coat',
        label: '몰탈로 겉만 발라 덮는다',
        effects: {
          metrics: { schedule: 2, quality: -12, trust: -10 },
          trust: { supervisor: -12, quality: -10, owner: -5 }
        },
        result: '보기에는 사라졌다. 감리가 두드려보고 "이건 부착이 안 됐습니다"라고 했다.'
      },
      {
        id: 'act-repair-properly',
        label: '단면 보수 절차대로 처리하고 기록을 남긴다',
        requires: ['inv-survey-extent'],
        effects: {
          metrics: { schedule: -3, cost: -6, quality: 6, trust: 5, stamina: -4 },
          trust: { supervisor: 7, quality: 8, owner: 2 },
          docs: [{ id: 'doc-photo-log', status: 'submitted' }],
          flags: { 'resolved.coverDefect': true }
        },
        result: '취약부를 제거하고 보수재로 단면을 복구한 뒤 전후 사진을 남겼다.'
      }
    ],
    knowledge: {
      title: '피복 부족의 결과',
      body:
        '피복두께 부족은 철근 부식과 내구성 저하로 이어진다. 표면만 덮는 보수는 부착이 확보되지 않아 시간이 지나면 다시 드러난다. 보수는 취약부 제거 후 적합한 재료로 단면을 복구하고 기록을 남기는 것이 원칙이다.',
      refs: ['KDS 14 20 50']
    }
  },

  {
    id: 'cq-shoring-failure',
    isConsequence: true,
    category: 'safety',
    title: '타설 중 동바리가 내려앉았다',
    description:
      '슬래브 타설 중 한쪽 동바리 열이 주저앉으며 거푸집이 처졌다. 다행히 아래에는 사람이 없었다. 콘크리트가 쏟아지며 아수라장이 됐다.',
    actors: ['safety', 'formForeman', 'supervisor', 'hq'],
    severity: 'critical',
    investigations: [
      {
        id: 'inv-check-injury',
        label: '인원 상태부터 확인한다',
        staminaCost: 2,
        reveal: '부상자는 없다. 한 명이 놀라 넘어졌지만 경상이다.',
        unlocks: ['act-stop-and-report']
      }
    ],
    actions: [
      {
        id: 'act-cover-up',
        label: '조용히 수습하고 계속 진행한다',
        effects: {
          metrics: { safety: -25, quality: -18, trust: -18, schedule: -4 },
          trust: { safety: -25, supervisor: -18, hq: -12 },
          flags: { 'risk.concealedIncident': true },
          stats: { incidents: 1 }
        },
        result:
          '처진 부분을 그대로 두고 위를 채웠다. 안전관리자가 사직 의사를 밝혔다.'
      },
      {
        id: 'act-stop-and-report',
        label: '즉시 작업중지하고 보고·조사한다',
        requires: ['inv-check-injury'],
        effects: {
          metrics: { safety: -8, schedule: -10, cost: -12, quality: -6, trust: 3, stamina: -8 },
          trust: { safety: 8, supervisor: 5, hq: -8 },
          flags: { 'record.workStop': true, 'resolved.shoringFailure': true },
          stats: { incidents: 1 }
        },
        result:
          '작업을 세우고 원인 조사와 재시공 계획을 세웠다. 손실은 크지만 사람은 지켰고 절차는 남았다.'
      }
    ],
    knowledge: {
      title: '동바리 붕괴',
      body:
        '거푸집동바리 붕괴는 건설현장 중대재해의 대표 유형이다. 산업안전보건기준에 관한 규칙 제332조의 침하 방지·고정·전용철물 체결 등 기본 조치가 지켜지지 않으면 타설 하중 집중 시 순식간에 무너진다. 사고 발생 시 은폐는 더 큰 책임으로 돌아온다.',
      refs: ['안전보건규칙 제332조', '산업안전보건법 제51조']
    }
  },

  {
    id: 'cq-fall-incident',
    isConsequence: true,
    category: 'safety',
    title: '단부에서 추락 아차사고가 발생했다',
    description:
      '자재를 나르던 작업자가 슬래브 단부에서 미끄러졌다. 옆 사람이 잡아 큰 사고를 면했다. 난간이 없던 그 구간이다.',
    actors: ['safety', 'formForeman', 'hq'],
    severity: 'high',
    investigations: [
      {
        id: 'inv-interview',
        label: '당사자와 목격자에게 확인한다',
        staminaCost: 3,
        reveal: '동선상 그 구간을 지나지 않을 방법이 없었다. 구조적인 문제였다.',
        unlocks: ['act-full-measures']
      }
    ],
    actions: [
      {
        id: 'act-warn-only',
        label: '주의를 주고 넘어간다',
        effects: {
          metrics: { safety: -18, trust: -10 },
          trust: { safety: -16, supervisor: -8 },
          stats: { incidents: 1 }
        },
        result: '아무 조치도 하지 않았다. 다음에 잡아줄 사람이 있으리란 보장은 없다.',
        delayed: [{ eventId: 'cq-serious-accident', dayOffset: 6, probability: 0.35, reason: '아차사고 후 무조치' }]
      },
      {
        id: 'act-full-measures',
        label: '동선을 바꾸고 난간·방망을 전면 설치한다',
        requires: ['inv-interview'],
        effects: {
          metrics: { safety: 12, cost: -4, schedule: -3, trust: 5, stamina: -4 },
          trust: { safety: 12, supervisor: 6, hq: -2 },
          flags: { 'resolved.guardrail': true },
          stats: { incidents: 1 }
        },
        result: '아차사고를 기록하고 동선과 방호를 함께 손봤다. 같은 자리는 두 번 위험하지 않았다.'
      }
    ],
    knowledge: {
      title: '아차사고의 의미',
      body:
        '아차사고는 같은 조건에서 실제 재해가 날 수 있다는 신호다. 안전난간의 구성과 설치요건은 산업안전보건기준에 관한 규칙 제13조에 규정되어 있다.',
      refs: ['안전보건규칙 제13조', '산업안전보건법 제51조']
    }
  },

  {
    id: 'cq-serious-accident',
    isConsequence: true,
    category: 'safety',
    title: '추락 재해가 발생했다',
    description:
      '결국 사고가 났다. 단부에서 작업자가 추락해 병원으로 이송됐다. 현장은 즉시 중지됐고 관계 기관 조사가 시작됐다.',
    actors: ['safety', 'hq', 'owner', 'supervisor'],
    severity: 'critical',
    forcesEnding: 'ending-accident',
    investigations: [],
    actions: [
      {
        id: 'act-face-it',
        label: '작업을 전면 중지하고 조사에 협조한다',
        effects: {
          metrics: { safety: -40, schedule: -20, cost: -20, trust: -15, stamina: -20 },
          trust: { safety: -10, hq: -20, owner: -20, supervisor: -15 },
          stats: { incidents: 1, seriousIncidents: 1 }
        },
        result: '현장이 멈췄다. 이 결과는 되돌릴 수 없다.'
      }
    ],
    knowledge: {
      title: '',
      body:
        '이 사건은 게임 내 결과다. 실제 산업재해 발생 시의 신고·보고·조사 절차는 산업안전보건법과 관련 규정을 따라야 한다.',
      refs: ['산업안전보건법 제51조']
    }
  },

  {
    id: 'cq-strength-fail',
    isConsequence: true,
    category: 'concrete',
    title: '압축강도 시험 결과가 부족하다',
    description:
      '공시체 압축강도 결과가 나왔다. 설계기준강도에 미달한다. 감리가 대책을 요구한다.',
    actors: ['quality', 'supervisor', 'owner', 'hq'],
    severity: 'high',
    investigations: [
      {
        id: 'inv-check-test-record',
        label: '시험 기록과 배합·반입 기록을 대조한다',
        staminaCost: 4,
        reveal:
          '해당 타설일의 슬럼프 기록과 반입 송장을 보니 특정 차량 구간에 문제가 몰려 있다.',
        unlocks: ['act-core-test', 'act-negotiate-remedy'],
        refs: ['KS F 2405', 'KS F 4009']
      },
      {
        id: 'inv-ask-quality-remedy',
        label: '품질관리자에게 대응 절차를 묻는다',
        staminaCost: 3,
        reveal:
          '윤재민: "먼저 코어 채취로 구조체 실강도를 확인하고, 그 결과에 따라 구조 검토를 받는 게 순서입니다."',
        trust: { quality: 4 },
        unlocks: ['act-core-test']
      }
    ],
    actions: [
      {
        id: 'act-hide-result',
        label: '결과를 보류하고 다음 공정을 진행한다',
        effects: {
          metrics: { quality: -20, trust: -18, schedule: 3 },
          trust: { quality: -15, supervisor: -20, owner: -10 },
          flags: { 'risk.hiddenStrengthFail': true }
        },
        result: '위층 골조가 올라가기 시작했다. 아래가 무엇인지 아는 사람은 몇 명뿐이다.',
        delayed: [{ eventId: 'cq-billing-rejected', dayOffset: 8, probability: 0.7, reason: '강도 미달 은폐' }]
      },
      {
        id: 'act-core-test',
        label: '코어 채취로 구조체 실강도를 확인한다',
        requires: ['inv-check-test-record'],
        effects: {
          metrics: { cost: -10, schedule: -6, quality: 6, trust: 8, stamina: -5 },
          trust: { quality: 10, supervisor: 12, owner: -2, hq: -5 },
          docs: [{ id: 'doc-concrete-test', status: 'submitted' }],
          flags: { 'resolved.strengthFail': true }
        },
        result:
          '코어 결과는 공시체보다 나았지만 여전히 여유가 없다. 구조 검토를 거쳐 보강 범위를 정하기로 했다.'
      },
      {
        id: 'act-negotiate-remedy',
        label: '레미콘사와 책임 범위를 정리하고 대책을 협의한다',
        requires: ['inv-check-test-record'],
        effects: {
          metrics: { cost: 4, schedule: -4, quality: 4, trust: 5, stamina: -5 },
          trust: { concreteSupplier: -10, hqAdmin: 6, supervisor: 6 },
          flags: { 'resolved.strengthFail': true }
        },
        result: '시험 기록을 근거로 업체 부담 범위를 정리했다. 비용 손실은 줄였다.'
      }
    ],
    knowledge: {
      title: '강도 미달 대응',
      body:
        '압축강도 시험 결과가 설계기준강도에 미달하면 임의 판단으로 넘어가지 않고 구조체 실강도 확인(코어 등)과 구조 검토를 거쳐 대책을 정하는 것이 원칙이다. 반입 검사 기록(슬럼프·공기량·송장)은 원인 규명과 책임 정리의 근거가 된다.',
      refs: ['KS F 2405', 'KS F 4009', 'KCS 14 20 10']
    }
  },

  {
    id: 'cq-settlement-crack',
    isConsequence: true,
    category: 'earthwork',
    title: '기초에 균열이 나타났다',
    description:
      '되메우기 후 기초 상부에 선형 균열이 관찰된다. 연약했던 저면 구간과 위치가 일치한다.',
    actors: ['supervisor', 'designer', 'quality'],
    severity: 'high',
    investigations: [
      {
        id: 'inv-map-cracks',
        label: '균열 폭과 위치를 조사해 도면화한다',
        staminaCost: 5,
        reveal: '균열은 남측에 집중되어 있고 폭은 0.2~0.4mm 수준. 침하 양상과 일치한다.',
        unlocks: ['act-structural-review']
      }
    ],
    actions: [
      {
        id: 'act-fill-crack',
        label: '균열을 충전재로 메우고 넘어간다',
        effects: {
          metrics: { quality: -15, trust: -12, schedule: 2 },
          trust: { supervisor: -14, designer: -8 }
        },
        result: '메운 자리가 며칠 뒤 다시 벌어졌다.'
      },
      {
        id: 'act-structural-review',
        label: '조사 결과를 제출하고 구조 검토를 요청한다',
        requires: ['inv-map-cracks'],
        effects: {
          metrics: { schedule: -6, cost: -8, quality: 5, trust: 8, stamina: -5 },
          trust: { supervisor: 10, designer: 8, quality: 6, hq: -4 },
          docs: [{ id: 'doc-photo-log', status: 'submitted' }],
          flags: { 'resolved.settlement': true }
        },
        result: '균열도와 계측 계획을 제출했다. 설계자가 보강 방안을 회신했다.'
      }
    ],
    knowledge: {
      title: '부등침하 균열',
      body:
        '기초 저면 지지력이 불균일하면 부등침하로 인한 균열이 나타난다. 표면 충전만으로는 원인이 해소되지 않으므로 균열 조사·계측과 구조 검토가 우선이다.',
      refs: ['설계도서 우선']
    }
  },

  {
    id: 'cq-pit-water',
    isConsequence: true,
    category: 'earthwork',
    title: '굴착면이 무너지고 저면이 잠겼다',
    description:
      '밤새 내린 비로 법면 일부가 흘러내렸고 저면은 물바다다. 무방비로 둔 대가다.',
    actors: ['safety', 'supervisor'],
    investigations: [
      {
        id: 'inv-assess-collapse',
        label: '붕괴 범위와 잔여 위험을 확인한다',
        staminaCost: 4,
        reveal: '붕괴는 북측 8m 구간. 인접 구조물 영향은 없다. 재굴착과 법면 정리가 필요하다.',
        unlocks: ['act-restore-properly']
      }
    ],
    actions: [
      {
        id: 'act-quick-scrape',
        label: '흘러내린 흙만 걷어내고 진행한다',
        effects: {
          metrics: { schedule: 2, safety: -12, quality: -10, trust: -6 },
          trust: { safety: -10, supervisor: -8 },
          flags: { 'risk.disturbedSubgrade': true }
        },
        result: '겉만 정리했다. 법면은 여전히 가파르다.',
        delayed: [{ eventId: 'cq-settlement-crack', dayOffset: 25, probability: 0.5, reason: '저면 교란 방치' }]
      },
      {
        id: 'act-restore-properly',
        label: '배수·법면 정리·저면 치환까지 복구한다',
        requires: ['inv-assess-collapse'],
        effects: {
          metrics: { schedule: -6, cost: -7, safety: 10, quality: 8, trust: 5, stamina: -6 },
          trust: { safety: 9, supervisor: 7, quality: 5 },
          flags: { 'resolved.pitWater': true, 'resolved.subgrade': true }
        },
        result: '나흘을 썼다. 법면 기울기를 완화하고 배수를 갖췄다. 다시는 같은 일이 없었다.'
      }
    ],
    knowledge: {
      title: '굴착면 붕괴',
      body:
        '강우 후 굴착 법면 붕괴는 매몰 재해로 직결된다. 복구는 배수 → 법면 정리 → 교란 저면 치환 순으로 하고, 재발 방지를 위해 법면 기울기와 배수 계획을 함께 손봐야 한다.',
      refs: ['토공사 표준시방서', '산업안전보건법 제51조']
    }
  },

  {
    id: 'cq-extra-cost-dispute',
    isConsequence: true,
    category: 'contract',
    title: '구두로 한 추가공사가 정산에서 막혔다',
    description:
      '기성 청구를 넣었는데 발주처가 추가 굴착분을 인정하지 않는다. "그런 지시를 한 기록이 없다"는 답이다.',
    actors: ['owner', 'hqAdmin', 'hq'],
    investigations: [
      {
        id: 'inv-gather-records',
        label: '작업일보·사진·계측 기록을 모은다',
        staminaCost: 5,
        reveal: '작업일보와 반출 전표에 물량 흔적은 있다. 다만 "누가 지시했는가"는 어디에도 없다.',
        unlocks: ['act-partial-claim']
      }
    ],
    actions: [
      {
        id: 'act-give-up',
        label: '포기하고 회사 부담으로 처리한다',
        effects: { metrics: { cost: -12, trust: -6, stamina: -5 }, trust: { hq: -10, hqAdmin: -8 } },
        result: '손실은 현장 실행에 그대로 반영됐다. 본사 평가가 나빠졌다.'
      },
      {
        id: 'act-partial-claim',
        label: '남아 있는 기록으로 부분 정산을 요구한다',
        requires: ['inv-gather-records'],
        effects: {
          metrics: { cost: -4, trust: 2, schedule: -2, stamina: -5 },
          trust: { hqAdmin: 5, owner: -3 },
          docs: [{ id: 'doc-progress-billing', status: 'submitted' }],
          flags: { 'resolved.extraDispute': true }
        },
        result: '실적 기록으로 일부를 인정받았다. 전부는 아니었다.'
      }
    ],
    knowledge: {
      title: '지시 근거의 부재',
      body:
        '추가공사는 물량 증거보다 "지시 근거"가 핵심이다. 지시서·회의록·공문 중 하나라도 있으면 정산이 되고, 없으면 물량이 남아 있어도 다투게 된다.',
      refs: []
    }
  },

  {
    id: 'cq-scope-dispute',
    isConsequence: true,
    category: 'contract',
    title: '공사 범위 분쟁이 표면화됐다',
    description:
      '착공 초기에 넘긴 범위 불일치가 이제 돌아왔다. 발주처와 본사가 서로 다른 해석을 내놓는다.',
    actors: ['owner', 'hqAdmin', 'designer'],
    investigations: [
      {
        id: 'inv-late-comparison',
        label: '지금이라도 도면·내역 대조표를 만든다',
        staminaCost: 6,
        reveal: '7건의 불일치가 그대로 남아 있다. 이미 시공된 항목도 있어 정리가 복잡하다.',
        unlocks: ['act-late-settle']
      }
    ],
    actions: [
      {
        id: 'act-escalate',
        label: '본사에 넘기고 현장은 손 뗀다',
        effects: { metrics: { trust: -8, cost: -6, stamina: 2 }, trust: { hqAdmin: -8, owner: -6 } },
        result: '분쟁은 길어졌고 현장은 그 사이에서 계속 눌렸다.'
      },
      {
        id: 'act-late-settle',
        label: '대조표를 만들어 3자 협의를 주선한다',
        requires: ['inv-late-comparison'],
        effects: {
          metrics: { cost: 2, trust: 6, schedule: -3, stamina: -6 },
          trust: { owner: 5, hqAdmin: 7, designer: 4 },
          docs: [{ id: 'doc-minutes', status: 'submitted' }],
          flags: { 'resolved.scope': true }
        },
        result: '늦었지만 표가 생기자 협의가 됐다. 처음에 했으면 훨씬 쉬웠을 일이다.'
      }
    ],
    knowledge: { title: '', body: '계약 범위 정리는 미룰수록 비용이 커진다.', refs: [] }
  },

  {
    id: 'cq-admin-warning',
    isConsequence: true,
    category: 'contract',
    title: '인허가기관에서 확인 요청이 왔다',
    description:
      '착공신고가 정리되지 않은 상태에서 장비가 들어간 것이 확인됐다. 담당 공무원이 현장 확인을 나오겠다고 한다.',
    actors: ['owner', 'supervisor', 'hq'],
    investigations: [
      {
        id: 'inv-check-status',
        label: '현재 신고 진행 상태를 확인한다',
        staminaCost: 3,
        reveal: '보완서류만 넣으면 처리 가능한 단계다. 지금 바로 하면 하루면 된다.',
        unlocks: ['act-fix-immediately'],
        refs: ['건축법 제21조']
      }
    ],
    actions: [
      {
        id: 'act-delay-response',
        label: '적당히 설명하고 시간을 끈다',
        effects: { metrics: { trust: -10, schedule: -3 }, trust: { owner: -10, supervisor: -8, hq: -6 } },
        result: '현장 확인에서 지적을 받았다. 발주처가 크게 불편해했다.'
      },
      {
        id: 'act-fix-immediately',
        label: '즉시 보완 접수하고 작업을 잠시 조정한다',
        requires: ['inv-check-status'],
        effects: {
          metrics: { schedule: -3, trust: 5, stamina: -4 },
          trust: { owner: 4, supervisor: 6, hq: -2 },
          docs: [{ id: 'doc-start-notice', status: 'approved' }],
          flags: { 'resolved.startNotice': true }
        },
        result: '보완 접수를 마치고 정상화했다. 확인 방문은 무사히 끝났다.'
      }
    ],
    knowledge: {
      title: '착공신고와 현장 착수',
      body:
        '건축법 제21조에 따른 착공신고는 공사 착수의 행정적 전제다. 서류 정리 없이 착수하면 행정 지적과 발주처 신뢰 손상으로 이어진다.',
      refs: ['건축법 제21조']
    }
  },

  {
    id: 'cq-complaint-escalation',
    isConsequence: true,
    category: 'management',
    title: '민원이 구청 단위로 커졌다',
    description:
      '주민 여러 명이 연명으로 구청에 민원을 넣었다. 담당 부서에서 현장 점검을 나온다고 통보했다.',
    actors: ['neighbor', 'owner', 'hq'],
    investigations: [
      {
        id: 'inv-list-issues',
        label: '민원 항목을 정리한다',
        staminaCost: 4,
        reveal: '소음, 분진, 통행 불편 세 가지. 모두 조치 가능한 범위다.',
        unlocks: ['act-comprehensive-response']
      }
    ],
    actions: [
      {
        id: 'act-legal-defense',
        label: '적법 시공이라고만 답한다',
        effects: {
          metrics: { trust: -10, schedule: -4, cost: -3 },
          trust: { neighbor: -15, owner: -8, hq: -5 }
        },
        result: '민원은 더 커졌고 점검이 정기화됐다.'
      },
      {
        id: 'act-comprehensive-response',
        label: '항목별 대책과 일정을 제시한다',
        requires: ['inv-list-issues'],
        effects: {
          metrics: { trust: 7, cost: -5, schedule: -2, stamina: -5 },
          trust: { neighbor: 12, owner: 6, hq: 2 },
          docs: [{ id: 'doc-minutes', status: 'submitted' }],
          flags: { 'resolved.complaint': true }
        },
        result: '세척 살수, 작업시간 조정, 가설통로 확보를 약속하고 이행했다. 민원이 잦아들었다.'
      }
    ],
    knowledge: { title: '', body: '민원은 방치하면 행정 절차가 되고, 행정 절차가 되면 공정이 된다.', refs: [] }
  },

  {
    id: 'cq-rush-incident',
    isConsequence: true,
    category: 'safety',
    title: '무리한 동시작업에서 문제가 터졌다',
    description:
      '줄어든 인원으로 공정을 맞추려다 상·하부 동시작업이 겹쳤다. 위에서 떨어진 자재가 아래 통로를 때렸다.',
    actors: ['safety', 'hq', 'formForeman'],
    severity: 'high',
    investigations: [
      {
        id: 'inv-review-plan',
        label: '작업 배치 계획을 다시 본다',
        staminaCost: 4,
        reveal: '동시작업 구간이 3곳이나 겹쳐 있었다. 통제 계획 자체가 없었다.',
        unlocks: ['act-separate-works']
      }
    ],
    actions: [
      {
        id: 'act-continue-rush',
        label: '일정이 급하니 그대로 간다',
        effects: {
          metrics: { safety: -18, quality: -8, trust: -8 },
          trust: { safety: -15, hq: 2 },
          stats: { incidents: 1 }
        },
        result: '아무도 다치지 않은 것은 운이었다.',
        delayed: [{ eventId: 'cq-serious-accident', dayOffset: 5, probability: 0.3, reason: '동시작업 통제 없음' }]
      },
      {
        id: 'act-separate-works',
        label: '동시작업을 분리하고 통제 계획을 세운다',
        requires: ['inv-review-plan'],
        effects: {
          metrics: { safety: 12, schedule: -4, quality: 4, trust: 5, stamina: -5 },
          trust: { safety: 12, supervisor: 5, hq: -4 },
          flags: { 'resolved.rush': true },
          stats: { incidents: 1 }
        },
        result: '상·하부 작업을 시간대로 분리하고 통제구역을 지정했다.'
      }
    ],
    knowledge: {
      title: '동시작업 통제',
      body: '상·하부 동시작업은 낙하물 재해의 대표 조건이다. 공기 단축은 동시작업 통제 계획과 함께 검토해야 한다.',
      refs: ['산업안전보건법 제51조']
    }
  },

  {
    id: 'cq-crew-quality-drop',
    isConsequence: true,
    category: 'management',
    title: '협력업체 작업 품질이 눈에 띄게 떨어졌다',
    description:
      '철근반 배근이 거칠어지고 정리 상태가 나빠졌다. 반장은 인사도 하지 않는다.',
    actors: ['rebarForeman', 'supervisor'],
    investigations: [
      {
        id: 'inv-talk-directly',
        label: '반장과 따로 이야기한다',
        staminaCost: 4,
        reveal: '"소장님이 저를 사람 취급 안 하시잖습니까." 문제는 물량이 아니라 방식이었다.',
        unlocks: ['act-rebuild-relation']
      }
    ],
    actions: [
      {
        id: 'act-pressure',
        label: '계약 위반을 언급하며 압박한다',
        effects: {
          metrics: { quality: -10, schedule: -5, trust: -6 },
          trust: { rebarForeman: -12, formForeman: -5 }
        },
        result: '반이 절반으로 줄었다. 인력 수급이 어려워졌다.'
      },
      {
        id: 'act-rebuild-relation',
        label: '정산 절차를 정리하고 관계를 복구한다',
        requires: ['inv-talk-directly'],
        effects: {
          metrics: { quality: 8, cost: -4, trust: 5, stamina: -4 },
          trust: { rebarForeman: 12, formForeman: 4 },
          flags: { 'resolved.crewRelation': true }
        },
        result: '실측 정산을 약속하고 작업 조건을 조정했다. 다음 날 배근이 달라졌다.'
      }
    ],
    knowledge: { title: '', body: '협력업체 관계는 품질 관리의 일부다.', refs: [] }
  },

  {
    id: 'cq-equipment-incident',
    isConsequence: true,
    category: 'safety',
    title: '펌프카 붐이 흔들려 타설이 중단됐다',
    description:
      '강풍 속에서 무리하게 붐을 펼친 결과, 붐이 크게 흔들리며 인접 가설재를 쳤다. 즉시 작업이 중단됐다.',
    actors: ['safety', 'concreteSupplier', 'hq'],
    severity: 'high',
    investigations: [],
    actions: [
      {
        id: 'act-handle',
        label: '장비를 접고 피해를 수습한다',
        effects: {
          metrics: { safety: -14, schedule: -6, cost: -8, quality: -5, trust: -6 },
          trust: { safety: -8, concreteSupplier: -6, hq: -6 },
          stats: { incidents: 1 }
        },
        result: '다친 사람은 없었지만 가설재가 파손됐고 타설 계획이 무너졌다.'
      }
    ],
    knowledge: {
      title: '강풍과 장비 작업',
      body: '고소 장비는 제작사가 정한 작업 한계 풍속이 있다. 이를 넘겨 운용하면 전도·충돌 위험이 급격히 커진다.',
      refs: ['산업안전보건법 제51조']
    }
  },

  {
    id: 'cq-core-drilling-damage',
    isConsequence: true,
    category: 'concrete',
    title: '사후 천공 중 철근을 잘랐다',
    description:
      '누락된 슬리브 자리를 코어 드릴로 뚫다가 슬래브 주근을 절단했다. 감리가 즉시 중지시켰다.',
    actors: ['mep', 'supervisor', 'designer'],
    severity: 'high',
    investigations: [
      {
        id: 'inv-check-cut-bars',
        label: '절단된 철근의 위치와 개수를 확인한다',
        staminaCost: 4,
        reveal: '주근 2본이 절단됐다. 구조 검토와 보강이 필요하다.',
        unlocks: ['act-structural-repair']
      }
    ],
    actions: [
      {
        id: 'act-patch-quietly',
        label: '구멍만 메우고 넘어간다',
        effects: {
          metrics: { quality: -20, trust: -16, safety: -6 },
          trust: { supervisor: -18, designer: -10, mep: -5 },
          flags: { 'risk.cutRebar': true }
        },
        result: '아무도 모르게 덮었다. 구조체에는 남았다.'
      },
      {
        id: 'act-structural-repair',
        label: '구조 검토를 받아 보강한다',
        requires: ['inv-check-cut-bars'],
        effects: {
          metrics: { cost: -12, schedule: -6, quality: 5, trust: 6, stamina: -5 },
          trust: { supervisor: 8, designer: 7, mep: 3, hq: -5 },
          flags: { 'resolved.cutRebar': true }
        },
        result: '설계자 검토를 받아 보강 상세대로 시공했다. 비용은 컸지만 구조는 지켰다.'
      }
    ],
    knowledge: {
      title: '사후 천공과 철근 손상',
      body:
        '슬래브·보의 사후 코어 천공은 철근 위치 탐사 후 시행해야 하며, 주근 절단이 발생하면 구조 검토와 보강이 필요하다.',
      refs: ['설계도서 우선']
    }
  },

  {
    id: 'cq-billing-rejected',
    isConsequence: true,
    category: 'management',
    title: '기성이 인정되지 않았다',
    description:
      '이번 회차 기성 청구에서 상당 부분이 삭감됐다. 검측 기록과 품질시험 자료가 부족하다는 이유다.',
    actors: ['supervisor', 'hqAdmin', 'hq', 'owner'],
    investigations: [
      {
        id: 'inv-check-missing-docs',
        label: '어떤 자료가 빠졌는지 확인한다',
        staminaCost: 4,
        reveal: '검측 승인 기록과 사진대장, 시험성적서가 비어 있는 구간이 그대로 삭감 대상이다.',
        unlocks: ['act-rebuild-records']
      }
    ],
    actions: [
      {
        id: 'act-accept-cut',
        label: '삭감을 받아들인다',
        effects: { metrics: { cost: -14, trust: -6, stamina: -4 }, trust: { hq: -10, hqAdmin: -8 } },
        result: '현장 실행률이 크게 나빠졌다.'
      },
      {
        id: 'act-rebuild-records',
        label: '가능한 기록을 재정리해 재청구한다',
        requires: ['inv-check-missing-docs'],
        effects: {
          metrics: { cost: -5, trust: 3, stamina: -6, schedule: -2 },
          trust: { hqAdmin: 6, supervisor: 3 },
          docs: [{ id: 'doc-progress-billing', status: 'submitted' }],
          flags: { 'resolved.billing': true }
        },
        result: '작업일보와 사진을 다시 엮어 일부를 회복했다.'
      }
    ],
    knowledge: {
      title: '기성과 기록',
      body:
        '기성은 시공 실적이 아니라 "입증된 실적"에 지급된다. 검측 기록·사진대장·시험성적서가 곧 돈이다.',
      refs: []
    }
  }
];
