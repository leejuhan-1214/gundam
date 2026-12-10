import {Input as PilotInput} from 'dwg-original/src/core/input.js?native';
export {lockPointer} from 'dwg-original/src/core/input.js?native';

export class Input extends PilotInput {
  constructor(canvas) {
    super(canvas);
    if (!this.touch) return;
    this.touch.boostEl.dataset.code = 'ShiftLeft';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tc-btn';
    button.dataset.a = 'guard';
    button.dataset.code = 'KeyL';
    button.setAttribute('aria-label', '방어');
    const label = document.createElement('b');
    label.textContent = '방어';
    button.append(label);
    button.addEventListener('pointerdown', event => this.touch.btnDown(event, button), {passive:false});
    this.touch.boostEl.parentNode.append(button);
  }

  key(action) {
    if (action === 'guard') return this.down.has('KeyL') || !!this.pad?.buttons[10]?.pressed;
    if (action === 'dodge') return this.down.has('ShiftLeft') || this.down.has('ShiftRight') || !!this.padHeld.dodge;
    return super.key(action);
  }

  hit(action) {
    if (action === 'dodge') return this.pressed.has('ShiftLeft') || this.pressed.has('ShiftRight');
    return super.hit(action);
  }
}
