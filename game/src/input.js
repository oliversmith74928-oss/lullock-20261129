// Pointer and keyboard input. Everything is slow on purpose: a click lifts a petal,
// another click sets it down, and the ring never hurries the player.
// Mouse: click a petal to lift it, click another slot to swap them there.
// Keyboard: Left/Right move the highlight, Space lifts or sets down, M toggles sound.

import { PETAL_COUNT } from './puzzle.js';

const SLOT_ANGLE = (Math.PI * 2) / PETAL_COUNT;

export function createInput(canvas, handlers) {
  let pointerDownSlot = null;

  // Which slot, if any, sits under a pointer position on the canvas.
  function slotAt(clientX, clientY, ringAngle, ringRadius) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;
    const dx = x - 640;
    const dy = y - 430;
    const distance = Math.hypot(dx, dy);
    if (distance < ringRadius - 78 || distance > ringRadius + 78) return null;
    let angle = Math.atan2(dy, dx) + Math.PI / 2 - ringAngle;
    while (angle < 0) angle += Math.PI * 2;
    while (angle >= Math.PI * 2) angle -= Math.PI * 2;
    const slot = Math.round(angle / SLOT_ANGLE) % PETAL_COUNT;
    return slot;
  }

  function onPointerDown(event) {
    const slot = slotAt(event.clientX, event.clientY, handlers.ringAngle(), handlers.ringRadius());
    if (slot === null) return;
    pointerDownSlot = slot;
    handlers.press(slot);
  }

  function onPointerUp(event) {
    if (pointerDownSlot === null) return;
    const slot = slotAt(event.clientX, event.clientY, handlers.ringAngle(), handlers.ringRadius());
    const from = pointerDownSlot;
    pointerDownSlot = null;
    if (slot !== null && slot !== from) {
      handlers.swap(from, slot);
    }
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      handlers.step(event.key === 'ArrowRight' ? 1 : -1);
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      handlers.confirm();
    } else if (event.key === 'm' || event.key === 'M') {
      handlers.toggleSound();
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  canvas.setAttribute('tabindex', '0');

  return {
    detach() {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
    },
  };
}
