// Which keys do what, and the screen that changes them.
{
const ACTIONS = [
  ['left', 'Steer left', 'ArrowLeft', 'KeyA'], ['right', 'Steer right', 'ArrowRight', 'KeyD'], ['up', 'Gas', 'ArrowUp', 'KeyW'], ['down', 'Brake', 'ArrowDown', 'KeyS'], ['hand', 'Handbrake', 'Space', 'ShiftLeft'],
  ['restart', 'Restart stage', 'KeyR', 'Backspace'], ['check', 'Back to checkpoint', 'KeyC', null], ['pause', 'Pause', 'KeyP', null], ['garage', 'Garage', 'KeyG', null], ['mute', 'Mute', 'KeyM', null],
];
const NAMES = { ArrowLeft: 'Left arrow', ArrowRight: 'Right arrow', ArrowUp: 'Up arrow', ArrowDown: 'Down arrow', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Left Alt', AltRight: 'Right Alt',
  Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`' };
const LOCKED = /^(Escape|Tab|Enter|NumpadEnter|Meta.*|F\d+|ContextMenu|)$/;
let layout = null; try { navigator.keyboard?.getLayoutMap?.().then(m => layout = m, () => 0); } catch {}
const label = c => !c ? '' : NAMES[c] || (layout?.get(c) || '').toUpperCase() || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Numpad ');
const defaults = () => Object.fromEntries(ACTIONS.map(([id, , a, b]) => [id, [a, b]]));

DE.Keys = class {
  constructor(saved, changed) { this.map = defaults(); this.changed = changed; this.wait = null; for (const id in this.map) if (Array.isArray(saved?.[id])) this.map[id] = [saved[id][0] || null, saved[id][1] || null]; }
  action(code) { for (const id in this.map) if (this.map[id].includes(code)) return id; return code === 'ShiftRight' && this.map.hand.includes('ShiftLeft') ? 'hand' : null; }
  label(id, slot) { const k = this.map[id]; return label(slot === undefined ? k[0] || k[1] : k[slot]) || 'not set'; }
  // Steering, gas and brake as one short name: "WASD" or "Left arrow, Right arrow...".
  drive(slot) { const l = ['up', 'left', 'down', 'right'].map(a => label(this.map[a][slot])); return l.every(x => x.length === 1) ? l.join('') : l.every(x => / arrow$/.test(x)) ? 'arrows' : l.filter(Boolean).join(', '); }
  render(box, note = '') {
    this.box = box;
    box.innerHTML = `<p id="kNote" aria-live="polite">${note || 'Choose a key, then press the new one. Esc cancels, and always pauses.'}</p><div class="binds">${ACTIONS.map(([id, name]) => `<span>${name}</span>` + [0, 1].map(i => { const on = this.wait?.[0] === id && this.wait[1] === i; return `<button data-a="${id}" data-i="${i}" class="${on ? 'on' : ''}" aria-label="${name}, ${i ? 'second' : 'first'} key: ${label(this.map[id][i]) || 'not set'}">${on ? 'Press a key' : label(this.map[id][i]) || 'Not set'}</button>`; }).join('')).join('')}</div>`;
    box.querySelector('.binds').onclick = e => { const b = e.target.closest('button'); if (b) { this.wait = [b.dataset.a, +b.dataset.i]; this.render(box); this.focus(b.dataset.a, b.dataset.i); } };
  }
  focus(a, i) { this.box.querySelector(`[data-a=${a}][data-i="${i}"]`)?.focus({ preventScroll: true }); }
  take(code) { // the next key pressed while a slot is waiting
    const [id, i] = this.wait; let note = ''; if (code !== 'Escape' && LOCKED.test(code)) { this.render(this.box, 'That key is reserved. Press another one.'); this.focus(id, i); return; }
    this.wait = null;
    if (code !== 'Escape') {
      for (const [a, name] of ACTIONS) this.map[a] = this.map[a].map((c, n) => { if (c !== code || (a === id && n === i)) return c; if (a !== id) note = `${label(code)} was ${name.toLowerCase()}. It is now ${ACTIONS.find(x => x[0] === id)[1].toLowerCase()}.`; return null; });
      this.map[id][i] = code; this.changed(this.map);
    }
    this.render(this.box, note); this.focus(id, i);
  }
  reset() { this.wait = null; this.map = defaults(); this.changed(this.map); this.render(this.box, 'Keys are back to the defaults.'); }
};
}
