/** 아주 얇은 DOM 헬퍼. 프레임워크를 쓰지 않기 위한 최소 도구. */

export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'html') node.innerHTML = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'style' && typeof value === 'object') Object.assign(node.style, value);
    else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === 'dataset') Object.assign(node.dataset, value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of [].concat(children)) {
    if (child === null || child === undefined || child === false) continue;
    node.appendChild(typeof child === 'string' || typeof child === 'number' ? document.createTextNode(String(child)) : child);
  }
  return node;
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
  return node;
}

export function mount(node, ...children) {
  clear(node);
  for (const child of children.flat()) if (child) node.appendChild(child);
  return node;
}

export function $(selector, root = document) {
  return root.querySelector(selector);
}

/** 지표 증감 표시 요소 */
export function metricDeltaEl(deltas, labels) {
  const items = Object.entries(deltas || {}).filter(([, v]) => v !== 0);
  if (items.length === 0) return null;
  return el(
    'div',
    { class: 'metric-delta' },
    items.map(([key, value]) =>
      el('span', {
        class: value > 0 ? 'up' : 'down',
        text: `${labels[key] || key} ${value > 0 ? '+' : ''}${Math.round(value)}`
      })
    )
  );
}
