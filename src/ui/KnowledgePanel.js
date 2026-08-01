/**
 * 관련 기준·법령 표시 패널.
 * verified:false 항목은 "확인 필요"로 명시하고 법적 정답처럼 단정하지 않는다.
 */

import { el } from './dom.js';
import { describeStandard, PROJECT_DEPENDENT_NOTE } from '../data/standards.js';

export function standardEl(code) {
  const std = describeStandard(code);
  if (!std) return el('div', { class: 'std', text: `(알 수 없는 기준: ${code})` });

  return el('div', { class: 'std' }, [
    el('div', {}, [
      el('span', { class: 'code', text: std.code }),
      ' ',
      el('span', { text: std.title }),
      ' ',
      std.verified
        ? el('span', { class: 'badge ok', text: '확인' })
        : el('span', { class: 'badge warn unverified', text: '확인 필요' })
    ]),
    el('div', { class: 'muted', style: { fontSize: '0.84rem', marginTop: '0.2rem' }, text: std.summary }),
    el('div', { class: 'org', style: { marginTop: '0.2rem' } }, [
      `${std.sourceOrganization}`,
      std.sourceUrl ? ' · ' : null,
      std.sourceUrl
        ? el('a', { href: std.sourceUrl, target: '_blank', rel: 'noopener noreferrer', text: '출처' })
        : null,
      ` · 확인일 ${std.checkedDate}`
    ]),
    !std.verified && std.reviewNote
      ? el('div', { class: 'faint', style: { marginTop: '0.2rem' }, text: `검토 메모: ${std.reviewNote}` })
      : null
  ]);
}

export function knowledgeEl(knowledge) {
  if (!knowledge || (!knowledge.body && (!knowledge.refs || knowledge.refs.length === 0))) return null;
  const refs = knowledge.refs || [];
  const anyUnverified = refs.some((code) => {
    const std = describeStandard(code);
    return std && !std.verified;
  });

  return el('div', { class: 'knowledge' }, [
    knowledge.title ? el('h3', { text: `📘 ${knowledge.title}` }) : null,
    knowledge.body ? el('div', { class: 'body', text: knowledge.body }) : null,
    ...refs.map((code) => standardEl(code)),
    el('div', {
      class: 'faint',
      style: { marginTop: '0.55rem' },
      text: PROJECT_DEPENDENT_NOTE
    }),
    anyUnverified
      ? el('div', {
          class: 'faint',
          style: { marginTop: '0.2rem', color: '#ffb84d' },
          text: '※ "확인 필요" 표시 항목은 원문 대조가 끝나지 않았습니다. 법적 정답으로 사용하지 마십시오.'
        })
      : null
  ]);
}
