function retroSite(config,preview,art){
  'use strict';
  const root=document.documentElement,params={view:'home',index:0,wide:false,min:false,size:1,playing:false,liked:{}};
  const SIZES=[13,15,17,20,24];let timer;
  const el=(tag,cls,...kids)=>{const n=document.createElement(tag);if(cls)n.className=cls;for(const k of kids)if(k!=null&&k!==false)n.append(k);return n};
  const ICON={min:'M2 9h8v2H2z',max:'M1 1h10v10H1zM2.5 3.5v6h7v-6z',x:'M1 1h2.5L6 3.6 8.500 1H11v1L7.300 6 11 10v1H8.500L6 8.400 3.500 11H1v-1L4.700 6 1 2z',prev:'M1 2h2v12H1zM14 2v12L4 8z',next:'M13 2h2v12h-2zM2 2v12l10-6z',play:'M3 1v14l11-7z',pause:'M3 2h4v12H3zM9 2h4v12H9z',shuffle:'M1 3h4l5 8h2V9l3 3-3 3v-2H9L4 5H1zM9 3h3V1l3 3-3 3V5h-2L9 6.500 8 5zM1 11h3l1-1.500L6 11l-1 2H1z',heart:'M8 14 2 8V4l2-2h2l2 2 2-2h2l2 2v4z',home:'M8 1 1 8h2v6h4v-4h2v4h4V8h2z',plus:'M6.500 2h3v4.500H14v3H9.500V14h-3V9.500H2v-3h4.500z',minus:'M2 6.500h12v3H2z',open:'M1 3h5l1 2h8v9H1z'};
  function icon(name){const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS('http://www.w3.org/2000/svg','path');s.setAttribute('viewBox',/^(min|max|x)$/.test(name)?'0 0 12 12':'0 0 16 16');s.setAttribute('aria-hidden','true');p.setAttribute('d',ICON[name]);p.setAttribute('fill-rule','evenodd');s.append(p);return s}
  function btn(name,label,act,cls=''){const b=el('button','btn '+cls,icon(name));b.type='button';b.title=label;b.setAttribute('aria-label',label);b.onclick=act;return b}
  const cats=()=>config.categories,find=id=>cats().find(c=>c.id===id);
  const blank=i=>art(i,config.theme.accent,config.theme.paper);
  function pic(src,alt,i=0,cls=''){const w=el('span','pic '+cls),m=el('img');m.alt=alt||'';m.src=src||blank(i);m.decoding='async';m.onerror=()=>{m.onerror=null;m.src=blank(i)};w.append(m);return w}
  const safe=u=>/^(https?:|mailto:)/i.test(u||'')?u:'';
  function link(label,url,cls=''){const a=el('a',cls,label||url);if(safe(url)){a.href=url;a.target='_blank';a.rel='noopener noreferrer'}return a}
  function rich(text){const p=el('p','txt'),re=/\*\*([^*\n]+)\*\*|==([^=\n]+)==|~~([^~\n]+)~~|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g;let at=0,m;while((m=re.exec(text))){p.append(text.slice(at,m.index));p.append(m[1]?el('b','',m[1]):m[2]?el('mark','',m[2]):m[3]?el('s','',m[3]):link(m[4],m[5]));at=re.lastIndex}p.append(text.slice(at));return p}
  const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255).map(x=>x<=.04?x/12.920:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]},inkOn=h=>lum(h)>.3?'#111111':'#ffffff';
  function paint(){
    const t=config.theme,s=root.style;for(const k of ['win','wall','accent','paper','ink','title'])s.setProperty('--'+k,t[k]);
    s.setProperty('--title-end',t.titleEnd);s.setProperty('--title-ink',inkOn(t.title));s.setProperty('--win-ink',inkOn(t.win));s.setProperty('--accent-ink',inkOn(t.accent));s.setProperty('--fs',SIZES[params.size]+'px');
    root.dataset.tone=config.tone;root.dataset.font=config.font;document.title=config.pageTitle||config.title;
    document.body.dataset.pattern=config.pattern;document.body.style.backgroundImage=config.pattern==='image'&&config.wallImage?'url("'+config.wallImage.replace(/["\\\n]/g,encodeURIComponent)+'")':'';
  }
  function go(id,push=true){
    if(id!=='home'&&!find(id))id='home';if(id==='home'&&config.home==='none')id=cats()[0].id;
    params.view=id;params.min=false;if(id!=='home'){params.index=cats().findIndex(c=>c.id===id);stop()}
    draw();scrollTo(0,0);if(preview)parent.postMessage({type:'retro:view',id},'*');else if(push)try{history.pushState({id},'',id==='home'?location.pathname+location.search:'#'+encodeURIComponent(id))}catch{}
  }
  function stop(){clearInterval(timer);params.playing=false}
  function play(){if(params.playing){stop();draw();return}params.playing=true;timer=setInterval(()=>{params.index=(params.index+1)%cats().length;draw()},3000);draw()}
  function step(n){const l=cats().length;params.index=(params.index+n+l)%l;draw()}
  function resize(n){params.size=Math.max(0,Math.min(SIZES.length-1,params.size+n));draw()}
  const nameOf=c=>c.name||'이름 없음';
  function bar(title){
    const b=el('div','bar',el('h1','',title));b.append(btn('min','최소화',()=>{params.min=true;stop();draw()}),btn('max','창 넓히기',()=>{params.wide=!params.wide;draw()}));
    if(params.view!=='home'&&config.home!=='none')b.append(btn('x','닫고 메인으로',()=>go('home')));return b;
  }
  function links(){const L=config.profile.links.filter(l=>l.label||l.url);return L.length?el('div','links',...L.map(l=>link(l.label,l.url,'btn'))):null}
  function field(k,...v){return[el('dt','',k),el('dd','sunk',...v)]}
  function player(){
    const c=cats()[params.index]||cats()[0],i=cats().indexOf(c),p=config.profile;
    const cover=el('button','cover sunk',pic(c.image,nameOf(c),i));cover.type='button';cover.setAttribute('aria-label',nameOf(c)+' 열기');cover.onclick=()=>go(c.id);
    const like=btn('heart','좋아요',()=>{params.liked[c.id]=!params.liked[c.id];draw()});like.setAttribute('aria-pressed',!!params.liked[c.id]);
    const level=el('i');level.style.height=(params.size+1)/SIZES.length*100+'%';
    const deck=el('div','deck',el('div','deck-top',el('div','disc'+(params.playing?' on':'')),el('div','size',el('div','',btn('plus','글자 크게',()=>resize(1)),btn('minus','글자 작게',()=>resize(-1))),el('div','meter',level))),
      el('div','keys',btn('prev','이전 일러스트',()=>step(-1)),btn(params.playing?'pause':'play',params.playing?'넘기기 멈춤':'자동으로 넘기기',play,'w2'),btn('next','다음 일러스트',()=>step(1)),btn('open',nameOf(c)+' 열기',()=>go(c.id),'w2'),btn('shuffle','아무거나 열기',()=>{const o=cats().filter(x=>x!==c);go((o[Math.floor(Math.random()*o.length)]||c).id)}),like));
    if(c.credit)deck.append(el('p','credit','illust. '+c.credit));
    const sel=el('select');sel.setAttribute('aria-label','카테고리 바로 가기');cats().forEach(x=>{const o=el('option','',nameOf(x));o.value=x.id;sel.append(o)});sel.value=c.id;sel.onchange=()=>go(sel.value);
    const pick=field('Folder:',sel);pick[1].classList.add('pick');
    const rows=[{k:'Name:',v:[p.name,p.handle].filter(Boolean).join('  ')},...p.rows].filter(r=>r.k||r.v);
    const range=el('input');Object.assign(range,{type:'range',min:0,max:cats().length-1,value:i});range.setAttribute('aria-label','일러스트 넘기기');range.oninput=()=>{params.index=+range.value;draw('range')};
    const box=el('div','player',cover,deck,el('dl','fields',...rows.flatMap(r=>field(r.k,r.v)),...(p.bio?field('Memo:',el('span','txt',p.bio)):[]),...pick));
    if(cats().length>1)box.append(el('div','seek',el('span','',String(i+1)),range,el('span','',String(cats().length))));
    box.append(el('div','thumbs',...cats().map((x,n)=>{const b=el('button','thumb',pic(x.image,'',n,'sunk'),el('span','label',nameOf(x)));b.type='button';if(x===c)b.setAttribute('aria-current','true');b.onclick=()=>go(x.id);return b})));
    const l=links();if(l){l.style.gridColumn='1/-1';box.append(l)}return[box];
  }
  function grid(){
    const p=config.profile,facts=p.rows.filter(r=>r.k||r.v);
    const about=el('div','about',pic(p.image,p.name,4,'avatar'),el('div','',el('h2','',p.name||config.title),p.handle&&el('div','',p.handle),facts.length>0&&el('ul','facts',...facts.map(r=>el('li','',el('b','',r.k),r.v)))));
    if(p.bio){const b=el('p','bio',p.bio);b.style.gridColumn='1/-1';about.append(b)}const l=links();if(l)about.append(l);
    if(p.credit){const n=el('p','credit','profile illust. '+p.credit);n.style.gridColumn='1/-1';about.append(n)}
    const g=el('div','grid sunk',...cats().map((c,i)=>{const b=el('button','tile',pic(c.image,'',i),el('span','label',nameOf(c)));b.type='button';b.onclick=()=>go(c.id);return b}));g.style.setProperty('--cols',config.columns);return[about,g];
  }
  function viewer(src,title,text,i){
    const d=el('dialog'),x=btn('x','닫기',()=>d.close()),m=pic(src,title,i);d.append(el('div','bar',el('h1','',title||'image'),x),el('div','sunk',m));if(text)d.append(el('p','',text));d.onclick=e=>{if(e.target===d)d.close()};d.onclose=()=>d.remove();document.body.append(d);d.showModal();
  }
  function block(b){
    let body;const lines=(b.text||'').split('\n').filter(s=>s.trim());
    if(b.type==='table')body=el('dl','kv',...b.rows.filter(r=>r.k||r.v).flatMap(r=>[el('dt','',r.k),el('dd','',r.v)]));
    else if(b.type==='list')body=el('ul','li '+b.mark,...lines.map(s=>{const m=/^\s*\[( |x|v)\]\s*/i.exec(s),t=m?s.slice(m[0].length):s,r=rich(t),li=el('li',m?(m[1]!==' '?'on':''):'on');li.append(r);return li}));
    else if(b.type==='gauge')body=el('div','ga',...b.rows.filter(r=>r.k||r.v).map(r=>{const i=el('i');i.style.width=r.n+'%';const t=el('div','track',i);t.setAttribute('role','img');t.setAttribute('aria-label',[r.k,r.n+'%',r.v].filter(Boolean).join(' '));return el('div','',el('div','names',el('span','',r.k),el('span','',r.v||r.n+'%')),t)}));
    else if(b.type==='photos')body=b.photos.length?el('div','photos '+(b.layout==='one'?'one':''),...b.photos.map((p,i)=>{const o=el('button','',pic(p.image,p.title,i,'sunk'));o.type='button';o.setAttribute('aria-label',(p.title||'사진')+' 크게 보기');o.onclick=()=>viewer(p.image,p.title,[p.text,p.credit&&'illust. '+p.credit].filter(Boolean).join('\n'),i);return el('div','photo',o,p.title&&el('b','',p.title),p.text&&el('p','',p.text),p.credit&&el('p','credit','illust. '+p.credit))})):el('p','empty','아직 사진이 없어요.');
    else body=rich(b.text||'');
    const s=el('section','block');s.id='b-'+b.id;
    if(b.fold){const d=el('details','',el('summary','',el('span','',b.title||'펼쳐 보기')),el('div','in',body));s.append(d)}else{if(b.title)s.append(el('h3','',el('span','',b.title)));s.append(body)}return s;
  }
  function reading(c){
    const i=cats().indexOf(c),l=cats().length,tools=el('div','tools');
    if(config.home!=='none')tools.append(btn('home','메인으로',()=>go('home')));
    if(l>1)tools.append(btn('prev','이전 카테고리',()=>go(cats()[(i-1+l)%l].id)),btn('next','다음 카테고리',()=>go(cats()[(i+1)%l].id)));
    tools.append(el('div','path sunk','C:\\'+(config.profile.name||'my')+'\\'+nameOf(c)),btn('minus','글자 작게',()=>resize(-1)),btn('plus','글자 크게',()=>resize(1)));
    const shot=el('button','cover',pic(c.image,nameOf(c),i));shot.type='button';shot.setAttribute('aria-label','일러스트 크게 보기');shot.onclick=()=>viewer(c.image,nameOf(c),c.credit?'illust. '+c.credit:'',i);
    const side=el('aside','side sunk',shot);if(c.credit)side.append(el('p','credit','illust. '+c.credit));
    const heads=c.blocks.filter(b=>b.title),nav=el('nav');nav.setAttribute('aria-label','목차');heads.forEach(b=>{const a=el('a','',b.title);a.href='#b-'+b.id;a.onclick=e=>{e.preventDefault();const s=document.getElementById('b-'+b.id),d=s.querySelector('details');if(d)d.open=true;s.scrollIntoView({block:'start'})};nav.append(a)});if(heads.length>1)side.append(nav);
    const paper=el('article','paper sunk',el('h2','',nameOf(c)),...c.blocks.map(block));if(!c.blocks.length)paper.append(el('p','empty','아직 내용이 없어요.'));paper.tabIndex=0;
    return[tools,el('div','read',side,paper)];
  }
  function draw(keep){
    paint();const c=find(params.view);if(!c&&(params.view!=='home'||config.home==='none')){params.view=config.home==='none'?cats()[0].id:'home';return draw(keep)}
    params.index=Math.min(params.index,cats().length-1);const marks=config.bookmarks||config.home==='none',old=document.activeElement?.getAttribute('aria-label');
    const desk=el('main','desk'),title=c?nameOf(c)+' - '+config.title:config.title;
    if(!params.min){
      const f=el('div','frame'+(marks?' has-marks':'')+(c?' reading':'')+(params.wide?' wide':'')),w=el('div','win',bar(title),...(c?reading(c):config.home==='grid'?grid():player()));
      if(c&&config.status)w.append(el('div','status',el('span','',config.status),el('span','',(cats().indexOf(c)+1)+' / '+cats().length)));else if(config.status)w.append(el('div','status',el('span','',config.status),el('span','',cats().length+'개 항목')));
      f.append(w);
      if(marks){const n=el('nav','marks');n.setAttribute('aria-label','북마크');const add=(id,t)=>{const b=el('button','mark',t);b.type='button';if(params.view===id)b.setAttribute('aria-current','page');b.onclick=()=>go(id);n.append(b)};if(config.home!=='none')add('home','Main');cats().forEach(x=>add(x.id,nameOf(x)));f.append(n)}
      desk.append(f);
    }
    const start=el('button','btn',el('span','dot'),'Start');start.type='button';start.setAttribute('aria-expanded','false');
    const menu=el('div','menu');menu.hidden=true;const item=(t,act)=>{const b=el('button','',t);b.type='button';b.onclick=act;return b};
    if(config.home!=='none')menu.append(item('Main',()=>go('home')),el('hr'));cats().forEach(x=>menu.append(item(nameOf(x),()=>go(x.id))));const L=config.profile.links.filter(l=>safe(l.url));if(L.length)menu.append(el('hr'),...L.map(l=>link(l.label,l.url)));
    const toggle=o=>{menu.hidden=!o;start.setAttribute('aria-expanded',String(o));start.setAttribute('aria-pressed',String(o))};start.onclick=e=>{e.stopPropagation();toggle(menu.hidden)};closeMenu=()=>toggle(false);
    const run=el('button','btn running',el('span','',title));run.type='button';run.setAttribute('aria-pressed',String(!params.min));run.onclick=()=>{params.min=!params.min;draw()};
    const task=el('footer','task',start,run,el('time','clock',clock()),menu);
    const top=document.querySelector('.paper')?.scrollTop||0,same=drawn===params.view;
    const scroll=document.querySelector('.marks')?.scrollTop||0;
    document.querySelectorAll('.desk,.task').forEach(n=>n.remove());document.body.append(desk,task);drawn=params.view;
    if(same){const p=document.querySelector('.paper');if(p){p.style.scrollBehavior='auto';p.scrollTop=top;p.style.scrollBehavior=''}}const m=document.querySelector('.marks');if(m)m.scrollTop=scroll;
    if(keep==='range')document.querySelector('.seek input')?.focus();else if(old&&!preview)[...document.querySelectorAll('[aria-label]')].find(n=>n.getAttribute('aria-label')===old&&n.matches('button'))?.focus({preventScroll:true});
  }
  let drawn,closeMenu=()=>{};
  function clock(){return new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false})}
  setInterval(()=>{const t=document.querySelector('.clock');if(t)t.textContent=clock()},10000);
  addEventListener('click',e=>{if(!e.target.closest('.menu'))closeMenu()});addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
  if(preview)addEventListener('message',e=>{if(e.source!==parent||!e.data)return;if(e.data.type==='retro:update'){config=e.data.config;if(e.data.view){params.view=e.data.view;params.min=false;const i=cats().findIndex(c=>c.id===e.data.view);if(i>=0)params.index=i}draw()}});
  else{const read=()=>{let id='';try{id=decodeURIComponent(location.hash.slice(1))}catch{}return find(id)?id:'home'};params.view=read();addEventListener('popstate',()=>go(read(),false))}
  draw();
}
