// Keyboard + mouse input: arrows/WASD drive, Shift drifts, E or click fires the item.

export function createInput(canvas, hooks) {
  const keys = new Set();
  const state = {
    left: false, right: false, accelerate: false, brake: false, drift: false,
    mouseSteer: 0, mouseDown: false,
  };

  function refresh() {
    state.left = keys.has('ArrowLeft') || keys.has('KeyA');
    state.right = keys.has('ArrowRight') || keys.has('KeyD');
    state.accelerate = keys.has('ArrowUp') || keys.has('KeyW');
    state.brake = keys.has('ArrowDown') || keys.has('KeyS');
    state.drift = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Space');
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    refresh();
    if (event.code === 'KeyE' || event.code === 'KeyF' || event.code === 'ControlLeft') hooks.onUseItem();
    if (event.code === 'Enter') hooks.onConfirm();
    if (event.code === 'KeyP' || event.code === 'Escape') hooks.onPause();
    if (event.code === 'KeyR') hooks.onReset();
    if (event.code === 'KeyM') hooks.onMute();
    hooks.onAnyInput();
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    refresh();
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    state.mouseSteer = Math.max(-1, Math.min(1, nx * 1.6));
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    state.mouseDown = true;
    hooks.onAnyInput();
    hooks.onCanvasClick(x, y);
  });

  window.addEventListener('pointerup', () => { state.mouseDown = false; });

  return state;
}

export function steeringAxis(input) {
  const keyAxis = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (keyAxis !== 0) return keyAxis;
  if (input.mouseDown) return input.mouseSteer;
  return 0;
}
