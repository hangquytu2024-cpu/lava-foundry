// Mouse and keyboard: converts pointer positions into world coordinates through the
// letterbox view, routes clicks to HUD buttons first and the session second, and
// hands keys to the session. The first input also unlocks sound.

export function bindInput(canvas, view, session, getButtons) {
  const toWorld = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * (canvas.width / r.width) - view.offsetX) / view.scale,
      y: ((e.clientY - r.top) * (canvas.height / r.height) - view.offsetY) / view.scale,
    };
  };
  const hit = (p) => getButtons().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    session.audio.unlock();
    canvas.setPointerCapture(e.pointerId);
    const p = toWorld(e);
    const button = hit(p);
    if (button) {
      session.action(button.action);
      return;
    }
    session.pointerDown(p.x, p.y, e.button);
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = toWorld(e);
    const button = hit(p);
    session.hover = button ? button.action : null;
    canvas.style.cursor = button ? 'pointer' : 'crosshair';
    session.pointerMove(p.x, p.y);
  });
  canvas.addEventListener('pointerup', (e) => {
    const p = toWorld(e);
    session.pointerUp(p.x, p.y);
  });
  window.addEventListener('keydown', (e) => {
    session.audio.unlock();
    if (['Space', 'Tab'].includes(e.code) || (e.ctrlKey && e.code === 'KeyZ')) e.preventDefault();
    if (e.repeat && e.code !== 'KeyB') return;
    session.key(e.code, e.ctrlKey || e.metaKey);
  });
}
