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
    this.joystickPointerId = null;
    this.pointerLockNoticeShown = false;
    this.joystickElement = document.querySelector('#move-joystick');
    this.joystickKnob = this.joystickElement?.querySelector('.joystick-knob') ?? null;

    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onPointerLockChange = this.onPointerLockChange.bind(this);
    this.onTouchButtonDown = this.onTouchButtonDown.bind(this);
    this.onTouchButtonUp = this.onTouchButtonUp.bind(this);
    this.onJoystickDown = this.onJoystickDown.bind(this);
    this.onJoystickMove = this.onJoystickMove.bind(this);
    this.onJoystickUp = this.onJoystickUp.bind(this);
    this.onWindowBlur = this.onWindowBlur.bind(this);

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
    this.joystickElement?.addEventListener('pointerdown', this.onJoystickDown);
    this.joystickElement?.addEventListener('pointermove', this.onJoystickMove);
    this.joystickElement?.addEventListener('pointerup', this.onJoystickUp);
    this.joystickElement?.addEventListener('pointercancel', this.onJoystickUp);

    for (const button of document.querySelectorAll('[data-move]')) {
      button.addEventListener('pointerdown', this.onTouchButtonDown);
      button.addEventListener('pointerup', this.onTouchButtonUp);
      button.addEventListener('pointercancel', this.onTouchButtonUp);
      button.addEventListener('lostpointercapture', this.onTouchButtonUp);
    }
  }

  requestPointerLock() {
    if (matchMedia('(pointer: coarse)').matches) return;
    try {
      const request = this.canvas.requestPointerLock();
      request?.catch((error) => this.handlePointerLockError(error));
    } catch (error) {
      this.handlePointerLockError(error);
    }
  }

  handlePointerLockError(error) {
    if (!['WrongDocumentError', 'NotAllowedError', 'SecurityError'].includes(error?.name)) {
      throw error;
    }
    if (this.pointerLockNoticeShown) return;
    this.pointerLockNoticeShown = true;
    this.events.emit('interaction:message', 'Pointer lock is unavailable here. Click and drag the scene to look around.');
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
    if (KEY_BINDINGS.inventory.includes(event.code) && !event.repeat) {
      this.events.emit('input:inventory');
    }
    if (KEY_BINDINGS.journal.includes(event.code) && !event.repeat) {
      this.events.emit('input:journal');
    }
    if (event.code === 'Escape' && !event.repeat) {
      event.preventDefault();
      this.events.emit('input:pause');
    }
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
    } else if (event.pointerId === this.touchPointerId) {
      this.updateTouchLook(event);
    }
  }

  onPointerDown(event) {
    if (event.pointerType !== 'touch' && document.pointerLockElement === this.canvas) return;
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

  onJoystickDown(event) {
    event.preventDefault();
    this.joystickPointerId = event.pointerId;
    this.joystickElement.setPointerCapture(event.pointerId);
    this.updateJoystick(event);
  }

  onJoystickMove(event) {
    if (event.pointerId === this.joystickPointerId) this.updateJoystick(event);
  }

  onJoystickUp(event) {
    if (event.pointerId !== this.joystickPointerId) return;
    this.joystickPointerId = null;
    this.touchActions.clear();
    if (this.joystickKnob) this.joystickKnob.style.transform = 'translate(0, 0)';
  }

  updateJoystick(event) {
    const bounds = this.joystickElement.getBoundingClientRect();
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;
    const deltaX = event.clientX - centerX;
    const deltaY = event.clientY - centerY;
    const radius = Math.max(1, bounds.width / 2 - 18);
    const distance = Math.hypot(deltaX, deltaY);
    const scale = distance > radius ? radius / distance : 1;
    const x = deltaX * scale;
    const y = deltaY * scale;
    if (this.joystickKnob) this.joystickKnob.style.transform = `translate(${x}px, ${y}px)`;

    this.touchActions.delete('forward');
    this.touchActions.delete('backward');
    this.touchActions.delete('left');
    this.touchActions.delete('right');
    if (y < -radius * 0.2) this.touchActions.add('forward');
    if (y > radius * 0.2) this.touchActions.add('backward');
    if (x < -radius * 0.2) this.touchActions.add('left');
    if (x > radius * 0.2) this.touchActions.add('right');
  }

  clearMovement() {
    this.pressedCodes.clear();
    this.touchActions.clear();
    this.joystickPointerId = null;
    if (this.joystickKnob) this.joystickKnob.style.transform = 'translate(0, 0)';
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
    this.joystickElement?.removeEventListener('pointerdown', this.onJoystickDown);
    this.joystickElement?.removeEventListener('pointermove', this.onJoystickMove);
    this.joystickElement?.removeEventListener('pointerup', this.onJoystickUp);
    this.joystickElement?.removeEventListener('pointercancel', this.onJoystickUp);
    for (const button of document.querySelectorAll('[data-move]')) {
      button.removeEventListener('pointerdown', this.onTouchButtonDown);
      button.removeEventListener('pointerup', this.onTouchButtonUp);
      button.removeEventListener('pointercancel', this.onTouchButtonUp);
      button.removeEventListener('lostpointercapture', this.onTouchButtonUp);
    }
  }
}
