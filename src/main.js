import './style.css';
import { registerPlugin } from '@capacitor/core';
const FocusBlocker = registerPlugin('FocusBlocker');

const $ = (s) => document.querySelector(s);
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
};
let tasks = store.get('suru_tasks', []);
let selectedDate = new Date().toISOString().slice(0,10);
let secondsLeft = 25 * 60;
let timerId = null;
let running = false;
let selectedApps = store.get('suru_apps', []);
let accent = store.get('suru_accent', '#248565');
let dark = store.get('suru_dark', false);
let locked = false;
let installedApps = [];
let blockerPermissions = {accessibilityEnabled:false,overlayAllowed:false};
let blockerStatus = 'Loading Android blocker status…';
let blockerActive = false;
let blockerConsent = store.get('suru_blocker_consent', false);

const dateLabel = (value) => new Date(value + 'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
const dayTasks = () => tasks.filter(t => t.date === selectedDate);
const doneCount = () => dayTasks().filter(t => t.done).length;
const status = (date) => { const list=tasks.filter(t=>t.date===date); if(!list.length)return 'empty'; const done=list.filter(t=>t.done).length; return done===list.length?'complete':done?'partial':'none'; };
const save = () => { store.set('suru_tasks',tasks); render(); };
const escapeHtml = (s) => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = (s) => String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');

function renderCalendar(){
  const d=new Date(selectedDate+'T12:00:00'); const year=d.getFullYear(), month=d.getMonth();
  const first=new Date(year,month,1).getDay(), count=new Date(year,month+1,0).getDate();
  const cells=Array.from({length:first},()=>'<span class="cal-blank"></span>');
  for(let n=1;n<=count;n++){
    const key=new Date(year,month,n).toISOString().slice(0,10);
    cells.push(`<button class="cal-day ${status(key)} ${key===selectedDate?'chosen':''}" data-date="${key}" aria-label="${key}">${n}</button>`);
  }
  return `<div class="calendar-head"><button class="icon-btn" id="prev-month" aria-label="Previous month">‹</button><strong>${d.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</strong><button class="icon-btn" id="next-month" aria-label="Next month">›</button></div><div class="weekdays"><span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span></div><div class="calendar-grid">${cells.join('')}</div><div class="legend"><span><i class="dot green"></i>All done</span><span><i class="dot yellow"></i>Some done</span><span><i class="dot red"></i>Not done</span></div>`;
}

function render(){
  document.documentElement.style.setProperty('--accent',accent);
  document.body.classList.toggle('dark',dark);
  const list=dayTasks(), done=doneCount(), percent=list.length?Math.round(done/list.length*100):0;
  $('#app').innerHTML=`
  <header class="topbar"><div class="brand"><div class="brand-mark">s.</div><div><b>Suru</b><small>DAY PLANNER</small></div></div><div class="top-actions"><button class="icon-btn" id="theme-btn" aria-label="Toggle theme">${dark?'☀':'☾'}</button><button class="avatar" id="settings-open">S</button></div></header>
  <main><section class="welcome"><div><p class="eyebrow">YOUR SPACE, YOUR PACE</p><h1>Make today<br><em>count.</em></h1><p class="muted">A little progress is still progress.</p></div><div class="date-chip">${new Date().toLocaleDateString(undefined,{month:'short',day:'numeric'})}<small>${new Date().toLocaleDateString(undefined,{weekday:'long'})}</small></div></section>
  <section class="stats"><article class="stat-card"><span class="stat-icon">✓</span><div><b>${done}/${list.length}</b><small>Tasks completed</small></div></article><article class="stat-card"><span class="stat-icon">◷</span><div><b>${percent}%</b><small>Daily progress</small></div></article></section>
  <div class="content-grid"><section class="panel tasks-panel"><div class="section-heading"><div><p class="eyebrow">STAY ON TRACK</p><h2>My tasks</h2><p class="muted small">${dateLabel(selectedDate)}</p></div><span class="count-pill">${list.length} tasks</span></div>
  <form id="task-form" class="add-task"><input id="task-input" maxlength="100" placeholder="Add a task for today…" required><button class="add-btn" aria-label="Add task">＋</button></form>
  <div class="task-list">${list.length?list.map(t=>`<div class="task-row ${t.done?'is-done':''}"><button class="check" data-toggle="${t.id}" aria-label="Mark task">${t.done?'✓':''}</button><span>${escapeHtml(t.title)}</span><button class="delete" data-delete="${t.id}" aria-label="Delete task">×</button></div>`).join(''):'<div class="empty-state"><span>✦</span><b>A fresh page.</b><small>Add your first task above.</small></div>'}</div>
  </section><section class="panel calendar-panel"><div class="section-heading"><div><p class="eyebrow">LOOK BACK, MOVE FORWARD</p><h2>Your calendar</h2></div></div>${renderCalendar()}</section></div>
  <section class="focus-card"><div class="focus-copy"><p class="eyebrow">FOCUS MODE</p><h2>One thing at a time.</h2><p class="muted">Give one task your full attention.</p><div class="timer" id="timer-display">${fmt(secondsLeft)}</div><div class="timer-controls"><button class="primary-btn" id="timer-toggle">${running?'Pause':'Start focus'}</button><button class="secondary-btn" id="timer-reset">Reset</button><select id="duration" aria-label="Focus duration"><option value="25">25 min</option><option value="45">45 min</option><option value="60">60 min</option></select></div></div><div class="focus-art"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="plant">✿</div></div></section>
  <section class="panel app-panel"><div class="section-heading"><div><p class="eyebrow">REAL ANDROID FOCUS BLOCKER</p><h2>Choose apps to block</h2><p class="muted small">Selected apps are covered during your focus session. Other apps stay available.</p></div><span class="count-pill">${selectedApps.length} selected</span></div>
  <div class="disclosure"><b>Permission & privacy explanation</b><p>Suru uses Android Accessibility only to identify which app is currently open, so it can cover apps you selected. It does not read screen text, messages or keystrokes. A separate Android overlay permission lets Suru display the block screen. App names and your choices stay on this phone.</p><label><input id="blocker-consent" type="checkbox" ${blockerConsent?'checked':''}> I understand and want to enable the focus blocker.</label></div>
  <div class="permission-actions"><button class="secondary-btn" id="enable-accessibility">1. Enable focus service</button><button class="secondary-btn" id="enable-overlay">2. Allow blocker screen</button><button class="secondary-btn" id="refresh-apps">Refresh app list</button></div>
  <p class="muted small">Accessibility: ${blockerPermissions.accessibilityEnabled?'Enabled':'Not enabled'} · Display over apps: ${blockerPermissions.overlayAllowed?'Allowed':'Not allowed'}</p>
  <div class="app-options">${installedApps.length?installedApps.map(a=>`<label class="app-option"><input type="checkbox" data-package="${escapeHtml(a.packageName)}" ${selectedApps.includes(a.packageName)?'checked':''}><span class="app-symbol">◉</span><b>${escapeHtml(a.name)}</b></label>`).join(''):'<p class="muted small">Open this app on your Android phone and refresh the list to find installed apps.</p>'}</div>
  <div class="block-controls"><select id="block-duration" aria-label="Blocking duration"><option value="15">15 minutes</option><option value="25" selected>25 minutes</option><option value="30">30 minutes</option><option value="45">45 minutes</option><option value="60">1 hour</option><option value="120">2 hours</option></select><button class="primary-btn" id="start-blocking" ${blockerActive?'disabled':''}>Start blocking</button><button class="secondary-btn" id="end-blocking" ${blockerActive?'':'disabled'}>End early with PIN</button></div>
  <p id="blocker-status" class="notice">${escapeHtml(blockerStatus)}${blockerActive?' · A focus session is active.':''}</p>
  <p class="tiny muted">This experimental Android feature requires you to enable both permissions manually. You can disable the service any time in Android Settings. Play Store approval is not guaranteed for this permission model.</p></section>
  <footer>Made for your everyday progress <span>✦</span></footer></main>
  <div class="modal-backdrop" id="settings-modal" hidden><section class="modal"><div class="modal-head"><h2>Personalize your space</h2><button class="icon-btn" id="settings-close">×</button></div><p class="muted small">Choose your planner accent colour.</p><div class="swatches">${['#248565','#5c70c9','#c17a4c','#ad6596','#348c9c'].map(c=>`<button class="swatch" data-color="${c}" style="--swatch:${c}" aria-label="Choose colour"></button>`).join('')}</div><label class="switch-row">Dark appearance <input type="checkbox" id="dark-toggle" ${dark?'checked':''}></label><hr><h3>App lock</h3><p class="muted small">Set a PIN to protect opening this planner on this device.</p><div class="pin-row"><input id="pin-input" type="password" inputmode="numeric" maxlength="8" placeholder="4–8 digit PIN"><button class="secondary-btn" id="save-pin">Save PIN</button></div><button class="text-btn" id="remove-pin">Remove PIN</button><p class="tiny muted">The PIN is stored on this device. It is an in-app screen lock, not a device-wide lock.</p><p id="settings-message" class="small"></p></section></div>
  <div class="modal-backdrop" id="end-focus-modal" hidden><section class="modal lock-modal"><div class="lock-icon">⌑</div><h2>End focus session?</h2><p class="muted">Enter your planner PIN to stop blocking early.</p><input id="end-pin" type="password" inputmode="numeric" maxlength="8" placeholder="Enter PIN"><button class="primary-btn" id="confirm-end-focus">Confirm and end</button><button class="text-btn" id="cancel-end-focus">Keep focusing</button><p id="end-focus-message" class="small"></p></section></div>
  <div class="modal-backdrop" id="lock-modal" ${locked?'':'hidden'}><section class="modal lock-modal"><div class="lock-icon">⌑</div><h2>Welcome back</h2><p class="muted">Enter your planner PIN to continue.</p><input id="unlock-pin" type="password" inputmode="numeric" maxlength="8" placeholder="Enter PIN"><button class="primary-btn" id="unlock-btn">Unlock planner</button><p id="lock-message" class="small"></p></section></div>`;
  bind();
}

function bind(){
  $('#task-form').addEventListener('submit',e=>{e.preventDefault();const input=$('#task-input'),title=input.value.trim();if(!title)return;tasks.push({id:crypto.randomUUID(),date:selectedDate,title,done:false});save();});
  document.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>{tasks=tasks.map(t=>t.id===b.dataset.toggle?{...t,done:!t.done}:t);save();});
  document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>{tasks=tasks.filter(t=>t.id!==b.dataset.delete);save();});
  document.querySelectorAll('[data-date]').forEach(b=>b.onclick=()=>{selectedDate=b.dataset.date;render();});
  const shiftMonth=(delta)=>{const d=new Date(selectedDate+'T12:00:00');d.setMonth(d.getMonth()+delta);selectedDate=new Date(d.getFullYear(),d.getMonth(),Math.min(new Date(selectedDate+'T12:00:00').getDate(),new Date(d.getFullYear(),d.getMonth()+1,0).getDate())).toISOString().slice(0,10);render();};
  $('#prev-month').onclick=()=>shiftMonth(-1);$('#next-month').onclick=()=>shiftMonth(1);
  $('#theme-btn').onclick=()=>{dark=!dark;store.set('suru_dark',dark);render();};
  $('#settings-open').onclick=()=>{$('#settings-modal').hidden=false;};
  $('#settings-close').onclick=()=>{$('#settings-modal').hidden=true;};
  $('#dark-toggle').onchange=e=>{dark=e.target.checked;store.set('suru_dark',dark);render();$('#settings-modal').hidden=false;};
  document.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{accent=b.dataset.color;store.set('suru_accent',accent);render();$('#settings-modal').hidden=false;});
  document.querySelectorAll('[data-package]').forEach(c=>c.onchange=()=>{selectedApps=c.checked?[...selectedApps,c.dataset.package]:selectedApps.filter(x=>x!==c.dataset.package);store.set('suru_apps',selectedApps);});
  $('#blocker-consent').onchange=e=>{blockerConsent=e.target.checked;store.set('suru_blocker_consent',blockerConsent);};
  $('#enable-accessibility').onclick=async()=>{if(!blockerConsent){$('#blocker-status').textContent='Please read and accept the permission explanation first.';return;}try{await FocusBlocker.openAccessibilitySettings();}catch(e){$('#blocker-status').textContent='Open this feature in the installed Android app.';}};
  $('#enable-overlay').onclick=async()=>{if(!blockerConsent){$('#blocker-status').textContent='Please read and accept the permission explanation first.';return;}try{await FocusBlocker.openOverlaySettings();}catch(e){$('#blocker-status').textContent='Open this feature in the installed Android app.';}};
  $('#refresh-apps').onclick=()=>loadNativeBlocker();
  $('#start-blocking').onclick=async()=>{if(!blockerConsent){$('#blocker-status').textContent='Please read and accept the permission explanation first.';return;}if(!store.get('suru_pin','')){$('#blocker-status').textContent='Set a 4–8 digit planner PIN in Personalize before starting. It is required for early exit.';return;}try{const r=await FocusBlocker.startFocus({packages:selectedApps,durationMinutes:Number($('#block-duration').value)});blockerActive=!!r.active;blockerStatus='Blocking is active. Open a selected app to test it.';render();}catch(e){$('#blocker-status').textContent=e?.message||'Enable both Android permissions and select at least one app.';}};
  $('#end-blocking').onclick=()=>{$('#end-focus-modal').hidden=false;$('#end-pin').value='';$('#end-focus-message').textContent='';};
  $('#cancel-end-focus').onclick=()=>{$('#end-focus-modal').hidden=true;};
  $('#confirm-end-focus').onclick=async()=>{const pin=$('#end-pin').value;const saved=store.get('suru_pin','');if(!saved){$('#end-focus-message').textContent='Set a planner PIN first.';return;}const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(pin));const value=Array.from(new Uint8Array(hash)).map(x=>x.toString(16).padStart(2,'0')).join('');if(value!==saved){$('#end-focus-message').textContent='Incorrect PIN. Try again.';return;}try{await FocusBlocker.stopFocus();blockerActive=false;blockerStatus='Focus blocking ended.';$('#end-focus-modal').hidden=true;render();}catch(e){$('#end-focus-message').textContent='Could not stop the native focus session.';}};
  $('#duration').onchange=e=>{if(!running){secondsLeft=Number(e.target.value)*60;$('#timer-display').textContent=fmt(secondsLeft);}};
  $('#timer-toggle').onclick=()=>{if(running){clearInterval(timerId);running=false;$('#timer-toggle').textContent='Resume';}else{running=true;$('#timer-toggle').textContent='Pause';timerId=setInterval(()=>{secondsLeft--;$('#timer-display').textContent=fmt(secondsLeft);if(secondsLeft<=0){clearInterval(timerId);running=false;$('#timer-toggle').textContent='Start focus';$('#timer-display').textContent='00:00';alert('Focus session complete. Well done!');}},1000);}};
  $('#timer-reset').onclick=()=>{clearInterval(timerId);running=false;secondsLeft=Number($('#duration').value)*60;$('#timer-display').textContent=fmt(secondsLeft);$('#timer-toggle').textContent='Start focus';};
  $('#save-pin').onclick=async()=>{const pin=$('#pin-input').value;if(!/^\d{4,8}$/.test(pin)){ $('#settings-message').textContent='Please enter 4–8 digits.';return;}const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(pin));store.set('suru_pin',Array.from(new Uint8Array(hash)).map(x=>x.toString(16).padStart(2,'0')).join(''));$('#pin-input').value='';$('#settings-message').textContent='PIN saved on this device.';};
  $('#remove-pin').onclick=()=>{localStorage.removeItem('suru_pin');$('#settings-message').textContent='PIN removed.';};
  $('#unlock-btn').onclick=async()=>{const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode($('#unlock-pin').value));const value=Array.from(new Uint8Array(hash)).map(x=>x.toString(16).padStart(2,'0')).join('');if(value===store.get('suru_pin','')){locked=false;$('#lock-modal').hidden=true;}else $('#lock-message').textContent='That PIN did not match. Try again.';};
}

render();
if(store.get('suru_pin','')){locked=true;$('#lock-modal').hidden=false;bindLock();}
function bindLock(){ $('#unlock-btn').onclick=async()=>{const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode($('#unlock-pin').value));const value=Array.from(new Uint8Array(hash)).map(x=>x.toString(16).padStart(2,'0')).join('');if(value===store.get('suru_pin','')){$('#lock-modal').hidden=true;locked=false;}else $('#lock-message').textContent='Incorrect PIN. Please try again.';}; }

document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&store.get('suru_pin','')){locked=true;const modal=$('#lock-modal');if(modal){modal.hidden=false;$('#unlock-pin').value='';bindLock();}}});
