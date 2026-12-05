const $ = (selector) => document.querySelector(selector);
const batteryInput = $('#battery');
const tasks = {
  navigation: { rate: 18, boost: 0.58, sensor: 0.10 },
  camera: { rate: 32, boost: 0.34, sensor: 0.02 },
  streaming: { rate: 25, boost: 0.42, sensor: 0 },
  audio: { rate: 10, boost: 0.18, sensor: 0.02 },
};
const policies = [
  { key:'brightness', icon:'☼', title:'Dim display when idle', detail:'Lower brightness outside active tasks' },
  { key:'sync', icon:'⇄', title:'Batch background sync', detail:'Pause low-priority network refreshes' },
  { key:'sensors', icon:'⌖', title:'Right-size sensor sampling', detail:'Keep GPS precise for navigation' },
  { key:'compute', icon:'◌', title:'Defer background compute', detail:'Save CPU/GPU for your chosen tasks' },
];
const policyState = Object.fromEntries(policies.map(p => [p.key, true]));
let applied = false;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const pct = n => `${Math.round(n)}%`;

function renderPolicies() {
  $('#policyList').innerHTML = policies.map(p => `<div class="policy-item"><span class="policy-icon">${p.icon}</span><span class="policy-text"><b>${p.title}</b><small>${p.detail}</small></span><label class="switch" aria-label="${p.title}"><input type="checkbox" data-policy="${p.key}" ${policyState[p.key] ? 'checked' : ''}><i></i></label></div>`).join('');
  $('#policyList').querySelectorAll('[data-policy]').forEach(el => el.addEventListener('change', e => { policyState[e.target.dataset.policy] = e.target.checked; update(); }));
}

function calc() {
  const start = Number(batteryInput.value);
  let minutes = 0, raw = 0, optimized = 0, taskRaw = 0, taskOptimized = 0;
  const active = Object.keys(tasks).filter(k => $(`[data-task="${k}"]`).checked);
  active.forEach(k => {
    const duration = clamp(Number($(`[data-duration="${k}"]`).value) || 0, 0, 600);
    const model = tasks[k]; minutes += duration;
    const hours = duration / 60;
    raw += model.rate * hours;
    taskRaw += model.rate * hours;
    let rate = model.rate;
    if (policyState.brightness) rate -= model.rate * 0.07;
    if (policyState.sync) rate -= model.rate * 0.04;
    if (policyState.compute) rate -= model.rate * 0.05;
    if (policyState.sensors) rate -= model.rate * model.sensor;
    const plannedEnergy = Math.max(model.rate * .7, rate) * hours;
    optimized += plannedEnergy;
    taskOptimized += plannedEnergy;
  });
  const windowHours = Number($('#chargeWindow').value) / 60;
  const ambientRate = 5.2;
  const overhead = Math.max(0, windowHours - minutes/60) * ambientRate;
  raw = Math.min(100, raw + overhead);
  optimized = Math.min(100, optimized + overhead * (policyState.sync ? .72 : 1));
  const twinReserve = start - optimized;
  // Conventional management waits for the 20% low-battery threshold, then
  // trims a little background work. The Twin applies a task-aware plan now.
  const baselineReserve = start - (raw * (start - raw < 20 ? .94 : 1));
  const saved = twinReserve - baselineReserve;
  const taskSaving = taskRaw ? clamp((taskRaw - taskOptimized) / taskRaw * 100, 0, 100) : 0;
  const runtime = start / (active.length ? Math.max(8, raw / Math.max(minutes/60, .25)) : ambientRate);
  const risk = twinReserve < 8 ? 'bad' : twinReserve < 18 || minutes/60 > windowHours ? 'warn' : 'good';
  return {start, minutes, raw, optimized, windowHours, twinReserve, baselineReserve, saved, taskSaving, runtime, risk, active};
}

function update() {
  const d = calc();
  $('#batteryValue').innerHTML = `${d.start}<span>%</span>`;
  $('#batteryLabel').textContent = pct(d.start);
  $('#chargeRing').style.background = `conic-gradient(var(--blue) 0 ${d.start}%, #303136 ${d.start}% 100%)`;
  $('#needed').innerHTML = `${Math.round(d.optimized)}<span>%</span>`;
  $('#remaining').innerHTML = `${Math.round(d.twinReserve)}<span>%</span>`;
  $('#runtime').innerHTML = `${d.runtime.toFixed(1)}<span>h</span>`;
  $('#axisMid').textContent = `${Math.round(d.windowHours*30)} MIN`;
  $('#axisEnd').textContent = `${Math.round(d.windowHours*60)} MIN`;
  $('#confidence').textContent = `${Math.round(clamp(92 - d.active.length*3 - (d.minutes>180?8:0), 61, 91))}%`;
  const resultIcon = $('#resultIcon');
  resultIcon.className = `result-icon ${d.risk === 'good' ? '' : d.risk}`;
  resultIcon.textContent = d.risk === 'bad' ? '!' : d.risk === 'warn' ? '↗' : '✓';
  $('#verdict').textContent = d.risk === 'bad' ? 'At risk of running out' : d.risk === 'warn' ? 'A tight energy budget' : 'You’re on track';
  $('#verdictSub').textContent = d.risk === 'bad' ? 'Your plan exceeds available charge. Trim a task or charge sooner.' : d.risk === 'warn' ? 'You can make it, but your reserve is getting low.' : 'Your plan fits with energy to spare.';
  $('#confidence').style.color = d.risk === 'bad' ? '#ff8181' : d.risk === 'warn' ? '#ffd16f' : 'var(--green)';
  $('#saved').textContent = `${d.saved >= 0 ? '+' : ''}${Math.round(d.saved)}% more reserve`;
  $('#comparisonText').textContent = `Finishes with ${Math.round(Math.abs(d.saved))}% ${d.saved >= 0 ? 'more' : 'less'} battery in this scenario.`;
  $('#baselineBar').style.width = `${clamp(d.baselineReserve, 0, 100)}%`;
  $('#twinBar').style.width = `${clamp(d.twinReserve, 0, 100)}%`;
  $('#planImpact').textContent = d.active.length ? `~${Math.round(d.taskSaving)}% on selected tasks` : 'Add tasks to estimate savings';
  drawChart(d);
  if (applied) $('#applyNote').textContent = 'Plan applied in simulation · update your tasks to see the forecast respond.';
}

function drawChart(d) {
  const canvas = $('#chart'), rect = canvas.getBoundingClientRect(), ratio = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, rect.width * ratio); canvas.height = Math.max(1, rect.height * ratio);
  const ctx = canvas.getContext('2d'); ctx.scale(ratio, ratio);
  const w = rect.width, h = rect.height, left = 4, right = 4, top = 8, bottom = 10;
  const chartW = w-left-right, chartH = h-top-bottom;
  const y = value => top + chartH*(1 - clamp(value,0,100)/100);
  const x = t => left + chartW*t;
  ctx.clearRect(0,0,w,h);
  [0,25,50,75,100].forEach(v=>{ctx.beginPath();ctx.moveTo(left,y(v));ctx.lineTo(w-right,y(v));ctx.strokeStyle='#2b2c31';ctx.lineWidth=1;ctx.stroke();});
  const points = (final, factor) => Array.from({length:31},(_,i)=>{const t=i/30;const drop=(d.start-final)*Math.pow(t,0.8);return {x:x(t),y:y(d.start-drop*factor)};});
  const line=(pts,color,dash=[])=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);};
  const usual=points(d.baselineReserve,1), twin=points(d.twinReserve,1);
  line(usual,'#888991',[4,4]);line(twin,'#3e80f7');
  twin.forEach((p,i)=>{if(i%5===0||i===twin.length-1){ctx.beginPath();ctx.arc(p.x,p.y,i===twin.length-1?3:1.7,0,Math.PI*2);ctx.fillStyle='#3e80f7';ctx.fill();}});
}

batteryInput.addEventListener('input', update);
document.querySelectorAll('[data-task], [data-duration]').forEach(el => el.addEventListener('input', update));
$('#chargeWindow').addEventListener('change', update);
$('#applyPlan').addEventListener('click', () => { applied = true; $('#applyNote').textContent = 'Plan applied in simulation · update your tasks to see the forecast respond.'; $('#applyPlan').innerHTML = 'Plan active <span>✓</span>'; });
window.addEventListener('resize', () => drawChart(calc()));
renderPolicies(); update();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(()=>{}));
