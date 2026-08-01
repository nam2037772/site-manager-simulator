/**
 * 계약 · 착공 준비 · 공무 · 원가 계열 사건.
 * 스키마 설명은 events/index.js 상단 주석 참조.
 */

export const CONTRACT_EVENTS = [
  {
    id: 'evt-contract-scope-mismatch',
    category: 'contract',
    title: '계약 내역과 설계도서의 범위가 다르다',
    description:
      '계약 내역서에는 옥상 방수와 파라펫 마감이 포함되어 있는데, 인수받은 설계도면에는 해당 부위 상세가 없다. 반대로 도면에는 1층 로비 석재 마감이 표기되어 있지만 내역서에는 없다.',
    actors: ['owner', 'designer', 'hqAdmin'],
    weight: 20,
    once: true,
    conditions: { minDay: 1, maxDay: 12, tasksActiveOrDone: ['contract-review'] },
    investigations: [
      {
        id: 'inv-read-contract',
        label: '계약서 특약사항을 읽는다',
        staminaCost: 4,
        reveal:
          '특약에 "설계도서와 내역서가 상이할 경우 설계도서를 우선한다"는 조항이 있다. 다만 물량 증감은 별도 정산 대상이라고만 적혀 있고 절차는 없다.',
        setFlags: { 'known.contractPriority': true },
        unlocks: ['act-formal-query'],
        refs: ['설계도서 우선']
      },
      {
        id: 'inv-compare-drawings',
        label: '도면과 내역서를 항목별로 대조한다',
        staminaCost: 6,
        reveal:
          '불일치 항목은 총 7건. 금액으로는 증가 4건, 감소 3건이며 순증 규모가 작지 않다. 목록을 표로 정리했다.',
        setFlags: { 'known.scopeList': true },
        unlocks: ['act-formal-query', 'act-negotiate-now']
      },
      {
        id: 'inv-ask-designer',
        label: '설계자에게 전화로 물어본다',
        staminaCost: 2,
        reveal:
          '설계자 한지우는 "도면이 맞다"고 답한다. 다만 공문 회신은 아니어서 나중에 근거로 쓰기 어렵다.',
        trust: { designer: 2 }
      }
    ],
    actions: [
      {
        id: 'act-ignore',
        label: '일단 착공을 서두른다',
        hint: '지금은 넘어가고 나중에 정리한다.',
        effects: { metrics: { schedule: 3, trust: -3, cost: -2 }, flags: { 'risk.scopeUnresolved': true } },
        result:
          '착공 준비는 하루 빨라졌다. 그러나 불일치 목록은 아무도 정리하지 않은 채로 남았다.',
        delayed: [{ eventId: 'cq-scope-dispute', dayOffset: 21, probability: 0.75, reason: '범위 불일치 미정리' }]
      },
      {
        id: 'act-formal-query',
        label: '설계 질의회신 공문을 발송한다',
        requires: ['inv-read-contract'],
        hint: '문서로 남긴다. 회신까지 시간이 걸린다.',
        effects: {
          metrics: { trust: 5, cost: 2, schedule: -3, stamina: -3 },
          trust: { supervisor: 4, designer: 3, hqAdmin: 5 },
          docs: [{ id: 'doc-minutes', status: 'submitted' }],
          flags: { 'resolved.scope': true }
        },
        result:
          '설계 질의회신으로 우선순위와 정산 대상이 문서에 남았다. 감리와 본사 공무팀이 근거를 확보했다고 반긴다.'
      },
      {
        id: 'act-negotiate-now',
        label: '불일치 목록을 들고 건축주와 즉시 협의한다',
        requires: ['inv-compare-drawings'],
        hint: '목록이 있어야 협상이 된다.',
        effects: {
          metrics: { cost: 6, trust: 4, stamina: -5, schedule: -2 },
          trust: { owner: 6, hqAdmin: 4 },
          flags: { 'resolved.scope': true, 'known.ownerStyle': true },
          docs: [{ id: 'doc-minutes', status: 'submitted' }]
        },
        result:
          '건축주는 목록을 보고 놀라면서도 "이렇게 정리해 오면 이야기가 된다"며 증감 정산에 합의했다. 회의록을 남겼다.'
      }
    ],
    knowledge: {
      title: '설계도서 간 우선순위',
      body:
        '설계도서·계약서류 간 불일치가 있을 때 무엇을 우선할지는 계약조건(특약)과 공사시방서에 따라 달라진다. 현장에서 임의로 판단하지 말고 계약문서의 우선순위 조항을 먼저 확인하고, 해석이 필요하면 질의회신으로 근거를 남기는 것이 원칙이다.',
      refs: ['설계도서 우선']
    }
  },

  {
    id: 'evt-owner-verbal-extra',
    category: 'contract',
    title: '건축주가 현장에서 추가공사를 지시한다',
    description:
      '건축주 김성호가 현장을 둘러보다 "1층 주차 부분 바닥을 조금만 더 낮춰달라, 어차피 터파기 하는 김에"라고 말한다. 공문도 도면 변경도 없다.',
    actors: ['owner', 'hqAdmin'],
    weight: 18,
    once: true,
    conditions: { minDay: 8, tasksActiveOrDone: ['excavation'] },
    investigations: [
      {
        id: 'inv-estimate-scope',
        label: '변경 규모를 개략 산출한다',
        staminaCost: 5,
        reveal:
          '레벨을 40cm 낮추면 터파기 물량과 잔토 반출이 늘고, 기초 상세와 지중보 레벨도 함께 바뀐다. 단순한 일이 아니다.',
        setFlags: { 'known.extraScale': true },
        unlocks: ['act-request-written-order', 'act-refuse-politely']
      },
      {
        id: 'inv-check-structure',
        label: '구조 도면에서 기초 레벨을 확인한다',
        staminaCost: 4,
        reveal: '독립기초 저면 레벨이 지정 두께와 함께 정해져 있다. 임의 변경은 구조 검토 대상이다.',
        unlocks: ['act-request-written-order'],
        refs: ['설계도서 우선']
      },
      {
        id: 'inv-call-hq-admin',
        label: '본사 공무팀에 절차를 확인한다',
        staminaCost: 2,
        reveal:
          '정미래 대리: "구두 지시로 시공하면 기성에서 못 받습니다. 최소한 지시서나 회의록은 받아 두세요."',
        trust: { hqAdmin: 3 },
        unlocks: ['act-request-written-order']
      }
    ],
    actions: [
      {
        id: 'act-just-do-it',
        label: '관계도 있으니 그냥 해준다',
        effects: {
          metrics: { trust: 3, cost: -8, schedule: -4 },
          trust: { owner: 6, hqAdmin: -6 },
          flags: { 'risk.verbalExtra': true }
        },
        result:
          '건축주는 만족했다. 하지만 변경 근거가 어디에도 없다. 본사 공무팀이 이 사실을 알면 좋아하지 않을 것이다.',
        delayed: [{ eventId: 'cq-extra-cost-dispute', dayOffset: 18, probability: 0.8, reason: '구두 추가공사' }]
      },
      {
        id: 'act-refuse-politely',
        label: '지금은 어렵다고 정중히 거절한다',
        requires: ['inv-estimate-scope'],
        effects: { metrics: { cost: 2, trust: -4 }, trust: { owner: -6, hqAdmin: 2 } },
        result: '건축주의 표정이 굳었다. 공사는 계획대로 간다.'
      },
      {
        id: 'act-request-written-order',
        label: '변경 지시서와 설계변경 절차를 요청한다',
        requires: ['inv-check-structure'],
        effects: {
          metrics: { cost: 4, trust: 4, stamina: -4, schedule: -2 },
          trust: { owner: 2, hqAdmin: 7, supervisor: 4, designer: 3 },
          docs: [{ id: 'doc-minutes', status: 'submitted' }],
          flags: { 'resolved.verbalExtra': true }
        },
        result:
          '"구조 검토와 설계변경이 필요합니다. 지시서를 주시면 바로 검토하겠습니다." 건축주는 잠시 불편해했지만 절차를 인정했다.'
      }
    ],
    knowledge: {
      title: '구두 지시와 기성 인정',
      body:
        '구두 지시로 시공한 물량은 나중에 근거가 없어 정산에서 다투게 되는 대표적인 사례다. 지시서·회의록·공문 중 무엇이든 문서를 남기는 것이 현장소장의 실무 방어선이다. 구조·기초 레벨 변경은 구조 검토와 설계변경 절차가 필요할 수 있다.',
      refs: ['설계도서 우선']
    }
  },

  {
    id: 'evt-start-notice-missing',
    category: 'contract',
    title: '착공계 서류가 하나 비어 있다',
    description:
      '착공신고 서류를 묶는데 현장대리인 선임계의 자격 증빙이 빠져 있다. 인허가 담당자는 "이 상태로는 접수가 안 된다"고 한다.',
    actors: ['hqAdmin', 'owner'],
    weight: 16,
    once: true,
    conditions: { minDay: 3, maxDay: 20, tasksActiveOrDone: ['start-notice'] },
    investigations: [
      {
        id: 'inv-check-checklist',
        label: '착공신고 제출서류 목록을 확인한다',
        staminaCost: 3,
        reveal:
          '착공신고는 건축주가 허가권자에게 하는 신고다. 필요한 첨부서류는 관련 규정과 해당 인허가기관의 안내에 따라 정해진다.',
        unlocks: ['act-complete-docs'],
        refs: ['건축법 제21조']
      },
      {
        id: 'inv-ask-hq',
        label: '본사에 증빙 서류를 요청한다',
        staminaCost: 2,
        reveal: '본사에서 경력증명서 발급에 2일 걸린다고 한다.',
        trust: { hqAdmin: 2 },
        unlocks: ['act-complete-docs']
      }
    ],
    actions: [
      {
        id: 'act-start-anyway',
        label: '서류는 나중에 보완하고 부지 정리부터 시작한다',
        effects: {
          metrics: { schedule: 4, trust: -6, safety: -2 },
          trust: { supervisor: -8, owner: -3 },
          flags: { 'risk.noStartNotice': true }
        },
        result:
          '장비가 부지에 들어갔다. 감리 박정담이 "착공신고는 됐습니까?"라고 묻는다. 대답이 궁하다.',
        delayed: [{ eventId: 'cq-admin-warning', dayOffset: 6, probability: 0.7, reason: '착공신고 미완료 상태 착수' }]
      },
      {
        id: 'act-complete-docs',
        label: '증빙을 보완해 정상 접수한다',
        requires: ['inv-check-checklist'],
        effects: {
          metrics: { schedule: -3, trust: 5, stamina: -3 },
          trust: { supervisor: 5, owner: 3, hqAdmin: 4 },
          docs: [
            { id: 'doc-manager-appointment', status: 'approved' },
            { id: 'doc-start-notice', status: 'submitted' }
          ]
        },
        result: '이틀을 썼지만 착공신고가 정상 접수됐다. 이후 모든 서류의 기준점이 생겼다.'
      }
    ],
    knowledge: {
      title: '착공신고',
      body:
        '건축법 제21조는 허가를 받거나 신고를 한 건축물의 공사를 착수하려는 건축주가 허가권자에게 공사계획을 신고하도록 하고 있다. 실무에서는 현장소장이 서류를 준비하고 건축주 명의로 신고하는 경우가 많다. 제출서류의 구체적 목록은 국토교통부령과 해당 인허가기관 안내를 확인해야 한다.',
      refs: ['건축법 제21조']
    }
  },

  {
    id: 'evt-hq-schedule-pressure',
    category: 'management',
    title: '본사가 공기 단축을 지시한다',
    description:
      '본사 이규환 상무가 전화했다. "다른 현장 준공이 밀려서 자네 현장 인력을 좀 빼야 해. 대신 공정은 예정대로 맞춰줘."',
    actors: ['hq', 'safety'],
    weight: 14,
    conditions: { minDay: 20, metricBelow: { schedule: 62 }, chance: 0.85 },
    investigations: [
      {
        id: 'inv-check-critical-path',
        label: '공정표에서 주공정선을 확인한다',
        staminaCost: 4,
        reveal:
          '지금 인력을 빼면 철근·거푸집 회전이 밀린다. 단축 여지가 있는 구간은 검측 대기시간과 자재 반입 대기뿐이다.',
        setFlags: { 'known.criticalPath': true },
        unlocks: ['act-counter-proposal']
      },
      {
        id: 'inv-ask-safety',
        label: '안전관리자와 무리한 단축의 위험을 검토한다',
        staminaCost: 3,
        reveal:
          '최수진: "인원을 줄이면서 공정을 맞추려면 결국 야간이나 동시작업입니다. 동바리·타설 겹치면 위험합니다."',
        trust: { safety: 4 },
        unlocks: ['act-counter-proposal', 'act-refuse']
      }
    ],
    actions: [
      {
        id: 'act-accept',
        label: '지시를 그대로 수용한다',
        effects: {
          metrics: { schedule: -2, safety: -10, quality: -6, stamina: -8, cost: 3 },
          trust: { hq: 6, safety: -8 },
          flags: { 'risk.rushed': true }
        },
        result:
          '인력이 빠졌고, 남은 인원이 두 배로 뛴다. 안전관리자가 말없이 순찰 기록을 두껍게 쓰기 시작했다.',
        delayed: [{ eventId: 'cq-rush-incident', dayOffset: 9, probability: 0.55, reason: '무리한 공기 단축' }]
      },
      {
        id: 'act-counter-proposal',
        label: '단축 가능 구간만 정리해 역제안한다',
        requires: ['inv-check-critical-path'],
        effects: {
          metrics: { schedule: 4, cost: 2, trust: 4, stamina: -5 },
          trust: { hq: 5, safety: 3, hqAdmin: 3 }
        },
        result:
          '검측 사전예약과 자재 선행 발주로 4일을 당길 수 있다고 보고했다. 상무는 "그거면 됐다"며 인력 차출을 줄였다.'
      },
      {
        id: 'act-refuse',
        label: '안전상 불가하다고 보고한다',
        requires: ['inv-ask-safety'],
        effects: { metrics: { safety: 6, schedule: -5, trust: -2 }, trust: { hq: -6, safety: 8 } },
        result: '상무는 불편해했지만 물러섰다. 현장의 안전 여유는 지켜졌다.'
      }
    ],
    knowledge: {
      title: '공기 단축과 안전',
      body:
        '공기 단축 요구가 동시작업·야간작업으로 이어지면 위험요인이 늘어난다. 산업안전보건법은 산업재해 발생의 급박한 위험이 있을 때 사업주가 즉시 작업을 중지시키도록 하고 있고(제51조), 근로자도 스스로 작업을 중지하고 대피할 수 있도록 하고 있다(제52조). 단축은 위험을 늘리지 않는 구간(대기시간·선행 발주 등)에서 찾는 것이 원칙이다.',
      refs: ['산업안전보건법 제51조', '산업안전보건법 제52조']
    }
  },

  {
    id: 'evt-subcontractor-extra-cost',
    category: 'management',
    title: '철근반장이 추가비용을 요구한다',
    description:
      '철근반장 장태호가 사무실에 왔다. "도면대로 하면 이음이 너무 많아요. 계약 물량보다 손이 더 갑니다. 추가 인건비 주셔야 합니다."',
    actors: ['rebarForeman', 'hqAdmin'],
    weight: 14,
    conditions: { minDay: 25, tasksActiveOrDone: ['foundation-rebar'] },
    investigations: [
      {
        id: 'inv-check-bbs',
        label: '철근 배근도와 물량표를 대조한다',
        staminaCost: 5,
        reveal:
          '실제 정착·이음 상세가 계약 시 산출한 표준 물량보다 많다. 반장의 주장에 근거가 있다.',
        setFlags: { 'known.rebarQty': true },
        unlocks: ['act-partial-accept', 'act-formal-claim'],
        refs: ['KCS 14 20 11']
      },
      {
        id: 'inv-ask-foreman-detail',
        label: '반장에게 구체적인 산출 근거를 요구한다',
        staminaCost: 3,
        reveal: '반장이 손으로 적은 산출서를 내민다. 숫자는 대충이지만 방향은 맞다.',
        trust: { rebarForeman: 3 },
        unlocks: ['act-partial-accept']
      }
    ],
    actions: [
      {
        id: 'act-reject',
        label: '계약대로 하라고 잘라 말한다',
        effects: { metrics: { cost: 4, quality: -5, trust: -3 }, trust: { rebarForeman: -10 } },
        result:
          '반장은 말없이 나갔다. 다음 날부터 배근 속도가 눈에 띄게 느려졌고 마무리가 거칠어졌다.',
        delayed: [{ eventId: 'cq-crew-quality-drop', dayOffset: 5, probability: 0.6, reason: '협력업체 관계 악화' }]
      },
      {
        id: 'act-partial-accept',
        label: '검증된 물량만 인정하고 정산 절차를 밟는다',
        requires: ['inv-check-bbs'],
        effects: {
          metrics: { cost: -4, quality: 3, trust: 4, stamina: -4 },
          trust: { rebarForeman: 8, hqAdmin: 4 },
          docs: [{ id: 'doc-progress-billing', status: 'draft' }]
        },
        result: '실측 물량 기준으로 정산하기로 했다. 반장의 태도가 달라졌다.'
      },
      {
        id: 'act-formal-claim',
        label: '본사에 설계변경·물량정산으로 올린다',
        requires: ['inv-check-bbs'],
        effects: {
          metrics: { cost: 2, trust: 3, schedule: -2, stamina: -5 },
          trust: { hqAdmin: 6, rebarForeman: 4, owner: -2 }
        },
        result: '공무팀이 근거자료를 받아 정식 검토에 들어갔다. 시간은 걸리지만 뒤탈이 없다.'
      }
    ],
    knowledge: {
      title: '철근 물량과 정산',
      body:
        '철근공사(KCS 14 20 11)의 이음·정착 상세는 설계기준을 따르며, 실제 시공 물량은 표준 산출과 차이가 날 수 있다. 실측·산출 근거 없이 구두로 정산하면 나중에 기성에서 문제가 된다.',
      refs: ['KCS 14 20 11']
    }
  }
];
