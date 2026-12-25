(() => {
'use strict';
const {brand,title,guide,tools,links,other}=WinterLab;
const P=PromptLab, $=s=>document.querySelector(s);
const stations=tools.filter(t=>t.visible), pages=[guide,...stations];
const glyphs={
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 external:'<path d="M5 19 19 5M6 5h13v13"/>',
 book:'<path d="M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1zM12 6v14"/>',
 settings:'<path d="M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2"/><circle cx="13" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',close:'<path d="M5 5l14 14M19 5 5 19"/>',
 bulb:'<path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zM10 20h4m-3 3h2M9 9l3 3 3-3m-3 3v5"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1"/>',
 down:'<path d="M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5"/>',
 sparkle:'<path d="M10 3q0 8 8 9-8 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6m-3 11v5m-2.5-2.5h5"/>',
 clear:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 4v7m4-7v7"/>',
 image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m4 18 4-4 3 3 5-6 5 6"/>',
 edit:'<path d="M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4"/>',
 right:'<path d="m9 5 7 7-7 7"/>'
};
const icon=(id,size=20)=>'<svg width="'+size+'" height="'+size+'" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round">'+glyphs[id]+'</svg>';
const item=n=>'<img class="item" src="assets/item-'+n+'.webp" alt="">';
const label=t=>t.bonus?'<span class="bonus">BONUS</span>':'<span class="serial">'+t.no+'</span>';
const colors=t=>'style="--tone:'+t.color+';--tint:'+t.tint+'"';
const heading=txt=>'<h2 class="sectionTitle">'+txt+'<i aria-hidden="true"></i></h2>';
const services=()=>'<div class="services">'+links.map(([name,url])=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+name+icon('external',16)+'</a>').join('')+'</div>';
const main=$('#content'),nav=$('#nav'),notice=$('#status'),menu=$('#menu'),prefs=$('#prefs');
const storageKey='freshteacher.winter-lab.v1.'+location.pathname+'.';
let allowed=true,saving=false,current,noticeTimer;
const memory=new Map();
function notify(msg,ms=3300){
 clearTimeout(noticeTimer); notice.textContent=msg; notice.classList.toggle('show',!!msg);
 noticeTimer=setTimeout(()=>notice.classList.remove('show'),ms);
}
function storageError(){
 allowed=false;saving=false;syncPrefs();
 notify('Хранилище недоступно. Данные останутся только до перезагрузки.',5000);
}
function syncPrefs(){
 $('#settings').innerHTML=icon('settings',21)+'<span>Черновики</span><small>'+(saving?'Сохранение вкл.':'Сохранение выкл.')+'</small>';
 $('#autosave').checked=saving; $('#autosave').disabled=!allowed;
 $('#prefText').textContent=!allowed?'Браузер ограничил доступ к хранилищу. Черновики доступны до перезагрузки.':saving?'Поля и текст промпта сохраняются только на этом устройстве. При отключении сохранённые копии удалятся, открытые формы останутся до перезагрузки.':'Сейчас данные доступны только до перезагрузки. При включении сохранятся и текущие формы.';
}
try{saving=localStorage.getItem(storageKey+'off')!=='1'}catch{storageError()}
syncPrefs();
function blank(t){return {raw:P.initial(t),out:'',edited:false,stale:false,changed:false,image:null,hadImage:false,attach:false}}
function state(t){
 if(memory.has(t.id))return memory.get(t.id);
 const s=blank(t);
 if(saving){
  try{
   const saved=JSON.parse(localStorage.getItem(storageKey+t.id)||'null');
   if(saved&&saved.raw){
    for(const q of t.fields){
     const val=saved.raw[q.id],custom=saved.raw[q.id+'Custom'];
     if(q.type==='chips'?Array.isArray(val):['number','string'].includes(typeof val))s.raw[q.id]=val;
     if(typeof custom==='string')s.raw[q.id+'Custom']=custom;
    }
    P.reconcile(t,s.raw);
    s.out=typeof saved.out==='string'?saved.out:'';
    s.edited=!!saved.edited;s.hadImage=!!saved.hadImage;s.attach=!!saved.attach;s.changed=true;
    s.stale=!!saved.stale||!!(s.out&&saved.revision!==2)||!!(s.hadImage&&s.out);
   }
  }catch{notify('Не удалось восстановить этот черновик.')}
 }
 memory.set(t.id,s);return s;
}
function save(t,s){
 if(!saving)return;
 try{
  const {raw,out,edited,stale,hadImage,attach}=s;
  localStorage.setItem(storageKey+t.id,JSON.stringify({revision:2,raw,out,edited,stale,hadImage,attach}));
 }catch{storageError()}
}
function removeSaved(t){
 try{localStorage.removeItem(storageKey+t.id)}catch{storageError()}
}
function revoke(s){if(s.image)URL.revokeObjectURL(s.image.url)}
$('#settings').onclick=()=>{toggleMenu(false);prefs.showModal()};
$('#autosave').onchange=e=>{
 const on=e.target.checked;
 if(!on&&!confirm('Отключить сохранение и удалить копии всех черновиков из браузера? До перезагрузки формы останутся заполненными.'))return syncPrefs();
 try{
  if(!on)tools.forEach(state);
  localStorage.setItem(storageKey+'off',on?'0':'1');saving=on;
  for(const t of tools){
   if(!on)removeSaved(t);
   else if(memory.get(t.id)?.changed)save(t,state(t));
  }
 }catch{storageError()}
 syncPrefs();
};
$('#removeAll').onclick=()=>{
 if(!confirm('Удалить содержимое всех форм, включая промпты и предпросмотры изображений? Это действие нельзя отменить.'))return;
 memory.forEach(revoke);memory.clear();tools.forEach(removeSaved);
 prefs.close();render(false);notify(allowed?'Все формы очищены':'Формы очищены в памяти. Проверьте доступ к хранилищу браузера.');
};
function toggleMenu(open){
 $('#sidebar').classList.toggle('expanded',open);
 menu.setAttribute('aria-expanded',String(open));
 menu.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
 menu.innerHTML=icon(open?'close':'menu',25);
}
$('#brand').textContent=brand;$('#subbrand').textContent=title;
menu.onclick=()=>toggleMenu(menu.getAttribute('aria-expanded')!=='true');
toggleMenu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){toggleMenu(false);menu.focus()}});
document.addEventListener('click',e=>{if(!$('#sidebar').contains(e.target))toggleMenu(false)});
$('#sidebar').addEventListener('focusout',e=>{if(e.relatedTarget&&!$('#sidebar').contains(e.relatedTarget))toggleMenu(false)});
nav.setAttribute('role','tablist');nav.setAttribute('aria-orientation','vertical');
nav.innerHTML='<a class="navItem home" href="#guide" role="tab" id="tab-guide" aria-controls="panel-guide">'+icon('book',22)+'<span>'+guide.name+'</span>'+icon('right',15)+'</a>'+
 '<div class="navLabel" aria-hidden="true">Конструкторы</div>'+
 stations.map(t=>'<a class="navItem toolLink" href="#'+t.id+'" role="tab" id="tab-'+t.id+'" aria-controls="panel-'+t.id+'" '+colors(t)+'>'+item(t.icon)+'<span class="navName">'+label(t)+t.name+'</span></a>').join('');
const tabs=Array.from(nav.querySelectorAll('[role=tab]'));
nav.addEventListener('keydown',e=>{
 const index=tabs.indexOf(document.activeElement);
 if(index<0)return;
 if(e.key===' '){e.preventDefault();tabs[index].click();return}
 const i={ArrowDown:(index+1)%tabs.length,ArrowUp:(index-1+tabs.length)%tabs.length,Home:0,End:tabs.length-1}[e.key];
 if(i!==undefined){e.preventDefault();tabs[i].focus()}
});
main.innerHTML=pages.map(t=>'<section role="tabpanel" id="panel-'+t.id+'" aria-labelledby="tab-'+t.id+'" hidden></section>').join('');
function guideView(){
 const steps=[
  ['Выберите инструмент','Найдите конструктор под задачу урока.'],
  ['Соберите промпт','Выберите параметры. В плане можно уточнить каждый шаг перед сборкой промпта.'],
  ['Получите материал','Вставьте промпт в нейросеть и проверьте результат.']
 ];
 const cards=stations.map(t=>'<a class="card" href="#'+t.id+'" '+colors(t)+'>'+
  '<div class="cardTop">'+label(t)+'<span>'+t.short+'</span></div>'+item(t.icon)+'<h3>'+t.name+'</h3><p>'+t.goal+'</p><span class="openTool">Открыть конструктор '+icon('arrow',18)+'</span></a>').join('');
 return '<div class="hero">'+
  '<div class="eyebrow"><img src="assets/snow.svg" alt=""> Зимняя лаборатория</div>'+
  '<h1></h1><p>'+stations.length+' '+(stations.length===1?'инструмент':stations.length<5?'инструмента':'инструментов')+' для создания материалов, которые работают на уроке</p>'+
  '<a class="btn primary start" href="#instruments">Начать работу '+icon('arrow',22)+'</a></div>'+
  '<section class="how">'+heading('Как пользоваться')+'<ol class="steps">'+
  steps.map(([h,p],i)=>'<li><div class="stepPic">'+item(i+8)+'<b>'+(i+1)+'</b></div><div><h3>'+h+'</h3><p>'+p+'</p></div></li>').join('')+'</ol></section>'+
  '<section class="info"><div class="infoHeader">'+icon('bulb',26)+'<h3>Как получить готовый материал</h3></div>'+
  '<p><strong>Каждый конструктор разрабатывает только промпт.</strong> Сайт не создаёт готовые рабочие листы, тетради или игры и не генерирует материалы с помощью ИИ. Чтобы получить результат, скопируйте промпт и вставьте его в выбранную нейросеть.</p>'+
  services()+'<details><summary>Какую нейросеть выбрать</summary><p>Для текстовых заданий, рабочих листов и тетрадей можно использовать ChatGPT или Gemini. Если вам нужен интерактивный материал с автопроверкой, выберите соответствующий формат в конструкторе и попробуйте создать его в инструменте генерации кода, в том числе на Arena AI. Полученный материал обязательно проверьте перед уроком: язык, ответы, уровень сложности и работу интерактивных элементов.</p></details></section>'+
  '<section id="instruments" tabindex="-1">'+heading('Конструкторы')+
  '<p class="intro">Добро пожаловать в зимнюю лабораторию FreshTeacher! Здесь собраны инструменты, которые помогают превратить ваши педагогические задачи в подробные промпты для создания авторских учебных материалов.</p><div class="cards">'+cards+'</div></section>'+
  '<section class="memo"><h3>'+icon('sparkle')+' Памятка преподавателю</h3><p>Опишите конкретный класс и выберите посильную цель. Используйте только обезличенные данные. Скриншот или картинку приложите в нейросеть вместе с промптом. Перед уроком проверьте язык, ответы, сложность и работу интерактива.</p></section>';
}
function markTitle(panel){
 const h=panel.querySelector('.hero h1'), words=title.split(' ');
 const em=document.createElement('em');em.textContent=words.pop();
 h.append(words.join(' ')+(words.length?' ':''),em);
}

// Шаблоны содержат только настройки сайта. Ввод и черновики задаём через value или textContent.
function field(q){
 const {id,type,options,required,source,hint}=q;
 const multi=type==='chips'||type==='radio';
 const tag=multi?'fieldset':'div', aid='f-'+id, desc=(hint?'hint-'+id+' ':'')+'err-'+id;
 if(type==='info')return '<div class="field wide fileNote" id="row-'+id+'">'+icon('image',22)+'<span>'+q.label+'</span></div>';
 let text=q.label+((required||source)?' <span class="star">*</span>':'');
 if(type==='number') text+=' <span class="range">('+q.min+'–'+q.max+')</span>';
 const attr='id="'+aid+'" data-key="'+id+'" aria-describedby="'+desc+'" '+(required?'required ':'');
 const ph=q.placeholder?' placeholder="'+q.placeholder+'"':'';
 let control;
 if(multi){
  control='<div class="choices">'+options.map(o=>'<label class="chip"><input type="'+(type==='chips'?'checkbox':'radio')+'" data-key="'+id+'" name="'+id+'" value="'+o+'" aria-describedby="'+desc+'"><span>'+(q.names?q.names[o]:o)+'</span></label>').join('')+'</div>';
 }else if(type==='select')control='<select '+attr+'>'+options.map(o=>'<option>'+o+'</option>').join('')+'</select>';
 else if(type==='textarea')control='<textarea rows="3" '+attr+ph+'></textarea>';
 else control='<input type="'+type+'" '+attr+ph+(type==='number'?' min="'+q.min+'" max="'+q.max+'" step="1" inputmode="numeric"':'')+'>';
 const custom=options?.includes(other)?'<label class="custom" hidden>Свой вариант <span class="star">*</span><input id="'+aid+'Custom" data-key="'+id+'Custom" type="text" aria-describedby="err-'+id+'" placeholder="Укажите свой вариант"></label>':'';
 return '<'+tag+' id="row-'+id+'" class="field '+(q.wide?'wide':'')+'">'+(multi?'<legend>'+text+'</legend>':'<label for="'+aid+'">'+text+'</label>')+
   control+custom+(hint?'<p class="hint" id="hint-'+id+'">'+hint+'</p>':'')+
   (source?'<div class="upload"><label class="btn soft">'+icon('image')+'Выбрать изображение<input type="file" accept="image/jpeg,image/png,image/webp" id="imageFile"></label><p class="hint">Только локальный просмотр PNG, JPG или WebP. Сайт не распознаёт текст и не отправляет файл.</p><div id="preview" hidden><img alt="Предпросмотр"><span></span><button id="detach" type="button">Убрать</button></div><p class="hint" id="fileLost" hidden>При перезагрузке изображение не сохраняется. Выберите его снова или заполните описание.</p></div>':'')+
   '<p class="error" id="err-'+id+'" role="alert"></p></'+tag+'>';
}
function sectionView(t,g,i){
 const title='<h2><span>'+(i+1)+'</span>'+g.name+'</h2>';
 if(g.rows){
  const rows=g.rows.map((qs,j)=>'<details class="mapstep" id="map-'+j+'"><summary><b>'+(j+1)+'</b><span class="stepTitle"></span><small class="stepTime"></small>'+icon('right',16)+'</summary><div class="stepInfo"><p class="stepBody"></p>'+qs.map(field).join('')+'</div></details>').join('');
  return '<section class="formBlock route" id="route">'+title+'<p class="sectionHelp">Откройте шаг, чтобы изменить задачу или добавить своё условие. Время распределяется автоматически.</p><div id="mapStats"></div><div id="mapAlert" hidden></div><div class="maprows">'+rows+'</div><button type="button" id="unfold">Раскрыть все шаги</button><p class="hint">Уточнения привязаны к номеру шага. При сокращении плана скрытые шаги сохранятся в форме и не попадут в промпт.</p></section>';
 }
 const fields='<div class="fields">'+g.fields.map(field).join('')+'</div>';
 if(g.advanced)return '<section id="method" class="formBlock method">'+title+fields+'</section>';
 return '<section class="formBlock"'+(i===t.sections.length-1?' id="delivery"':'')+'>'+title+fields+
    (t.id==='textbook'&&!i?'<button class="btn primary quick" type="submit">Сформировать промпт '+icon('arrow',18)+'</button><p class="hint">Остальные параметры можно оставить по умолчанию.</p>':'')+'</section>';
}
function routePanel(t,r,s){
 const group=t.sections.find(g=>g.rows);
 const rows=group.rows.map((qs,i)=>$('#map-'+i));
 const unfold=$('#unfold');
 const update=()=>unfold.textContent=rows.some(x=>!x.hidden&&!x.open)?'Раскрыть все шаги':'Свернуть шаги';
 rows.forEach(x=>x.addEventListener('toggle',update));
 unfold.onclick=()=>{const open=rows.some(x=>!x.hidden&&!x.open);rows.forEach(x=>x.open=open);update()};
 for(const button of document.querySelectorAll('[data-jump]')){
  if(!button.dataset.jump)continue;
  button.onclick=()=>{
   const target=$('#'+button.dataset.jump);
   target.scrollIntoView({block:'start'});
   const first=target.querySelector('summary, input:not(:disabled), textarea:not(:disabled),select:not(:disabled)');
   if(first)first.focus({preventScroll:true});
  };
 }
 return function refresh(){
  const {v}=P.prepare(t,r,!!s.image);
  const steps=P.plan(t,v);
  const {brief,warnings}=P.guidance(t,v);
  rows.forEach((box,i)=>{
    const step=steps[i];
    box.hidden=!step;
    if(!step)return;
    box.querySelector('.stepTitle').textContent=step.title;
    box.querySelector('.stepTime').textContent=step.duration;
    box.querySelector('.stepBody').textContent=step.body;
    box.classList.toggle('personal',!!(step.note||step.move));
  });
  const txt=steps.length?brief+(v.time?' · '+v.time+' мин':''):'Проверьте количество шагов';
  $('#mapStats').textContent=txt;
  $('#shortStats').textContent=txt;
  unfold.hidden=!steps.length;update();
  for(const box of [$('#hints'),$('#mapAlert')]){
    box.hidden=!warnings.length;box.textContent=warnings.join(' ');
  }
 };
}

function toolView(t){
 return '<header class="toolHero" '+colors(t)+'><div><div class="toolKicker">'+label(t)+t.short+'</div><h1>'+t.name+'</h1><p>'+t.goal+'</p></div>'+item(t.icon)+'</header>'+
  '<div class="actions"><button class="btn soft" id="example" type="button">'+icon('sparkle',19)+' Заполнить пример</button><button id="clear" type="button">'+icon('clear',17)+' Очистить</button><span><b class="star">*</b> Обязательные поля</span></div>'+
  '<nav class="jumpRow" aria-label="Разделы формы"><button type="button" data-jump="method">'+icon('settings',16)+' Методика</button><button type="button" data-jump="route">'+icon('book',16)+' '+t.route.name+'</button><button type="button" data-jump="delivery">Формат и результат</button><span id="shortStats"></span></nav><div id="hints" hidden></div>'+
  '<div class="workspace"><form id="builder" novalidate>'+
  t.sections.map((g,i)=>sectionView(t,g,i)).join('')+
  '<button class="btn primary generate" type="submit">'+icon('sparkle',22)+' Сформировать промпт</button></form>'+
  '<section class="result" id="result"><div class="resultHead"><h2><label for="prompt">Ваш промпт</label></h2><span id="counter"></span></div>'+
  '<p id="stale" hidden>Настройки или шаблон обновились. Сформируйте промпт заново, чтобы учесть изменения.</p>'+
  '<button type="submit" form="builder" class="btn soft previewBuild">'+icon('sparkle',17)+' Сформировать промпт</button>'+
  '<div class="paper"><textarea id="prompt" spellcheck="false" aria-label="Текст промпта" aria-describedby="editHint"></textarea>'+
  '<div id="empty">'+item(10)+'<strong>Здесь появится промпт</strong><p>Заполните форму или попробуйте готовый пример. Затем нажмите «Сформировать промпт».</p></div></div>'+
  '<p class="hint editHint" id="editHint">'+icon('edit',15)+' Текст можно редактировать</p>'+
  '<div class="fileNote" id="attachHint" hidden>'+icon('image',20)+'<span>Приложите изображение в нейросеть вместе с промптом. Файл не передаётся автоматически.</span></div>'+
  '<button class="btn primary" id="copy" type="button">'+icon('copy')+' Копировать</button><div class="downloads">'+['md','txt'].map(ext=>'<button class="btn soft" type="button" data-ext="'+ext+'">'+icon('down',16)+' Скачать .'+ext+'</button>').join('')+'</div>'+
  '<details class="next"><summary>Куда вставить промпт</summary><p>Выберите нейросеть, перенесите в неё текст, при необходимости добавьте файл. Перед уроком проверьте материал и работу интерактива.</p>'+services()+'</details></section></div>';
}
function bind(t){
 const form=$('#builder'),s=state(t),r=s.raw, out=$('#prompt'), copy=$('#copy'), downloads=document.querySelectorAll('[data-ext]');
 const refreshPlan=routePanel(t,r,s);
 out.value=s.out;
 function refreshResult(){
   $('#counter').textContent=Array.from(s.out).length+' зн.';
   $('#empty').hidden=!!s.out;
   $('#stale').hidden=!s.stale||!s.out;
   $('#attachHint').hidden=!(s.out?s.attach:P.wantsImage(r,s.image));
   copy.disabled=!s.out.trim();downloads.forEach(b=>b.disabled=copy.disabled);
 }
 function showImage(){
   const prev=$('#preview');if(!prev)return;
   prev.hidden=!s.image;$('#fileLost').hidden=!s.hadImage||!!s.image;
   if(s.image){prev.querySelector('img').src=s.image.url;prev.querySelector('span').textContent=s.image.name}
   else prev.querySelector('img').removeAttribute('src');
 }
 function sync(){
  for(const q of t.fields){
   const wrap=$('#row-'+q.id),active=P.active(q,r);
   wrap.hidden=!active;
   if(q.type==='info')continue;
   const opts=P.options(q,r),custom=P.isOther(q,r);
   if(q.explain&&active)$('#hint-'+q.id).textContent=q.explain[r[q.id]];
   if(!active)error(q,'');
   const opt=wrap.querySelector('.custom');if(opt)opt.hidden=!custom;
   const el=$('#f-'+q.id);
   if(el?.options)Array.from(el.options).forEach(o=>o.hidden=o.disabled=!opts.includes(o.value));
   for(const c of wrap.querySelectorAll('[data-key]')){
    const prop=c.dataset.key;
    if(c.type==='radio'||c.type==='checkbox'){
     c.parentElement.hidden=!opts.includes(c.value);c.disabled=!active||c.parentElement.hidden;
     c.checked=c.type==='checkbox'?r[prop].includes(c.value):r[prop]===c.value;
    }else{
     c.disabled=!active||(prop!==q.id&&!custom);
     if(c!==document.activeElement&&c.value!==String(r[prop]??''))c.value=r[prop]??'';
    }
   }
  }
  refreshPlan();refreshResult();
 }
 function error(q,text){
  const err=$('#err-'+q.id);if(!err)return;
  err.textContent=text;
  const wrap=$('#row-'+q.id);
  wrap.classList.toggle('bad',!!text);
  wrap.querySelectorAll('[data-key]').forEach(c=>c.setAttribute('aria-invalid',String(!!text)));
 }
 function changed(){
  s.changed=true;s.stale=!!s.out;P.reconcile(t,r);sync();save(t,s);
 }
 form.addEventListener('input',e=>{
  const c=e.target,k=c.dataset.key;if(!k)return;
  const q=t.fields.find(z=>z.id===k||z.id+'Custom'===k);
  error(q,'');
  r[k]=c.type==='checkbox'?Array.from(form.querySelectorAll('input[name="'+k+'"]:checked')).map(b=>b.value):c.value;
  changed();
 });
 if($('#imageFile')){
   const fileInput=$('#imageFile');
   let pending=0;
   fileInput.onchange=async()=>{
    const file=fileInput.files[0];if(!file)return;
    fileInput.value='';const n=++pending;
    if(!['image/png','image/jpeg','image/webp'].includes(file.type))return notify('Выберите изображение PNG, JPG или WebP.');
    const img=new Image();img.src=URL.createObjectURL(file);
    try{await img.decode()}catch{URL.revokeObjectURL(img.src);notify('Не удалось открыть изображение. Выберите другой файл.');return}
    if(!form.isConnected||n!==pending){URL.revokeObjectURL(img.src);return}
    revoke(s);s.image={url:img.src,name:file.name};s.hadImage=true;
    error({id:'source'},'');showImage();changed();
   };
   $('#detach').onclick=()=>{pending++;revoke(s);s.image=null;s.hadImage=false;showImage();changed();fileInput.focus()};
 }
 function reset(example){
   if((s.changed||s.out||s.image)&&!confirm(example?'Заменить данные и промпт этого конструктора готовым примером?':'Очистить только эту форму и её промпт?'))return;
   revoke(s);const next=blank(t);
   if(example){Object.assign(next.raw,t.example);next.changed=true;P.reconcile(t,next.raw);save(t,next)}
   else removeSaved(t);
   memory.set(t.id,next);render(false);notify(example?'Пример заполнен. Теперь можно сформировать промпт.':'Форма очищена');
 }
 $('#example').onclick=()=>reset(true);$('#clear').onclick=()=>reset(false);
 form.onsubmit=e=>{
   e.preventDefault();
   const {v,errors}=P.prepare(t,r,!!s.image);
   let first;
   for(const q of t.fields){
    error(q,errors[q.id]||'');
    if(errors[q.id]&&!first)first=q;
   }
   if(first){
    const row=$('#row-'+first.id);
    const parent=row.closest?.('details');if(parent)parent.open=true;
    row.scrollIntoView({block:'center'});(P.isOther(first,r)?$('#f-'+first.id+'Custom'):row.querySelector('[data-key]:not(:disabled)')).focus({preventScroll:true});
    notify(errors[first.id]);return;
   }
   if(s.edited&&!confirm('В тексте есть ваши правки. Заменить его новым промптом?'))return;
   s.out=P.create(t,v);s.changed=true;s.edited=false;s.stale=false;s.hadImage=!!s.image;s.attach=v.image;
   out.value=s.out;out.scrollTop=0;out.setSelectionRange(0,0);
   save(t,s);refreshResult();
   const wide=matchMedia('(min-width: 1151px)').matches;
   $('#result').scrollTop=0;
   $('#result').scrollIntoView({block:wide?'nearest':'start'});
   if(wide)out.focus({preventScroll:true});
   notify('Промпт сформирован');
 };
 out.oninput=()=>{s.out=out.value;s.edited=true;s.changed=true;save(t,s);refreshResult()};
 copy.onclick=async()=>{
  const text=out.value;let ok=false;
  try{if(window.isSecureContext&&navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);ok=true}}catch{}
  if(!ok&&out.isConnected){
   out.focus();out.select();out.setSelectionRange(0,text.length);
   try{ok=document.execCommand('copy')===true}catch{}
  }
  if(out.isConnected)notify(ok?'Скопировано':'Текст выделен. Используйте «Копировать», Ctrl+C или ⌘C.',ok?2200:5500);
 };
 downloads.forEach(button=>button.onclick=()=>{
  const ext=button.dataset.ext;
  const blob=new Blob([out.value],{type:(ext==='md'?'text/markdown':'text/plain')+';charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='freshteacher-'+t.no+'-'+t.id+'.'+ext;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 });
 sync();showImage();
}
function render(focus=true){
 const key=location.hash.slice(1);
 const t=pages.find(p=>p.id===key)||guide;
 toggleMenu(false);
 const panel=$('#panel-'+t.id);
 if(current&&current!==panel){current.hidden=true;current.replaceChildren()}
 current=panel;
 for(const a of tabs){
  const selected=a.id==='tab-'+t.id;
  a.setAttribute('aria-selected',String(selected));a.tabIndex=selected?0:-1;
 }
 panel.hidden=false;panel.innerHTML=t===guide?guideView():toolView(t);
 if(t===guide)markTitle(panel);else bind(t);
 document.title=(t===guide?title:t.name)+' | '+brand;
 if(focus)main.focus({preventScroll:true});
 if(key==='instruments')$('#instruments').scrollIntoView({block:'start'});
 else window.scrollTo(0,0);
}
window.addEventListener('hashchange',()=>render());
matchMedia('(max-width:900px)').addEventListener?.('change',()=>toggleMenu(false));
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');
 if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 if(a.hash==='#content'){e.preventDefault();main.focus();return}
 if(a.hash===location.hash){e.preventDefault();render()}
});
render(false);
})();
