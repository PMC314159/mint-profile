(function(){
  'use strict';
  // 이미지가 없는 칸에 들어가는 픽셀 그림. 완성 페이지에도 그대로 포함됩니다.
  function pixelArt(i,accent,paper){
    const A=[
      ['................','..############..','.#............#.','.#..######....#.','.#............#.','.#..########..#.','.#............#.','.#..#####.....#.','.#............#.','..#######..###..','........#.#.....','........##......','........#.......','................','................','................'],
      ['................','.....######.....','...##########...','..####....####..','..###......####.','.###......#####.','.##......###.##.','.##.....###..##.','.##....###...##.','.##...###....##.','.#######....###.','..#####....###..','..####....####..','...##########...','.....######.....','................'],
      ['................','......###....#..','....###.....###.','...###.......#..','..###...........','..###...........','.####.....#.....','.####...........','.####...........','.#####......#...','..#####....##...','..###########...','...#########....','.....#####......','................','................'],
      ['................','..###########...','..#.........##..','..#.##.####.#.#.','..#.##......###.','..#...........#.','..#.##.######.#.','..#.##........#.','..#...........#.','..#.##.#####..#.','..#.##........#.','..#...........#.','..#.##.######.#.','..#...........#.','..#############.','................'],
      ['................','................','...###....###...','..#####..#####..','.##..##########.','.##.##########..','.#.###########..','.#############..','..############..','...##########...','....########....','.....######.....','......####......','.......##.......','................','................']];
    const n=A.length,k=((i%n)+n)%n,inv=i%2;let d='';A[k].forEach((r,y)=>{for(let x=0;x<16;x++)if(r[x]==='#')d+='M'+(x+4)+' '+(y+4)+'h1v1h-1z'});
    const bg=inv?accent:paper,fg=inv?paper:accent;let g='';for(let y=0;y<24;y++)for(let x=y%2;x<24;x+=2)if(y<3||y>20)g+='M'+x+' '+y+'h1v1h-1z';
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 24 24" shape-rendering="crispEdges"><path fill="'+bg+'" d="M0 0h24v24H0z"/><path fill="'+fg+'" fill-opacity=".35" d="'+g+'"/><path fill="'+fg+'" d="'+d+'"/></svg>');
  }
  const uid=()=>'x'+Math.random().toString(36).slice(2,10);
  const THEMES={
    navy:{name:'남색',win:'#c3c3c3',title:'#1b1b62',titleEnd:'#1b1b62',wall:'#e9e9ef',accent:'#2c2f8f',paper:'#ffffff',ink:'#111111'},
    mono:{name:'흑백',win:'#d3d3d3',title:'#0a0a0a',titleEnd:'#b5b5b5',wall:'#ececec',accent:'#555555',paper:'#ffffff',ink:'#111111'},
    lilac:{name:'라일락',win:'#c3c7cb',title:'#b3aab6',titleEnd:'#b3aab6',wall:'#d6cfdc',accent:'#6d5a86',paper:'#ffffff',ink:'#111111'},
    teal:{name:'청록',win:'#c6c6c6',title:'#00007b',titleEnd:'#1084d0',wall:'#2f8583',accent:'#0a6765',paper:'#ffffff',ink:'#111111'},
    cherry:{name:'체리',win:'#ecd3d9',title:'#a3264c',titleEnd:'#e58aa5',wall:'#f7e6ea',accent:'#a3264c',paper:'#fffafb',ink:'#2b1119'},
    night:{name:'밤',win:'#4b4d5c',title:'#15161f',titleEnd:'#4d5fa8',wall:'#1d1e29',accent:'#a9b8f5',paper:'#262834',ink:'#eceef8'}};
  const themeOf=k=>{const{name,...t}=THEMES[k];return t};
  function defaults(){return normalize({
    title:'성향글.exe',pageTitle:'',status:'',font:'pixel',tone:'color',pattern:'dots',wallImage:'',home:'player',bookmarks:true,columns:3,noindex:true,theme:themeOf('navy'),
    profile:{name:'이름',handle:'@id',image:'',credit:'',bio:'',rows:[{k:'Age:',v:'성인'},{k:'Style:',v:'문장형 / 느긋한 답장'}],links:[]},
    categories:[
      {id:'info',name:'Info',blocks:[
        {type:'table',title:'기본',rows:[{k:'호칭',v:'이름, 편하게 불러 주세요'},{k:'시간',v:'평일 저녁, 주말 오후'},{k:'분량',v:'주시는 만큼 맞춰요'}]},
        {type:'gauge',title:'성향',rows:[{k:'서사',v:'',n:90},{k:'일상',v:'',n:70},{k:'개그',v:'',n:40}]},
        {type:'text',title:'한마디',text:'여기에 자유롭게 소개를 적어 주세요.\n**굵게**, ==형광펜==, ~~취소선~~을 쓸 수 있어요.'}]},
      {id:'ng',name:'NG',blocks:[
        {type:'list',title:'어려워요',mark:'x',text:'잠수 이별\n캐릭터와 오너를 동일시하는 말'},
        {type:'list',title:'먼저 물어봐 주세요',mark:'dot',fold:true,text:'민감할 수 있는 소재는 이렇게 접어 둘 수 있어요'}]},
      {id:'dream',name:'Dream',blocks:[
        {type:'photos',title:'',layout:'grid',photos:[{title:'캐릭터 이름',text:'작품 이름, 짧은 설명'},{title:'자컾 이름',text:'관계 한 줄 소개'}]}]},
      {id:'list',name:'List',blocks:[
        {type:'list',title:'만화',mark:'check',text:'[x] 본 작품\n[ ] 볼 예정인 작품'},
        {type:'list',title:'게임',mark:'check',text:'[x] 해 본 작품\n[ ] 관심 있는 작품'}]}]
  })}
  function normalize(raw){
    raw=raw&&typeof raw==='object'?raw:{};if(!Array.isArray(raw.categories)||!raw.categories.length)throw new Error('이 메이커에서 저장한 작업 파일이 아니에요.');
    const s=(v,n=300)=>typeof v==='string'?v.slice(0,n):typeof v==='number'?String(v):'',one=(v,list)=>list.includes(v)?v:list[0],arr=(v,n)=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object').slice(0,n):[];
    const img=v=>typeof v==='string'&&/^(data:image\/(png|jpeg|webp|gif);base64,|https?:\/\/)/i.test(v)?v:'';
    const seen=new Set(),id=v=>{v=s(v,40).replace(/[^\w-]/g,'');if(!v||seen.has(v)||v==='home')v=uid();seen.add(v);return v};
    const t=raw.theme||{},base=themeOf('navy'),theme={};for(const k in base)theme[k]=/^#[0-9a-f]{6}$/i.test(t[k])?t[k]:base[k];
    const p=raw.profile||{};
    return{version:1,title:s(raw.title,60)||'성향글.exe',pageTitle:s(raw.pageTitle,100),status:raw.status==='읽어 주셔서 감사합니다'?'':s(raw.status,120),font:one(raw.font,['pixel','system']),tone:one(raw.tone,['color','gray','duo']),pattern:one(raw.pattern,['none','dots','check','lines','image']),wallImage:img(raw.wallImage),home:one(raw.home,['player','grid','none']),bookmarks:raw.bookmarks!==false,columns:Math.min(4,Math.max(2,Number(raw.columns)||3)),noindex:raw.noindex!==false,theme,
      profile:{name:s(p.name,50),handle:s(p.handle,60),image:img(p.image),credit:s(p.credit,100),bio:s(p.bio,1000),rows:arr(p.rows,12).map(r=>({k:s(r.k,30),v:s(r.v,200)})),links:arr(p.links,12).map(l=>({label:s(l.label,40),url:s(l.url,500)}))},
      categories:arr(raw.categories,60).map(c=>({id:id(c.id),name:s(c.name,40),image:img(c.image),credit:s(c.credit,100),blocks:arr(c.blocks,60).map(b=>({id:id(b.id),type:one(b.type,['text','table','list','gauge','photos']),title:s(b.title,80),fold:!!b.fold,text:s(b.text,20000),mark:one(b.mark,['dot','check','x']),layout:one(b.layout,['grid','one']),
        rows:arr(b.rows,100).map(r=>({k:s(r.k,80),v:s(r.v,1000),n:Math.min(100,Math.max(0,Math.round(Number(r.n)||0)))})),photos:arr(b.photos,60).map(f=>({image:img(f.image),title:s(f.title,100),text:s(f.text,3000),credit:s(f.credit,100)}))}))}))};
  }
  let parts;
  async function load(){
    const get=async(u,k='text')=>{const r=await fetch(u);if(!r.ok)throw new Error(u);return r[k]()};
    const b64=async u=>{const blob=await get(u,'blob');return new Promise((ok,no)=>{const f=new FileReader;f.onload=()=>ok(f.result.slice(f.result.indexOf(',')+1));f.onerror=no;f.readAsDataURL(blob)})};
    const[css,f1,f2]=await Promise.all([get('site.css'),b64('fonts/Galmuri14.woff2'),b64('fonts/Galmuri11-Bold.woff2')]);
    const face=(n,d)=>'@font-face{font-family:'+n+';src:url(data:font/woff2;base64,'+d+') format("woff2");font-display:swap}';
    parts={css,fonts:'/* Galmuri (c) Lee Minseo, SIL OFL 1.1 https://openfontlicense.org */'+face('G14',f1)+face('G11B',f2)};
  }
  const esc=v=>v.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function render(raw,preview=false){
    const c=normalize(raw),data=JSON.stringify(c).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
    return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+(c.noindex?'<meta name="robots" content="noindex,nofollow">':'')+'<title>'+esc(c.pageTitle||c.title)+'</title><style>'+(c.font==='pixel'||preview?parts.fonts:'')+parts.css+'</style></head><body><script>('+window.retroSite.toString()+')('+data+','+preview+','+pixelArt.toString()+');<\/script></body></html>';
  }
  window.Retro={defaults,normalize,render,load,pixelArt,uid,THEMES,themeOf};
})();
