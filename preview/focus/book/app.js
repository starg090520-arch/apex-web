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
const $=id=>document.getElementById(id);
const id=new URLSearchParams(location.search).get('id');
const key='apex-web.preview:apex-focus-books-v1';
const send=value=>window.parent.postMessage('apex-book-'+value,location.origin);
function load(){
const items=JSON.parse(localStorage.getItem(key)||'[]');
if(!Array.isArray(items))throw new Error();
return items;
}
function fail(message){
$('error').textContent=message;$('error').hidden=false;
}
const item=load().find(b=>b.id===id);
$('dismiss').onclick=()=>send('close');
$('subject').append(...ApexSubjects.names.map(name=>new Option(name,name)));
if(item){
$('bookHeading').textContent='책 수정';$('title').value=item.title;
$('subject').value=ApexSubjects.normalize(item.subject);$('pages').value=item.pages||'';
$('remove').hidden=false;
}
function labeledInput(label,value,remove){
const row=document.createElement('div');row.className='flex';
const input=document.createElement('input');input.required=true;input.value=value;
input.placeholder=label;input.setAttribute('aria-label',label);
const del=document.createElement('button');del.type='button';del.textContent='×';del.className='icon';
del.setAttribute('aria-label',label+' 삭제');
del.onclick=()=>remove(row);
row.append(input,del);return row;
}
function chapter(data={title:'',sections:['']}){
const group=document.createElement('div');group.className='chapter';
group.append(labeledInput('대단원',data.title,()=>{
group.remove();if(!$('chapters').children.length)chapter();
}));
function section(value){
const row=labeledInput('소단원',value,el=>{
el.remove();if(group.children.length===2)section('');
});
group.insertBefore(row,add);
}
const add=document.createElement('button');add.type='button';add.className='secondary';add.textContent='+ 소단원 추가';
add.onclick=()=>section('');
group.append(add);data.sections.forEach(section);
$('chapters').append(group);
}
function mode(pages){
$('pageRow').hidden=$('pages').disabled=!pages;
$('outline').hidden=pages;
$('pagesMode').setAttribute('aria-pressed',String(pages));
$('themeMode').setAttribute('aria-pressed',String(!pages));
for(const input of $('chapters').querySelectorAll('input'))input.disabled=pages;
}
$('addChapter').onclick=()=>chapter();
if(item?.chapters?.length)item.chapters.forEach(chapter);else chapter();
$('pagesMode').onclick=()=>mode(true);$('themeMode').onclick=()=>mode(false);
mode(item?.rangeMode!=='theme');
function save(book){
try{
const items=load();
const index=items.findIndex(b=>b.id===id);
if(id&&index<0)return fail('책이 이미 삭제됐어요.');
if(!id)items.unshift(book);
else if(book)items[index]=book;
else items.splice(index,1);
localStorage.setItem(key,JSON.stringify(items));send('saved');
}catch{fail('책장을 저장할 수 없어요. 브라우저 저장 공간을 확인해 주세요.');}
}
$('bookForm').onsubmit=e=>{
e.preventDefault();
const blank=[...document.querySelectorAll('input:enabled')].find(input=>!input.value.trim());
if(blank){blank.focus();return fail('이름을 모두 입력해 주세요.');}
const pages=$('outline').hidden;
const chapters=pages?[]:[...$('chapters').children].map(group=>{
const [title,...sections]=[...group.querySelectorAll('input')].map(input=>input.value.trim());
return {title,sections};
});
save({...item,id:id||'book-'+crypto.randomUUID(),title:$('title').value.trim(),subject:$('subject').value,
rangeMode:pages?'pages':'theme',pages:pages?Number($('pages').value):null,chapters});
};
$('remove').onclick=()=>$('confirmDelete').showModal();
$('cancel').onclick=()=>$('confirmDelete').close();
$('delete').onclick=()=>{$('confirmDelete').close();save(null);};
