import { KEY_BINDINGS } from '../config.js';

const MOVEMENT_ACTIONS = ['forward', 'backward', 'left', 'right'];

export class InputSystem {
  constructor(canvas, events) {
    this.canvas = canvas;
    this.events = events;
    this.pressedCodes = new Set();
    this.touchActions = new Set();
    this.lookDelta = { x: 0, y: 0 };
    this.touchPointerId = null;
    this.previousTouch = null;

    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onPointerLockChange = this.onPointerLockChange.bind(this);
    this.onTouchButtonDown = this.onTouchButtonDown.bind(this);
    this.onTouchButtonUp = this.onTouchButtonUp.bind(this);
    this.onWindowBlur = this.onWindowBlur.bind(this);

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);

    for (const button of document.querySelectorAll('[data-move]')) {
      button.addEventListener('pointerdown', this.onTouchButtonDown);
      button.addEventListener('pointerup', this.onTouchButtonUp);
      button.addEventListener('pointercancel', this.onTouchButtonUp);
      button.addEventListener('lostpointercapture', this.onTouchButtonUp);
    }
  }

  requestPointerLock() {
    if (matchMedia('(pointer: coarse)').matches) return;
    this.canvas.requestPointerLock();
  }

  isActionPressed(action) {
    if (this.touchActions.has(action)) return true;
    return (KEY_BINDINGS[action] ?? []).some((code) => this.pressedCodes.has(code));
  }

  consumeLookDelta() {
    const delta = { ...this.lookDelta };
    this.lookDelta.x = 0;
    this.lookDelta.y = 0;
    return delta;
  }

  onKeyDown(event) {
    this.pressedCodes.add(event.code);
    if (KEY_BINDINGS.interact.includes(event.code) && !event.repeat) {
      this.events.emit('input:interact');
    }
    if (KEY_BINDINGS.forward.concat(KEY_BINDINGS.backward, KEY_BINDINGS.left, KEY_BINDINGS.right)
      .includes(event.code)) {
      event.preventDefault();
    }
  }

  onKeyUp(event) {
    this.pressedCodes.delete(event.code);
  }

  onPointerMove(event) {
    if (document.pointerLockElement === this.canvas) {
      this.lookDelta.x += event.movementX;
      this.lookDelta.y += event.movementY;
    } else if (event.pointerType === 'touch') {
      this.updateTouchLook(event);
    }
  }

  onPointerDown(event) {
    if (event.pointerType !== 'touch') return;
    this.touchPointerId = event.pointerId;
    this.previousTouch = { x: event.clientX, y: event.clientY };
    this.canvas.setPointerCapture(event.pointerId);
  }

  onPointerUp(event) {
    if (event.pointerId !== this.touchPointerId) return;
    this.touchPointerId = null;
    this.previousTouch = null;
  }

  onPointerLockChange() {
    this.events.emit('input:pointer-lock', document.pointerLockElement === this.canvas);
  }

  onWindowBlur() {
    this.clearMovement();
  }

  onTouchButtonDown(event) {
    const action = event.currentTarget.dataset.move;
    if (!MOVEMENT_ACTIONS.includes(action)) return;
    event.preventDefault();
    this.touchActions.add(action);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  onTouchButtonUp(event) {
    this.touchActions.delete(event.currentTarget.dataset.move);
  }

  updateTouchLook(event) {
    if (event.pointerId !== this.touchPointerId || !this.previousTouch) return;
    this.lookDelta.x += event.clientX - this.previousTouch.x;
    this.lookDelta.y += event.clientY - this.previousTouch.y;
    this.previousTouch = { x: event.clientX, y: event.clientY };
  }

  clearMovement() {
    this.pressedCodes.clear();
    this.touchActions.clear();
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
    for (const button of document.querySelectorAll('[data-move]')) {
      button.removeEventListener('pointerdown', this.onTouchButtonDown);
      button.removeEventListener('pointerup', this.onTouchButtonUp);
      button.removeEventListener('pointercancel', this.onTouchButtonUp);
      button.removeEventListener('lostpointercapture', this.onTouchButtonUp);
    }
  }
}
