// The reader supplies sanitized Markdown fragments and resolved links for each station.
window.CodeTreeCanvas = function CodeTreeCanvas(container, graph) {
  const { nodes, edges = [] } = graph;
  const palette = ['#416b58', '#b74738', '#c46927', '#b8871d', '#258058', '#236f82', '#7b6093'];
  const color = value => /^#[a-f\d]{6}$/i.test(value) ? value : palette[value] || palette[0];
  const element = (parent, tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = 'cr-map-' + cls;
    if (text !== undefined) el.textContent = text;
    parent.append(el);
    return el;
  };
  const svg = (parent, tag, attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    parent.append(el);
    return el;
  };
  const button = (parent, label, text, action) => {
    const btn = element(parent, 'button', 'button', text);
    btn.type = 'button';
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.addEventListener('click', action);
    return btn;
  };
  container.replaceChildren();
  if (!nodes.length) {
    container.textContent = '這張地圖目前沒有站點。';
    return;
  }
  const root = element(container, 'div', 'root');
  const bar = element(root, 'div', 'toolbar');
  const modes = element(bar, 'div', 'modes');
  const map = button(modes, '地圖', '地圖', () => switchView(false));
  const list = button(modes, '清單', '清單', () => switchView(true));
  const jump = element(bar, 'select', 'jump');
  jump.setAttribute('aria-label', '定位到站點');
  const controls = element(bar, 'div', 'zoom');
  const minus = button(controls, '縮小地圖', '−', () => resize(zoom / 1.35));
  const percent = button(controls, '回到原始大小', '100%', () => resize(1));
  const plus = button(controls, '放大地圖', '＋', () => resize(zoom * 1.35));
  const fit = button(controls, '顯示全圖', '全圖', () => resize(minZoom(), true));

  const viewport = element(root, 'div', 'viewport');
  viewport.setAttribute('role', 'region');
  viewport.setAttribute('aria-label', '學習地圖');
  const bounds = element(viewport, 'div', 'bounds');
  const board = element(bounds, 'div', 'board');
  const foot = element(root, 'div', 'footer');
  const hint = element(foot, 'span', 'hint');

  // Shift the original coordinate system once. Some maps start far above or left of zero.
  const pad = 32;
  const left = Math.min(...nodes.map(n => n.x)) - pad;
  const top = Math.min(...nodes.map(n => n.y)) - pad;
  const width = Math.max(...nodes.map(n => n.x + n.width)) + pad - left;
  const height = Math.max(...nodes.map(n => n.y + n.height)) + pad - top;
  board.style.setProperty('--cr-map-w', width + 'px');
  board.style.setProperty('--cr-map-h', height + 'px');
  const byId = new Map(nodes.map(n => [n.id, n]));
  const wires = svg(board, 'svg', {
    class: 'cr-map-wires', viewBox: `${left} ${top} ${width} ${height}`, 'aria-hidden': true
  });
  const direction = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] };
  function port(node, side) {
    const [dx, dy] = direction[side];
    return { x: node.x + (dx + 1) * node.width / 2, y: node.y + (dy + 1) * node.height / 2, dx, dy };
  }
  function arrow(p, fill) {
    const x = p.x + 19 * p.dx, y = p.y + 19 * p.dy;
    svg(wires, 'polygon', {
      fill, points: `${p.x},${p.y} ${x - 10*p.dy},${y + 10*p.dx} ${x + 10*p.dy},${y - 10*p.dx}`
    });
  }
  for (const e of edges) {
    const start = byId.get(e.fromNode), end = byId.get(e.toNode);
    if (!start || !end) continue;
    const a = port(start, e.fromSide || 'right'), b = port(end, e.toSide || 'left');
    const length = Math.max(20, Math.abs(a.dx ? b.x - a.x : b.y - a.y) * .55);
    const stroke = color(e.color);
    const path = `M${a.x} ${a.y} C${a.x + length*a.dx} ${a.y + length*a.dy} ${b.x + length*b.dx} ${b.y + length*b.dy} ${b.x} ${b.y}`;
    svg(wires, 'path', { d: path, stroke, fill: 'none', class: 'cr-map-wire' });
    if (e.fromEnd === 'arrow') arrow(a, stroke);
    if (e.toEnd !== 'none') arrow(b, stroke);
    if (e.label) {
      svg(wires, 'text', { x: (a.x+b.x)/2, y: (a.y+b.y)/2, 'text-anchor': 'middle' }).textContent = e.label;
    }
  }

  // Keep one set of links and controls for both the scrollable board and the reading list.
  const stations = nodes.filter(n => n.type !== 'group');
  jump.add(new Option(`定位站點（${stations.length}）`, ''));
  const cards = new Map();
  for (const node of nodes) {
    const group = node.type === 'group';
    const card = element(board, 'div', group ? 'group' : 'card');
    card.dataset.node = node.id;
    for (const [k, v] of Object.entries({ x: node.x-left, y: node.y-top, w: node.width, h: node.height })) {
      card.style.setProperty('--cr-map-' + k, v + 'px');
    }
    card.style.setProperty('--cr-map-accent', color(node.color));
    if (group) {
      element(card, 'span', 'label', node.label);
      continue;
    }
    if (node.width <= 320) card.classList.add('cr-map-compact');
    if (node.height >= 360) card.classList.add('cr-map-course');
    const content = element(card, 'div', 'content');
    if (node.type === 'file' && node.href) {
      element(content, 'a', 'file', node.title || node.file).href = node.href;
    } else if (node.html) content.innerHTML = node.html;
    else content.textContent = node.text || node.title || node.file || node.url;
    const first = content.querySelector('h1,h2,h3,h4,h5,h6,strong') || content.firstElementChild || content;
    const title = first.textContent.trim().split('\n')[0];
    const primary = content.querySelector('a[href^="#read/"]');
    if (primary) primary.classList.add('cr-map-primary');
    const summary = button(card, '放大 ' + title, title, () => goTo(node));
    summary.classList.add('cr-map-summary');
    summary.dataset.short = title.match(/^[A-Z]{1,2}\d{2}/)?.[0] || title.slice(0, 3);
    summary.style.setProperty('--cr-map-short', Math.min(84, (node.width - 44)/3, (node.height - 42)/1.2) + 'px');
    const intro = content.querySelector('p');
    if (node.height >= 360 && intro) element(summary, 'span', 'intro', intro.textContent);
    jump.add(new Option(title, node.id));
    cards.set(node.id, card);
  }
  element(foot, 'span', 'total', `${stations.length} 站 · ${edges.length} 條連線`);
  const sizes = stations.map(n => n.width).sort((a,b) => a-b);
  const typical = sizes[Math.floor(sizes.length / 2)] || 400;
  const minZoom = () => Math.min(1, viewport.clientWidth/width, viewport.clientHeight/height);
  function readZoom() {
    const available = viewport.clientWidth;
    // On wide screens show the first two lesson cards together, including the connecting arrow.
    if (available >= 1.85 * typical && stations[0]?.height >= 360 && stations[1]?.x > stations[0].x) {
      return Math.min(1, available / (stations[1].x - stations[0].x + typical + 2 * pad));
    }
    return Math.max(.56, Math.min(1, (available - 28) / typical));
  }
  let zoom = 1, entire = false, listing = false, initialized = false;
  let center = null;
  function midpoint() {
    return [
      (viewport.scrollLeft + viewport.clientWidth / 2 - bounds.clientWidth / 2) / zoom,
      (viewport.scrollTop + viewport.clientHeight / 2 - bounds.clientHeight / 2) / zoom
    ];
  }
  function resize(next, showAll = false, point = midpoint()) {
    if (!viewport.clientWidth || listing) return;
    zoom = Math.min(2, Math.max(minZoom(), next));
    entire = showAll || zoom <= minZoom();
    bounds.style.width = Math.floor(width * zoom) + 'px';
    bounds.style.height = Math.floor(height * zoom) + 'px';
    board.style.setProperty('--cr-map-scale', zoom);
    board.style.setProperty('--cr-map-line', Math.min(17, Math.max(5, 1.8 / zoom)) + 'px');
    root.classList.toggle('cr-map-overview', zoom < .55);
    root.classList.toggle('cr-map-tiny', zoom < .18);
    percent.textContent = Math.round(zoom * 100) + '%';
    minus.disabled = entire;
    plus.disabled = zoom >= 2;
    fit.setAttribute('aria-pressed', String(entire));
    hint.textContent = zoom < .55 ? '點選站點放大閱讀' : '拖曳或捲動地圖，點選講義閱讀';
    viewport.scrollLeft = (bounds.clientWidth - viewport.clientWidth) / 2 + point[0] * zoom;
    viewport.scrollTop = (bounds.clientHeight - viewport.clientHeight) / 2 + point[1] * zoom;
  }
  function goTo(node, focus = true) {
    const scale = readZoom();
    const x = node.x - left + Math.min(node.width / 2, viewport.clientWidth / (2*scale) - 15);
    const y = node.y - top + node.height / 2;
    resize(scale, false, [x-width/2, y-height/2]);
    if (focus) (cards.get(node.id)?.querySelector('.cr-map-primary') || viewport).focus({ preventScroll: true });
  }
  function switchView(asList) {
    if (initialized && listing === asList) return;
    if (asList) center = midpoint();
    listing = asList;
    root.classList.toggle('cr-map-list', listing);
    map.setAttribute('aria-pressed', String(!listing));
    list.setAttribute('aria-pressed', String(listing));
    controls.hidden = foot.hidden = listing;
    viewport.tabIndex = listing ? -1 : 0;
    if (!listing && viewport.clientWidth) {
      if (!initialized) {
        initialized = true;
        goTo(stations[0] || nodes[0], false);
      } else resize(entire ? minZoom() : zoom, entire, center);
    }
  }
  jump.addEventListener('change', () => {
    const node = byId.get(jump.value);
    jump.value = '';
    if (!node) return;
    if (!listing) return goTo(node);
    const card = cards.get(node.id);
    card.scrollIntoView({ block: 'center' });
    card.querySelector('a')?.focus({ preventScroll: true });
  });

  // Touch and keyboard users retain native two-axis scrolling. Capture a mouse drag
  // only after it starts moving, so ordinary link clicks keep their browser behavior.
  let drag;
  viewport.addEventListener('pointerdown', e => {
    if (listing || e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
  });
  viewport.addEventListener('dragstart', e => { if (!listing) e.preventDefault(); });
  viewport.addEventListener('pointermove', e => {
    if (!drag || !(e.buttons & 1) || e.pointerType !== 'mouse') return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx,dy) < 5 && !viewport.hasPointerCapture(e.pointerId)) return;
    viewport.setPointerCapture(e.pointerId);
    viewport.classList.add('cr-map-dragging');
    viewport.scrollLeft = drag.left - dx;
    viewport.scrollTop = drag.top - dy;
  });
  function stop() {
    drag = null;
    viewport.classList.remove('cr-map-dragging');
  }
  viewport.addEventListener('pointerup', stop);
  viewport.addEventListener('pointercancel', stop);
  viewport.addEventListener('lostpointercapture', stop);
  switchView(false);
  new ResizeObserver(() => {
    if (listing || !viewport.clientWidth) return;
    if (!initialized) switchView(false);
    else if (entire) resize(minZoom(), true);
  }).observe(viewport);
};
