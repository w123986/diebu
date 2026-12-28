window.addEventListener("DOMContentLoaded", () => {
  'use strict';
  const page = location.pathname.split('/').pop() || 'index.html';
  const home = page === 'index.html';
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const el = (tag, text, parent) => {
    const a = document.createElement(tag);
    if (text) a.textContent = text;
    if (parent) parent.append(a);
    return a;
  };
  const button = (parent, title, fn) => {
    const b = el('button', title, parent);
    b.type = 'button'; b.onclick = fn; return b;
  };
  const link = (parent,title,url) => {
    const a = el('a', title, parent); a.href = url; return a;
  };
  const nav = $('.top-nav');
  if (!nav) return;
  const box = el('section'); box.id = 'db-kit'; nav.after(box);
  const line = el('div', '', box); line.className = 'db-line';
  if (home) el('strong','按知识点找资源',line);
  const input = el('input','',line);
  input.type = 'search'; input.placeholder = '搜索扎尕那、白龙江、地势…';
  input.setAttribute('aria-label','搜索教学资源');
  const tags = el('div','',box); tags.className = 'db-line'; tags.hidden = !home;
  const results = el('div','',box); results.id = 'db-results'; results.hidden = true;
  results.setAttribute('aria-live','polite');
  // 数据只来自本站预编索引，用户输入不拼接到 HTML 中。
  function find() {
    const words = input.value.trim().toLowerCase().split(/\s+/);
    results.replaceChildren(); results.hidden = !words[0];
    if (results.hidden) return;
    const rows = window.diebuIndex.filter(([,area,title,body]) =>
      words.every(w => (area+title+body).toLowerCase().includes(w)));
    rows.sort((a,b) => Number(b[2].includes(words[0]))-Number(a[2].includes(words[0])));
    el('small',rows.length ? '找到 '+rows.length+' 项' : '没有匹配内容，试试地名或教材关键词。',results);
    rows.forEach(([url,area,title]) => link(results,area+' · '+title,url));
  }
  input.oninput = find;
  function clear() { input.value=''; find(); }
  input.onkeydown = e => {
    if(e.isComposing) return;
    if(e.key==='Escape') clear();
    if(e.key==='Enter') results.querySelector('a')?.click();
  };
  button(line,'知识点',()=>{ tags.hidden=!tags.hidden; input.focus(); });
  for(const t of ['地形','气候','河流','聚落','农业','长征','扎尕那','白龙江'])
    button(tags,t,()=>{ input.value=t;find(); });
  button(tags,'清除',clear);
  const map = window.diebuMap;
  function resize() { requestAnimationFrame(()=>map?.invalidateSize({pan:false})); }
  const teach = button(line,'课堂演示',()=>{
    const on = document.body.classList.toggle('db-teach');
    teach.textContent = on?'退出演示':'课堂演示';
    teach.setAttribute('aria-pressed',String(on)); resize();
  });
  // 复用各页面原有的切换处理程序，包括省域页的链接与乡镇页的动态图片。
  const tabs = new Map(all('[data-target]').map(b=>[b.dataset.target,b]));
  all('.town-btn[onclick]').forEach(b=>{
    const k=b.getAttribute('onclick').match(/showTown\('([^']+)'/);
    if(k) tabs.set('town-'+k[1],b);
  });
  function openPanel(){
    const key = location.hash.slice(1);
    const tab = key ? tabs.get(key) : tabs.values().next().value;
    if(tab){tab.click();resize();}
    if(key && tab) requestAnimationFrame(()=> (document.getElementById(key)||$('#town-name'))?.scrollIntoView({block:'start'}));
  }
  tabs.forEach((b,k)=>b.addEventListener('click',()=>{
    if(location.hash!=='#'+k) history.replaceState(null,'','#'+k);
    resize();
  }));
  window.addEventListener('hashchange',openPanel);
  if(location.hash) openPanel();
  results.onclick=e=>{
    const a=e.target.closest('a');if(!a)return;
    if(a.pathname===location.pathname && a.hash===location.hash){e.preventDefault();openPanel();}
    clear();
  };
  const trails=[
    ['聚落与农业',['县域 · 村落布局','county.html#panel-3'],['甘肃 · 区域差异','province.html#panel-knowledge'],['中国 · 地势','china.html#section-terrain'],['全球 · 农业遗产','global.html#panel-3']],
    ['白龙江水系',['县域 · 河谷聚落','county.html#panel-2'],['甘肃 · 上下游','province.html#panel-map'],['中国 · 水系归属','china.html#section-river']]
  ];
  if(home || tabs.size){
    const details=el('details','',box);details.open=home;
    el('summary','跨尺度探究',details);
    trails.forEach(([title,...steps])=>{
      const row=el('div','',details);row.className='db-line';el('b',title,row);
      steps.forEach(([t,url])=>link(row,t,url));
    });
  }
  // 地图工具保留原图层，在网页内放大，避免依赖浏览器全屏权限。
  let large=false;
  if(map){
    const canvas=map.getContainer(),initial=[map.getCenter(),map.getZoom()];
    const frame=el('div');frame.className='db-frame';canvas.before(frame);
    const toolbar=el('div','',frame);toolbar.className='db-line db-controls';frame.append(canvas);
    const full=button(toolbar,'地图全屏',()=>{
      large=frame.classList.toggle('db-large');
      document.body.classList.toggle('db-lock',large);
      full.textContent=large?'退出全屏':'地图全屏';resize();
    });
    button(toolbar,'恢复视野',()=>{
      map.closePopup();map.diebuManual=false;
      if(map.diebuBounds) map.fitBounds(map.diebuBounds,{padding:[28,28],animate:false});
      else map.setView(...initial,{animate:false});
    });
    const places={
      'county.html':[['扎尕那',34.23,103.20],['县城',34.05,103.22]],
      'red.html':[['俄界',33.98,103.12],['茨日那',34.02,103.35],['腊子口',34.15,103.85]],
      'province.html':[['迭部',34.05,103.2]],
      'china.html':[['兰州',36.06,103.83],['天水',34.58,105.72]]
    };
    for (const [name,lat,lng] of places[page]||[]) button(toolbar,name,()=>{
      map.diebuManual=true;map.setView([lat,lng],page==='county.html'?14:10,{animate:false});
      map.eachLayer(l=>{if(l instanceof L.Marker && l.getLatLng().equals([lat,lng]) && l.getPopup()) l.openPopup();});
    });
    map.on('dragstart',()=>{map.diebuManual=true;});
    window.addEventListener('resize',resize);resize();
  }
  // 只处理正文配图，排除地图瓦片、链接和已有交互控件。
  const modal=el('dialog','',document.body);modal.id='db-photo';
  modal.setAttribute('aria-label','查看大图');
  const photo=el('img','',modal), caption=el('p','',modal), bar=el('div','',modal);
  bar.className='db-line';
  let list=[],pos=0;
  function show(i){
    pos=(i+list.length)%list.length;const img=list[pos];
    photo.src=img.currentSrc||img.src;photo.alt=img.alt;
    caption.textContent=(pos+1)+' / '+list.length+'  '+img.alt;
  }
  button(bar,'上一张',()=>show(pos-1));button(bar,'下一张',()=>show(pos+1));
  button(bar,'关闭',()=>modal.close());
  const eligible=i=>i instanceof HTMLImageElement && !i.closest('a,button,dialog,.leaflet-container,.db-frame,[onclick]') && i.hasAttribute('src');
  function mark(){all('img').filter(eligible).forEach(i=>{
    i.classList.add('db-zoom');i.tabIndex=0;i.setAttribute('role','button');i.title='点击查看大图';
  });}
  mark();
  if($('#town-img-area')) new MutationObserver(mark).observe($('#town-img-area'),{childList:true,subtree:true});
  document.addEventListener('click',e=>{
    if(!eligible(e.target))return;
    list=all('img').filter(i=>eligible(i)&&i.getClientRects().length);
    if(!list.includes(e.target))return;show(list.indexOf(e.target));modal.showModal();
  });
  document.addEventListener('keydown',e=>{
    if(modal.open){
      if(e.key==='ArrowLeft')show(pos-1);
      if(e.key==='ArrowRight')show(pos+1);
    }else if(e.key==='Escape'){
      if(large) $('.db-controls button').click();
      else if(document.body.classList.contains('db-teach'))teach.click();
    }else if(['Enter',' '].includes(e.key)&&eligible(e.target)){e.preventDefault();e.target.click();}
  });
});
