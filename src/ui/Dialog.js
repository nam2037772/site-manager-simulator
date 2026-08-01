/** 오버레이 모달과 토스트. */

import { el, mount } from './dom.js';

let overlayNode = null;
let toastNode = null;
let toastTimer = null;

function overlay() {
  if (!overlayNode) overlayNode = document.getElementById('overlay');
  return overlayNode;
}

/**
 * 모달을 띄운다.
 * @param {{title?:string, className?:string, body:Node|Node[], actions?:Node[], dismissible?:boolean}} opts
 */
export function openModal(opts) {
  const node = overlay();
  const modal = el('div', { class: `modal ${opts.className || ''}`, role: 'dialog', 'aria-modal': 'true' }, [
    opts.title
      ? el('div', { class: 'modal-head' }, [
          el('h2', { text: opts.title }),
          opts.dismissible !== false
            ? el('button', { class: 'btn-ghost', text: '닫기', onClick: closeModal, 'data-action': 'close-modal' })
            : null
        ])
      : null,
    ...[].concat(opts.body || []),
    opts.actions && opts.actions.length ? el('div', { class: 'row end', style: { marginTop: '1rem' } }, opts.actions) : null
  ]);

  mount(node, modal);
  node.hidden = false;
  node.onclick = (e) => {
    if (e.target === node && opts.dismissible !== false) closeModal();
  };
  return modal;
}

export function closeModal() {
  const node = overlay();
  node.hidden = true;
  node.onclick = null;
  mount(node);
}

export function isModalOpen() {
  return !overlay().hidden;
}

export function toast(message, ms = 2200) {
  if (!toastNode) toastNode = document.getElementById('toast');
  toastNode.textContent = message;
  toastNode.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastNode.hidden = true;
  }, ms);
}
