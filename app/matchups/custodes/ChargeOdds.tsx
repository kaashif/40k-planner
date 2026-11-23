'use client';

import { useState } from 'react';

function chance(required: number) {
  let successes = 0;
  for (let first = 1; first <= 6; first++) {
    for (let second = 1; second <= 6; second++) {
      if (first + second >= required) successes++;
    }
  }
  return successes / 36;
}

export default function ChargeOdds() {
  const [gap, setGap] = useState(7);
  const [modifier, setModifier] = useState(1);
  const [reroll, setReroll] = useState(false);
  const required = gap - modifier;
  const single = chance(required);
  const probability = reroll ? 1 - (1 - single) ** 2 : single;

  return <aside className="cc-odds">
    <h3>Reserve charge odds</h3>
    <div className="cc-controls">
      <label>Minimum charge distance<select value={gap} onChange={e => setGap(Number(e.target.value))}>
        <option value={7}>7″ · just outside 6″</option><option value={9}>9″ · just outside 8″</option>
      </select></label>
      <label>Net modifier<select value={modifier} onChange={e => setModifier(Number(e.target.value))}>
        <option value={1}>+1 · Bloodcrusher instrument</option><option value={0}>0 · none or cancelled</option><option value={-1}>−1 · Gravimetric Grenade</option>
      </select></label>
      <label className="cc-check"><input type="checkbox" checked={reroll} onChange={e => setReroll(e.target.checked)}/> Full charge reroll</label>
    </div>
    <p className="cc-odds-value" aria-live="polite">{(probability * 100).toFixed(1)}% <span>needs {required}+ on 2D6</span></p>
    <p>Assumes a clear route and the minimum legal separation. The target has to be within the rolled distance after modifiers. Terrain, base placement and coherency can raise the real requirement.</p>
  </aside>;
}
