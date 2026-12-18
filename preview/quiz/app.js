if(window.parent!==window)document.documentElement.className="embedded";
;
const questions = [
{
"topic": "품사",
"prompt": "‘나는 사과를 먹었다.’에서 ‘를’은 목적격 조사이다.",
"options": [
"O",
"X"
],
"answer": 0,
"explanation": "‘를’은 명사 ‘사과’ 뒤에 붙어 ‘사과를’이 서술어 ‘먹었다’의 목적어임을 나타내요."
},
{
"topic": "문장 성분",
"prompt": "‘그는 아주 빠르게 달렸다.’에서 ‘아주’는 관형어이다.",
"options": [
"O",
"X"
],
"answer": 1,
"explanation": "‘아주’는 ‘빠르게’를 꾸미는 부사어예요. 관형어는 체언을 꾸며요."
},
{
"topic": "음운 변동",
"prompt": "‘국물’이 [궁물]로 발음될 때 비음화가 일어난다.",
"options": [
"O",
"X"
],
"answer": 0,
"explanation": "받침 ‘ㄱ’이 뒤의 비음 ‘ㅁ’의 영향을 받아 비음 ‘ㅇ’으로 바뀌어요."
},
{
"topic": "높임 표현",
"prompt": "‘선생님께서 교실에 들어오셨다.’의 ‘-시-’는 듣는 이를 높인다.",
"options": [
"O",
"X"
],
"answer": 1,
"explanation": "‘-시-’는 문장의 주체인 ‘선생님’을 높이는 선어말 어미예요. 듣는 이를 높이는 상대 높임은 종결 어미로 나타내요."
},
{
"topic": "단어의 형성",
"prompt": "‘풋사과’는 접두사 ‘풋-’과 명사 ‘사과’가 결합한 파생어이다.",
"options": [
"O",
"X"
],
"answer": 0,
"explanation": "‘풋-’은 아직 덜 익었다는 뜻을 더하는 접두사예요. 접사가 어근과 결합했으므로 ‘풋사과’는 파생어예요."
}
];
const storageKey = 'apex-web.preview:apex-quiz-korean-grammar-v1';
const ids = questions.map((_, id) => id);
const empty = () => ({ page: 'home', learned: false, altitude: 0, records: {}, set: null, categoryIndex: null, choosingResume: false });
const byId = (id) => document.getElementById(id);
const screen = byId('screen');
let state = empty();
let celebrateResult = false;
try {
const saved = JSON.parse(localStorage.getItem(storageKey));
if (saved?.records && Number.isInteger(saved.altitude)) state = {...empty(), ...saved};
} catch {
byId('save-status').hidden = false;
}
function save() {
try {
localStorage.setItem(storageKey, JSON.stringify(state));
byId('save-status').hidden = true;
} catch {
byId('save-status').hidden = false;
}
}
function navigate(page) {
state.page = page;
save();
render();
window.scrollTo(0, 0);
screen.querySelector('h1')?.focus({preventScroll: true});
}
const heading = (value) => `<h1 tabindex="-1">${value}</h1>`;
const button = (label, action, primary = false, disabled = false) =>
`<button type="button" data-action="${action}" class="${primary ? 'primary' : ''}" ${disabled ? 'disabled' : ''}>${label}</button>`;
const actions = (...buttons) => `<div class="actions">${buttons.join('')}</div>`;
const wrongIds = () => ids.filter((id) => state.records[id]?.lastWrong);
const pendingIds = () => wrongIds().filter((id) => !state.records[id].cleared);
const labelMode = (session) => session.review ? '오답 복습' : '국어 · 문법';
function start(order, review = false) {
if (!order.length) return;
state.set = { order, review, index: 0, answers: {} };
navigate('solve');
}
window.apexOpenFromHome = () => {
if (state.set && !state.set.finished) navigate('solve');
else navigate('home');
};
function submit(choice) {
const session = state.set;
const id = session.order[session.index];
if (Object.hasOwn(session.answers, id) || !questions[id].options[choice]) return;
const correct = questions[id].answer === choice;
const record = state.records[id] ??= { attempts: [], correct: false, wrong: false };
const outcome = correct ? 'correct' : 'wrong';
const prior = state.altitude;
if (!record[outcome]) {
record[outcome] = true;
state.altitude = Math.max(0, prior + (correct ? 10 : -1));
}
if (!correct) {
record.lastWrong = new Intl.DateTimeFormat('ko-KR', {dateStyle: 'medium'}).format(new Date());
record.ready = false;
record.cleared = false;
} else if (record.wrong) {
record.ready = true;
}
session.answers[id] = {choice, delta: state.altitude - prior};
record.attempts.push({choice, correct, review: session.review, date: new Date().toISOString()});
if (Object.keys(session.answers).length === session.order.length) {
finishSet();
} else {
session.index = session.order.findIndex((id, index) => index > session.index && !Object.hasOwn(session.answers, id));
if (session.index === -1) session.index = session.order.findIndex((id) => !Object.hasOwn(session.answers, id));
navigate('solve');
}
}
const categories = [
{ name: '문학', units: ['현대시', '현대소설', '고전시가', '고전소설', '극·수필'] },
{ name: '언매', units: ['음운', '단어', '문장', '담화', '국어의 역사', '매체 언어', '매체 자료의 수용과 생산'] },
{ name: '영어', units: ['목적·심경', '요지·주제·제목', '내용 일치', '어법·어휘', '빈칸 추론', '순서·문장 삽입', '요약·장문'] },
{ name: '과학탐구', units: [
'물리학 · 역학과 에너지', '물리학 · 전기와 자기', '물리학 · 파동과 정보 통신',
'화학 · 원자와 주기율', '화학 · 화학 결합', '화학 · 화학 반응',
'생명과학 · 물질대사', '생명과학 · 항상성', '생명과학 · 유전', '생명과학 · 생태계',
'지구과학 · 지권', '지구과학 · 대기와 해양', '지구과학 · 별과 우주',
] },
{ name: '사회탐구', units: [
'윤리 · 현대 생활과 실천 윤리', '윤리 · 동서양 윤리 사상',
'지리 · 자연환경과 인간 생활', '지리 · 인구와 도시',
'역사 · 동아시아의 교류와 변화', '역사 · 세계사의 흐름',
'정치와 법 · 민주주의와 헌법', '정치와 법 · 개인 생활과 법',
'경제 · 시장과 경제 활동', '경제 · 국민 경제와 국제 경제',
'사회·문화 · 사회화와 문화', '사회·문화 · 사회 불평등과 변동',
] },
{ name: '한국사', units: ['전근대 한국사', '근대 국민 국가 수립 운동', '일제 식민지 지배와 민족 운동', '대한민국의 발전'] },
];
const grammarCategory = categories.findIndex(({ name }) => name === '언매');
const demoSet = { subject: '언매', unit: '문법', number: 1 };
const paperIcon = `<svg class="card-icon" viewBox="0 0 48 48" fill="none" aria-hidden="true">
<path d="M13 4h19l8 8v27a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Z" fill="#fff" stroke="currentColor" stroke-width="2"/>
<path d="M32 4v8h8M22 20h11M22 27h11M22 34h8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
<path d="m14 20 1.5 1.5L18 19m-4 8 1.5 1.5L18 26m-4 8 1.5 1.5L18 33" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
const mountainIcon = `<svg class="card-icon" viewBox="0 0 48 48" fill="none" aria-hidden="true">
<path d="M3 37 18 13l8 13 7-10 12 21H3Z" fill="#e5e7eb" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
<path d="m13 21 5 5 5-5m7 0 3 4 3-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
function climbCard() {
const remaining = (1947 - state.altitude).toLocaleString('ko-KR');
return `<section class="card altitude" aria-labelledby="climb-title">
<div class="card-heading"><h2 id="climb-title">등반 기록</h2>${mountainIcon}</div>
<p class="meta climb-mountain">한라산</p>
<p class="metric">${state.altitude} <small>m</small></p>
<progress value="${state.altitude}" max="1947" aria-label="한라산 등반 진행률"></progress>
<p class="meta">정상까지 ${remaining}m</p>
</section>`;
}
function home() {
const session = state.set;
const ongoing = session && !session.finished;
const label = ongoing ? '퀴즈 이어 풀기' : session ? '퀴즈 다시 풀기' : '오늘의 퀴즈';
const info = ongoing && session.review ? '오답 복습' : '언매 · 문법 OX';
return `${heading('퀴즈')}
<button type="button" class="resume-card" data-action="${ongoing?'continue':'demo'}">
<span class="resume-label"><strong>${label}</strong>
<span>${info} · ${ongoing?(session.index+1)+' / '+session.order.length+'문제':'1세트 · 5문제'}</span>
</span>
<span class="resume-cta">${ongoing?'이어 풀기':'시작하기'}</span>
</button>
<div class="quiz-grid">
<button type="button" class="card list-card" data-action="catalog">
<span><strong>퀴즈 목록</strong><span class="meta">과목별 단원 보기</span></span>
${paperIcon}
</button>
${climbCard()}
</div>
${wrongIds().length ? actions(button('오답노트', 'review')) : ''}`;
}
function catalog() {
const title = state.choosingResume ? '풀 퀴즈 고르기' : '퀴즈 목록';
return `${heading(title)}
<section class="card catalog-list" aria-label="퀴즈 과목">
${categories.map(({ name, units }, index) =>
`<button type="button" class="catalog-row" data-action="subject:${index}">
<strong>${name}</strong><span class="meta">${units.length}개 단원</span>
</button>`).join('')}
</section>`;
}
function units() {
const category = categories[state.categoryIndex];
if (!category) return catalog();
return `${heading(category.name)}
<p class="meta">단원 목록</p>
<section class="card" aria-label="${category.name} 단원">
<ul class="unit-list">${category.units.map((unit) => `<li>${unit}</li>`).join('')}</ul>
<p class="meta unit-note">${state.choosingResume && state.set?.finished && state.categoryIndex === grammarCategory ? "다음 세트 준비 중" : "퀴즈 세트 준비 중"}</p>
</section>
${actions(
state.categoryIndex === grammarCategory && (!state.set || state.set.finished)
? button('문법 OX 예시 풀기', 'demo', true) : '',
button('과목 목록', 'subjects'),
)}`;
}
function choiceMark(option) {
if (option !== 'O' && option !== 'X') return option;
const mark = option === 'O'
? '<circle cx="24" cy="24" r="17.5"/>'
: '<path d="M9 9L39 39M39 9L9 39"/>';
return `<svg class="option-mark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" aria-hidden="true">${mark}</svg>`;
}
function solve() {
const session = state.set;
const id = session.order[session.index];
const question = questions[id];
const answer = session.answers[id];
const correct = answer?.choice === question.answer;
const record = state.records[id];
const isLast = session.index === session.order.length - 1;
const options = question.options.map((option, index) => {
const isAnswer = answer && index === question.answer;
const selected = answer?.choice === index;
const detail = [isAnswer ? '정답' : '', selected ? '내 답' : ''].filter(Boolean).join(' · ');
return `<button type="button" class="option ${isAnswer ? 'correct' : selected ? 'incorrect' : ''}"
aria-label="${option}${detail ? ' · ' + detail : ''}" data-action="answer:${id}:${index}" ${answer ? 'disabled' : ''}>
${choiceMark(option)}
${answer ? `<small>${detail}</small>` : ''}
</button>`;
}).join('');
return `<div class="row meta">
<span>${labelMode(session)}</span><span>${session.index + 1} / ${session.order.length}</span>
</div>
<progress class="question-progress" value="${Object.keys(session.answers).length}" max="${session.order.length}" aria-label="답안을 제출한 문항 수"></progress>
<article class="card question-card">
<p class="meta">${question.topic}</p>
<h1 class="question-title" tabindex="-1">${question.prompt}</h1>
<div class="options" role="group" aria-label="선지">${options}</div>
${answer ? `<div id="feedback" tabindex="-1" class="feedback ${correct ? 'correct' : ''}">
<strong>${correct ? '정답이에요' : '틀렸어요'} · ${answer.delta > 0 ? '+' : ''}${answer.delta}m</strong>
<p>${question.explanation}</p>
</div>` : ''}
${correct && record.ready && !record.cleared ? actions(button('복습 완료로 표시', `clear:${id}`)) : ''}
<nav aria-label="문항 이동">
${button('이전 문제', 'prev', false, session.index === 0)}
${isLast
? button('결과 보기', 'result', Boolean(answer), !Object.keys(session.answers).length)
: button('다음 문제', 'next', Boolean(answer))}
</nav></article>`;
}
function ascentCard(before, change) {
const summit = 1947;
const altitude = state.altitude;
const remaining = Math.max(0, summit - altitude);
const distance = Math.abs(change);
const message = change > 0 ? `이번 세트에서 +${distance}m 올랐어요`
: change < 0 ? `이번 세트 고도 −${distance}m` : '이번 세트 고도 변화 0m';
return `<section class="card ascent-card" aria-labelledby="ascent-title">
<div class="row"><h2 id="ascent-title">한라산 등반 현황</h2><span class="ascent-gain">${message}</span></div>
<svg class="ascent-map" viewBox="0 0 400 170" aria-hidden="true">
<path fill="#e5e7ea" d="M0 151 75 89l42 30L227 22l46 42 31-26 96 113v19H0Z"/>
<path fill="#c9cdd2" d="m0 163 85-31 65 11 77-121 60 108 23-16 90 49v7H0Z"/>
<path fill="#f9fafb" d="m202 43 25-21 30 28-19-7-9 13-12-12-15-1Z"/>
<path fill="#26292e" d="M227 22V6h17l-5 5 5 5h-15v6z"/>
<path id="climb-route" d="M32 151 C65 149 66 132 95 134 S145 133 143 122 S118 120 128 107 S185 111 180 91 S162 81 180 67 S225 66 221 51 S215 35 227 22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
<path id="climb-traveled" pathLength="1" d="M32 151 C65 149 66 132 95 134 S145 133 143 122 S118 120 128 107 S185 111 180 91 S162 81 180 67 S225 66 221 51 S215 35 227 22" fill="none" stroke="#353941" stroke-width="2.5" stroke-linecap="round"/>
<g id="climb-marker">
<circle r="10" fill="#fff" stroke="#26292e" stroke-width="1.5"/>
<path d="m-4 2 4-5 4 5" fill="none" stroke="#26292e" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
</g>
</svg>
<div class="row ascent-stats"><strong>누적 고도 ${altitude.toLocaleString('ko-KR')}m</strong><span>정상까지 ${remaining.toLocaleString('ko-KR')}m</span></div>
<progress value="${altitude}" max="${summit}" aria-label="한라산 등반 진행률"></progress>
<p class="meta">정상 ${summit.toLocaleString('ko-KR')}m</p>
<span id="climb-start" hidden>${before}</span>
</section>`;
}
function animateAscent(play) {
const route = byId('climb-route');
if (!route) return;
const marker = byId('climb-marker');
const traveled = byId('climb-traveled');
const from = Number(byId('climb-start').textContent);
const to = state.altitude;
const length = route.getTotalLength();
function place(altitude) {
const fraction = Math.sqrt(Math.min(1, Math.max(0, altitude / 1947)));
const point = route.getPointAtLength(length * fraction);
marker.setAttribute('transform', `translate(${point.x} ${point.y})`);
traveled.style.strokeDasharray = `${fraction} 1`;
}
const motion = play && !matchMedia('(prefers-reduced-motion: reduce)').matches;
if (motion) route.closest('.ascent-card').classList.add('ascent-arrival');
if (!motion || from === to) {
place(to);
return;
}
const start = performance.now();
place(from);
function frame(now) {
if (!marker.isConnected) return;
const elapsed = Math.min(1, (now - start) / 1050);
const eased = 1 - (1 - elapsed) ** 3;
place(from + (to - from) * eased);
if (elapsed < 1) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}
function results() {
const {order, answers} = state.set;
const answered = Object.keys(answers).length;
const wrong = order.filter((id) => answers[id] && answers[id].choice !== questions[id].answer);
const correct = answered - wrong.length;
const explanations = order.filter((id) => Object.hasOwn(answers, id)).map((id) => {
const question = questions[id];
const answer = answers[id];
return `<li><strong>${question.prompt}</strong>
<p class="meta">내 답 ${question.options[answer.choice]} · 정답 ${question.options[question.answer]}</p>
<p>${question.explanation}</p></li>`;
}).join('');
const complete = answered === order.length;
const change = Object.values(answers).reduce((sum, answer) => sum + (answer.delta ?? 0), 0);
const before = state.altitude - change;
const title = complete ? (state.set.review ? '복습 완료!' : '퀴즈 세트 완료!') : '풀이 결과';
return `${heading(title)}
${ascentCard(before, change)}
<section class="card result-summary"><p>정답 ${correct} · 오답 ${wrong.length} · 미제출 ${order.length - answered}</p>
<p>정답률 ${answered ? Math.round(100 * correct / answered) : 0}%</p>
<details class="result-explanations"><summary>문항별 해설</summary><ul>${explanations}</ul></details>
${actions(button('퀴즈 홈', 'home', true), wrong.length ? button('틀린 문제 다시 풀기', 'retry') : '', button('오답노트', 'review'))}</section>`;
}
function review() {
return `${heading('오답노트')}<section class="card">
${wrongIds().map((id) => {
const record = state.records[id];
return `<article class="review-item">
<p>${questions[id].prompt}</p>
<p class="meta">${questions[id].topic} · ${record.cleared ? '복습 완료' : '복습 대기'} · ${record.lastWrong}</p>
${record.ready && !record.cleared ? button('복습 완료로 표시', `clear:${id}`) : ''}
</article>`;
}).join('') || '<p>아직 틀린 문제가 없어요.</p>'}
${pendingIds().length ? actions(button(`복습 대기 ${pendingIds().length}문제 풀기`, 'pending', true)) : ''}</section>`;
}
function render() {
byId('back').hidden = state.page === 'home';
byId('home').hidden = state.page === 'home' || state.page === 'result';
document.querySelector('main').dataset.page = state.page;
const pages = {home, catalog, units, solve, result: results, review};
screen.innerHTML = (pages[state.page] ?? home)();
if (state.page === 'result') animateAscent(celebrateResult);
celebrateResult = false;
}
byId('back').addEventListener('click', (event) => {
const previous = {
catalog: 'home',
units: 'catalog',
solve: state.set?.review ? 'review' : 'home',
result: 'solve',
review: 'home',
}[state.page];
if (!previous) return;
event.preventDefault();
navigate(previous);
});
byId('home').addEventListener('click', () => navigate('home'));
function finishSet() {
const session = state.set;
const complete = Object.keys(session.answers).length === session.order.length;
celebrateResult = !session.finished && complete;
session.finished = complete;
navigate('result');
}
screen.addEventListener('click', (event) => {
const action = event.target.closest('button[data-action]')?.dataset.action;
if (!action) return;
const session = state.set;
switch (action) {
case 'continue':
if (session && !session.finished) {
navigate('solve');
} else {
state.choosingResume = true;
if (session?.finished) {
state.categoryIndex = grammarCategory;
navigate('units');
} else {
navigate('catalog');
}
}
break;
case 'home': navigate('home'); break;
case 'demo': start(ids); break;
case 'catalog': state.choosingResume = false; navigate('catalog'); break;
case 'subjects': navigate('catalog'); break;
case 'review': navigate('review'); break;
case 'pending': start(pendingIds(), true); break;
case 'retry': start(session.order.filter((id) =>
session.answers[id] && session.answers[id].choice !== questions[id].answer), true); break;
case 'prev': session.index--; navigate('solve'); break;
case 'next': session.index++; navigate('solve'); break;
case 'result': finishSet(); break;
default: {
const [command, id, choice] = action.split(':');
if (command === 'answer' && session.order[session.index] === Number(id)) {
submit(Number(choice));
}
if (command === 'subject' && categories[Number(id)]) {
state.categoryIndex = Number(id);
navigate('units');
}
if (command === 'clear' && state.records[id]?.ready) {
state.records[id].cleared = true;
save();
render();
}
}
}
});
render();
