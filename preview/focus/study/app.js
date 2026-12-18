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
(() => {
const origin = window.location.origin;
const send = (type, data = {}) => window.parent.postMessage({type, ...data}, origin);
const storageKey = 'apex-web.preview:flutter.apex.study.snapshot.v1';
const plannerKey = 'apex-web.preview:apex-focus-planner-v1';
let palette = ApexSubjects.palette();
let {hiddenSubjects} = ApexPreferences.read();
window.apexManualSubjectVisible = name => !hiddenSubjects.includes(name);
window.apexManualSubject = name => window.apexManualSubjectVisible(name)
? name : ApexSubjects.names.find(window.apexManualSubjectVisible);
try {
palette = ApexSubjects.palette(JSON.parse(localStorage.getItem(plannerKey))?.colors);
} catch {}
window.apexSubjectColor = name => 0xff000000 + parseInt(palette[ApexSubjects.normalize(name)].slice(1), 16);
function normalizeSnapshot(snapshot) {
const normalize = entry => ({...entry, subjectName: ApexSubjects.normalize(entry.subjectName)});
return {
...snapshot,
subjects: ApexSubjects.names.map(name => ({id: 'sub-' + name, name, colorValue: window.apexSubjectColor(name)})),
events: (snapshot.events ?? []).map(normalize),
sessions: (snapshot.sessions ?? []).map(normalize),
};
}
try {
const stored = localStorage.getItem(storageKey);
const decoded = JSON.parse(stored);
if (decoded) {
const snapshot = typeof decoded === 'string' ? JSON.parse(decoded) : decoded;
const normalized = JSON.stringify(JSON.stringify(normalizeSnapshot(snapshot)));
if (stored !== normalized) localStorage.setItem(storageKey, normalized);
} else if (stored === null) {
const previous = JSON.parse(localStorage.getItem('apex-web.preview:apex-focus-study-v1'));
const records = Array.isArray(previous?.records) ? [...previous.records].reverse() : [];
if (previous?.active) records.push(previous.active);
const linked = new Map();
const iso = value => new Date(value).toISOString();
const sessions = records.map((record, index) => {
const {subject, link, day, startedAt, endedAt, duration, runningSince, accumulated} = record;
const eventId = link ? link.id + '@' + day : null;
if (link) linked.set(eventId, {id: eventId, subjectName: subject, bookTitle: link.title, plannedMinutes: link.plannedMinutes});
const activeUntil = startedAt + (duration ?? accumulated);
const resumedAt = endedAt ?? runningSince;
const pauses = resumedAt === null || resumedAt > activeUntil
? [{pausedAt: iso(activeUntil), resumedAt: resumedAt === null ? null : iso(resumedAt)}]
: [];
return {
id: 'preview-session-' + index + '-' + startedAt,
subjectName: subject, startedAt: iso(startedAt), endedAt: endedAt == null ? null : iso(endedAt),
pauses, timetableEventId: eventId, bookTitle: link?.title ?? null,
};
});
const snapshot = JSON.stringify(normalizeSnapshot({version: 1, events: [...linked.values()], sessions}));
localStorage.setItem(storageKey, JSON.stringify(snapshot));
}
} catch (error) {
console.warn('공부 기록을 이전할 수 없어요.', error);
}
function studyState() {
try {
const snapshot = JSON.parse(JSON.parse(localStorage.getItem(storageKey)));
const sessions = snapshot?.sessions ?? [];
const active = sessions.findLast(session => !session.endedAt);
const intervals = session => {
const end = session.endedAt ? Date.parse(session.endedAt) : Date.now();
let cursor = Date.parse(session.startedAt);
const spans = [];
for (const pause of session.pauses ?? []) {
const start = Math.min(end, Math.max(cursor, Date.parse(pause.pausedAt)));
if (start > cursor) spans.push([cursor, start]);
cursor = Math.min(end, Math.max(start, pause.resumedAt ? Date.parse(pause.resumedAt) : end));
}
if (end > cursor) spans.push([cursor, end]);
return spans;
};
const activeDuration = session => intervals(session).reduce((sum,[start,end])=>sum+end-start,0);
const spans = sessions.flatMap(session=>intervals(session).map(([start,end], index)=>({
id:session.id+'-'+index,start,end,subject:session.subjectName,session:session.id,
title:session.bookTitle||session.subjectName,linked:Boolean(session.timetableEventId),
eventId:session.timetableEventId,active:session===active,
}))).sort((a,b)=>a.start-b.start);
let until=0;
const unique=spans.filter(span=>{
span.start=Math.max(until,span.start);until=Math.max(until,span.end);
return span.end>span.start;
});
const blocks=unique.filter(span=>!span.active);
return {
state: !active ? 'idle' : active.pauses?.some(pause => !pause.resumedAt) ? 'paused' : 'running',
active: active ? {id: active.id, subject: active.subjectName, elapsed: activeDuration(active)} : null,
liveBlocks: unique.filter(span=>span.active),
blocks,
records: blocks.filter(b=>b.eventId).map(b=>({eventId:b.eventId,duration:b.end-b.start})),
};
} catch {
return null;
}
}
window.addEventListener('keydown', event => {
if (event.key === 'Escape' && window.apexFocusMode) send('apex-close-focus');
});
window.apexConnectTimetable = onStudy => {
let revision = false;
window.addEventListener('message', ({origin: sender, source, data}) => {
if (sender !== origin || source !== window.parent) return;
if (data?.type === 'apex-plans') {
window.apexNextPlan = data.nextPlan ?? null;
palette = ApexSubjects.palette(data.palette);
hiddenSubjects = data.hiddenSubjects ?? [];
revision = !revision;
onStudy(JSON.stringify(data.plans) + (revision ? '\n' : ''));
}
});
send('apex-ready');
};
window.apexOpenTimetable = () => send('apex-show-planner');
window.apexReadStoredStudy = studyState;
})();
;
'use strict';
const get=id=>document.getElementById(id);
const key='apex-web.preview:flutter.apex.study.snapshot.v1';
let current, choice, period=0, previousStats, previousPlan;
const snapshot=()=>JSON.parse(JSON.parse(localStorage.getItem(key)));
const latest=state=>state.sessions.findLast(item=>!item.endedAt);
const color=name=>'#'+window.apexSubjectColor(name).toString(16).slice(-6);
const tick=()=>{
const study=apexReadStoredStudy();
if(!study){get('problem').hidden=false;return;}
get('elapsed').textContent=digital(study.active?.elapsed||0);
const today=new Date();
const start=new Date(today.getFullYear(),today.getMonth(),today.getDate());
if(period===1)start.setDate(start.getDate()-(start.getDay()+6)%7);
if(period===2)start.setDate(1);
let end=+new Date(today.getFullYear(),today.getMonth(),today.getDate()+1);
if(document.body.dataset.view==='stats'){
const bounds=renderTrend(study, start);
start.setTime(bounds[0]);end=bounds[1];
}
if(document.body.dataset.view==='history'){renderHistory(study);if(get('ongoing'))get('ongoing').textContent=duration(study.active.elapsed);}
const sums=new Map(ApexSubjects.names.filter(apexManualSubjectVisible).map(n=>[n,0]));
for(const b of study.blocks.concat(study.liveBlocks||[])){
const elapsed=Math.min(end,b.end)-Math.max(+start,b.start);
if(elapsed>0)sums.set(b.subject,(sums.get(b.subject)||0)+elapsed);
}
const stats=JSON.stringify([...sums].map(([n,ms])=>[n,Math.floor(ms/1000),color(n)]));
if(stats===previousStats)return;
previousStats=stats;
get('total').textContent=duration([...sums.values()].reduce((a,b)=>a+b,0));
get('breakdown').replaceChildren(...[...sums].map(([name,ms])=>{
const row=document.createElement('div');
row.className='stat';
row.innerHTML='<span class="dot" style="background:'+color(name)+'"></span>'+name+'<time>'+duration(ms)+'</time>';
return row;
}));
};
function render(){
const study=apexReadStoredStudy();
if(!study){get('problem').hidden=false;return;}
const active=study.active;
const name=active?.subject||choice||current?.subjectName||apexManualSubject(ApexSubjects.names[0]);
get('subject').textContent=name;
get('dot').style.background=color(name);
get('pickTitle').textContent=active?'과목 전환':'과목 선택';
get('switchHelp').hidden=!active;
const running=study.state==='running';
get('toggle').innerHTML=icon(running?'pause':'play',18)+(running?'일시정지':active?'재개':'시작');
get('stop').hidden=!active;
get('stop').innerHTML=icon('stop',16)+'종료';
const planLabel=plan=>[plan.startLabel+'–'+plan.endLabel,plan.subjectName,plan.bookTitle,plan.lectureTitle].filter(Boolean).join(' · ');
get('plan').textContent=current?planLabel(current):'계획 없음';
get('next').textContent='시간표로 가기';
if(window.apexNextPlan)get('next').textContent='다음  '+planLabel(apexNextPlan);
const subjects=ApexSubjects.names.filter(n=>apexManualSubjectVisible(n)||n===current?.subjectName||n===name);
get('subjects').replaceChildren(...subjects.map(n=>{
const button=document.createElement('button');
button.classList.toggle('selected',n===name);
button.innerHTML='<span class="dot" style="background:'+color(n)+'"></span>'+n+(n===name?icon('check',17):'');
button.onclick=()=>{
get('picker').close();
if(n===name)return;
choice=n;
if(active)change('switch',n);else render();
};
return button;
}));
tick();
}
function change(action,subject){
try{
const data=snapshot(), active=latest(data), now=new Date().toISOString();
if(active){
const paused=active.pauses.findLast(p=>!p.resumedAt);
if(paused)paused.resumedAt=now;
if(action==='toggle'&&!paused)active.pauses.push({pausedAt:now,resumedAt:null});
if(action!=='toggle')active.endedAt=now;
}
if((!active&&action==='toggle')||action==='switch'){
const match=current?.subjectName===subject?current:null;
if(match&&!data.events.some(e=>e.id===match.id))data.events.push({...match,actualSeconds:0});
data.sessions.push({id:'web-'+crypto.randomUUID(),subjectName:subject,startedAt:now,endedAt:null,pauses:[],
timetableEventId:match?.id||null,bookTitle:match?.bookTitle||null,lectureId:match?.lectureId||null,lectureTitle:match?.lectureTitle||null});
}
localStorage.setItem(key,JSON.stringify(JSON.stringify(data)));
get('problem').hidden=true;
render();
return true;
}catch{get('problem').hidden=false;return false;}
}
get('choose').onclick=()=>get('picker').showModal();
get('dismiss').onclick=()=>get('picker').close();
get('toggle').onclick=()=>change('toggle',get('subject').textContent);
get('stop').onclick=()=>change('stop');
const tabs=[...document.querySelectorAll('#stats .seg button')];
tabs.forEach((item,i)=>item.onclick=()=>{
period=i;offset=0;
tabs.forEach(b=>b.setAttribute('aria-pressed',String(item===b)));
tick();
});
let offset=0,trendKey,historyKey;
get('goPlan').onclick=()=>window.apexOpenTimetable();
const views=[...document.querySelectorAll('#views button')];
views.forEach(button=>button.onclick=()=>{
views.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
document.body.dataset.view=button.dataset.page;
offset=0;tick();scrollTo(0,0);
});
window.apexShowMeasure = () => views.find(view=>view.dataset.page==='timer')?.click();
window.apexHomeToggle = (expectedState,sessionId,subject)=>{
const study=apexReadStoredStudy();
if(!study||study.state!==expectedState||(study.active?.id||'')!==sessionId)return false;
if(!study.active && (!ApexSubjects.names.includes(subject)||
(!apexManualSubjectVisible(subject)&&current?.subjectName!==subject)))return false;
return change('toggle',subject);
};
window.apexShowWeek = ()=>{
tabs[1].click();
views.find(view=>view.dataset.page==='stats').click();
};
function renderHistory(study){
const key=JSON.stringify([study.blocks.length,study.blocks.at(-1)?.id,study.active?.id,study.state]);
if(historyKey===key)return;
historyKey=key;
const grid=get('history');grid.replaceChildren();
const groups=new Map();
for(const b of study.blocks){
const item=groups.get(b.session)||{...b,ms:0};
item.end=b.end;item.ms+=b.end-b.start;groups.set(b.session,item);
}
if(study.active){
const active=latest(snapshot());
groups.set(active.id,{start:Date.parse(active.startedAt),title:active.bookTitle||active.subjectName,subject:active.subjectName,ms:study.active.elapsed});
}
let label,card;
const time=t=>new Date(t).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
for(const item of [...groups.values()].reverse()){
const date=new Date(item.start).toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'long'});
if(label!==date){
label=date;card=document.createElement('section');card.className='surface';
card.style.marginBottom='14px';
const h=document.createElement('h3');h.textContent=date;card.append(h);grid.append(card);
}
const row=document.createElement('article');
row.innerHTML='<span class="dot"></span><div><strong></strong><small></small></div><span></span>';
row.firstChild.style.background=color(item.subject);
row.querySelector('strong').textContent=item.title;
row.querySelector('small').textContent=time(item.start)+' – '+(item.end?time(item.end):study.state==='paused'?'일시정지':'진행 중');
row.lastChild.textContent=duration(item.ms);
if(!item.end)row.lastChild.id='ongoing';
card.append(row);
}
if(!groups.size)grid.innerHTML='<section class="surface muted">아직 저장한 공부 기록이 없어요.</section>';
}
function renderTrend(study,start){
function boundary(i){
const d=new Date(start);
if(period===2)d.setMonth(d.getMonth()+i);
else d.setDate(d.getDate()+i*(period===1?7:1));
return +d;
}
const blocks=study.blocks.concat(study.liveBlocks);
const sum=(a,b)=>blocks.reduce((n,item)=>n+Math.max(0,Math.min(b,item.end)-Math.max(a,item.start)),0);
const series=Array.from({length:7},(_,i)=>sum(boundary(i-6),boundary(i-5)));
const key=JSON.stringify([+start,period,offset,series.map(n=>Math.ceil(n/60000))]);
if(key!==trendKey){
trendKey=key;
const max=Math.max(...series,1);
get('bars').replaceChildren(...series.map((ms,i)=>{
const li=document.createElement('li'),button=document.createElement('button');
const day=new Date(boundary(i-6));
const label=period===2?(day.getMonth()+1)+'월':(day.getMonth()+1)+'/'+day.getDate();
button.setAttribute('aria-pressed',String(offset===i-6));
button.setAttribute('aria-label',label+' '+duration(ms));
button.innerHTML='<i><b style="height:'+100*ms/max+'%"></b></i>'+label;
button.onclick=()=>{offset=i-6;tick();};
li.append(button);return li;
}));
}
const ms=series[6+offset], diff=ms-sum(boundary(offset-1),boundary(offset));
const unit=['일','주','개월'][period];
const delta=diff===0?'같아요':duration(Math.abs(diff))+(diff>0?' 늘었어요':' 줄었어요');
get('comparison').textContent=(offset?-offset+unit+' 전':['오늘','이번 주','이번 달'][period])+' · '+['전날','전주','전월'][period]+' 대비 '+delta;
return [boundary(offset),boundary(offset+1)];
}
window.apexSetFocusMode=on=>{
document.body.classList.toggle('zen',on);window.apexFocusMode=on;window.scrollTo(0,0);return true;
};
apexConnectTimetable(message=>{
current=JSON.parse(message)[0];
if(current?.id!==previousPlan||!apexManualSubjectVisible(choice))choice=null;
previousPlan=current?.id;
render();
});
window.addEventListener('storage',e=>{if(e.key===key)render();});
window.addEventListener('pageshow',render);
setInterval(tick,1000);
render();
