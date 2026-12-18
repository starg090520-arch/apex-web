'use strict';
const ApexSubjects = (() => {
const defaults = Object.freeze({
'국어': '#a24057',
'수학': '#6654a3',
'영어': '#467747',
'사회탐구': '#8c6732',
'과학탐구': '#44716b',
'기타': '#737b89',
});
const names = Object.keys(defaults);
const legacy = {'한국사': '사회탐구', '물리': '과학탐구', '지구': '과학탐구'};
const normalize = name => names.includes(name) ? name : (legacy[name] ?? '기타');
function palette(saved = {}) {
const previousNames = {'사회탐구': '한국사', '과학탐구': '지구', '기타': '탐구'};
return Object.fromEntries(names.map(name => {
const color = saved[name] ?? saved[previousNames[name]];
return [name, /^#[0-9a-f]{6}$/i.test(color) ? color : defaults[name]];
}));
}
return {defaults, names, normalize, palette};
})();
;
'use strict';
const ApexPreferences = (() => {
const key = 'apex-web.preview:apex-focus-preferences-v1';
const fields = [
{ key: 'floating', panel: 'settingsTimer', label: '플로팅 타이머 표시', defaultValue: true },
{ key: 'view', panel: 'settingsSchedule', label: '기본 시간표 보기', defaultValue: 60,
options: [['week', '일주일'], ['overview', '하루'], [60, '1시간'], [10, '10분']] },
{ key: 'duration', panel: 'settingsSchedule', label: '새 일정 기본 길이', defaultValue: 60,
options: [10,20,30,40,50,60,90,120].map(minutes => [minutes, minutes === 60 ? '1시간' : minutes + '분']) },
];
function read() {
let saved;
try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
const hidden = Array.isArray(saved?.hiddenSubjects)
? ApexSubjects.names.filter(name => saved.hiddenSubjects.includes(name)) : [];
const preferences = {hiddenSubjects: hidden.length < ApexSubjects.names.length ? hidden : []};
for (const field of fields) {
const value = saved?.[field.key];
const valid = field.options
? field.options.some(([option]) => option === value)
: typeof value === 'boolean';
preferences[field.key] = valid ? value : field.defaultValue;
}
return preferences;
}
return {key, fields, read};
})();
function mountSettings({getPreferences, savePreferences, getColors, setColors, onChange = {}}) {
const byId = id => document.getElementById(id);
const dialog = byId('settingsDialog');
const tabs = [...dialog.querySelectorAll('[role=tab]')];
const subjects = new Map();
const colors = new Map();
const controls = new Map();
function select(tab) {
for (const button of tabs) {
const selected = button === tab;
button.setAttribute('aria-selected', String(selected));
button.tabIndex = selected ? 0 : -1;
byId(button.getAttribute('aria-controls')).hidden = !selected;
}
}
function status(message = '') {
const statusLine = byId('settingsStatus');
statusLine.textContent = message;
statusLine.hidden = !message;
}
function save(patch) {
status(savePreferences(patch) ? '' : '이 브라우저에 설정을 저장할 수 없어요.');
}
function sync() {
const preferences = getPreferences();
for (const [name, input] of subjects) input.checked = !preferences.hiddenSubjects.includes(name);
for (const [name, input] of colors) input.value = getColors()[name];
for (const [field, input] of controls) {
if (field.options) input.value = String(preferences[field.key]);
else input.checked = preferences[field.key];
}
}
for (const field of ApexPreferences.fields) {
const label = document.createElement('label');
const input = document.createElement(field.options ? 'select' : 'input');
if (field.options) {
for (const [value, title] of field.options) input.append(new Option(title, String(value)));
} else {
label.className = 'settings-row settings-check';
input.type = 'checkbox';
}
label.append(field.label, input);
byId(field.panel).append(label);
controls.set(field, input);
input.onchange = () => {
const value = field.options ? field.options[input.selectedIndex][0] : input.checked;
save({[field.key]: value});
onChange[field.key]?.(value);
};
}
for (const name of ApexSubjects.names) {
const label = document.createElement('label');
const subject = document.createElement('input');
subject.type = 'checkbox';
subjects.set(name, subject);
label.append(subject, name);
byId('settingsSubjects').append(label);
subject.onchange = () => {
const hiddenSubjects = ApexSubjects.names.filter(name => !subjects.get(name).checked);
if (hiddenSubjects.length === subjects.size) {
subject.checked = true;
status('과목을 하나 이상 선택해 주세요.');
return;
}
save({hiddenSubjects});
};
const colorLabel = document.createElement('label');
const color = document.createElement('input');
color.type = 'color';
colors.set(name, color);
colorLabel.append(name, color);
byId('settingsColors').append(colorLabel);
color.onchange = () => status(setColors({...getColors(), [name]: color.value}) ? '' : '과목 색상을 저장할 수 없어요.');
}
tabs.forEach((tab, index) => {
tab.onclick = () => { status(); select(tab); };
tab.onkeydown = event => {
const next = {
ArrowLeft: (index + tabs.length - 1) % tabs.length,
ArrowRight: (index + 1) % tabs.length,
Home: 0, End: tabs.length - 1,
}[event.key];
if (next === undefined) return;
event.preventDefault();
tabs[next].click();
tabs[next].focus();
};
});
byId('openSettings').onclick = () => {
const category = {timer:'Timer',planner:'Schedule',quiz:'Quiz'}[document.body.dataset.mobilePanel] || 'General';
const tab = byId('settings'+category+'Tab');
sync();
status();
select(tab);
dialog.showModal();
tab.focus();
};
byId('closeSettings').onclick = () => dialog.close();
byId('resetSubjectColors').onclick = () => {
status(setColors({...ApexSubjects.defaults}) ? '' : '과목 색상을 저장할 수 없어요.');
sync();
};
}
;
'use strict';
const ApexTimerNotifications = (() => {
const tag = 'apex-web.preview:apex-study-timer';
const scope = new URL('./', document.baseURI);
const supported = () => 'Notification' in window && 'serviceWorker' in navigator;
function mount(button, status) {
let enabled = localStorage.getItem('apex-web.preview:apex-timer-notifications') === 'on';
let lastKey;
let current;
let queue = Promise.resolve();
function describe(message) {
status.hidden = false;
status.textContent = message;
}
function label() {
button.setAttribute('aria-checked', String(enabled));
}
function sync(study) {
current = study;
if (!supported() || Notification.permission !== 'granted') return;
const session = enabled ? study?.active : null;
const key = session ? session.id + ':' + study.state : 'closed';
if (lastKey === key) return;
lastKey = key;
queue = queue.then(async () => {
if (key !== lastKey) return;
if (!session) {
const registration = await navigator.serviceWorker.getRegistration(scope.href);
if (!registration?.active) return;
for (const notification of await registration.getNotifications({tag})) notification.close();
return;
}
await navigator.serviceWorker.register(new URL('timer-worker.js', scope));
const registration = await navigator.serviceWorker.ready;
if (key !== lastKey) return;
await registration.showNotification(study.state === 'paused' ? 'APEX 공부 일시정지' : 'APEX 공부 중', {
tag, body: session.subject + ' · 눌러서 스톱워치 보기',
icon: new URL('apex_logo.png', scope).href, requireInteraction: true, silent: true,
data: {url: new URL('?view=study', scope).href}
});
}).catch(() => {
lastKey = undefined;
describe('이 브라우저에서 타이머 알림을 표시할 수 없어요.');
});
}
button.onclick = async () => {
if (!supported()) {
describe('이 환경은 시스템 알림을 지원하지 않아요. iPhone에서는 Safari의 홈 화면에 웹을 추가해 주세요.');
return;
}
if (!enabled) {
let permission;
try { permission = await Notification.requestPermission(); }
catch { permission = 'denied'; }
if (permission !== 'granted') {
describe('브라우저에서 알림을 허용하면 알림창에 공부 상태를 보여줄 수 있어요.');
return;
}
}
enabled = !enabled;
localStorage.setItem('apex-web.preview:apex-timer-notifications', enabled ? 'on' : 'off');
status.hidden = true;
label();
sync(current);
};
label();
return sync;
}
return {mount};
})();
;
'use strict';
const ApexFocus = (() => {
const el = id => document.getElementById(id);
const formatDuration = ms => {
const seconds = Math.floor(ms / 1000);
if (seconds === 0) return '0분';
if (seconds < 60) return seconds + '초';
const minutes = Math.floor(seconds / 60);
const hours = Math.floor(minutes / 60);
return hours ? hours + '시간 ' + minutes % 60 + '분' : minutes + '분';
};
function mount(planner) {
const frame = el('stopwatchFrame');
const origin = window.location.origin;
const query = new URLSearchParams(location.search);
const native = window.parent === window ? window.ApexNativeFocus : null;
const embedded = Boolean(native) || (query.get('embedded') === '1' && window.parent !== window);
function sendToApp(message) {
if (native) native.postMessage(JSON.stringify(message));
else if (embedded) window.parent.postMessage(message, origin);
}
document.body.toggleAttribute('data-embedded', embedded);
const actual = new Map();
const panel = el('focusPanel');
const focusButton = el('focusMode');
let ready = false;
function setFocusMode(enabled) {
if (!frame.contentWindow.apexSetFocusMode?.(enabled)) return;
panel.toggleAttribute('data-focus-mode', enabled);
focusButton.setAttribute('aria-pressed', String(enabled));
focusButton.innerHTML = icon('expand',16)+(enabled ? '집중 화면 닫기' : '집중 화면');
el('plannerPanel').inert = enabled;
document.querySelector('.app-header').inert = enabled;
document.body.toggleAttribute('data-zen',enabled);
}
focusButton.onclick = () => setFocusMode(!panel.hasAttribute('data-focus-mode'));
window.addEventListener('keydown', event => {
if (event.key === 'Escape' && panel.hasAttribute('data-focus-mode')) setFocusMode(false);
});
let plansKey;
let activeStudy;
let measuredAt;
function renderHome() {
if (document.body.matches('[data-home],[data-mobile-panel=me]')) {
updateOverview(planner, studyBlocks, activeStudy, measuredAt);
}
}
const syncNotification = ApexTimerNotifications.mount(el('timerNotifications'), el('timerNotificationStatus'));
function renderFloatingTimer() {
el('jumpTimer').hidden = !activeStudy?.active || !planner.preferences().floating;
if (!activeStudy?.active) return;
const running = activeStudy.state === 'running';
const elapsed = activeStudy.active.elapsed + (running ? Math.max(0, Date.now() - measuredAt) : 0);
const seconds = Math.floor(elapsed / 1000);
const time = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
.map(value => String(value).padStart(2, '0')).join(':');
el('headerTimer').textContent = activeStudy.active.subject + ' · ' + time + (running ? '' : ' · 일시정지');
}
const eventId = (event, date) => event.id + '@' + date;
function currentPlans() {
const now = new Date();
const date = planner.dateKey(now);
const minute = now.getHours() * 60 + now.getMinutes();
const upcoming = planner.allPlans(now).filter(event =>
planner.kind(event) === 'timetable' && !planner.done(event, date));
const plans = upcoming.filter(event => event.start <= minute && minute < event.end)
.map(event => toPlan(event, date));
const next = plans.length ? null : upcoming.filter(event => event.start > minute)
.sort((a, b) => a.start - b.start)[0];
return {plans, nextPlan: next ? toPlan(next, date) : null};
}
function toPlan(event, date) {
const timed = planner.kind(event) === 'timetable';
return {
id: eventId(event, date),
subjectName: event.subject,
bookTitle: event.title,
lectureTitle: event.mode === 'book' ? event.detail : '',
lectureId: event.bookId ?? '',
plannedMinutes: timed ? event.end - event.start : 0,
startLabel: timed ? planner.clock(event.start) : '',
endLabel: timed ? planner.clock(event.end) : '',
lectureCompleted: planner.done(event, date),
};
}
const send = (type, data) => frame.contentWindow?.postMessage({type, ...data}, origin);
const actualFor = (event, date) => actual.get(eventId(event, date)) ?? 0;
const eventTime = (event, date) => '실제 ' + formatDuration(actualFor(event, date));
function refresh() {
renderFloatingTimer();
renderHome();
if (!ready) return;
const selection = currentPlans();
const palette = planner.colors();
const {hiddenSubjects} = planner.preferences();
const nextKey = JSON.stringify([selection,palette,hiddenSubjects]);
if (plansKey === nextKey) return;
plansKey = nextKey;
send('apex-plans', {...selection, palette, hiddenSubjects});
}
function showPanel(panel, notifyParent = true) {
document.body.toggleAttribute('data-home', panel === 'home');
el('quizPanel').hidden = panel !== 'quiz';
el('mePanel').hidden = panel !== 'me';
document.querySelectorAll('.dock button').forEach(item => item.setAttribute('aria-pressed',String(item.dataset.view===panel)));
if(panel==='planner') requestAnimationFrame(refreshPlannerLayout);
document.body.dataset.mobilePanel = panel;
if(panel==='me') renderHome();
if (panel === 'home') {
renderHome();
sizeMemo();
el('homePanel').scrollTop = 0;
el('homeTitle').focus({preventScroll:true});
}
if (panel === 'timer') frame.focus({preventScroll: true});
else if (panel === 'planner') el('plannerPanel').querySelector('h1').focus({preventScroll: true});
if (notifyParent) sendToApp({type:'apex-active-view', panel});
}
function selectPanel(view) {
if (!['home','planner','timer','quiz','me'].includes(view)) return;
if (panel.hasAttribute('data-focus-mode')) setFocusMode(false);
showPanel(view, false);
}
function prepareEditor(event) {
el('editorStudy').hidden = !event;
if (!event) return;
const date = planner.dateKey(planner.selectedDay());
const planned = planner.kind(event) === 'timetable' ? '계획 ' + formatDuration((event.end - event.start) * 60000) + ' · ' : '';
el('editorStudyMeta').textContent = planned + eventTime(event, date);
}
window.addEventListener('message', ({origin: sender, source, data}) => {
if (sender !== origin) return;
if (embedded && source === window.parent && data?.type === 'apex-select-view') {
selectPanel(data.panel);
return;
}
if (source !== frame.contentWindow) return;
if (data?.type === 'apex-ready') {
ready = true;
focusButton.hidden = false;
if (panel.hasAttribute('data-focus-mode')) setFocusMode(true);
updateStudy();
plansKey = undefined;
refresh();
}
if (data?.type === 'apex-close-focus') { setFocusMode(false); focusButton.focus(); }
if (data?.type === 'apex-show-planner') {selectPanel('planner');openToday();}
});
function studyBlocks(day) {
const midnight = new Date(day);
midnight.setHours(0,0,0,0);
const nextDay = new Date(midnight);
nextDay.setDate(nextDay.getDate()+1);
const localMinute = timestamp => {
const date = new Date(timestamp);
return date.getHours()*60+date.getMinutes()+date.getSeconds()/60;
};
return (activeStudy?.blocks ?? []).flatMap(block=>{
const start = Math.max(block.start,+midnight), end = Math.min(block.end,+nextDay);
if (end<=start) return [];
return [{...block, durationMs:end-start, start:localMinute(start), end:end===+nextDay?1440:localMinute(end),
detail:block.linked?'실제 공부':'계획 외', mode:'actual'}];
});
}
function updateStudy() {
if (!ready) return;
const study = frame.contentWindow.apexReadStoredStudy?.();
if (!study) return;
actual.clear();
for (const {eventId, duration} of study.records) {
if (eventId) actual.set(eventId, (actual.get(eventId) ?? 0) + duration);
}
const active = study.state !== 'idle';
el('jumpTimer').dataset.running = String(study.state === 'running');
activeStudy = study;
measuredAt = Date.now();
renderFloatingTimer();
syncNotification(study);
el('mobileTimer').hidden = !active;
renderHome();
planner.redraw();
}
window.addEventListener('storage', event => {
if (event.key === 'apex-web.preview:flutter.apex.study.snapshot.v1') updateStudy();
});
window.addEventListener('focus', refresh);
document.addEventListener('visibilitychange', () => {
if (!document.hidden) {
updateStudy();
refresh();
}
});
setInterval(refresh, 1000);
navigator.serviceWorker?.addEventListener('message', ({data}) => {
if (data?.type === 'apex-open-timer') showPanel('timer');
});
if(!ready && frame.contentWindow?.apexReadStoredStudy){
ready=true;focusButton.hidden=false;updateStudy();refresh();
}
const view = query.get('view');
selectPanel(view==='study'?'timer':view||'home');
for(const item of document.querySelectorAll('.dock button')) item.onclick = () => selectPanel(item.dataset.view);
el('brandHome').onclick = () => selectPanel('home');
el('homeOpenQuiz').onclick = () => {
selectPanel('quiz');
el('quizPanel').contentWindow?.apexOpenFromHome?.();
};
el('homeOpenStats').onclick = () => {
selectPanel('timer');
frame.contentWindow?.apexShowWeek?.();
};
el('studyAction').onclick = () => {
const expected=el('studyAction').dataset.state;
const changed=frame.contentWindow?.apexHomeToggle?.(expected,el('studyAction').dataset.session,el('homeSubject').value);
updateStudy();
el('homeStudyError').hidden=!!changed || activeStudy?.state!==expected;
if(changed && expected==='idle'){
selectPanel('timer');
frame.contentWindow.apexShowMeasure();
}
};
el('jumpTimer').onclick = el('homeOpenTimer').onclick = () => {
selectPanel('timer');
frame.contentWindow?.apexShowMeasure?.();
};
el('homeOpenPlanner').onclick = () => {selectPanel('planner'); openToday();};
el('meBooks').onclick = () => {selectPanel('planner'); el('openBooks').click();};
if (native) {
window.apexSelectFocusPanel = selectPanel;
sendToApp({type:'apex-focus-ready'});
}
return {refresh, prepareEditor, eventTime, actualFor, formatDuration, studyBlocks};
}
return {mount};
})();
;
const glyphs = {
pencil:'M4 15 17 2Q17.5 1.5 18.5 2.5L21 5Q21.5 5.5 21 6L8 19 2 21ZM4 15 8 19M14 5 18 9',
compose:'M13 4H5Q3 4 3 6V19Q3 21 5 21H18Q20 21 20 19V11M9 12 19 2 22 5 12 15 8 16ZM17 4 20 7',
home:'M3 10.2 11 3.5Q12 2.7 13 3.5L21 10.2V19Q21 21 19 21H15V14H9V21H5Q3 21 3 19Z',
quiz:'M4 4H9C8 0 15 0 14 4H19V9C24 8 24 15 19 14V20H14C15 16 8 16 9 20H3V14C7 15 7 8 3 9V4Z',
timer:'M9.5 2H14.5M12 2V5M18.5 7 20 5.5M12 13 15 9.5M20.25 13.25A8.25 8.25 0 1 1 3.75 13.25 8.25 8.25 0 1 1 20.25 13.25Z',
planner:'M6 5H18Q21 5 21 8V18Q21 21 18 21H6Q3 21 3 18V8Q3 5 6 5ZM7.5 3V7M16.5 3V7M3 10H21M8 14H9M12 14H13M8 17H9',
me:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM15.5 9a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM5 19Q12 10.5 19 19',
bell:'M9.8 20.5Q12 22.5 14.2 20.5M5.5 9A6.5 6.5 0 1 1 18.5 9Q18.5 13.5 20.3 16Q21 17.5 19 17.5H5Q3 17.5 3.7 16Q5.5 13.5 5.5 9Z',
gear:'M10 2.7H14L14.6 5 16 5.8 18.4 5 20.5 8.6 18.7 10.3V13.7L20.5 15.4 18.4 19 16 18.2 14.6 19 14 21.3H10L9.4 19 8 18.2 5.6 19 3.5 15.4 5.3 13.7V10.3L3.5 8.6 5.6 5 8 5.8 9.4 5ZM15.1 12A3.1 3.1 0 1 1 8.9 12 3.1 3.1 0 1 1 15.1 12Z',
peak:'M2 19 10 5 15 14 18 9 23 19ZM7 11 10 13 13 11',
chart:'M5 19V13M12 19V5M19 19V9',
play:'M7 5Q7 3.5 8.5 4.3L20 11.2Q21 12 20 12.8L8.5 19.7Q7 20.5 7 19Z',
pause:'M8 5V19M16 5V19',
stop:'M6 6H18V18H6Z',
chat:'M21 11C21 16 17 19 12 19Q10 19 8 18.5L3.5 20 4.8 16Q3 14 3 11C3 6 7 3 12 3S21 6 21 11ZM8 11H8.25M12 11H12.25M16 11H16.25',
plus:'M5 12H19M12 5V19',
book:'M12 6Q8 3 2 5V19Q8 17 12 20 16 17 22 19V5Q16 3 12 6V20',
expand:'M4 9V5Q4 4 5 4H9M15 4H19Q20 4 20 5V9M20 15V19Q20 20 19 20H15M9 20H5Q4 20 4 19V15',
flag:'M5 21V4Q8 2 12 4T20 4V14Q17 16 12 14T5 14',
check:'M3 12 9 18 21 6',
};
function icon(name,size=22){
return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(['play','stop'].includes(name)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+({chart:3.5,pause:4}[name]||1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[name]+'"/></svg>';
}
const tabPaths={
home:'M10.25 2.95a2.8 2.8 0 0 1 3.5 0l7.1 5.64a2.8 2.8 0 0 1 1 2.2v7.98a2.7 2.7 0 0 1-2.7 2.7h-4.24a.9.9 0 0 1-.91-.9V15a.8.8 0 0 0-.8-.8h-2.4a.8.8 0 0 0-.8.8v5.57a.9.9 0 0 1-.91.9H4.85a2.7 2.7 0 0 1-2.7-2.7v-7.98a2.8 2.8 0 0 1 1-2.2Z',
quiz:'M5 4h4.2a2.75 2.75 0 0 1 5.5 0H18a2 2 0 0 1 2 2v3.2a2.75 2.75 0 0 1 0 5.5V19a2 2 0 0 1-2 2h-3.6a2.8 2.8 0 1 0-5.6 0H5a2 2 0 0 1-2-2v-4.1a2.8 2.8 0 1 0 0-5.6V6a2 2 0 0 1 2-2Z',
timer:'M10 1h4a1.2 1.2 0 1 1 0 2.4h-4A1.2 1.2 0 1 1 10 1ZM12 4.5a9 9 0 1 0 .01 18.01A9 9 0 0 0 12 4.5Zm2.2 4.2a1.1 1.1 0 0 1 1.8 1.25l-3.12 4.32a1.1 1.1 0 0 1-1.76-1.3ZM18.9 4.35a1.1 1.1 0 0 1 1.55 0l.85.85a1.1 1.1 0 0 1-1.55 1.55l-.85-.85a1.1 1.1 0 0 1 0-1.55Z',
planner:'M6.5 4V3a1.2 1.2 0 1 1 2.4 0v1h6.2V3a1.2 1.2 0 1 1 2.4 0v1h1a3 3 0 0 1 3 3v11.3a3 3 0 0 1-3 3h-13a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3ZM5.3 8v1.8h13.4V8Zm1.3 4.1v2h2.2v-2Zm4.3 0v2h2.2v-2Zm4.3 0v2h2.2v-2Zm-8.6 3.8v2h2.2v-2Zm4.3 0v2h2.2v-2Z',
me:'M12 1.9a4.95 4.95 0 1 0 .01 9.91A4.95 4.95 0 0 0 12 1.9ZM3.1 19.5C3.8 15.7 7.1 13.4 12 13.4s8.2 2.3 8.9 6.1c.23 1.2-.7 2.2-2.1 2.2H5.2c-1.4 0-2.33-1-2.1-2.2Z'
};
function paintIcons(){
for (const el of document.querySelectorAll('[data-icon]')){
const path=el.closest('.dock')&&tabPaths[el.dataset.icon];
el.innerHTML=path?`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="${path}"/></svg>`:icon(el.dataset.icon,el.dataset.size||22);
}
}
function digital(ms){
const s=Math.floor(Math.max(0,ms)/1000);
return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');
}
function duration(ms){
const m=Math.floor(ms/60000), h=Math.floor(m/60);
return [h?h+'시간':'',m%60?m%60+'분':''].filter(Boolean).join(' ') || (ms>=1000?Math.floor(ms/1000)+'초':'0분');
}
;
'use strict';
const posts = [
['수능까지 공부 루틴 어떻게 잡고 있나요?', '저는 아침에 국어 지문을 읽고, 저녁에는 수학 오답을 정리해요. 여러분은 어떤 순서로 공부하나요?'],
['수학 기출 오답 정리하는 법', '틀린 이유를 한 줄로 적고, 해설을 덮은 뒤 다음 날 처음부터 다시 풀어봐요.'],
['쉬는 시간에 집중력 되찾는 방법', '휴식할 때는 자리에서 일어나 물을 마시고 잠깐 걸어요. 돌아오면 다음에 풀 문제부터 펼쳐 둬요.']
];
const countdownKey='apex-web.preview:apex-home-countdowns-v1';
function node(tag,text,cls=''){
const el=document.createElement(tag);
el.className=cls;
el.textContent=text;
return el;
}
function readJSON(key,fallback){
try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}
}
function daysLeft(day){
return Math.round((Date.parse(day.slice(0,10))-Date.parse(dateKey(new Date())))/86400000);
}
function showCountdown(){
const first=readJSON(countdownKey,[]).filter(d=>daysLeft(d.date)>=0).sort((a,b)=>a.date.localeCompare(b.date))[0];
$('ddayName').textContent=first?first.title:'';
$('dayCircle').textContent=first?(daysLeft(first.date)?'D-'+daysLeft(first.date):'D-day'):'D-day 설정';
}
function mountDays(){
let draft,editingDay;
const form=$('dayEdit');
function list(){
$('daysList').replaceChildren(...draft.map((d,i)=>{
const row=node('div','','flex');
const title=node('button',d.title,'plain');
title.append(node('small',d.date.slice(0,10),'muted'));
title.onclick=()=>edit(i);
const remove=node('button','삭제','danger');
remove.onclick=()=>{draft.splice(i,1);list();};
row.append(title,remove);
return row;
}));
form.hidden=true;
$('newDay').hidden=draft.length>=5;
$('saveDays').hidden=!draft.length && !readJSON(countdownKey,[]).length;
$('daysList').hidden=!draft.length;
}
function edit(i){
editingDay=i;
$('newDay').hidden=$('saveDays').hidden=$('daysList').hidden=true;
form.hidden=false;
$('eventName').value=draft[i]?.title||'';
$('eventDate').value=draft[i]?.date.slice(0,10)||dateKey(new Date());
$('eventName').focus();
}
$('dday').onclick=()=>{
draft=readJSON(countdownKey,[]);list();$('days').showModal();
if(!draft.length)edit(0);
};
$('newDay').onclick=()=>edit(draft.length);
$('cancelDay').onclick=()=>draft.length?list():$('days').close();
form.onsubmit=e=>{
e.preventDefault();
if(!$('eventName').value.trim())return $('eventName').focus();
draft[editingDay]={title:$('eventName').value.trim(),date:$('eventDate').value+'T00:00:00.000'};
list();
};
$('saveDays').onclick=()=>{
try{localStorage.setItem(countdownKey,JSON.stringify(draft));showCountdown();$('days').close();}
catch{$('dayError').textContent='이 브라우저에서 저장할 수 없어요.';$('dayError').hidden=false;}
};
showCountdown();
}
let memoDay, previousTasks;
const memoKey = day => 'apex-web.preview:apex-daily-note-v1:' + day;
function sizeMemo(){
const memo=$('dailyMemo');
if(!memo.clientWidth)return;
memo.style.height='auto';
memo.style.height=memo.scrollHeight+'px';
}
function loadMemo(day){
if(memoDay===day)return;
memoDay=day;
try{
$('dailyMemo').value=localStorage.getItem(memoKey(day))||'';
$('memoMessage').textContent='';
}catch{
$('memoMessage').textContent='메모를 불러올 수 없어요.';
}
sizeMemo();
}
function editToday(task=null){
const now=new Date();
if(dateKey(selected)!==dateKey(now))selectDay(now);
const minute=Math.ceil((now.getHours()*60+now.getMinutes())/10)*10;
openEditor(task?.start??Math.max(DAY_START,Math.min(DAY_END-preferences.duration,minute)),task,null,true);
if(!task)$('customTitle').focus({preventScroll:true});
}
function mountNotes(){
const memo=$('dailyMemo');
$('writeMemo').onclick=()=>{
memo.focus({preventScroll:true});
memo.scrollIntoView({block:'center'});
};
$('addTask').onclick=()=>editToday();
memo.onfocus=memo.onblur=sizeMemo;
window.addEventListener('resize',sizeMemo);
window.addEventListener('storage',e=>{
if(e.key===memoKey(memoDay)&&document.activeElement!==memo){
memo.value=e.newValue||'';
sizeMemo();
}
});
let messageTimeout;
memo.oninput=()=>{
sizeMemo();
clearTimeout(messageTimeout);
try{
if(memo.value)localStorage.setItem(memoKey(memoDay),memo.value);
else localStorage.removeItem(memoKey(memoDay));
$('memoMessage').textContent='저장됨';
messageTimeout=setTimeout(()=>$('memoMessage').textContent='',1400);
}catch{
$('memoMessage').textContent='메모를 저장할 수 없어요.';
}
};
}
const taskPreviewLimit=3;
let expandedDay=null;
function updateTaskPreview(){
const list=$('dailyTasks'),more=$('moreTasks');
const expanded=expandedDay===list.dataset.day;
const remaining=list.childElementCount-taskPreviewLimit;
more.hidden=list.hidden||remaining<=0;
more.textContent=expanded?'접기':Math.max(0,remaining)+'개 더 보기';
more.setAttribute('aria-expanded',String(expanded));
Array.from(list.children).forEach((li,index)=>li.hidden=!expanded&&index>=taskPreviewLimit);
}
function drawTasks(planner,tasks,day,minute){
const items=tasks.map(item=>{
const timed=planner.kind(item)==='timetable';
const done=planner.done(item,day);
const current=timed&&!done&&item.start<=minute&&minute<item.end;
return {item,done,current,timed,rank:done?3:current?0:timed&&item.start>minute?1:2};
});
const signature=JSON.stringify([day,items,planner.colors()]);
if(previousTasks===signature)return;
previousTasks=signature;
const list=$('dailyTasks');
if(list.dataset.day!==day||items.length<=taskPreviewLimit)expandedDay=null;
if(list.dataset.day!==day){
list.hidden=!items.some(entry=>!entry.timed&&!entry.done);
$('toggleTodos').setAttribute('aria-expanded',String(!list.hidden));
}else if(items.some(entry=>!entry.timed&&!Array.from(list.children).some(row=>row.dataset.id===entry.item.id))){
list.hidden=false;
$('toggleTodos').setAttribute('aria-expanded','true');
}
list.dataset.day=day;
const focusId=document.activeElement?.closest('#dailyTasks li')?.dataset.id;
const focusControl=document.activeElement?.tagName==='BUTTON'?'button':'input';
const completedCount=items.filter(entry=>entry.done).length;
$('doneCount').textContent=items.length?completedCount===items.length?'모두 완료':completedCount+'/'+items.length:'';
const rows=items.sort((a,b)=>a.rank-b.rank).map(({item,current,timed,done})=>{
const row=node('li','');
row.dataset.id=item.id;
const label=node('label','','task-check');
const check=node('input','');
check.type='checkbox';
check.checked=done;
check.setAttribute('aria-label',item.title+' 완료');
label.append(check);
check.onchange=()=>{
const ok=setTaskDone(item.id,day,check.checked);
$('taskWarning').hidden=ok;
if(!ok)check.checked=!check.checked;
else renderEvents();
};
row.classList.toggle('done',done);
row.classList.toggle('is-now',current);
const edit=node('button','','task-title');
const sample=item.title.startsWith('[예시] ');
const title=item.title.replace(/^\[예시\] /,'');
const text=node('span','','task-text');
const subject=node('span',item.subject,'subject-tag');
setColor(subject,item.subject);
text.append(node('span',title,'task-name'));
if(item.mode==='book'&&item.detail)text.append(node('small',item.detail,'range-info'));
const detail=node('span','','task-details');
detail.append(subject);
if(timed){
const time=node('time',clock(item.start)+'–'+clock(item.end));
time.dateTime=clock(item.start);
detail.append(time);
}
if(sample)detail.append(node('small','예시','sample-label'));
text.append(detail);
edit.append(text);
if(current){
edit.setAttribute('aria-current','time');
edit.append(node('span','진행 중','task-state'));
}
edit.onclick=()=>editToday(item);
row.append(label,edit);
return row;
});
if(!rows.length)rows.push(node('li','오늘 등록한 할 일이 없어요','empty-tasks'));
list.replaceChildren(...rows);
updateTaskPreview();
if(focusId){
const next=rows.find(r=>r.dataset.id===focusId&&!r.hidden);
(next?.querySelector(focusControl)||$('moreTasks')).focus({preventScroll:true});
}
}
function scheduleWindow(planner,now,minute,todayPlans){
const day=dateKey(now);
const entry=(item,date)=>item&&({item,date,done:planner.done(item,date)});
const current=todayPlans.find(t=>t.start<=minute&&minute<t.end&&!planner.done(t,day));
let previous=entry(todayPlans.filter(t=>t.end<=minute||(t.start<=minute&&planner.done(t,day))).at(-1),day);
let next=entry(todayPlans.find(t=>t.start>minute&&!planner.done(t,day)),day);
if(!previous){
const yesterday=shift(now,-1);
previous=entry(planner.allPlans(yesterday).filter(t=>planner.kind(t)==='timetable').at(-1),dateKey(yesterday));
}
if(!next){
const tomorrow=shift(now,1),key=dateKey(tomorrow);
next=entry(planner.allPlans(tomorrow).find(t=>planner.kind(t)==='timetable'&&!planner.done(t,key)),key);
}
return {previous,current:entry(current,day),next};
}
let lastSequence;
function drawSequence(planner,now,minute,plans,study){
const day=dateKey(now);
const {previous,current,next}=scheduleWindow(planner,now,minute,plans);
const elapsedSubject=!current&&study?.active?.subject;
const key=JSON.stringify([day,previous,current,next,elapsedSubject,study?.state,planner.colors()]);
if(lastSequence===key)return;
lastSequence=key;
const container=$('studySequence');
const focused=container.contains(document.activeElement)?document.activeElement.closest('[data-slot]')?.dataset.slot:null;
function makeSlot(which,caption,entry){
const main=which==='now';
const item=entry?.item;
const row=node('div','','slot-row '+which);
row.dataset.slot=which;
const copy=node(item?'button':'div','','slot-copy');
const title=item?.title.replace(/^\[예시\] /,'');
const sample=item?.title.startsWith('[예시] ');
if(item){
copy.type='button';
copy.onclick=()=>{
if(day!==entry.date)selectDay(parseScheduleDay(entry.date));
else if(dateKey(selected)!==day)selectDay(now);
openEditor(item.start,item,null,true);
};
copy.setAttribute('aria-label',caption+' '+(entry.date===day?'':which==='previous'?'어제 ':'내일 ')+
item.subject+' '+item.title+' '+clock(item.start)+'–'+clock(item.end)+(entry.done?' 완료':'')+' 일정 수정');
}
if(main){
if(!item){
const active=elapsedSubject&&(study.state==='paused'?' 일시정지':' 공부 중');
copy.append(node('strong',elapsedSubject?elapsedSubject+active:'지금 예정된 일정 없음','now-name'));
if(elapsedSubject)copy.append(node('span','시간표 외 공부','slot-meta'));
else if(!plans.length&&!next){
const add=node('button','시간표에 추가','plain home-link');
add.onclick=()=>{editToday();chooseEntryType('timetable');};
copy.append(add);
}
}else{
copy.setAttribute('aria-current','time');
const meta=node('span','','slot-meta');
const subject=node('span',item.subject,'subject-tag');
setColor(subject,item.subject);
meta.append(subject,node('span',clock(item.start)+'–'+clock(item.end)));
if(sample)meta.append(node('span','예시','sample-label'));
copy.append(node('strong',title,'now-name'));
if(item.mode==='book'&&item.detail)copy.append(node('small',item.detail,'range-info'));
copy.append(meta);
}
row.append(copy);
if(item){
const label=node('label','','task-check');
const check=node('input','');
check.type='checkbox';
check.setAttribute('aria-label','지금 할 공부 완료');
check.onchange=()=>{
const ok=setTaskDone(item.id,day,check.checked);
$('taskWarning').hidden=ok;
if(!ok)check.checked=false;
else renderEvents();
};
label.append(check);
row.append(label);
}
}else{
copy.append(node('span',caption,'slot-label'));
if(item){
const prefix=item.title.replace(/^\[예시\] /,'').startsWith(item.subject)?'':item.subject+' · ';
const name=node('span',prefix+title,'slot-title');
if(entry.done){name.classList.add('finished');name.prepend('✓ ');}
const time=node('time',(day===entry.date?'':which==='previous'?'어제 ':'내일 ')+clock(item.start));
copy.append(name,time);
copy.title=item.title+' '+clock(item.start)+'–'+clock(item.end);
}else copy.append(node('span','일정 없음','slot-title'));
row.append(copy);
}
return row;
}
container.replaceChildren(makeSlot('previous','이전',previous),makeSlot('now','지금',current),makeSlot('next','다음',next));
if(focused)container.querySelector('[data-slot="'+focused+'"] button')?.focus({preventScroll:true});
}
function mountWatch(){
const ticks=$('watchTicks');
for(let i=0;i<60;i++){
const mark=document.createElementNS(ticks.namespaceURI,'path');
mark.setAttribute('d',i%5?'M0 -34V-33':'M0 -34V-29');
mark.setAttribute('stroke-width',i%5?'1.15':'2.65');
if(i%5===0)mark.setAttribute('stroke','#454f60');
mark.setAttribute('transform','rotate('+i*6+')');
ticks.append(mark);
}
$('homeSubject').onchange=()=>setColor($('homeSubjectDot'),$('homeSubject').value);
}
let lastSubjectOptions, lastStudyStatus;
function renderStartControls(planner,study,tasks,date,minute){
const pick=$('homeSubject');
const current=tasks.find(t=>planner.kind(t)==='timetable'&&t.start<=minute&&minute<t.end&&!planner.done(t,date));
const subjects=ApexSubjects.names.filter(n=>!planner.preferences().hiddenSubjects.includes(n)||current?.subject===n);
const key=JSON.stringify([subjects,current?.id,current?.subject,date]);
if(key!==lastSubjectOptions){
lastSubjectOptions=key;
const old=pick.value;
pick.replaceChildren(...subjects.map(n=>new Option(n,n)));
pick.value=current?.subject||(subjects.includes(old)?old:subjects[0]);
}
setColor($('homeSubjectDot'),pick.value);
const state=study?.state;
const status=[state,study?.active?.subject,study?.active?.id].join(':');
if(status===lastStudyStatus)return;
lastStudyStatus=status;
const running=state==='running', active=!!study?.active;
$('timeHeading').textContent=active?'오늘 누적 · '+study.active.subject+(running?' 공부 중':' 일시정지'):'오늘 공부시간';
$('timeHeading').classList.toggle('active-label',active);
$('subjectPick').hidden=active;
$('homeOpenTimer').hidden=!active;
$('startLabel').textContent=running?'일시정지':active?'계속하기':'공부 시작';
$('studyAction').dataset.state=state||'';
$('studyAction').dataset.session=study?.active?.id||'';
$('studyAction').disabled=!study;
$('actionIcon').innerHTML=icon(running?'pause':'play',17);
}
function mountOverview(){
mountNotes();
mountWatch();
$('toggleTodos').onclick=()=>{
const list=$('dailyTasks');
list.hidden=!list.hidden;
$('toggleTodos').setAttribute('aria-expanded',String(!list.hidden));
updateTaskPreview();
};
$('moreTasks').onclick=()=>{
const day=$('dailyTasks').dataset.day;
expandedDay=expandedDay===day?null:day;
updateTaskPreview();
if(!expandedDay)$('moreTasks').scrollIntoView({block:'nearest'});
};
paintIcons();
mountDays();
for(const button of document.querySelectorAll('[data-close]'))button.onclick=()=>button.closest('dialog').close();
function read(title,...content){
$('readerTitle').textContent=title;
$('readerBody').replaceChildren(...content);
if(!$('reader').open)$('reader').showModal();
}
posts.forEach(([title,body])=>{
const b=node('button',title);
b.onclick=()=>read('커뮤니티',node('h3',title),node('p',body));
$('postList').append(b);
});
$('browsePosts').onclick=()=>read('커뮤니티',...posts.map(([title,body])=>{
const card=node('article','');
card.append(node('h3',title),node('p',body));
return card;
}));
$('alerts').onclick=()=>{
const today=plansFor(new Date(),'timetable').filter(item=>item.reminderMinutes!=null && item.reminderMinutes!=='');
const lines=today.map(item=>node('p',clock(item.start)+' · '+item.title+' · '+item.reminderMinutes+'분 전'));
const action=node('button','알림 설정','soft');
action.onclick=()=>{$('reader').close();$('openSettings').click();$('settingsTimerTab').click();};
read('알림',...(lines.length?lines:[node('p','오늘 설정한 일정 알림이 없어요.','muted')]),action);
};
for(const [from,to] of [['meDays','dday'],['meAlerts','alerts'],['meSettings','openSettings']])$(from).onclick=()=>$(to).click();
}
let lastOverview,plannerOpened=false;
function refreshPlannerLayout(){
if(scrollingDates())centerSelectedDate();
if(!plannerOpened&&plan==='timetable'&&!compactView(step)){
scroller.scrollTop=2*hourHeight();
plannerOpened=true;
}
renderEvents(true);
}
function openToday(){
selectDay(new Date());
if(plan==='timetable'&&!compactView(step)){
const now=new Date(), m=now.getHours()*60+now.getMinutes();
const timed=plansFor(now,'timetable');
const item=timed.find(e=>e.end>m)||timed.at(-1);
requestAnimationFrame(()=>{scroller.scrollTop=Math.max(0,((item?.start??m)-DAY_START-60)/60)*hourHeight();});
}
}
function updateOverview(planner, blocks,study,at){
const now=new Date(),day=dateKey(now),m=now.getHours()*60+now.getMinutes();
const weekStart=monday(now);
const sum=d=>blocks(d).reduce((n,b)=>n+b.durationMs,0);
const week=Array.from({length:7},(_,i)=>sum(shift(weekStart,i)));
const index=(now.getDay()+6)%7;
if(study?.active){
const spans=[...study.liveBlocks];
if(study.state==='running')spans.push({start:at,end:Math.max(at,+now)});
for(const {start,end} of spans){
week.forEach((_,j)=>{
const startOfDay=shift(weekStart,j);startOfDay.setHours(0,0,0,0);
week[j]+=Math.max(0,Math.min(end,+shift(startOfDay,1))-Math.max(start,+startOfDay));
});
}
}
const total=week.reduce((n,v)=>n+v,0);
$('homeActual').textContent=digital(week[index]);
$('meToday').textContent=digital(week[index]);
const totalText=duration(total);
$('meWeek').textContent=$('homeWeekTotal').textContent=totalText;
$('homeWeekTotal').classList.toggle('full-length',totalText.length>=7);
$('watchHand').setAttribute('transform','rotate('+6*Math.floor(week[index]/1000%60)+')');
const tasks=planner.allPlans(now);
loadMemo(day);
drawTasks(planner,tasks,day,m);
renderStartControls(planner,study,tasks,day,m);
const plans=tasks.filter(e=>planner.kind(e)==='timetable');
drawSequence(planner,now,m,plans,study);
const planned=plans.reduce((n,e)=>n+(e.end-e.start)*60000,0);
const percent=planned?Math.floor(100*week[index]/planned):0;
$('homePlanned').textContent=planned?'계획 '+duration(planned):'오늘 계획 없음';
$('homeGoalPercent').textContent=planned?percent+'% 달성':'';
$('watchArc').setAttribute('stroke-dasharray',Math.min(percent,100)+' 100');
const quiz=readJSON('apex-web.preview:apex-quiz-korean-grammar-v1',{});
const key=JSON.stringify([day,m,plans,week.map(n=>Math.floor(n/1000)),quiz.altitude,quiz.set,readJSON(countdownKey,[])]);
if(key===lastOverview)return;
lastOverview=key;
showCountdown();
$('homeTitle').replaceChildren(dateHeadingFormat.format(now),' ',node('span',weekdayFormat.format(now)));
const date=d=>(d.getMonth()+1)+'.'+d.getDate();
$('weekRange').textContent=date(weekStart)+' – '+date(shift(weekStart,6));
const max=Math.max(1,...week);
$('homeWeekBars').replaceChildren(...week.map((ms,i)=>{
const li=node('li','',i===index?'current':'');
const track=node('div','','track');
const fill=node('div','');
fill.style.height=(100*ms/max)+'%';track.append(fill);
li.append(track,node('span',weekDays[i]));
li.title=weekDays[i]+'요일 '+duration(ms);
li.setAttribute('aria-label',li.title);
return li;
}));
$('altitude').textContent=(quiz.altitude||0).toLocaleString('ko-KR')+'m';
$('climb').value=quiz.altitude||0;
const ongoing=quiz.set&&!quiz.set.finished;
$('quizTitle').textContent=ongoing?'퀴즈 이어 풀기':'퀴즈 풀기';
const topic=ongoing&&quiz.set.review?'오답 복습':'언매 · 문법 OX';
$('quizNote').textContent=topic+(ongoing?' · '+(quiz.set.index+1)+'/'+quiz.set.order.length:'');
}
;
'use strict';
function newScheduleId() {
return globalThis.crypto?.randomUUID?.() ?? Date.now()+'-'+Math.random();
}
function parseScheduleDay(value) {
return new Date(value+'T12:00:00');
}
function syncCopyPageControl() {
$('copyPagesControl').hidden = !copying || mode !== 'book' || $('range').value !== 'pages';
}
function nextSchedulePages(event, limit) {
const first = event.lastPage + 1;
const last = first + (event.lastPage - event.firstPage);
return Number.isInteger(first) && Number.isInteger(last) &&
last >= first && (!limit || last <= limit) ? [first,last] : [];
}
function updateCopyPages() {
const useNext = $('copyPages').value === 'next';
const [first,last] = useNext ? nextSchedulePages(editing, Number($('lastPage').max)) : [];
$('firstPage').value = first ?? '';
$('lastPage').value = last ?? '';
$('error').hidden = true;
if (useNext && !last) {
$('copyPages').value = 'manual';
fail('같은 분량의 다음 페이지가 없어요. 페이지를 직접 입력해주세요.');
}
}
function scheduleDropStart(top, height, pointerY, grabOffset, duration) {
const minute = DAY_START + (pointerY - top - grabOffset) * 60 / height;
const latest = Math.floor((DAY_END - duration) / TIME_PICKER_STEP) * TIME_PICKER_STEP;
return Math.max(DAY_START, Math.min(latest, Math.round(minute / TIME_PICKER_STEP) * TIME_PICKER_STEP));
}
function bindScheduleHold(element, event, day, track) {
let gesture, timer, held, preview;
if (track) element.dataset.draggable = '';
function clear() {
clearTimeout(timer);
preview?.remove();
preview = null;
gesture = null;
}
function destination(pointer) {
const target = document.elementFromPoint(pointer.clientX, pointer.clientY);
const column = step === 'week'
? target?.closest('.week-column[data-schedule-date]')
: target?.closest('#grid') && track;
if (!column || !scroller.contains(column)) return null;
const date = column.dataset.scheduleDate ?? dateKey(day);
if (event.repeat?.length && date !== dateKey(day)) return null;
const start = scheduleDropStart(column.getBoundingClientRect().top, hourHeight(),
pointer.clientY, gesture.grabOffset, event.end-event.start);
return {date,start};
}
element.addEventListener('pointerdown', pointer => {
if (!pointer.isPrimary || pointer.button !== 0) return;
if (track) pointer.stopPropagation();
held = false;
gesture = {id:pointer.pointerId, x:pointer.clientX, y:pointer.clientY,
grabOffset:pointer.clientY-element.getBoundingClientRect().top, moved:false};
timer=setTimeout(()=>beginDrag(pointer),500);
});
function beginDrag(pointer){
held=true;
if(!track){openScheduleMove(event,day);return;}
element.setPointerCapture(pointer.pointerId);
preview=document.createElement('div');
preview.className='schedule-drag-preview';
preview.setAttribute('aria-hidden','true');
preview.textContent=event.title;
preview.style.left=pointer.clientX+'px';
preview.style.top=pointer.clientY+'px';
document.body.append(preview);
}
element.addEventListener('pointermove', pointer => {
if (!gesture || pointer.pointerId !== gesture.id) return;
const moved = Math.hypot(pointer.clientX-gesture.x,pointer.clientY-gesture.y)>8;
if(!held){
if(!moved)return;
if(pointer.pointerType!=='mouse'||!track){clear();return;}
clearTimeout(timer);
beginDrag(pointer);
}
if (!track || !preview) return;
pointer.stopPropagation();
gesture.moved ||= moved;
const drop = destination(pointer);
preview.style.left = pointer.clientX+'px';
preview.style.top = pointer.clientY+'px';
preview.textContent = drop
? event.title+' · '+clock(drop.start)+'–'+clock(drop.start+event.end-event.start)
: '시간표 안에 놓아 주세요';
});
element.addEventListener('pointerup', pointer => {
if (gesture && held && track) {
if (!gesture.moved) openScheduleMove(event,day);
else {
const drop = destination(pointer);
if (drop) moveSchedule(event,dateKey(day),drop.date,drop.start,true);
}
}
clear();
});
element.addEventListener('pointercancel',clear);
element.addEventListener('lostpointercapture',clear);
element.addEventListener('pointerleave',()=>{if(!held)clear();});
element.addEventListener('contextmenu', pointer => pointer.preventDefault());
element.addEventListener('click', pointer => {
if (held && pointer.detail) pointer.stopImmediatePropagation();
held = false;
},true);
}
function scheduleDatesOverlap(first, second) {
const firstWeek=first.repeat??[], secondWeek=second.repeat??[];
if(firstWeek.length&&secondWeek.length){
return firstWeek.some(day=>secondWeek.includes(day));
}
if(!firstWeek.length&&!secondWeek.length)return first.day===second.day;
const [series, single]=firstWeek.length?[first,second]:[second,first];
const weekday=(parseScheduleDay(single.day).getDay()+6)%7;
return single.day>=series.day&&series.repeat.includes(weekday);
}
function findScheduleConflict(proposed) {
if(kind(proposed)!=='timetable')return undefined;
return events.find(existing=>existing.id!==proposed.id&&kind(existing)==='timetable'
&& proposed.start<existing.end&&existing.start<proposed.end
&& scheduleDatesOverlap(proposed,existing));
}
function nextFreeScheduleTime(proposed) {
const duration=proposed.end-proposed.start;
const first=Math.ceil((proposed.start+1)/TIME_PICKER_STEP)*TIME_PICKER_STEP;
for(let start=first;start+duration<=DAY_END;start+=TIME_PICKER_STEP){
const candidate={...proposed,start,end:start+duration};
if(!findScheduleConflict(candidate))return candidate;
}
return null;
}
function offerScheduleTime(buttonId, errorId, proposed, apply) {
const button=$(buttonId), error=$(errorId);
const next=nextFreeScheduleTime(proposed);
button.hidden=!next;
if(!next){
error.textContent+=' 이 날에는 이후에 같은 길이의 빈 시간이 없어요.';
return;
}
button.textContent=clock(next.start)+'–'+clock(next.end)+' 사용';
button.onclick=()=>{
apply(next);
button.hidden=true;
error.hidden=true;
};
}
function scheduleConflictMessage(event) {
return '「'+event.title+'」('+clock(event.start)+'–'+clock(event.end)+') 일정과 겹쳐요. 다른 시간을 선택해 주세요.';
}
function moveSchedule(event, occurrence, destination, start, selectForResize = false) {
const current=events.find(item=>item.id===event.id);
if(!current)return false;
const repeat=Boolean(current.repeat?.length);
const end=start+current.end-current.start;
const date=repeat?current.day:destination;
if(!date||!Number.isInteger(start)||start<DAY_START||end>DAY_END)return false;
const conflict=findScheduleConflict({...current,start,end,day:date});
if(conflict){
const message=scheduleConflictMessage(conflict);
if(!$('moveDialog').open){
openScheduleMove(current,parseScheduleDay(repeat?occurrence:date));
$('moveStart').value=String(start);
}
$('moveError').textContent=message;
$('moveError').hidden=false;
offerScheduleTime('moveSuggestion','moveError',{...current,start,end,day:date},next=>{
$('moveStart').value=String(next.start);
$('moveStart').focus();
});
return false;
}
const transferred=!repeat&&date!==current.day&&completed[event.id]?.[current.day];
const previouslyCompleted=completed[event.id]?.[date];
if(transferred){
completed[event.id][date]=true;
delete completed[event.id][current.day];
}
const previousDay=current.day;
const nextEvents=events.map(item=>item.id===current.id?{...current,start,end,day:date}:item);
if(!save(nextEvents)){
if(transferred){
completed[event.id][previousDay]=true;
if(previouslyCompleted===undefined)delete completed[event.id][date];
else completed[event.id][date]=previouslyCompleted;
}
announce('일정 이동을 저장하지 못했어요.');
return false;
}
const visibleDay=repeat?occurrence:date;
if(selectForResize)scheduleResize={id:current.id, day:visibleDay};
selectDay(parseScheduleDay(visibleDay));
announce(selectForResize?'일정을 옮겼어요. 흰색 점을 끌어 길이를 조절할 수 있어요.':'일정을 옮겼어요.');
return true;
}
let scheduleResize, scheduleResizeInProgress=false;
function clearScheduleResize() {
scheduleResize=null;
document.querySelectorAll('.schedule-resize-handle').forEach(handle=>handle.remove());
}
document.addEventListener('pointerdown', pointer=>{
if(scheduleResize && !pointer.target.closest?.('.schedule-resize-handle'))clearScheduleResize();
},true);
function resizeScheduleRange(event, edge, delta) {
const time=Math.round((event[edge]+delta)/TIME_PICKER_STEP)*TIME_PICKER_STEP;
const minimum=Math.min(TIME_PICKER_STEP,event.end-event.start);
return edge==='start'
? {start:Math.max(DAY_START,Math.min(event.end-minimum,time)),end:event.end}
: {start:event.start,end:Math.min(DAY_END,Math.max(event.start+minimum,time))};
}
function saveScheduleResize(event, range) {
const current=events.find(item=>item.id===event.id);
if(!current||current.start!==event.start||current.end!==event.end||current.day!==event.day)return;
const candidate={...current,...range};
const conflict=findScheduleConflict(candidate);
if(conflict)announce(scheduleConflictMessage(conflict));
else if(save(events.map(item=>item.id===candidate.id?candidate:item))){
announce(candidate.repeat?.length?'반복 일정 전체의 길이를 바꿨어요.':'일정 길이를 바꿨어요.');
}else announce('일정 길이 변경을 저장하지 못했어요.');
}
function scheduleResizeHandles(block, event, day, height, left, right, minHeight) {
if(scheduleResize?.id!==event.id||scheduleResize.day!==dateKey(day))return [];
const handles=['start','end'].map(edge=>{
const handle=document.createElement('button');
handle.type='button';
handle.className='schedule-resize-handle';
handle.dataset.edge=edge;
handle.style.left=edge==='start'?'calc('+right+'% - 15px)':'calc('+left+'% + 12px)';
handle.setAttribute('aria-label',event.title+' '+(edge==='start'?'시작':'종료')+' 시간 조절');
handle.title=(edge==='start'?'시작':'종료')+' 시간 조절';
let gesture;
function finish(commit){
if(!gesture)return;
const {range}=gesture;
gesture.preview.remove();
gesture=null;
scheduleResizeInProgress=false;
if(commit&&range&&(range.start!==event.start||range.end!==event.end))saveScheduleResize(event,range);
renderEvents();
}
handle.addEventListener('pointerdown',pointer=>{
if(!pointer.isPrimary||pointer.button!==0)return;
pointer.stopPropagation();
handle.setPointerCapture(pointer.pointerId);
const preview=document.createElement('div');
preview.className='schedule-drag-preview';
preview.setAttribute('aria-hidden','true');
gesture={id:pointer.pointerId,y:pointer.clientY,scroll:scroller.scrollTop,preview,range:null};
scheduleResizeInProgress=true;
document.body.append(preview);
showPreview(pointer,event);
});
function showPreview(pointer, range){
gesture.preview.style.left=pointer.clientX+'px';
gesture.preview.style.top=pointer.clientY+'px';
gesture.preview.textContent=clock(range.start)+'–'+clock(range.end);
}
handle.addEventListener('pointermove',pointer=>{
if(gesture?.id!==pointer.pointerId)return;
pointer.stopPropagation();
const delta=(pointer.clientY-gesture.y+scroller.scrollTop-gesture.scroll)*60/height;
if(!gesture.range&&Math.abs(pointer.clientY-gesture.y)<2)return;
gesture.range=resizeScheduleRange(event,edge,delta);
layout(gesture.range);
showPreview(pointer,gesture.range);
});
handle.addEventListener('pointerup',pointer=>{if(gesture?.id===pointer.pointerId)finish(true);});
handle.addEventListener('pointercancel',()=>finish(false));
handle.addEventListener('lostpointercapture',()=>finish(false));
handle.addEventListener('keydown',key=>{
if(key.key==='Escape'){
key.preventDefault();
block.focus();
clearScheduleResize();
return;
}
if(key.key!=='ArrowUp'&&key.key!=='ArrowDown')return;
key.preventDefault();
const range=resizeScheduleRange(event,edge,key.key==='ArrowDown'?TIME_PICKER_STEP:-TIME_PICKER_STEP);
if(range.start!==event.start||range.end!==event.end)saveScheduleResize(event,range);
const container=block.parentElement;
renderEvents();
const root=container?.isConnected?container:scroller;
root.querySelector('.schedule-resize-handle[data-edge="'+edge+'"]')?.focus({preventScroll:true});
});
return handle;
});
function layout(range){
const top=(range.start-DAY_START)*height/60;
const size=Math.min((DAY_END-range.start)*height/60,Math.max(minHeight,(range.end-range.start)*height/60));
block.style.top=top+'px';
block.style.height=size+'px';
const lastHandlePosition=DAY_HOURS*height-12;
for(const handle of handles){
const edgePosition=handle.dataset.edge==='start'?top:top+size;
handle.style.top=Math.max(12,Math.min(lastHandlePosition,edgePosition))+'px';
}
}
layout(event);
return handles;
}
let scheduleMove;
function openScheduleMove(event, day) {
if ($('moveDialog').open) return;
scheduleMove = {event, day:dateKey(day)};
$('moveError').hidden=true;
$('moveSuggestion').hidden=true;
$('moveDate').value = scheduleMove.day;
const repeated = Boolean(event.repeat?.length);
$('moveDate').disabled = repeated;
$('moveHelp').textContent = repeated
? '반복 일정은 모든 회차의 시작 시간을 함께 옮겨요. 공부 시간은 유지돼요.'
: '공부 시간과 교재, 페이지, 알림을 그대로 유지해요.';
const duration = event.end - event.start, times = new Set([event.start]);
for(let time=DAY_START;time<=DAY_END-duration;time+=TIME_PICKER_STEP) times.add(time);
$('moveStart').replaceChildren(...[...times].sort((a,b)=>a-b).map(time=>new Option(clock(time),time)));
$('moveStart').value = String(event.start);
$('moveDialog').showModal();
}
function renderScheduleSearch() {
const query=$('eventQuery').value.trim().toLocaleLowerCase();
const terms=query.split(/\s+/);
const matches=query ? events.filter(event=>
terms.every(term=>[event.title,event.subject,event.detail,event.selection]
.some(value=>String(value??'').toLocaleLowerCase().includes(term)))) : [];
const results=$('searchResults');
const message=document.createElement('p');
message.textContent=query?(matches.length+'개 일정'):'과목, 교재 이름이나 공부 범위를 입력해 주세요.';
results.replaceChildren(message);
for(const event of matches.sort((a,b)=>b.day.localeCompare(a.day)||(a.start??0)-(b.start??0))){
const row=document.createElement('button');
row.type='button';
row.className='agenda-row';
row.textContent=event.day+' · '+event.subject+' · '+event.title+
(event.detail&&event.detail!==event.subject?' · '+event.detail:'')+
(event.repeat?.length?' · 매주 반복':'');
row.onclick=()=>{
$('searchDialog').close();
switchPlan(kind(event));
selectDay(parseScheduleDay(event.day));
openEditor(event.start,event);
};
results.append(row);
}
}
async function allowScheduleReminder(){
if(!('Notification' in window)||!navigator.serviceWorker)return false;
try{
const permission=Notification.permission==='default'?await Notification.requestPermission():Notification.permission;
if(permission!=='granted')return false;
await navigator.serviceWorker.register('timer-worker.js');
return true;
}catch{return false;}
}
let checkingReminders=false;
async function checkScheduleReminders(){
if(checkingReminders||!('Notification' in window)||Notification.permission!=='granted'||!navigator.serviceWorker)return;
const now=new Date();
const due=[];
for(const day of [now,shift(now,1)]){
for(const event of plansFor(day,'timetable')){
if(!event.reminderMinutes||completed[event.id]?.[dateKey(day)])continue;
const starts=parseScheduleDay(dateKey(day));
starts.setHours(0,event.start,0,0);
if(now<starts&&starts-now<=event.reminderMinutes*60000)due.push({day,event});
}
}
if(!due.length)return;
checkingReminders=true;
try{
let registration=await navigator.serviceWorker.getRegistration();
if(!registration?.active){
await navigator.serviceWorker.register('timer-worker.js');
registration=await navigator.serviceWorker.ready;
}
const key='apex-web.preview:apex-sent-schedule-reminders';
const sent=JSON.parse(localStorage.getItem(key)??'{}');
for(const id of Object.keys(sent))if(sent[id]<Date.now()-2*86400000)delete sent[id];
for(const {day,event} of due){
const tag='apex-schedule:'+event.id+':'+dateKey(day)+':'+event.start;
if(sent[tag])continue;
await registration.showNotification('공부 시작 전 알림',{
tag,body:clock(event.start)+' · '+event.title,
data:{url:new URL('?view=planner',document.baseURI).href}
});
sent[tag]=Date.now();
localStorage.setItem(key,JSON.stringify(sent));
}
}catch{}finally{checkingReminders=false;}
}
function mountAgendaTools(){
$('searchEvents').onclick=()=>{renderScheduleSearch();$('searchDialog').showModal();$('eventQuery').focus();};
$('closeSearch').onclick=()=>$('searchDialog').close();
$('eventQuery').oninput=renderScheduleSearch;
$('copyEvent').onclick=()=>{
if(!editing)return;
copying=true;
$('editorSuggestion').hidden=true;
$('editorTitle').textContent='일정 복제';
$('remove').hidden=$('copyEvent').hidden=$('moveEvent').hidden=true;
$('copyDateControl').hidden=false;
$('copyDate').value=dateKey(shift(selected,1));
for(const control of $('repeatDays').querySelectorAll('input'))control.checked=false;
$('repeatHint').textContent='복제할 일정의 반복 요일을 선택할 수 있어요.';
syncCopyPageControl();
if(!$('copyPagesControl').hidden){$('copyPages').value='next';updateCopyPages();}
};
$('copyPages').onchange=updateCopyPages;
$('moveEvent').onclick=()=>{if(editing){editor.close();openScheduleMove(editing,selected);}};
for(const id of ['moveDate','moveStart'])$(id).onchange=()=>{
$('moveSuggestion').hidden=true;
$('moveError').hidden=true;
};
$('closeMove').onclick=()=>$('moveDialog').close();
$('moveForm').onsubmit=submit=>{
submit.preventDefault();
const {event,day}=scheduleMove;
if(moveSchedule(event,day,$('moveDate').value,Number($('moveStart').value)))$('moveDialog').close();
};
setInterval(checkScheduleReminders,15000);
window.addEventListener('focus',checkScheduleReminders);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkScheduleReminders();});
navigator.serviceWorker?.addEventListener('message',({data})=>{
if(data?.type==='apex-open-planner')$('showPlanner').click();
});
checkScheduleReminders();
}
;
'use strict';
const sampleBooks = [
{id:'reading',subject:'국어',title:'수능 국어 독서',pages:240,units:['인문·예술','사회·문화','과학·기술'],themes:['비문학 구조','자료 해석','내용 일치']},
{id:'math',subject:'수학',title:'미적분 유형 연습',pages:312,units:['수열의 극한','미분법','적분법'],themes:['그래프 개형','접선의 방정식','넓이 계산']},
{id:'english',subject:'영어',title:'수능 영어 독해',pages:196,units:['빈칸 추론','문장 삽입','글의 순서'],themes:['논리 연결어','어휘 복습','시간 제한 풀이']}
];
const $ = id => document.getElementById(id);
const dateKey = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const shift = (d,n) => {const result=new Date(d);result.setDate(d.getDate()+n);return result;};
const monday = d => shift(d,-((d.getDay()+6)%7));
const clock = m => String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const dateHeadingFormat=new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric'});
const weekdayFormat=new Intl.DateTimeFormat('ko-KR',{weekday:'long'});
const dateFormat = new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric',weekday:'long'});
const weekDays = ['월','화','수','목','금','토','일'];
const storageKey = 'apex-web.preview:apex-focus-planner-v1';
const bookStorageKey = 'apex-web.preview:apex-focus-books-v1';
let books = [...loadCustomBooks(), ...sampleBooks];
const scroller=$('scroller'), grid=$('grid'), editor=$('editor');
let scheduleLayer='planned';
const zoomLevels = ['week', 'overview', 60, 10];
let copying=false;
const DAY_START=6*60, DAY_END=24*60, DAY_HOURS=(DAY_END-DAY_START)/60;
const TIME_PICKER_STEP=10;
const defaultColors = ApexSubjects.defaults;
let preferences=ApexPreferences.read();
let selected = new Date(), step = preferences.view, lastDetailHour = 0, mode = 'book', editing = null, storageAvailable = true;
let events = [], completed = {}, colors = {...defaultColors}, plan = 'timetable';
let sampleWeekAdded = false;
function readSaved(restorePlan = false) {
try {
const saved = JSON.parse(localStorage.getItem(storageKey));
events = Array.isArray(saved) ? saved : Array.isArray(saved?.events) ? saved.events : [];
events=events.map(event=>({...event,subject:ApexSubjects.normalize(event.subject)}));
sampleWeekAdded = saved?.sampleWeekAdded === true;
completed = saved?.completed ?? {};
colors = ApexSubjects.palette(saved?.colors);
if(restorePlan && saved?.plan==='checklist')plan='checklist';
storageAvailable=true;
} catch {storageAvailable=false;}
}
readSaved(true);
const kind = event => event.plan ?? 'timetable';
function plansFor(day, type=plan){
const key=dateKey(day), weekday=(day.getDay()+6)%7;
return events.filter(event=>kind(event)===type && (event.repeat?.length
? key>=event.day && event.repeat.includes(weekday)
: event.day===key)).sort((a,b)=>type==='timetable'?(a.start-b.start || a.end-b.end):0);
}
window.addEventListener('storage', event => {
if (event.key !== storageKey && event.key !== null) return;
readSaved();
renderEvents();
});
function setColor(node,subject){
if(colors[subject]){node.setAttribute('data-color','');node.style.setProperty('--subject-color',colors[subject]);}
}
function save(nextEvents = events, nextSampleWeekAdded = sampleWeekAdded) {
try {
localStorage.setItem(storageKey, JSON.stringify({
events:nextEvents, completed, colors, plan, sampleWeekAdded:nextSampleWeekAdded
}));
storageAvailable=true;
} catch {
storageAvailable=false;
return false;
}
events=nextEvents;
sampleWeekAdded=nextSampleWeekAdded;
window.apexFocus?.refresh();
return true;
}
function addSampleWeek() {
if(sampleWeekAdded || window.ApexNativeFocus)return;
const tasks=[
['국어','독서 지문 2개'], ['수학','미적분 기출 복습'],
['영어','영어 단어 복습'], ['과학탐구','개념과 기출 복습'],
['수학','수열 기출 연습'], ['사회탐구','주요 개념 정리'], ['국어','문학 기출 복습']
];
const starts=[];
for(let start=19*60;start<=DAY_END-60;start+=TIME_PICKER_STEP)starts.push(start);
for(let start=DAY_START;start<19*60;start+=TIME_PICKER_STEP)starts.push(start);
const week=tasks.flatMap(([subject,title],offset)=>{
const day=new Date(selected);
day.setDate(day.getDate()+offset);
const sample={id:newScheduleId(),day:dateKey(day),mode:'custom',plan:'timetable',
repeat:[],subject,title:'[예시] '+title,detail:subject};
const start=starts.find(time=>!findScheduleConflict({...sample,start:time,end:time+60}));
return start===undefined?[]:[{...sample,start,end:start+60}];
});
if(!events.length && week.length && storageAvailable && localStorage.getItem(storageKey)===null){
const now=new Date();
const center=Math.max(DAY_START+20,Math.min(DAY_END-40,Math.floor((now.getHours()*60+now.getMinutes())/20)*20));
const slots=tasks.slice(0,3).map(([subject,title],i)=>{
const start=center+(i-1)*20;
return {...week[0],id:newScheduleId(),start,end:start+20,subject,title:'[예시] '+title,detail:subject};
});
week.splice(0,1,...slots);
}
return save([...events,...week],true);
}
function announce(message) {$('status').textContent=message+(storageAvailable?'':' 이 브라우저에서는 새로고침하면 기록이 사라질 수 있어요.');}
const dateRail=$('week');
const RAIL_BUFFER=28;
let dateRailKey='', railFirst=null, railLast=null;
const weeklyTimetable=()=>plan==='timetable'&&step==='week';
const scrollingDates=()=>plan==='timetable'&&step!=='week';
function dateButton(day){
const button=document.createElement('button');
button.type='button';
const name=document.createElement('span'), number=document.createElement('b');
name.textContent=weekDays[(day.getDay()+6)%7];
number.textContent=day.getDate();
button.append(name,number);
button.setAttribute('aria-label',dateFormat.format(day));
button.setAttribute('aria-pressed',String(dateKey(day)===dateKey(selected)));
if(dateKey(day)===dateKey(new Date()))button.setAttribute('aria-current','date');
button.onclick=event=>{
const recenter=scrollingDates()&&dateKey(day)===dateKey(selected);
selectDay(day);
if(recenter)centerSelectedDate();
if(event.detail===0)dateRail.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
};
return button;
}
function dateButtons(start,count){
return Array.from({length:count},(_,i)=>dateButton(shift(start,i)));
}
function centerSelectedDate(){
const active=dateRail.querySelector('[aria-pressed="true"]');
if(!active||!dateRail.clientWidth)return;
const viewport=dateRail.getBoundingClientRect(), cell=active.getBoundingClientRect();
dateRail.scrollLeft+=cell.left+cell.width/2-viewport.left-viewport.width/2;
}
function renderDates(){
updateTodayButton();
const key=plan+':'+(weeklyTimetable()?'week':'days')+':'+dateKey(selected);
if(dateRailKey===key)return;
dateRailKey=key;
const dateLabel=dateFormat.format(selected);
$('dateLabel').textContent=dateHeadingFormat.format(selected);
$('dateWeekday').textContent=weekdayFormat.format(selected);
$('dayTitle').setAttribute('aria-label',dateLabel+' · 날짜 선택');
dateRail.classList.toggle('aligned',weeklyTimetable());
dateRail.classList.toggle('date-rail',scrollingDates());
if(!scrollingDates()){
dateRail.replaceChildren(...dateButtons(monday(selected),7));
dateRail.scrollLeft=0;
return;
}
railFirst=shift(selected,-RAIL_BUFFER);
railLast=shift(selected,RAIL_BUFFER);
dateRail.replaceChildren(...dateButtons(railFirst,2*RAIL_BUFFER+1));
centerSelectedDate();
}
dateRail.addEventListener('scroll',()=>{
if(!scrollingDates()||!dateRail.clientWidth)return;
const {scrollLeft,scrollWidth,clientWidth}=dateRail;
if(scrollLeft<clientWidth){
railFirst=shift(railFirst,-RAIL_BUFFER);
dateRail.prepend(...dateButtons(railFirst,RAIL_BUFFER));
dateRail.scrollLeft=scrollLeft+(dateRail.scrollWidth-scrollWidth);
}else if(scrollWidth-clientWidth-scrollLeft<clientWidth){
dateRail.append(...dateButtons(shift(railLast,1),RAIL_BUFFER));
railLast=shift(railLast,RAIL_BUFFER);
}
},{passive:true});
let railWidth=0;
new ResizeObserver(()=>{
const width=dateRail.clientWidth;
if(width===railWidth)return;
railWidth=width;
if(scrollingDates())centerSelectedDate();
}).observe(dateRail);
const timelineInset = () => parseFloat(getComputedStyle(scroller).paddingTop);
const hourHeight = () => (step==='overview'||step==='week')
? Math.max(0,scroller.clientHeight-timelineInset()-$('timelineEnd').offsetHeight)/DAY_HOURS
: step===60 ? 76 : 216;
const hourAtOffset = offset => Math.max(0,offset-timelineInset())/hourHeight();
const visibleTimetable = day => plansFor(day,'timetable').filter(event=>event.end>DAY_START&&event.start<DAY_END);
function updateCurrentTime(now=new Date()){
let marker=$('currentTimeMarker');
scroller.querySelector('[data-near-clock]')?.removeAttribute('data-near-clock');
const today=dateKey(now);
const target=plan!=='timetable'?null:step==='week'
? [...$('weekGrid').children].find(column=>column.dataset.scheduleDate===today)
: dateKey(selected)===today?grid:null;
const minute=now.getHours()*60+now.getMinutes();
if(!target||minute<DAY_START||minute>=DAY_END){
marker?.remove();
return;
}
if(!marker){
marker=document.createElement('div');
marker.id='currentTimeMarker';
marker.className='current-time-marker';
marker.setAttribute('aria-hidden','true');
marker.append(document.createElement('span'));
}
if(marker.parentNode!==target)target.append(marker);
const height=hourHeight();
const offset=minute-DAY_START;
marker.style.top=(offset*height/60)+'px';
marker.firstChild.textContent=clock(minute);
const weekly=step==='week';
const axis=weekly?$('weekGrid').querySelector('.week-axis'):null;
const shift=weekly?target.getBoundingClientRect().left+target.clientLeft-axis.getBoundingClientRect().right:0;
marker.style.setProperty('--axis-offset',shift+'px');
const slotMinutes=step==='overview'?60:step;
const interval=weekly||step==='overview'?180:slotMinutes;
const nearest=Math.round(offset/interval)*interval;
if(Math.abs(offset-nearest)*height/60<19){
let tick;
if(nearest===DAY_END-DAY_START)tick=$('timelineEnd').firstElementChild;
else if(weekly)tick=axis.children[nearest/interval];
else tick=$('slots').children[nearest/slotMinutes]?.firstElementChild;
tick?.setAttribute('data-near-clock','');
}
}
function renderGrid(layoutOnly=false) {
const week=step==='week', overview=step==='overview', interval=overview?60:step;
const readOnly=scheduleLayer==='actual';
$('timelineFoot').textContent=readOnly?'스톱워치 기록 · 두 손가락으로 확대·축소':'시간대를 눌러 추가 · 두 손가락으로 확대·축소';
scroller.toggleAttribute('data-overview',overview||week);
scroller.toggleAttribute('data-fine',step===10);
if(!layoutOnly&&(overview||week))setControls(false);
plannerTools.hidden=overview||week;
grid.hidden=week;
$('weekGrid').hidden=!week;
renderDates();
if(!layoutOnly)renderAgenda(foregroundTimetable(selected),overview||week);
const height=hourHeight();
grid.style.setProperty('--step-height',(height*interval/60)+'px');
if(week){renderWeek(true);return;}
const cells=document.createDocumentFragment();
for(let time=DAY_START;time<DAY_END;time+=interval){
const slot=document.createElement(overview||readOnly?'div':'button');
slot.className='slot'+(time%60?' minor':'')+(time%180===0?' marked':'');
if(!overview&&!readOnly){
slot.type='button';
slot.setAttribute('aria-label',clock(time)+' 일정 추가');
slot.onclick=()=>openEditor(time);
}
const tick=document.createElement('span');tick.className='tick';tick.textContent=overview&&time%180!==0?'':clock(time);
slot.append(tick);cells.append(slot);
}
$('slots').replaceChildren(cells);
renderEvents(true);
}
function actualTimetable(day){
return (window.apexFocus?.studyBlocks(day)??[])
.filter(event=>event.end>DAY_START&&event.start<DAY_END)
.sort((a,b)=>a.start-b.start);
}
function foregroundTimetable(day){
return scheduleLayer==='actual'?actualTimetable(day):visibleTimetable(day);
}
function renderTimetableLayers(container, height, compact, day){
container.replaceChildren();
renderBlocks(container,visibleTimetable(day),height,compact,day,'planned');
if(scheduleLayer==='actual')renderBlocks(container,actualTimetable(day),height,compact,day,'actual');
}
function renderEvents(layoutOnly=false) {
if(scheduleResizeInProgress)return;
if(!layoutOnly)window.apexFocus?.refresh();
if(plan==='checklist'){renderChecklist();return;}
if(step==='week'){renderWeek(layoutOnly);return;}
const overview=step==='overview', rows=foregroundTimetable(selected);
if(!layoutOnly)renderAgenda(rows,overview);
renderTimetableLayers($('items'),hourHeight(),overview,selected);
fitEventText($('items'));
updateCurrentTime();
}
function topicDetail(event){
return event.range==='unit'||event.range==='theme'?event.detail:'';
}
function fitEventText(container){
const fitted=[...container.querySelectorAll('.event-copy')].map(copy=>{
const bounds=copy.getBoundingClientRect();
const [details,subject]=copy.children;
const fits=node=>{
const size=node.getBoundingClientRect();
return size.height>0&&size.height<=bounds.height&&size.width<=bounds.width;
};
const visible=fits(details)?'details':fits(subject)?'subject':'none';
return [copy.parentElement,visible];
});
for(const [block,visible] of fitted)block.dataset.copy=visible;
}
function renderBlocks(container, rows, height, compact, day, layer){
if(height<=0)return;
const comparison=layer!==scheduleLayer;
const editable=!comparison&&layer==='planned';
const displayClock=value=>clock(Math.floor(value));
const daySummary=step==='overview';
const minHeight=compact?2:14;
const groups=[];
for(const event of rows){
const start=Math.max(DAY_START,event.start), end=Math.min(DAY_END,event.end);
const top=(start-DAY_START)*height/60;
const visualEnd=Math.min(DAY_END,Math.max(end,start+minHeight*60/height));
const displayHeight=(visualEnd-start)*height/60;
let group=groups.at(-1);
if(!group || group.end<=start){group={end:0,lanes:[],entries:[]};groups.push(group);}
let lane=group.lanes.findIndex(end=>end<=start);
if(lane<0) lane=group.lanes.length;
group.lanes[lane]=visualEnd;
group.end=Math.max(group.end,visualEnd);
group.entries.push({event,lane,displayHeight,top});
}
container.append(...groups.flatMap(group=>group.entries.flatMap(({event,lane,displayHeight,top})=>{
const button=document.createElement(editable?'button':'div');
if(editable)button.type='button';
button.className='event '+event.mode;
button.dataset.studyLayer=layer;
button.classList.toggle('comparison-event',comparison);
if(comparison)button.setAttribute('aria-hidden','true');
const done=Boolean(completed[event.id]?.[dateKey(day)]);
button.classList.toggle('done',done);
button.style.top=top+'px';
button.style.height=displayHeight+'px';
setColor(button,event.subject);
const inset=layer==='actual'?14:0;
const width=scheduleLayer==='planned'?100:86;
button.style.left=(inset+lane/group.lanes.length*width)+'%';
button.style.width='calc('+(width/group.lanes.length)+'% - 3px)';
const copy=document.createElement('span'), details=document.createElement('span');
const subject=document.createElement('strong'), title=document.createElement('strong'), detail=document.createElement('small');
copy.className='event-copy';copy.setAttribute('aria-hidden','true');
details.className='event-details';
subject.className='event-subject';subject.textContent=event.subject;
const timeText=displayClock(event.start)+'–'+displayClock(event.end);
title.textContent=event.title;
const actual=window.apexFocus?.actualFor(event,dateKey(day))??0;
const formatDuration=window.apexFocus?.formatDuration;
const durationLabel=formatDuration?.((event.end-event.start)*60000);
const actualLabel=actual?' · 계획 '+durationLabel+' · 실제 '+formatDuration(actual):'';
const recordLabel=layer==='actual'&&durationLabel?' · '+durationLabel:'';
const label=title.textContent+', '+timeText+' · '+event.detail+actualLabel+recordLabel+(done?' · 완료':'');
if(compact)button.setAttribute('title',label);
else button.setAttribute('aria-label',label+(editable?' 수정':''));
if(daySummary&&layer==='planned'){
button.classList.add('day-summary');
const topic=topicDetail(event);
if(topic){
title.textContent=event.subject;
detail.textContent=topic;
details.append(title,detail);
}
}else if(event.range==='unit'){
button.classList.add('unit-event');
const time=document.createElement('time');
time.textContent=timeText;
detail.className='unit-detail';detail.textContent=event.detail;
details.append(title,time,detail);
}else{
detail.textContent=timeText+' · '+event.detail+actualLabel+recordLabel;
details.append(title,detail);
}
copy.append(details,subject);button.append(copy);
if(editable){
button.onclick=()=>{
if(dateKey(selected)!==dateKey(day))selectDay(day);
openEditor(event.start,event);
};
bindScheduleHold(button,event,day,container);
}
const handles=editable?scheduleResizeHandles(button,event,day,height,
inset+lane/group.lanes.length*width,inset+(lane+1)/group.lanes.length*width,minHeight):[];
return [button,...handles];
})));
}
function renderWeek(layoutOnly=false){
if(!layoutOnly)renderAgenda(foregroundTimetable(selected),true);
const weekGrid=$('weekGrid');
renderWeekGrid(weekGrid,selected);
fitEventText(weekGrid);
updateCurrentTime();
}
function renderWeekGrid(container,selectedDay){
const axis=document.createElement('div');
axis.className='week-axis';
for(let hour=0;hour<DAY_HOURS;hour+=3){
const label=document.createElement('span');
label.textContent=clock(DAY_START+hour*60);label.style.top=(hour/DAY_HOURS*100)+'%';axis.append(label);
}
const first=monday(selectedDay);
const columns=weekDays.map((_,i)=>{
const day=shift(first,i), column=document.createElement('div');
column.dataset.scheduleDate=dateKey(day);
column.className='week-column'+(dateKey(day)===dateKey(selectedDay)?' selected':'');
renderTimetableLayers(column,hourHeight(),true,day);
return column;
});
container.replaceChildren(axis,...columns);
}
function renderAgenda(rows,overview){
const agenda=$('agenda');
agenda.hidden=!overview;
if(!overview)return;
const weekly=step==='week';
const heading=document.createElement('h3');
const actual=scheduleLayer==='actual';
heading.textContent=(weekly?dateFormat.format(selected):actual?'실제 공부 기록':'하루 일정')+' · '+rows.length+'개';
agenda.replaceChildren(heading);
if(!rows.length){
const empty=document.createElement('p');
empty.textContent=actual?'이 날짜에 저장된 공부 기록이 없어요.':'이 날짜에 등록한 일정이 없어요.';
agenda.append(empty);
}
for(const event of rows){
const row=document.createElement(actual?'div':'button');
row.className='agenda-row';
const timeRange=clock(Math.floor(event.start))+'–'+clock(Math.floor(event.end));
if(!actual){
row.type='button';
row.setAttribute('aria-label',timeRange+' '+event.title+' 수정');
row.onclick=()=>openEditor(event.start,event);
bindScheduleHold(row,event,selected);
}
const time=document.createElement('time'), name=document.createElement('span');
time.textContent=timeRange;
row.append(time);
const dot=document.createElement('span');dot.className='subject-dot';setColor(dot,event.subject);
const done=completed[event.id]?.[dateKey(selected)]?' · 완료':'';
if(actual){name.append(dot,event.title+' · '+event.detail);}
else if(weekly){
row.classList.add('week-agenda-row');
const separator=document.createElement('span');
separator.className='agenda-separator';separator.textContent=' - ';
separator.setAttribute('aria-hidden','true');
row.append(separator);
name.append(dot,event.title+' · '+event.detail+done);
}else{
name.append(dot,event.subject+done);
const topic=topicDetail(event);
if(topic){
const detail=document.createElement('small');
detail.className='day-agenda-detail';
detail.textContent=topic;
name.append(detail);
}
}
row.append(name);
agenda.append(row);
}
}
function setTaskDone(id,day,done){
const old=completed[id];
completed[id]={...old};
if(done)completed[id][day]=true;
else delete completed[id][day];
if(save())return true;
if(old)completed[id]=old;else delete completed[id];
return false;
}
function renderChecklist(section=$('checklistPage'),selectedDay=selected){
const day=dateKey(selectedDay);
const rows=[...plansFor(selectedDay,'timetable'),...plansFor(selectedDay,'checklist')];
const head=document.createElement('div'), title=document.createElement('h3'), count=document.createElement('span');
head.className='checklist-head';title.textContent='할 일';
count.textContent=rows.filter(item=>completed[item.id]?.[day]).length+' / '+rows.length+' 완료';
head.append(title,count);section.replaceChildren(head);
if(!rows.length){
const empty=document.createElement('p');empty.className='hint';
empty.textContent='이 날에 할 공부를 일정 추가로 적어보세요.';section.append(empty);
}
for(const event of rows){
const row=document.createElement('div'), check=document.createElement('input'), task=document.createElement('button');
row.className='check-row';setColor(row,event.subject);
check.type='checkbox';check.checked=Boolean(completed[event.id]?.[day]);
check.setAttribute('aria-label',event.title+' 완료');
row.classList.toggle('done',check.checked);
check.onchange=()=>{
if(!setTaskDone(event.id,day,check.checked)){
check.checked=!check.checked;announce('저장 공간을 확인해 주세요.');return;
}
row.classList.toggle('done',check.checked);
count.textContent=rows.filter(item=>completed[item.id]?.[day]).length+' / '+rows.length+' 완료';
};
const name=document.createElement('strong'), detail=document.createElement('small');
const origin=document.createElement('span');
name.textContent=event.title;
detail.textContent=event.mode==='book'?event.subject+' · '+event.detail:event.subject;
origin.className='check-origin';
origin.textContent=kind(event)==='timetable'?'시간표':'체크리스트';
task.type='button';task.className='task';task.append(name,detail);
task.onclick=()=>openEditor(event.start??0,event);
row.append(check,task);
if(window.apexFocus) {
detail.textContent+=' · '+window.apexFocus.eventTime(event,day);
}
row.append(origin);section.append(row);
}
}
function selectDay(day){
clearDateSwipe();
const changed=dateKey(day)!==dateKey(selected);
selected=day;
renderDates();renderEvents();
if(changed&&plan==='checklist')$('checklist').scrollTop=0;
}
const compactView = level => level==='overview'||level==='week';
function zoom(next,anchor=null){
if(next===step)return;
clearDateSwipe();
const y=anchor??0;
const hour=compactView(step)&&anchor===null ? lastDetailHour : hourAtOffset(scroller.scrollTop+y);
if(!compactView(step)&&compactView(next))lastDetailHour=hourAtOffset(scroller.scrollTop);
step=next;
renderGrid();
scroller.scrollTop=compactView(next)||hour===0?0:timelineInset()+hour*hourHeight()-y;
}
function preferredStart(){
if(plan==='checklist')return 0;
if(compactView(step))return DAY_START+Math.min(DAY_HOURS-1,Math.ceil(lastDetailHour))*60;
const time=Math.ceil((hourAtOffset(scroller.scrollTop)*60)/step)*step;
return Math.min(DAY_END-step,DAY_START+time);
}
function renderPlan(){
clearDateSwipe();
const check=plan==='checklist';
$('timePlan').setAttribute('aria-pressed',String(!check));
$('checkPlan').setAttribute('aria-pressed',String(check));
for(const id of ['zoomControls','scroller','timelineFoot'])$(id).hidden=check;
$('checklist').hidden=!check;
if(check){plannerTools.hidden=false;$('agenda').hidden=true;renderDates();renderEvents();}
else renderGrid();
}
function switchPlan(next){
if(plan===next)return;
if(plan==='timetable'&&!compactView(step))lastDetailHour=hourAtOffset(scroller.scrollTop);
plan=next;
save();renderPlan();
if(plan==='timetable'&&!compactView(step))scroller.scrollTop=lastDetailHour?timelineInset()+lastDetailHour*hourHeight():0;
}
function setMode(next){
mode=next;
syncCopyPageControl();
$('bookMode').setAttribute('aria-pressed',String(mode==='book'));
$('customMode').setAttribute('aria-pressed',String(mode==='custom'));
$('fromBook').hidden=mode!=='book';$('customFields').hidden=mode!=='custom';
$('error').hidden=true;
}
function fillRange(previous){
const book=books.find(item=>item.id===$('book').value)??books[0];
const range=$('range'), selection=$('selection');
const groups=book.chapters??[];
const themes=book.rangeMode==='pages'?[]:book.themes??[];
const hasPreviousTheme=previous?.range==='theme'||previous?.range==='unit';
const hasPreviousPages=previous?.range==='pages';
range.options[0].disabled=book.rangeMode==='theme'&&!hasPreviousPages;
range.options[1].disabled=!groups.length&&!themes.length&&!hasPreviousTheme;
if(!range.value||range.selectedOptions[0].disabled){
range.value=range.options[0].disabled?'theme':'pages';
}
const pages=range.value==='pages';
const pageLimit=book.pages && Math.max(book.pages,hasPreviousPages?previous.lastPage:0);
$('pageFields').hidden=!pages;
$('selectionLabel').hidden=pages;
$('pageHint').hidden=!pages||!pageLimit;
$('pageHint').textContent=pageLimit?'1쪽부터 '+pageLimit+'쪽까지 선택할 수 있어요.':'';
for(const id of ['firstPage','lastPage']){
if(pageLimit)$(id).max=pageLimit;
else $(id).removeAttribute('max');
}
selection.replaceChildren(...themes.map(theme=>new Option(theme,theme)));
for(const chapter of groups){
const group=document.createElement('optgroup');
group.label=chapter.title;
for(const section of chapter.sections){
const theme=chapter.title+' › '+section;
group.append(new Option(theme,theme));
}
selection.append(group);
}
if(hasPreviousTheme&&previous.selection){
if(!Array.from(selection.options).some(option=>option.value===previous.selection)){
selection.append(new Option(previous.selection,previous.selection));
}
selection.value=previous.selection;
}
}
function editedBookRange(){
return editing?.bookId===$('book').value?editing:null;
}
function setTimeOptions(field,first,last,initialTime){
const hour=$(field+'Hour'), minute=$(field+'Minute');
const firstHour=Math.floor(first/60), lastHour=Math.floor(last/60);
const initialHour=Math.floor(initialTime/60), initialMinute=initialTime%60;
const option=(value,unit)=>new Option(String(value).padStart(2,'0')+unit,String(value));
const hours=Array.from({length:lastHour-firstHour+1},(_,i)=>firstHour+i);
hour.replaceChildren(...hours.map(value=>option(value,'시')));
if(hours.includes(initialHour))hour.value=String(initialHour);
function updateMinutes(preferred){
const hourStart=Number(hour.value)*60;
const minimum=Math.max(0,first-hourStart), maximum=Math.min(59,last-hourStart);
const values=[];
for(let value=Math.ceil(minimum/TIME_PICKER_STEP)*TIME_PICKER_STEP;value<=maximum;value+=TIME_PICKER_STEP){
values.push(value);
}
if(hourStart===initialHour*60&&initialMinute>=minimum&&initialMinute<=maximum&&!values.includes(initialMinute)){
values.push(initialMinute);
values.sort((a,b)=>a-b);
}
minute.replaceChildren(...values.map(value=>option(value,'분')));
if(values.includes(preferred))minute.value=String(preferred);
}
updateMinutes(initialMinute);
hour.onchange=()=>updateMinutes(Number(minute.value));
}
function readTime(field){
return Number($(field+'Hour').value)*60+Number($(field+'Minute').value);
}
function chooseEntryType(type){
$('timeFields').hidden=$('scheduleReminder').hidden=type!=='timetable';
$('error').hidden=$('editorSuggestion').hidden=true;
for(const b of $('homeTaskKind').children)b.setAttribute('aria-pressed',String(b.dataset.kind===type));
}
for(const b of $('homeTaskKind').children)b.onclick=()=>chooseEntryType(b.dataset.kind);
function openEditor(at,event=null,bookId=null,fromHome=false){
copying=false;
editing=event;
$('editorSuggestion').hidden=true;
$('editorTitle').textContent=event?'일정 수정':'일정 추가';
$('homeTaskKind').hidden=!fromHome||!!event;
chooseEntryType(event?kind(event):fromHome?'checklist':plan);
const timed=!$('timeFields').hidden||!$('homeTaskKind').hidden;
if(fromHome&&!event)$('editorTitle').textContent='오늘 할 일 추가';
$('reminderMinutes').value=String(event?.reminderMinutes??'');
$('copyDateControl').hidden=true;
$('copyPagesControl').hidden=true;
$('copyEvent').hidden=!event;
$('moveEvent').hidden=!event||!timed;
if(timed){
const defaultEnd=Math.min(DAY_END,at+preferences.duration);
setTimeOptions('start',DAY_START,DAY_END-1,event?.start??at);
setTimeOptions('end',DAY_START+1,DAY_END,event?.end??defaultEnd);
}
$('book').value=event?.bookId ?? bookId ?? books[0].id;
$('range').value=event?.range==='unit'?'theme':event?.range??'pages';
$('firstPage').value=event?.firstPage ?? '';
$('lastPage').value=event?.lastPage ?? '';
const subjectOptions=ApexSubjects.names.filter(name=>!preferences.hiddenSubjects.includes(name)||name===event?.subject);
$('subject').replaceChildren(...subjectOptions.map(name=>new Option(name)));
$('subject').value=event?.subject??subjectOptions[0];
$('customTitle').value=event?.mode==='custom'?event.title:'';
$('remove').hidden=!event;
$('remove').textContent=event?.repeat?.length?'반복 일정 삭제':'삭제';
for(const control of $('repeatDays').querySelectorAll('input'))control.checked=event?.repeat?.includes(Number(control.value))??false;
$('repeatHint').textContent=event?.repeat?.length
? '변경하거나 삭제하면 반복 일정 전체에 적용돼요.'
: '선택한 날짜부터 체크한 요일마다 반복돼요. 요일을 고르지 않으면 한 번만 추가돼요.';
const orphan=event?.mode==='book'&&!books.some(book=>book.id===event.bookId);
if(orphan){$('customTitle').value=event.title;$('book').value=books[0].id;}
fillRange(editedBookRange());setMode(orphan?'custom':event?.mode ?? (bookId ? 'book' : 'custom'));
window.apexFocus?.prepareEditor(event);
editor.showModal();
}
function fail(message){
$('editorSuggestion').hidden=true;
$('error').textContent=message;$('error').hidden=false;
}
$('form').noValidate=true;
$('form').addEventListener('change',event=>{
if(event.target.closest('#timeFields, #repeatDays, #copyDateControl')){
$('editorSuggestion').hidden=true;
$('error').hidden=true;
}
if(!editing && !copying && !$('timeFields').hidden &&
(event.target.id==='startHour'||event.target.id==='startMinute')){
const end=Math.min(DAY_END,readTime('start')+preferences.duration);
setTimeOptions('end',DAY_START+1,DAY_END,end);
}
});
$('form').onsubmit=async event=>{
event.preventDefault();
const repeat=Array.from($('repeatDays').querySelectorAll('input:checked'),input=>Number(input.value));
const day=copying ? $('copyDate').value : repeat.length&&editing?.repeat?.length ? editing.day : dateKey(selected);
if(!day)return fail('복제할 날짜를 선택해주세요.');
const record={id:(!copying&&editing?.id)||newScheduleId(),day,mode,plan:editing?kind(editing):($('timeFields').hidden?'checklist':'timetable'),repeat};
if(record.plan==='timetable'){
const start=readTime('start'), end=readTime('end');
if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return fail('종료 시간은 시작 시간보다 뒤여야 해요.');
if(start<DAY_START||end>DAY_END)return fail('시간표는 06:00부터 24:00까지만 등록할 수 있어요.');
Object.assign(record,{start,end,reminderMinutes:Number($('reminderMinutes').value)||null});
}
if(mode==='book'){
const book=books.find(item=>item.id===$('book').value);
if(!book)return fail('책을 선택하거나 직접 작성으로 전환해 주세요.');
Object.assign(record,{title:book.title,bookId:book.id,subject:book.subject,range:$('range').value});
if(record.range==='pages'){
const firstPage=$('firstPage').valueAsNumber,lastPage=$('lastPage').valueAsNumber;
const pageLimit=Number($('lastPage').max);
if(!Number.isInteger(firstPage)||!Number.isInteger(lastPage)||firstPage<1||lastPage<firstPage||(pageLimit&&lastPage>pageLimit))
return fail(pageLimit?'1쪽부터 '+pageLimit+'쪽 사이에서 시작·끝 페이지를 확인해주세요.':'시작·끝 페이지를 확인해주세요.');
Object.assign(record,{firstPage,lastPage,detail:firstPage===lastPage?firstPage+'쪽':firstPage+'–'+lastPage+'쪽'});
}else{
record.selection=$('selection').value;
if(!record.selection)return fail('테마를 선택해주세요.');
record.detail='테마: '+record.selection;
}
}else{
record.title=$('customTitle').value.trim();record.subject=$('subject').value;record.detail=record.subject;
if(!record.title)return fail('일정 이름을 입력해주세요.');
}
const conflict=findScheduleConflict(record);
if(conflict){
fail(scheduleConflictMessage(conflict));
offerScheduleTime('editorSuggestion','error',record,({start,end})=>{
setTimeOptions('start',DAY_START,DAY_END-1,start);
setTimeOptions('end',DAY_START+1,DAY_END,end);
$('startHour').focus();
});
return;
}
const nextEvents=events.filter(item=>item.id!==record.id);
nextEvents.push(record);
if(!save(nextEvents))return fail('이 브라우저에 일정을 저장할 수 없어요. 저장 공간이나 사이트 데이터 설정을 확인해 주세요.');
const reminderPermission=record.reminderMinutes?allowScheduleReminder():null;
const copied=copying;
editor.close();
if(copied)selectDay(parseScheduleDay(day));else renderEvents();
if(record.plan==='timetable'&&plan==='timetable'&&!compactView(step)){
const y=timelineInset()+(record.start-DAY_START)*hourHeight()/60;
if(y<scroller.scrollTop||y>=scroller.scrollTop+scroller.clientHeight)scroller.scrollTop=Math.max(0,y-42);
}
announce(copied?'일정을 복제했어요.':'일정을 저장했어요.');
if(reminderPermission){
if(await reminderPermission)checkScheduleReminders();
else announce('일정은 저장했어요. 기기 알림을 표시하려면 알림을 허용해 주세요.');
}
};
$('remove').onclick=()=>{
if(!editing)return;
events=events.filter(event=>event.id!==editing.id);
delete completed[editing.id];
save();editor.close();renderEvents();announce('일정을 삭제했어요.');
};
$('book').onchange=()=>{
$('firstPage').value='';
$('lastPage').value='';
fillRange(editedBookRange());
syncCopyPageControl();
};
$('range').onchange=()=>{fillRange(editedBookRange());syncCopyPageControl();};
$('bookMode').onclick=()=>setMode('book');$('customMode').onclick=()=>setMode('custom');
$('close').onclick=$('cancel').onclick=()=>editor.close();
const dateDialog=$('dateDialog');
$('dayTitle').onclick=()=>{
$('pickDate').value=dateKey(selected);
dateDialog.showModal();
};
$('closeDate').onclick=()=>dateDialog.close();
$('dateForm').onsubmit=event=>{
event.preventDefault();
const value=$('pickDate').value;
if(!value)return;
selectDay(new Date(value+'T12:00:00'));
dateDialog.close();
};
function updateTodayButton(){
$('today').hidden=dateKey(selected)===dateKey(new Date());
}
$('today').onclick=()=>{
selectDay(new Date());
$('dayTitle').focus({preventScroll:true});
};
window.addEventListener('focus',updateTodayButton);
document.addEventListener('visibilitychange',updateTodayButton);
$('timePlan').onclick=()=>switchPlan('timetable');$('checkPlan').onclick=()=>switchPlan('checklist');
for(const [id,layer] of [['showPlanned','planned'],['showActual','actual']]){
$(id).onclick=()=>{
scheduleLayer=layer;
$('showPlanned').setAttribute('aria-pressed',String(layer==='planned'));
$('showActual').setAttribute('aria-pressed',String(layer==='actual'));
renderGrid();
};
}
$('add').onclick=()=>openEditor(preferredStart());
const toolsDialog=$('toolsDialog'), bookDialog=$('bookDialog');
mountSettings({
getPreferences:()=>preferences,
savePreferences:patch=>{
preferences={...preferences,...patch};
window.apexFocus?.refresh();
try {
localStorage.setItem(ApexPreferences.key,JSON.stringify(preferences));
return true;
} catch { return false; }
},
getColors:()=>colors,
setColors:next=>{colors=next;save();renderEvents();return storageAvailable;},
onChange:{view:view=>{if(plan==='timetable')zoom(view);else step=view;}}
});
window.addEventListener('storage',event=>{
if(event.key!==ApexPreferences.key)return;
preferences=ApexPreferences.read();
window.apexFocus?.refresh();
});
function loadCustomBooks(){
try{
const saved=JSON.parse(localStorage.getItem(bookStorageKey));
return Array.isArray(saved)?saved:[];
}catch{return [];}
}
function renderBooks(){
const selectedBook=$('book').value;
$('book').replaceChildren(...books.map(book=>new Option(book.subject+' · '+book.title,book.id)));
if(books.some(book=>book.id===selectedBook))$('book').value=selectedBook;
$('books').replaceChildren(...books.map(book=>{
const button=document.createElement('button');button.type='button';button.className='book-choice';
const tile=document.createElement('span');tile.className='book-tile';tile.textContent=book.subject.slice(0,1);tile.setAttribute('aria-hidden','true');
const info=document.createElement('span'),title=document.createElement('b'),detail=document.createElement('small');
title.textContent=book.title;detail.textContent=book.subject+(book.pages?' · '+book.pages+'쪽':'')+(book.rangeMode==='theme'?' · 단원-테마':'');
info.append(title,detail);button.append(tile,info);
button.onclick=()=>{toolsDialog.close();openEditor(preferredStart(),null,book.id);};
if(sampleBooks.some(sample=>sample.id===book.id))return button;
const row=document.createElement('div'),edit=document.createElement('button');
row.className='book-entry';edit.className='secondary';edit.type='button';
edit.textContent='수정';edit.setAttribute('aria-label',book.title+' 수정');
edit.onclick=()=>openBookForm(book.id);
row.append(button,edit);return row;
}));
}
$('openBooks').onclick=()=>toolsDialog.showModal();
$('closeTools').onclick=()=>toolsDialog.close();
function openBookForm(id){
const frame=$('bookFrame');
frame.title=id?'APEX 책 수정':'APEX 책 추가';
frame.src='focus/book/index.html'+(id?'?id='+encodeURIComponent(id):'');
bookDialog.showModal();
}
$('addBook').onclick=()=>openBookForm();
bookDialog.onclose=()=>{$('bookFrame').removeAttribute('src');};
window.addEventListener('message',event=>{
if(event.origin!==location.origin||event.source!==$('bookFrame').contentWindow)return;
if(!['apex-book-saved','apex-book-close'].includes(event.data))return;
if(event.data==='apex-book-saved'){
books=[...loadCustomBooks(),...sampleBooks];renderBooks();
announce($('bookFrame').src.includes('?id=')?'책장을 업데이트했습니다.':'책을 추가했습니다.');
}
bookDialog.close();
});
window.addEventListener('storage',event=>{
if(event.key!==bookStorageKey&&event.key!==null)return;
books=[...loadCustomBooks(),...sampleBooks];
renderBooks();
});
renderBooks();
for(const [i,day] of weekDays.entries()){
const label=document.createElement('label'), input=document.createElement('input'), name=document.createElement('span');
input.type='checkbox';input.value=String(i);
name.textContent=day;label.append(input,name);$('repeatDays').append(label);
}
const distance=touches=>Math.hypot(touches[0].clientX-touches[1].clientX,touches[0].clientY-touches[1].clientY);
let pinch=null;
scroller.addEventListener('touchstart',event=>{
if(event.touches.length!==2)return;
if(event.cancelable)event.preventDefault();
pinch={distance:distance(event.touches),mode:step,applied:false};
},{passive:false});
scroller.addEventListener('touchmove',event=>{
if(!pinch||event.touches.length!==2)return;
if(event.cancelable)event.preventDefault();
if(pinch.applied||pinch.distance<8)return;
const ratio=distance(event.touches)/pinch.distance;
const anchor=(event.touches[0].clientY+event.touches[1].clientY)/2-scroller.getBoundingClientRect().top;
const level=zoomLevels.indexOf(pinch.mode);
const next=ratio>1.18?zoomLevels[level+1]:ratio<.84?zoomLevels[level-1]:undefined;
if(next!==undefined){zoom(next,anchor);pinch.applied=true;}
},{passive:false});
for(const type of ['touchend','touchcancel'])scroller.addEventListener(type,event=>{if(event.touches.length<2)pinch=null;});
const timelineTrack=$('timelineTrack');
const checklist=$('checklist'), checklistTrack=$('checklistTrack');
let swipeMotion=null;
function clearDateSwipe(){
if(!swipeMotion)return;
const {animation,preview,track}=swipeMotion;
swipeMotion=null;
animation?.cancel();
preview.remove();
track.style.transform='';
}
function updateDateSwipe(dx){
const isChecklist=plan==='checklist';
const viewport=isChecklist?checklist:scroller;
const track=isChecklist?checklistTrack:timelineTrack;
const width=viewport.clientWidth;
if(swipeMotion?.animation||!width)return false;
if(!dx&&!swipeMotion)return false;
const direction=dx<0?1:dx>0?-1:swipeMotion.direction;
if(swipeMotion?.direction!==direction){
clearDateSwipe();
const day=shift(selected,direction*(weeklyTimetable()?weekDays.length:1));
const preview=document.createElement('div');
preview.className='date-swipe-preview';
preview.inert=true;
preview.setAttribute('aria-hidden','true');
preview.style.left=(direction*100)+'%';
if(isChecklist){
preview.classList.add('checklist-page');
preview.style.top=viewport.scrollTop+'px';
preview.style.height=viewport.clientHeight+'px';
renderChecklist(preview,day);
}else{
const page=$(step==='week'?'weekGrid':'grid').cloneNode(true);
page.removeAttribute('id');
for(const child of page.querySelectorAll('[id]'))child.removeAttribute('id');
if(step==='week')renderWeekGrid(page,day);
else renderTimetableLayers(page.querySelector('.items'),hourHeight(),step==='overview',day);
const end=$('timelineEnd').cloneNode(true);
end.removeAttribute('id');
preview.append(page,end);
}
track.append(preview);
if(!isChecklist)fitEventText(preview);
swipeMotion={day,direction,preview,track,viewport,animation:null};
}
track.style.transform='translateX('+Math.max(-width,Math.min(width,dx))+'px)';
return true;
}
function finishDateSwipe(dx,cancelled=false){
if(!swipeMotion||swipeMotion.animation)return;
if(!cancelled)updateDateSwipe(dx);
const motion=swipeMotion;
const {track,viewport}=motion;
const width=viewport.clientWidth;
const advance=!cancelled&&Math.abs(dx)>=Math.max(36,Math.min(72,width*.16));
const settle=()=>{
if(swipeMotion!==motion)return;
if(advance)selectDay(motion.day);
else clearDateSwipe();
};
if(matchMedia('(prefers-reduced-motion: reduce)').matches){settle();return;}
const destination=advance?-motion.direction*width:0;
motion.animation=track.animate([
{transform:track.style.transform},{transform:'translateX('+destination+'px)'}
],{duration:advance?250:190,easing:'cubic-bezier(.22, .72, .25, 1)',fill:'forwards'});
motion.animation.finished.then(settle,()=>{});
}
function installDateDrag(region,enabled){
let drag=null, suppressClick=false;
region.addEventListener('pointerdown',event=>{
if(!event.isPrimary){
if(drag?.sliding)finishDateSwipe(0,true);
drag=null;
region.classList.remove('is-dragging');
return;
}
suppressClick=false;
const scrollRail=region===dateRail&&scrollingDates();
if(event.button!==0||event.pointerType==='touch'||(!enabled()&&!scrollRail))return;
drag={id:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX,scrollRail,started:false,sliding:false};
});
region.addEventListener('pointermove',event=>{
if(!drag||drag.id!==event.pointerId)return;
const dx=event.clientX-drag.x, dy=event.clientY-drag.y;
if(!drag.started){
if(Math.max(Math.abs(dx),Math.abs(dy))<8)return;
if(Math.abs(dx)<=Math.abs(dy)){drag=null;return;}
drag.started=true;
suppressClick=true;
region.setPointerCapture(event.pointerId);
region.classList.add('is-dragging');
}
if(drag.scrollRail)region.scrollLeft+=drag.lastX-event.clientX;
else drag.sliding=updateDateSwipe(dx);
drag.lastX=event.clientX;
});
region.addEventListener('pointerup',event=>{
if(!drag||drag.id!==event.pointerId)return;
if(drag.sliding)finishDateSwipe(event.clientX-drag.x);
drag=null;
region.classList.remove('is-dragging');
});
for(const type of ['pointercancel','lostpointercapture','pointerleave']){
region.addEventListener(type,event=>{
if(type==='pointerleave'&&region.hasPointerCapture(event.pointerId))return;
if(drag?.id!==event.pointerId)return;
if(drag.sliding)finishDateSwipe(0,true);
drag=null;
region.classList.remove('is-dragging');
});
}
region.addEventListener('click',event=>{
if(!suppressClick||event.detail===0)return;
suppressClick=false;
event.preventDefault();
event.stopImmediatePropagation();
},true);
}
function installDateTouchSwipe(region,enabled){
let swipe=null;
region.addEventListener('touchstart',event=>{
if(event.target.closest?.('.event[data-draggable]'))return;
if(!enabled()||event.touches.length!==1){
if(swipe?.sliding)finishDateSwipe(0,true);
swipe=null;
return;
}
const finger=event.touches[0];
swipe={id:finger.identifier,x:finger.clientX,y:finger.clientY,dx:0,axis:null,sliding:false};
},{passive:true});
region.addEventListener('touchmove',event=>{
if(!swipe||!enabled()||event.touches.length!==1)return;
const finger=event.touches[0];
if(finger.identifier!==swipe.id)return;
const dx=finger.clientX-swipe.x, dy=finger.clientY-swipe.y;
if(!swipe.axis&&Math.max(Math.abs(dx),Math.abs(dy))>=8){
swipe.axis=Math.abs(dx)>Math.abs(dy)?'horizontal':'vertical';
}
if(swipe.axis!=='horizontal')return;
if(event.cancelable)event.preventDefault();
swipe.dx=dx;
swipe.sliding=updateDateSwipe(dx);
},{passive:false});
for(const type of ['touchend','touchcancel']){
region.addEventListener(type,event=>{
if(swipe?.sliding){
const finger=Array.from(event.changedTouches).find(touch=>touch.identifier===swipe.id);
finishDateSwipe(finger?finger.clientX-swipe.x:swipe.dx,type==='touchcancel');
}
swipe=null;
},{passive:true});
}
}
for(const [region,enabled] of [
[scroller,()=>plan==='timetable'],
[checklist,()=>plan==='checklist'],
[dateRail,()=>weeklyTimetable()||plan==='checklist']
]){
installDateDrag(region,enabled);
installDateTouchSwipe(region,enabled);
}
const slidingHeaders=document.querySelectorAll('.slide-controls');
const plannerTools=document.querySelector('.planner-tools');
function setControls(hidden){
if(hidden&&plan==='timetable'&&compactView(step))return;
document.body.toggleAttribute('data-controls-hidden',hidden);
for(const header of slidingHeaders)header.inert=hidden;
}
function installScrollControls(region){
let wheelTravel=0, wheelAt=0, touchStart=null;
region.addEventListener('wheel',event=>{
if((plan==='timetable'&&compactView(step))||region===plannerTools||event.ctrlKey||Math.abs(event.deltaY)<=Math.abs(event.deltaX))return;
const now=performance.now();
const delta=event.deltaY*(event.deltaMode===0?1:24);
if(now-wheelAt>180||Math.sign(delta)!==Math.sign(wheelTravel))wheelTravel=0;
wheelAt=now;wheelTravel+=delta;
if(Math.abs(wheelTravel)>=18){
setControls(wheelTravel>0);
wheelTravel=0;
}
},{passive:true});
region.addEventListener('touchstart',event=>{
if(event.target.closest?.('.event[data-draggable]'))return;
if(plan==='timetable'&&compactView(step)){touchStart=null;return;}
const finger=event.touches[0];
const bounds=region.getBoundingClientRect();
touchStart=event.touches.length===1?{
x:finger.clientX,y:finger.clientY,
restoreFromBottom:document.body.hasAttribute('data-controls-hidden')&&(
region===plannerTools||finger.clientY>=bounds.top+bounds.height*.62
)
}:null;
},{passive:true});
region.addEventListener('touchmove',event=>{
if(!touchStart||event.touches.length!==1)return;
const finger=event.touches[0];
const vertical=touchStart.y-finger.clientY;
const horizontal=Math.abs(touchStart.x-finger.clientX);
if(horizontal>=8&&horizontal>Math.abs(vertical)){touchStart=null;return;}
if(Math.abs(vertical)<(touchStart.restoreFromBottom?14:26)||Math.abs(vertical)<=horizontal)return;
if(region!==plannerTools||touchStart.restoreFromBottom){
setControls(vertical>0&&!touchStart.restoreFromBottom);
}
touchStart=null;
},{passive:true});
for(const end of ['touchend','touchcancel']){
region.addEventListener(end,()=>{touchStart=null;},{passive:true});
}
}
for(const region of [scroller,checklist,plannerTools])installScrollControls(region);
mountAgendaTools();
mountOverview();
document.fonts?.ready.then(()=>{
sizeMemo();
fitEventText(grid);
fitEventText($('weekGrid'));
});
addSampleWeek();
renderPlan();
setInterval(updateCurrentTime,15000);
window.addEventListener('focus',()=>updateCurrentTime());
new ResizeObserver(()=>{
if(swipeMotion?.viewport===scroller)clearDateSwipe();
if(plan!=='timetable')return;
if(compactView(step))renderGrid(true);
else {fitEventText(grid);updateCurrentTime();}
}).observe(scroller);
window.apexFocus=ApexFocus.mount({
selectedDay:()=>selected,
allPlans:day=>[...plansFor(day,'timetable'),...plansFor(day,'checklist')],
done:(event,day)=>Boolean(completed[event.id]?.[day]),
kind,clock,dateKey,
colors:()=>colors,
preferences:()=>preferences,
redraw:()=>renderEvents()
});
renderEvents();
if(plan==='timetable'&&!compactView(step))scroller.scrollTop=(8-DAY_START/60)*hourHeight();
