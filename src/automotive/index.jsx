import React, { useRef, useState } from 'react';
import './cluster.css';
import { clamp, polar, arc, useVal } from './kit.js';
export function Dial({ value, max, unit, label, ticks = 10, red, digits = 0, size = 168, cls = '' }) {
  const a = v => -135 + 270 * clamp(v / max, 0, 1);
  return <svg className={`au-dial ${cls}`} viewBox="0 0 160 160" width={size} height={size} role="img" aria-label={`${label}: ${value.toFixed(digits)} ${unit}`}>
    <circle cx="80" cy="80" r="77" className="au-bezel"/><circle cx="80" cy="80" r="71" className="au-ring"/><circle cx="80" cy="80" r="67" className="au-face"/>
    {red != null && <path d={arc(80, 80, 62, a(red), 135)} className="au-red"/>}
    {Array.from({ length: ticks * 2 + 1 }).map((_, i) => { const d = -135 + 270 * i / (ticks * 2); const [x1, y1] = polar(80, 80, i % 2 ? 57 : 53, d), [x2, y2] = polar(80, 80, 62, d); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className={i % 2 ? 'au-tk' : 'au-tk big'}/>; })}
    {Array.from({ length: ticks + 1 }).map((_, i) => { const [x, y] = polar(80, 80, 43, -135 + 270 * i / ticks); return <text key={i} x={x} y={y + 3} className="au-num">{Math.round(max * i / ticks / (max >= 1000 ? 1000 : 1))}</text>; })}
    <g className="au-needle" style={{ transform: `rotate(${a(value)}deg)`, transformOrigin: '80px 80px' }}><path d="M80 90 L78.4 24 L80 17 L81.6 24Z"/></g>
    <circle cx="80" cy="80" r="8" className="au-hub"/><circle cx="80" cy="80" r="3" className="au-pin"/>
    <text x="80" y="111" className="au-read">{value.toFixed(digits)}</text><text x="80" y="122" className="au-unit">{label} · {unit}</text>
  </svg>;
}

export function InstrumentCluster({ left = 0, leftMax = 100, leftUnit = '% done', leftTicks = 10, right = 0, rightMax = 30, rightUnit = 'day streak', rightTicks = 6, gear = 'D', mode = 'LEARN', fuel = 0, mid = '', midUnit = '', lamp = 'LESSONS', warn = '' }) {
  return <div className="au-cluster" role="group" aria-label="Learning instrument cluster">
    <div className="au-cl-top"><span className="au-lamp on">◐ {lamp}</span><b>{mode}</b><span className={`au-lamp ${warn ? 'warn' : ''}`}>{warn}</span></div>
    <div className="au-cl-row"><Dial value={left} max={leftMax} unit={leftUnit} label="" ticks={leftTicks} size={118}/><div className="au-cl-mid"><b className="au-gear">{gear}</b><span>{mid}<small>{midUnit}</small></span></div><Dial value={right} max={rightMax} unit={rightUnit} label="" ticks={rightTicks} size={118}/></div>
    <div className="au-cl-fuel"><span>0</span><div style={{ '--f': `${fuel}%` }}/><span>100%</span></div>
  </div>;
}
export function RotaryDial({ value = 40, min = 0, max = 100, step = 5, detents = true, label = 'Volume', unit = '%', onChange }) {
  const [v, setV] = useVal(value, onChange); const ref = useRef(null);
  const frac = (v - min) / (max - min), n = Math.round((max - min) / step), nt = Math.min(n, 24);
  const set = x => setV(clamp(Math.round(x / step) * step, min, max));
  const drag = e => { const r = ref.current.getBoundingClientRect(); const a = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI + 90; const d = ((a + 540) % 360) - 180; set(min + (max - min) * (clamp(d, -135, 135) + 135) / 270); };
  const key = e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (k) { e.preventDefault(); set(v + k * step); } };
  return <div className="au-rotary">
    <div ref={ref} className="au-knob" role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={v} onKeyDown={key} onWheel={e => set(v - Math.sign(e.deltaY) * step)} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag(e); }} onPointerMove={e => e.buttons && drag(e)}>
      {detents && Array.from({ length: nt + 1 }).map((_, i) => <i key={i} className={'au-det' + (i / nt <= frac + 1e-6 ? ' on' : '')} style={{ transform: `rotate(${-135 + 270 * i / nt}deg) translateY(-54px)` }}/>)}
      <span className="au-cap" style={{ transform: `rotate(${-135 + 270 * frac}deg)` }}><b/></span>
    </div>
    <output>{v}{unit}</output><label>{label}</label>
  </div>;
}
export function RockerSwitch({ on = true, label = 'Hazard', onLabel = 'I', offLabel = 'O', onChange }) {
  const [v, set] = useVal(on, onChange);
  return <button type="button" role="switch" aria-checked={v} aria-label={label} className={'au-rocker' + (v ? ' on' : '')} onClick={() => set(!v)}><span className="au-led"/><span className="au-plate"><b>{onLabel}</b><b>{offLabel}</b></span><em>{label}</em></button>;
}
