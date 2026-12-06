(async function(){
  'use strict';
  const T=window.StoryTemplate,$=id=>document.getElementById(id),uid=()=>crypto.randomUUID();
  let config=T.defaults(),selected=config.categories[0].id,saveTimer,noticeTimer,db,revision=0,previewReady=false,previewTimer;
  function notice(t){$('notice').textContent=t;$('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,4500)}
  function category(){return config.categories.find(s=>s.id===selected)||config.categories[0]}
  function field(label,value,change,kind='input'){
    const el=document.createElement('label');el.append(document.createTextNode(label));const input=document.createElement(kind);input.value=value;input.addEventListener('input',()=>change(input.value));el.append(input);return el;
  }
  function button(label,action,className='small'){const b=document.createElement('button');b.type='button';b.textContent=label;b.className=className;b.onclick=action;return b}
  function updatePreview(){if(previewReady)$('preview').contentWindow.postMessage({type:'story-update',config},'*')}
  function update(select=false,photoIndex){
    clearTimeout(previewTimer);previewTimer=setTimeout(()=>{updatePreview();if(select)$('preview').contentWindow.postMessage({type:'story-select',id:selected},'*');if(Number.isInteger(photoIndex))$('preview').contentWindow.postMessage({type:'story-photo',index:photoIndex},'*')},100);
    $('save-state').textContent='저장 중…';revision++;clearTimeout(saveTimer);saveTimer=setTimeout(save,400);
  }
  async function save(){
    if(!db){$('save-state').textContent='작업 저장 파일로 보관해 주세요';return}
    const current=revision;
    try{await new Promise((resolve,reject)=>{const tx=db.transaction('drafts','readwrite');tx.objectStore('drafts').put(config,'story-profile-v1');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)});if(current===revision)$('save-state').textContent='이 브라우저에 저장됨'}catch{$('save-state').textContent='자동 저장 실패 · 작업 저장을 눌러 주세요'}
  }
  function imageControl(label,get,set,fallback=0){
    const root=document.createElement('div');root.className='image-control';const title=document.createElement('span');title.className='image-label';title.textContent=label;root.append(title);
    const row=document.createElement('div');row.className='image-input';const img=document.createElement('img');img.alt=label;img.src=get()||T.placeholder(fallback);img.onerror=()=>{img.onerror=null;img.src=T.placeholder(fallback)};
    const upload=document.createElement('label');upload.className='file-button';upload.textContent='이미지 업로드';const input=document.createElement('input');input.type='file';input.accept='image/png,image/jpeg,image/webp,image/gif';input.hidden=true;upload.append(input);upload.tabIndex=0;upload.setAttribute('role','button');upload.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();input.click()}};
    const clear=button('지우기',()=>{set('');img.src=T.placeholder(fallback);url.value='';update()},'');row.append(img,upload,clear);root.append(row);
    const url=document.createElement('input');url.type='url';url.placeholder='또는 https:// 이미지 주소';url.setAttribute('aria-label',label+' 주소');url.value=get().startsWith('http')?get():'';
    url.onchange=()=>{const value=url.value.trim();if(value&&!/^https?:\/\//i.test(value)){notice('http 또는 https로 시작하는 이미지 주소를 넣어 주세요.');return}set(value);img.onerror=()=>{img.onerror=null;img.src=T.placeholder(fallback)};img.src=value||T.placeholder(fallback);update()};root.append(url);
    input.onchange=async()=>{const f=input.files[0];if(!f)return;upload.style.opacity='.5';try{const value=await readImage(f);set(value);img.src=value;url.value='';update()}catch(e){notice(e.message||'이미지를 읽지 못했어요.')}finally{input.value='';upload.style.opacity=''}};
    return root;
  }
  async function readImage(file){
    if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type))throw new Error('JPG, PNG, WebP, GIF 이미지를 선택해 주세요.');
    if(file.size>20*1024*1024)throw new Error('이미지 한 장은 20MB 이하로 선택해 주세요.');
    const image=await createImageBitmap(file);try{const scale=Math.min(1,1600/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);if(file.type==='image/gif')notice('GIF는 첫 프레임으로 저장돼요.');return canvas.toDataURL('image/webp',.9)}finally{image.close()}
  }
  function tabs(){
    $('category-tabs').replaceChildren();config.categories.forEach(s=>{const b=button(s.name||'이름 없음',()=>{selected=s.id;categoryEditor();tabs();$('preview').contentWindow.postMessage({type:'story-select',id:selected},'*')},'');b.setAttribute('aria-pressed',String(s.id===selected));$('category-tabs').append(b)});
  }
  function categoryEditor(){
    const s=category(),index=config.categories.indexOf(s),card=document.createElement('div');card.className='category-card';const actions=document.createElement('div');actions.className='category-actions';actions.append(Object.assign(document.createElement('span'),{textContent:'카테고리 설정'}));
    for(const [text,dir] of [['위로',-1],['아래로',1]]){const b=button(text,()=>{const i=config.categories.indexOf(s);[config.categories[i],config.categories[i+dir]]=[config.categories[i+dir],config.categories[i]];refreshCategories();update(true)},'');b.disabled=index+dir<0||index+dir>=config.categories.length;actions.append(b)}
    actions.append(button('복제',()=>{if(config.categories.length>=100)return notice('카테고리는 100개까지 만들 수 있어요.');const copy=structuredClone(s);copy.id=uid();copy.name+=' 복사';copy.posts.forEach(p=>p.id=uid());config.categories.splice(index+1,0,copy);selected=copy.id;refreshCategories();update(true)},''));
    const remove=button('삭제',()=>{if(!confirm('이 카테고리를 삭제할까요?'))return;config.categories.splice(config.categories.indexOf(s),1);selected=config.categories[Math.max(0,index-1)].id;refreshCategories();update(true)},'danger');remove.disabled=config.categories.length===1;actions.append(remove);card.append(actions);
    const fields=document.createElement('div');fields.className='fields';fields.append(field('카테고리 이름',s.name,v=>{s.name=v;tabs();update()}),field('제목 위 작은 문구',s.eyebrow,v=>{s.eyebrow=v;update()}));
    const select=document.createElement('select');select.setAttribute('aria-label','카테고리 내용 형식');for(const [value,label] of [['text','글 · 문단'],['list','리스트'],['gallery','사진 게시글']])select.append(Object.assign(document.createElement('option'),{value,textContent:label}));select.value=s.type;select.onchange=()=>{s.type=select.value;categoryEditor();update(true)};const typeLabel=document.createElement('label');typeLabel.append(document.createTextNode('내용 형식'),select);fields.append(typeLabel);
    fields.append(imageControl('스토리 썸네일',()=>s.thumbnail,v=>s.thumbnail=v,index),field('스토리 썸네일 커미션주',s.thumbnailCredit||'',v=>{s.thumbnailCredit=v;update()}),imageControl('이 카테고리의 프로필 · 없으면 기본 프로필',()=>s.profile,v=>s.profile=v,index),field('이 카테고리의 프로필 커미션주',s.profileCredit||'',v=>{s.profileCredit=v;update()}),Object.assign(document.createElement('p'),{className:'help',textContent:'커미션주 이름만 적으면 commission by © 이름으로 표시됩니다. 비워 두면 표시하지 않아요. 기본 프로필을 쓰는 카테고리는 사이트 설정의 커미션주가 함께 적용됩니다.'}));
    if(s.type==='text')fields.append(field('본문 · 빈 줄로 문단 구분',s.body,v=>{s.body=v;update()},'textarea'));
    else if(s.type==='list'){
      fields.append(field('리스트 · 한 줄에 항목 하나',s.body,v=>{s.body=v;update()},'textarea'));
      fields.append(Object.assign(document.createElement('p'),{className:'help',textContent:'예: 은혼 | 오키타 소고. 세로선(|) 앞에는 장르, 뒤에는 이름을 적습니다. 화면에서는 두 줄로 나뉘어 보여요. 이름만 한 줄씩 적어도 됩니다.'}));
      fields.append(button('가나다순 정렬',()=>{s.body=s.body.split('\n').filter(t=>t.trim()).sort((a,b)=>a.localeCompare(b,'ko')).join('\n');categoryEditor();update()},''));
    }else{
      const heading=document.createElement('div');heading.className='section-heading';heading.append(Object.assign(document.createElement('h2'),{textContent:'게시글 사진'}),button('+ 사진 추가',()=>{if(s.posts.length>=100)return notice('사진은 카테고리마다 100장까지 추가할 수 있어요.');s.posts.push({id:uid(),image:'',title:'새 이야기',description:'',alt:'',credit:''});categoryEditor();update(true)}));fields.append(heading);
      s.posts.forEach((p,i)=>{
        const post=document.createElement('div');post.className='post-card';const head=document.createElement('div');head.className='post-head';head.append(Object.assign(document.createElement('span'),{textContent:'사진 '+(i+1)}));const tools=document.createElement('div');
        for(const [text,dir] of [['위로',-1],['아래로',1]]){const b=button(text,()=>{[s.posts[i],s.posts[i+dir]]=[s.posts[i+dir],s.posts[i]];categoryEditor();update()},'');b.disabled=i+dir<0||i+dir>=s.posts.length;tools.append(b)}
        tools.append(button('삭제',()=>{if(!confirm('이 사진 게시글을 삭제할까요?'))return;s.posts.splice(i,1);categoryEditor();update()},'danger'));head.append(tools);post.append(head,imageControl('게시글 이미지 '+(i+1),()=>p.image,v=>p.image=v,2),field('게시글 이미지 커미션주',p.credit||'',v=>{p.credit=v;update(true,i)}),field('게시글 제목',p.title,v=>{p.title=v;update()}),field('게시글 내용',p.description,v=>{p.description=v;update()},'textarea'),field('이미지 대체 설명',p.alt,v=>{p.alt=v;update()}));fields.append(post);
      });
      if(!s.posts.length)fields.append(Object.assign(document.createElement('p'),{className:'help',textContent:'사진 추가를 눌러 첫 게시글을 만들어 주세요.'}));
    }
    card.append(fields);$('category-editor').replaceChildren(card);
  }
  function refreshCategories(){tabs();categoryEditor()}
  function hydrate(){
    document.querySelectorAll('[data-global]').forEach(input=>{const k=input.dataset.global;if(input.type==='checkbox')input.checked=config[k];else input.value=config[k];input.oninput=()=>{config[k]=input.type==='checkbox'?input.checked:input.type==='number'?Number(input.value):input.value;update()}});
    $('default-profile').replaceChildren(imageControl('기본 프로필 사진',()=>config.profile,v=>config.profile=v),field('기본 프로필 커미션주',config.profileCredit||'',v=>{config.profileCredit=v;update()}));$('entrance-image').replaceChildren(imageControl('입장 화면 이미지',()=>config.entrance,v=>config.entrance=v),field('입장 이미지 커미션주',config.entranceCredit||'',v=>{config.entranceCredit=v;update()}));refreshCategories();
  }
  function download(name,data,type){const blob=new Blob([data],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  function exportHTML(){const html=T.render(config);if(new Blob([html]).size>9.8*1024*1024)throw new Error('완성 파일이 10MB를 넘어요. 사진 수나 이미지 크기를 줄여 주세요.');return html}
  $('download').onclick=()=>{try{download('index.html',exportHTML(),'text/html;charset=utf-8');notice('index.html을 내려받았어요. 나루 파일 편집기에 올려 주세요.')}catch(e){notice(e.message)}};
  $('backup').onclick=()=>{download('story-profile-work.json',JSON.stringify(T.normalize(config),null,2),'application/json');notice('편집 내용을 작업 파일로 저장했습니다. 나중에 작업 불러오기로 열어 주세요.')};
  $('import-button').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('import').click()}};
  $('import').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>25*1024*1024)throw new Error('작업 파일은 25MB 이하로 선택해 주세요.');const next=T.normalize(JSON.parse(await f.text()));if(!confirm('현재 작업을 불러온 작업으로 바꿀까요?'))return;config=next;selected=config.categories[0].id;hydrate();update(true);notice('작업을 불러왔어요.')}catch(e){notice(e.message||'작업 파일을 확인해 주세요.')}finally{e.target.value=''}};
  $('add-category').onclick=()=>{if(config.categories.length>=100)return notice('카테고리는 100개까지 만들 수 있어요.');const s={id:uid(),name:'새 카테고리',eyebrow:'',type:'text',body:'',thumbnail:'',thumbnailCredit:'',profile:'',profileCredit:'',posts:[]};config.categories.push(s);selected=s.id;refreshCategories();update(true);$('category-tabs').lastElementChild.scrollIntoView({block:'nearest',inline:'end'})};
  $('reset').onclick=()=>{if(!confirm('저장된 작업을 지우고 샘플로 돌아갈까요? 먼저 작업 저장으로 보관할 수 있어요.'))return;config=T.defaults();selected=config.categories[0].id;hydrate();update();$('preview').contentWindow.postMessage({type:'story-restart'},'*')};
  $('restart').onclick=()=>$('preview').contentWindow.postMessage({type:'story-restart'},'*');
  for(const mode of ['mobile','desktop'])$(mode).onclick=()=>{$('preview-wrap').classList.toggle('mobile',mode==='mobile');$('mobile').setAttribute('aria-pressed',String(mode==='mobile'));$('desktop').setAttribute('aria-pressed',String(mode==='desktop'))};
  let sdk;try{sdk=await import('https://sdk.naru.pub/sdk/1.2.0/handoff.js')}catch{}
  $('launch').onclick=async()=>{
    try{
      if(!sdk?.propose)throw new Error('나루 연결 스크립트를 불러오지 못했어요. 새로고침 후 다시 누르거나 HTML 다운로드를 이용해 주세요.');
      const target=$('target').value.trim().replace(/^\/+|\/+$/g,'');
      if(target&&(target.split('/').some(s=>!s||s==='.'||s==='..'||s.startsWith('_')||s.startsWith('.'))||/[\\?#:%]/.test(target)))throw new Error('올릴 위치에는 profile처럼 폴더 이름만 적어 주세요. 첫 화면으로 쓰려면 비워 두면 됩니다.');
      const html=exportHTML();$('launch').disabled=true;
      const result=await sdk.propose({maker:'story-profile',title:config.pageTitle||config.title||'성향글',...(target?{target:target+'/'}:{}),files:[{path:'index.html',data:html}]});
      if(result.applied){notice('나루에 적용했어요. '+result.url);const a=document.createElement('a');a.href=result.url;a.target='_blank';a.rel='noopener';a.textContent='적용한 사이트 열기';$('notice').append(document.createTextNode(' '),a);$('notice').style.background='#362d43';a.style.color='#e4c9ff'}else notice('적용을 취소했어요. 작업은 그대로 남아 있어요.');
    }catch(e){notice(e.message||'나루 전송을 완료하지 못했어요. 팝업 허용 상태를 확인해 주세요.')}finally{$('launch').disabled=false}
  };
  try{
    db=await new Promise((resolve,reject)=>{const req=indexedDB.open('story-profile-maker',1);req.onupgradeneeded=()=>req.result.createObjectStore('drafts');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('blocked'))});
    const draft=await new Promise((resolve,reject)=>{const req=db.transaction('drafts').objectStore('drafts').get('story-profile-v1');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
    if(draft){config=T.normalize(draft);selected=config.categories[0].id;$('save-state').textContent='저장한 작업을 불러왔어요'}
  }catch{$('save-state').textContent='작업 저장 파일로 보관해 주세요'}
  hydrate();$('preview').onload=()=>{previewReady=true;updatePreview()};$('preview').srcdoc=T.render(config);
})();
