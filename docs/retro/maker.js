(async function(){
  'use strict';
  const R=window.Retro,$=id=>document.getElementById(id),MB=1024*1024;
  let cfg=R.defaults(),sel=cfg.categories[0].id,db,ready=false,saveT,viewT,noteT,rev=0;
  const cat=()=>cfg.categories.find(c=>c.id===sel)||cfg.categories[0];
  const h=(tag,props={},...kids)=>{const{cls,aria,...rest}=props,n=document.createElement(tag);if(cls)n.className=cls;Object.assign(n,rest);for(const k in aria||{})n.setAttribute('aria-'+k,aria[k]);n.append(...kids.filter(k=>k!=null&&k!==false));return n};
  const btn=(t,onclick,cls='',label)=>h('button',{type:'button',cls:'btn '+cls,onclick,...(label?{title:label,aria:{label}}:{})},t);
  function note(t,link){$('note').replaceChildren(t);if(link)$('note').append(' ',h('a',{href:link,target:'_blank',rel:'noopener'},'사이트 열기'));$('note').hidden=false;clearTimeout(noteT);noteT=setTimeout(()=>$('note').hidden=true,link?20000:5000)}

  /* 저장과 미리보기 */
  function changed(view){
    clearTimeout(viewT);viewT=setTimeout(()=>push(view),80);$('state').textContent='저장 중';rev++;clearTimeout(saveT);saveT=setTimeout(save,500);
  }
  function push(view){if(ready)$('view').contentWindow.postMessage({type:'retro:update',config:R.normalize(cfg),view},'*')}
  async function save(){
    const mine=rev;if(!db){$('state').textContent='자동 저장 안 됨. 작업 저장을 눌러 주세요';return}
    try{await new Promise((ok,no)=>{const t=db.transaction('d','readwrite');t.objectStore('d').put(cfg,'v1');t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error)});if(mine===rev)$('state').textContent='이 브라우저에 저장됨'}catch{$('state').textContent='자동 저장 실패. 작업 저장을 눌러 주세요'}
  }

  /* 입력 부품 */
  function f(label,obj,key,o={}){
    const i=h(o.area?'textarea':'input',{value:obj[key]||'',placeholder:o.ph||'',maxLength:o.max||300,oninput:()=>{obj[key]=i.value;changed();o.after?.()}});
    if(o.bare){i.setAttribute('aria-label',label);if(o.cls)i.className=o.cls;return i}return h('label',{cls:'f'},h('span',{},label),i);
  }
  const check=(label,obj,key,after)=>{const i=h('input',{type:'checkbox',checked:!!obj[key],onchange:()=>{obj[key]=i.checked;changed();after?.()}});return h('label',{cls:'chk'},i,label)};
  const choices=(obj,key,list,after)=>h('div',{cls:'choices'},...list.map(([v,t])=>h('button',{type:'button',cls:'btn',aria:{pressed:obj[key]===v},onclick:()=>{obj[key]=v;changed(after)
    ;drawLook()}},t)));
  function move(list,i,n,redraw){const j=i+n;if(j<0||j>=list.length)return;[list[i],list[j]]=[list[j],list[i]];redraw();changed()}
  const mover=(list,i,redraw,what)=>{const u=btn('↑',()=>move(list,i,-1,redraw),'sq',what+' 위로'),d=btn('↓',()=>move(list,i,1,redraw),'sq',what+' 아래로');u.disabled=!i;d.disabled=i===list.length-1;return[u,d]};
  async function readImage(file){
    if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type))throw new Error('JPG, PNG, WebP, GIF 이미지를 골라 주세요.');
    if(file.type==='image/gif'&&file.size<=2*MB)return new Promise((ok,no)=>{const r=new FileReader;r.onload=()=>ok(r.result);r.onerror=()=>no(new Error('이미지를 읽지 못했어요.'));r.readAsDataURL(file)});
    if(file.size>30*MB)throw new Error('이미지 한 장은 30MB까지 올릴 수 있어요.');
    let b;try{b=await createImageBitmap(file)}catch{throw new Error('이미지를 읽지 못했어요: '+file.name)}
    const s=Math.min(1,1400/Math.max(b.width,b.height)),c=h('canvas',{width:Math.max(1,Math.round(b.width*s)),height:Math.max(1,Math.round(b.height*s))});c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close();
    if(file.type==='image/gif')note('2MB가 넘는 GIF는 움직이지 않는 그림으로 저장돼요.');return c.toDataURL('image/webp',.86);
  }
  function pickFiles(multiple,done){const i=h('input',{type:'file',accept:'image/png,image/jpeg,image/webp,image/gif',multiple});i.onchange=async()=>{const out=[];$('state').textContent='이미지 읽는 중';for(const x of i.files)try{out.push({src:await readImage(x),name:x.name.replace(/\.[^.]+$/,'')})}catch(e){note(e.message)}if(out.length)done(out);else $('state').textContent=''};i.click()}
  function image(label,obj,key,n,after,creditKey='credit'){
    const m=h('img',{alt:''}),show=()=>{m.src=obj[key]||R.pixelArt(n,cfg.theme.accent,cfg.theme.paper)};show();
    const set=v=>{obj[key]=v;show();changed();after?.();url.value=/^http/.test(v)?v:''};
    const url=h('input',{type:'url',placeholder:'또는 https:// 이미지 주소',value:/^http/.test(obj[key])?obj[key]:'',aria:{label:label+' 주소'},onchange:()=>{const v=url.value.trim();if(v&&!/^https?:\/\//i.test(v))return note('https://로 시작하는 주소를 넣어 주세요.');set(v)}});
    return h('div',{},h('div',{cls:'img'},m,h('div',{},h('div',{cls:'row'},btn(label+' 올리기',()=>pickFiles(false,a=>set(a[0].src))),btn('지우기',()=>set(''))),url)),creditKey&&f('그림 작가 표기 (선택)',obj,creditKey,{max:100}));
  }
  function rows(list,make,o){
    const box=h('div'),draw=()=>{box.replaceChildren(...list.map((r,i)=>h('div',{cls:'row'},...o.cells(r),btn('×',()=>{list.splice(i,1);draw();changed()},'sq','이 줄 삭제'))),btn('+ '+o.add,()=>{if(list.length>=o.max)return note(o.max+'개까지 넣을 수 있어요.');list.push(make());draw();changed();box.querySelectorAll('.row')[list.length-1].querySelector('input').focus()}))};draw();return box;
  }

  /* 카테고리 */
  const TYPES={text:'글',table:'표',list:'리스트',gauge:'게이지',photos:'사진'};
  function newBlock(type){return{id:R.uid(),type,title:'',fold:false,text:'',mark:'dot',layout:'grid',rows:type==='table'||type==='gauge'?[{k:'',v:'',n:50}]:[],photos:type==='photos'?[]:[]}}
  function drawCats(){
    const c=cat(),i=cfg.categories.indexOf(c),again=()=>drawCats();sel=c.id;
    const tiles=h('div',{cls:'cats'},...cfg.categories.map((x,n)=>h('button',{type:'button',cls:'cat',aria:{pressed:x===c},onclick:()=>{sel=x.id;drawCats();push(x.id)}},h('img',{alt:'',src:x.image||R.pixelArt(n,cfg.theme.accent,cfg.theme.paper)}),h('span',{},x.name||'이름 없음'))),h('button',{type:'button',cls:'cat add',onclick:addCat},'+ 추가'));
    const name=f('이름',c,'name',{max:40,after:()=>{tiles.children[i].querySelector('span').textContent=c.name||'이름 없음'}});
    $('p-cats').replaceChildren(h('h2',{},'일러스트와 카테고리'),tiles,h('div',{cls:'adders'},btn('일러스트 여러 장 한번에 올리기',bulk)),h('p',{cls:'help',style:'margin-top:8px'},'그림이 없는 카테고리부터 차례로 채우고, 남는 그림은 새 카테고리가 됩니다.'),
      h('h2',{},'선택한 카테고리'),name,image('일러스트',c,'image',i,()=>{tiles.children[i].querySelector('img').src=c.image||R.pixelArt(i,cfg.theme.accent,cfg.theme.paper)}),
      h('div',{cls:'adders'},...mover(cfg.categories,i,again,'카테고리').map((b,n)=>{b.textContent=n?'뒤로 보내기':'앞으로 보내기';b.classList.remove('sq');return b}),btn('복제',()=>{if(full())return;const n=structuredClone(c);n.id=R.uid();n.name=(c.name+' 복사').slice(0,40);n.blocks.forEach(b=>b.id=R.uid());cfg.categories.splice(i+1,0,n);sel=n.id;drawCats();changed(n.id)}),btn('삭제',()=>{if(cfg.categories.length<2)return note('카테고리는 하나 이상 있어야 해요.');if(!confirm('"'+(c.name||'이름 없음')+'" 카테고리를 삭제할까요?'))return;cfg.categories.splice(i,1);sel=(cfg.categories[i]||cfg.categories[i-1]).id;drawCats();changed(sel)})),
      h('h2',{},'내용'),...c.blocks.map((b,n)=>blockEditor(c,b,n)),h('p',{cls:'help'},'넣고 싶은 내용을 골라 추가하세요.'),h('div',{cls:'adders'},...Object.entries(TYPES).map(([t,n])=>btn('+ '+n,()=>{if(c.blocks.length>=60)return note('내용은 60개까지 넣을 수 있어요.');c.blocks.push(newBlock(t));drawCats();changed(c.id);const e=document.querySelectorAll('.blk');e[e.length-1].scrollIntoView({block:'nearest'})}))));
  }
  const full=()=>cfg.categories.length>=60&&(note('카테고리는 60개까지 만들 수 있어요.'),true);
  function addCat(){if(full())return;const n={id:R.uid(),name:'새 카테고리',image:'',credit:'',blocks:[newBlock('text')]};cfg.categories.push(n);sel=n.id;drawCats();changed(n.id)}
  function bulk(){pickFiles(true,list=>{let made=0;for(const p of list){const c=cfg.categories.find(x=>!x.image);if(c)c.image=p.src;else if(cfg.categories.length<60){cfg.categories.push({id:R.uid(),name:p.name.slice(0,40)||'새 카테고리',image:p.src,credit:'',blocks:[newBlock('text')]});made++}}drawCats();changed('home');note(list.length+'장을 넣었어요.'+(made?' 새 카테고리 '+made+'개를 만들었어요.':''))})}
  function blockEditor(c,b,n){
    const again=()=>drawCats(),body=[];
    if(b.type==='text')body.push(f('글',b,'text',{area:true,max:20000}),h('p',{cls:'help'},'**굵게**  ==형광펜==  ~~취소선~~  [글자](https://주소)'));
    if(b.type==='list'){const s=h('select',{onchange:()=>{b.mark=s.value;changed()}},...[['dot','네모'],['check','체크 상자'],['x','엑스']].map(([v,t])=>h('option',{value:v,selected:b.mark===v},t)));body.push(h('label',{cls:'f'},h('span',{},'앞 모양'),s),f('한 줄에 하나씩',b,'text',{area:true,max:20000}),h('p',{cls:'help'},'체크 상자에서 빈 칸으로 두려면 줄 앞에 [ ]를 붙이세요.'))}
    if(b.type==='table')body.push(rows(b.rows,()=>({k:'',v:'',n:0}),{add:'줄',max:100,cells:r=>[f('항목',r,'k',{bare:true,ph:'항목',cls:'k',max:80}),f('내용',r,'v',{bare:true,ph:'내용',max:1000})]}));
    if(b.type==='gauge')body.push(rows(b.rows,()=>({k:'',v:'',n:50}),{add:'게이지',max:100,cells:r=>{const o=h('output',{},r.n),g=h('input',{type:'range',min:0,max:100,step:5,value:r.n,aria:{label:'정도'},oninput:()=>{r.n=+g.value;o.textContent=g.value;changed()}});return[f('항목',r,'k',{bare:true,ph:'항목',cls:'k',max:80}),g,o]}}));
    if(b.type==='photos'){
      const s=h('select',{onchange:()=>{b.layout=s.value;changed()}},h('option',{value:'grid',selected:b.layout==='grid'},'작게 여러 장'),h('option',{value:'one',selected:b.layout==='one'},'크게 한 장씩'));body.push(h('label',{cls:'f'},h('span',{},'배치'),s));
      b.photos.forEach((p,i)=>body.push(h('div',{cls:'item'},image('사진',p,'image',i),f('제목',p,'title',{max:100}),f('설명',p,'text',{area:true,max:3000}),h('div',{cls:'adders'},...mover(b.photos,i,again,'사진'),btn('사진 삭제',()=>{b.photos.splice(i,1);drawCats();changed()})))));
      body.push(h('div',{cls:'adders',style:'margin-top:12px'},btn('+ 사진 올리기',()=>pickFiles(true,a=>{a.slice(0,60-b.photos.length).forEach(x=>b.photos.push({image:x.src,title:'',text:'',credit:''}));drawCats();changed(c.id)})),btn('+ 글만 있는 칸',()=>{if(b.photos.length>=60)return note('사진은 60장까지 넣을 수 있어요.');b.photos.push({image:'',title:'',text:'',credit:''});drawCats();changed()})));
    }
    return h('div',{cls:'blk'},h('div',{cls:'hd'},h('strong',{},TYPES[b.type]),...mover(c.blocks,n,again,'내용'),btn('×',()=>{const filled=b.text||b.photos.length||b.rows.some(r=>r.k||r.v);if(filled&&!confirm('이 내용을 삭제할까요?'))return;c.blocks.splice(n,1);drawCats();changed()},'sq','내용 삭제')),f('소제목 (선택)',b,'title',{max:80}),check('접어 두기 (누르면 펼쳐져요)',b,'fold'),...body);
  }

  /* 디자인 */
  function drawLook(){
    const t=cfg.theme,colors=[['title','제목줄 왼쪽'],['titleEnd','제목줄 오른쪽'],['win','창'],['wall','바탕화면'],['accent','강조'],['paper','종이'],['ink','글자']];
    $('p-look').replaceChildren(h('h2',{},'메인 화면'),choices(cfg,'home',[['player','플레이어'],['grid','일러스트 목록'],['none','북마크만']],'home'),
      h('p',{cls:'help'},{player:'큰 일러스트를 넘기다가 누르면 그 카테고리가 열려요.',grid:'프로필 아래에 일러스트가 나란히 놓여요.',none:'메인 없이 첫 카테고리가 바로 열리고, 오른쪽 북마크로 이동해요.'}[cfg.home]),
      cfg.home==='grid'?h('div',{},h('span',{},'한 줄에 몇 장'),choices(cfg,'columns',[[2,'2장'],[3,'3장'],[4,'4장']],'home')):null,
      cfg.home!=='none'?check('오른쪽에 북마크 튀어나오게 하기',cfg,'bookmarks'):null,
      h('h2',{},'색'),h('div',{cls:'swatches'},...Object.entries(R.THEMES).map(([k,v])=>{const w=h('b');w.style.background='linear-gradient('+v.win+','+v.win+') 0 10px/100% 100% no-repeat,linear-gradient(90deg,'+v.title+','+v.titleEnd+')';const bg=h('i',{},w);bg.style.background=v.wall;const same=Object.keys(t).every(x=>t[x].toLowerCase()===v[x]);return h('button',{type:'button',cls:'sw',aria:{pressed:same},onclick:()=>{cfg.theme=R.themeOf(k);drawLook();drawCats();changed()}},bg,h('em',{},v.name))})),
      h('div',{cls:'colors'},...colors.map(([k,n])=>{const i=h('input',{type:'color',value:t[k],oninput:()=>{t[k]=i.value;changed()},onchange:()=>{drawLook();drawCats()}});return h('label',{},n,i)})),
      h('h2',{},'일러스트 색감'),choices(cfg,'tone',[['color','원본 그대로'],['gray','흑백'],['duo','강조색 한 가지']]),h('p',{cls:'help'},'화면에서만 바뀌고 원본 그림은 그대로예요. 커미션 그림은 작가님의 보정 허용 여부를 확인해 주세요.'),
      h('h2',{},'바탕화면'),choices(cfg,'pattern',[['none','단색'],['dots','점'],['check','체크'],['lines','줄'],['image','사진']]),cfg.pattern==='image'?image('바탕 사진',cfg,'wallImage',4,null,null):null,
      h('h2',{},'글꼴'),choices(cfg,'font',[['pixel','픽셀'],['system','기본 고딕']]));
    [...$('p-look').childNodes].forEach(n=>{if(n.nodeType===3)n.remove()});
  }

  /* 프로필 */
  function drawMe(){
    const p=cfg.profile;
    $('p-me').replaceChildren(h('h2',{},'창'),f('창 제목',cfg,'title',{max:60}),f('브라우저 탭 이름 (비우면 창 제목)',cfg,'pageTitle',{max:100}),f('창 아래 한마디 (비우면 안 보여요)',cfg,'status',{max:120}),
      h('h2',{},'나'),h('div',{cls:'two'},f('이름',p,'name',{max:50}),f('아이디',p,'handle',{max:60})),f('소개',p,'bio',{area:true,max:1000}),
      h('h2',{},'프로필 항목'),rows(p.rows,()=>({k:'',v:''}),{add:'항목',max:12,cells:r=>[f('항목',r,'k',{bare:true,ph:'Age:',cls:'k',max:30}),f('내용',r,'v',{bare:true,ph:'내용',max:200})]}),
      h('h2',{},'프로필 사진'),h('p',{cls:'help'},'메인 화면이 일러스트 목록일 때 보여요.'),image('사진',p,'image',4),
      h('h2',{},'링크'),rows(p.links,()=>({label:'',url:''}),{add:'링크',max:12,cells:r=>[f('이름',r,'label',{bare:true,ph:'이름',cls:'k',max:40}),f('주소',r,'url',{bare:true,ph:'https://',max:500})]}));
  }

  /* 올리기 */
  const LIMIT=10*MB,size=()=>new Blob([R.render(cfg)]).size;
  function html(){const x=R.render(cfg);if(new Blob([x]).size>LIMIT*.98)throw new Error('사이트가 10MB를 넘어서 나루에 올릴 수 없어요. 사진 수를 줄이거나 이미지 주소를 써 주세요.');return x}
  let folder='';
  function drawUp(){
    const s=ready?size():0,pct=Math.min(100,s/LIMIT*100),fill=h('i');fill.style.width=pct+'%';
    const i=h('input',{value:folder,placeholder:'비워 두면 첫 화면',maxLength:60,oninput:()=>{folder=i.value}});
    $('p-up').replaceChildren(h('h2',{},'나루에 띄우기'),h('p',{cls:'help'},'위쪽 "나루에 띄우기"를 누르면 나루 창이 열려요. 로그인한 내 나루에서 바뀔 내용을 확인하고 "적용"을 누르면 바로 사이트가 됩니다.'),
      h('label',{cls:'f'},h('span',{},'올릴 폴더 이름 (선택)'),i),h('p',{cls:'help'},'비워 두면 내아이디.naru.pub 첫 화면이 바뀌어요. 이미 첫 화면이 있다면 retro처럼 폴더 이름을 적어 주세요. 그러면 내아이디.naru.pub/retro/ 에 따로 생겨요.'),
      h('h2',{},'용량'),h('div',{cls:'bar2'+(s>LIMIT*.98?' over':'')},fill),h('p',{cls:'help'},(s/MB).toFixed(1)+'MB / 10MB'),
      h('h2',{},'설정'),check('검색 엔진에 나오지 않게 요청하기',cfg,'noindex'),
      h('h2',{},'나중에 고치기'),h('p',{cls:'help'},'작업은 지금 쓰는 브라우저에 자동으로 저장돼요. 다른 기기에서 이어서 하려면 "작업 저장"으로 받은 파일을 "작업 불러오기"로 열어 주세요. 고친 뒤 다시 띄우면 사이트가 새로 바뀝니다.'),
      btn('처음부터 다시 하기',()=>{if(!confirm('지금 작업을 지우고 샘플로 돌아갈까요?'))return;cfg=R.defaults();sel=cfg.categories[0].id;drawAll();changed('home')}));
  }
  const drawAll=()=>{drawCats();drawLook();drawMe();drawUp()};

  function tab(id){for(const t of ['cats','look','me','up']){const on=t===id;$('tab-'+t).setAttribute('aria-selected',on);$('tab-'+t).tabIndex=on?0:-1;$('p-'+t).hidden=!on}if(id==='up')drawUp()}
  const T=['cats','look','me','up'];T.forEach((t,i)=>{$('tab-'+t).onclick=()=>tab(t);$('tab-'+t).onkeydown=e=>{const n=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(n){const x=T[(i+n+4)%4];tab(x);$('tab-'+x).focus()}}});
  function download(name,data,type){const u=URL.createObjectURL(new Blob([data],{type}));h('a',{href:u,download:name}).click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
  $('download').onclick=()=>{try{download('index.html',html(),'text/html;charset=utf-8');note('index.html을 받았어요. 나루 파일 편집기에 직접 올려도 됩니다.')}catch(e){note(e.message)}};
  $('backup').onclick=()=>{download('retro-profile-work.json',JSON.stringify(R.normalize(cfg)),'application/json');note('작업 파일을 받았어요.')};
  $('open').onclick=()=>$('file').click();
  $('file').onchange=async e=>{const x=e.target.files[0];e.target.value='';if(!x)return;try{let j;try{j=JSON.parse(await x.text())}catch{throw new Error('작업 파일(.json)을 골라 주세요.')}const n=R.normalize(j);if(!confirm('지금 작업을 불러온 작업으로 바꿀까요?'))return;cfg=n;sel=cfg.categories[0].id;drawAll();changed('home');note('작업을 불러왔어요.')}catch(err){note(err.message)}};
  $('go-home').onclick=()=>push('home');
  for(const m of ['pc','phone'])$(m).onclick=()=>{$('stage').classList.toggle('phone',m==='phone');$('pc').setAttribute('aria-pressed',m==='pc');$('phone').setAttribute('aria-pressed',m==='phone')};
  for(const m of ['edit','view'])$('to-'+m).onclick=()=>{document.body.classList.toggle('viewing',m==='view');$('to-edit').setAttribute('aria-pressed',m==='edit');$('to-view').setAttribute('aria-pressed',m==='view')};
  addEventListener('message',e=>{if(e.source===$('view').contentWindow&&e.data?.type==='retro:view'&&cfg.categories.some(c=>c.id===e.data.id)&&e.data.id!==sel){sel=e.data.id;drawCats()}});

  let sdk;const sdkLoad=import('https://sdk.naru.pub/sdk/1.2.0/handoff.js').then(m=>sdk=m).catch(()=>{});
  $('launch').onclick=async()=>{
    // 팝업은 클릭 직후에만 열 수 있어서 propose 앞에는 기다리는 작업을 두지 않습니다.
    try{
      if(!sdk?.propose)throw new Error('나루에 연결하지 못했어요. 새로고침한 뒤 다시 눌러 주세요.');
      const dir=folder.trim().replace(/^\/+|\/+$/g,'');if(dir&&(dir.split('/').some(s=>!s||/^[._]/.test(s))||/[\\?#:%\s]/.test(dir))){tab('up');throw new Error('폴더 이름은 retro처럼 띄어쓰기 없이 적어 주세요.')}
      const page=html();$('launch').disabled=true;
      const r=await sdk.propose({maker:'retro-profile',title:cfg.pageTitle||cfg.title,...(dir?{target:dir+'/'}:{}),files:[{path:'index.html',data:page}]});
      if(r.applied)note('나루에 띄웠어요.',r.url);else note('적용하지 않고 닫았어요. 작업은 그대로 있어요.');
    }catch(e){note(/pop-?up/i.test(e.message)?'팝업이 막혀 있어요. 이 사이트의 팝업을 허용한 뒤 다시 눌러 주세요.':e.message||'나루에 보내지 못했어요.')}finally{$('launch').disabled=false}
  };

  try{
    db=await new Promise((ok,no)=>{const q=indexedDB.open('retro-profile-maker',1);q.onupgradeneeded=()=>q.result.createObjectStore('d');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
    const d=await new Promise((ok,no)=>{const q=db.transaction('d').objectStore('d').get('v1');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});if(d){cfg=R.normalize(d);sel=cfg.categories[0].id}
    $('state').textContent=d?'저장된 작업을 불러왔어요':'';
  }catch{$('state').textContent='자동 저장 안 됨. 작업 저장을 눌러 주세요'}
  drawAll();tab('cats');
  try{await R.load()}catch{note('메이커 파일을 다 불러오지 못했어요. 새로고침해 주세요.');return}
  $('view').onload=()=>{ready=true;push()};$('view').srcdoc=R.render(cfg,true);
  await sdkLoad;$('launch').disabled=false;
})();
