const canvas     = document.getElementById('canvas');
const selectRect = document.getElementById('select-rect');

let chars      = [];
let drag       = null;
let rectSelect = null;

document.getElementById('apply-btn').addEventListener('click', showText);
document.getElementById('text-input').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') showText();
});

function showText() {
  const text = document.getElementById('text-input').value;
  if (!text.trim()) return;

  for (const c of chars) c.el.remove();
  chars = [];

  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font-size:28px;font-family:Courier New,Courier,monospace;line-height:1';
  document.body.appendChild(probe);

  let x = 20;

  for (const ch of text) {
    probe.textContent = ch;

    const el = document.createElement('span');
    el.className   = 'letter';
    el.textContent = ch;
    el.style.left  = x + 'px';
    el.style.top   = '24px';
    canvas.appendChild(el);

    const char = { x, y: 24, el, selected: false };
    el._char = char;
    chars.push(char);

    x += probe.offsetWidth;
  }

  probe.remove();
}

canvas.addEventListener('mousedown', function(e) {
  if (e.button !== 0) return;

  const letterEl = e.target.closest('.letter');

  if (letterEl) {
    e.preventDefault();
    const char = letterEl._char;

    if (e.ctrlKey || e.metaKey) {
      char.selected = !char.selected;
      letterEl.classList.toggle('selected', char.selected);
      return;
    }

    startDrag(e, char);

  } else {
    e.preventDefault();
    deselectAll();
    startRectSelect(e);
  }
});

document.addEventListener('mousemove', function(e) {
  if (drag)       moveDrag(e);
  if (rectSelect) updateRect(e);
});

document.addEventListener('mouseup', function(e) {
  if (e.button !== 0) return;
  if (drag)       endDrag(e);
  if (rectSelect) endRectSelect(e);
});

function startDrag(e, char) {
  const mouse = getMousePos(e);

  let dragged;
  if (char.selected) {
    dragged = chars.filter(c => c.selected);
  } else {
    deselectAll();
    dragged = [char];
  }

  const items = [];
  for (const c of dragged) {
    items.push({
      char:    c,
      startX:  c.x,
      startY:  c.y,
      offsetX: c.x - mouse.x,
      offsetY: c.y - mouse.y,
    });
    c.el.classList.add('dragging');
  }

  drag = { primary: char, items, moved: false };
}

function moveDrag(e) {
  const mouse = getMousePos(e);
  drag.moved = true;

  for (const item of drag.items) {
    item.char.x = mouse.x + item.offsetX;
    item.char.y = mouse.y + item.offsetY;
    item.char.el.style.left = item.char.x + 'px';
    item.char.el.style.top  = item.char.y + 'px';
  }

  for (const c of chars) c.el.classList.remove('swap-hint');
  if (drag.items.length === 1) {
    const target = letterAtPoint(mouse.x, mouse.y, drag.primary);
    if (target) target.el.classList.add('swap-hint');
  }
}

function endDrag(e) {
  const mouse = getMousePos(e);

  for (const c of chars) c.el.classList.remove('swap-hint');

  if (drag.moved && drag.items.length === 1) {
    const target = letterAtPoint(mouse.x, mouse.y, drag.primary);
    if (target) {
      target.x = drag.items[0].startX;
      target.y = drag.items[0].startY;
      target.el.style.left = target.x + 'px';
      target.el.style.top  = target.y + 'px';
    }
  }

  for (const item of drag.items) item.char.el.classList.remove('dragging');
  drag = null;
}


function startRectSelect(e) {
  const mouse = getMousePos(e);
  rectSelect  = { x0: mouse.x, y0: mouse.y };
  selectRect.style.cssText = `display:block;left:${mouse.x}px;top:${mouse.y}px;width:0;height:0`;
}

function updateRect(e) {
  const [x1, y1, x2, y2] = getRectBounds(getMousePos(e));
  selectRect.style.left   = x1 + 'px';
  selectRect.style.top    = y1 + 'px';
  selectRect.style.width  = (x2 - x1) + 'px';
  selectRect.style.height = (y2 - y1) + 'px';
}

function endRectSelect(e) {
  const [x1, y1, x2, y2] = getRectBounds(getMousePos(e));

  if (x2 - x1 > 4 || y2 - y1 > 4) {
    const canvasRect = canvas.getBoundingClientRect();
    for (const c of chars) {
      const r  = c.el.getBoundingClientRect();
      const cx = r.left - canvasRect.left + r.width  / 2;
      const cy = r.top  - canvasRect.top  + r.height / 2;
      if (cx >= x1 && cx <= x2 && cy >= y1 && cy <= y2) {
        c.selected = true;
        c.el.classList.add('selected');
      }
    }
  }

  selectRect.style.display = 'none';
  rectSelect = null;
}

function getMousePos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

function getRectBounds(mouse) {
  return [
    Math.min(rectSelect.x0, mouse.x),
    Math.min(rectSelect.y0, mouse.y),
    Math.max(rectSelect.x0, mouse.x),
    Math.max(rectSelect.y0, mouse.y),
  ];
}

function deselectAll() {
  for (const c of chars) {
    c.selected = false;
    c.el.classList.remove('selected');
  }
}

function letterAtPoint(x, y, skipChar) {
  const canvasRect = canvas.getBoundingClientRect();
  for (const c of chars) {
    if (c === skipChar) continue;
    const r  = c.el.getBoundingClientRect();
    const x1 = r.left - canvasRect.left;
    const y1 = r.top  - canvasRect.top;
    if (x >= x1 && x <= x1 + r.width && y >= y1 && y <= y1 + r.height) {
      return c;
    }
  }
  return null;
}
