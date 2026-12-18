/* Shared enhancements for the generated HTML. Classroom materials never depend on these. */
(() => {
  'use strict';
  const root = document.documentElement;
  const {course, path, week} = root.dataset;
  const en = root.lang === 'en';
  const base = new URL(root.dataset.base, location.href);
  const one = (selector, context=document) => context.querySelector(selector);
  const all = (selector, context=document) => [...context.querySelectorAll(selector)];
  const byId = id => document.getElementById(id);
  const exists = node => node && node.getClientRects().length > 0;
  const focus = node => node?.focus({preventScroll:true});
  const keyPrefix = 'mscai:read:v2:' + course + ':';
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key,value) => { try { localStorage.setItem(key,value); return true; } catch { return false; } };
  const json = key => { try { return JSON.parse(read(key)); } catch { return null; } };
  const canonical = url => url.split(/[?#]/)[0].replace(/(^|\/)index\.html$/, '').replace(/\/$/, '');
  const isWeek = root.dataset.search === 'worker';
  // Earlier builds stored progress under the project path. Read that record only
  // as a fallback. New progress uses the course code and a relative chapter path.
  const oldPaths = {
    "cs5486": "/Intelligent_Systems-learning-notes-and-files-CityUHK-cs5486/",
    "cs5489": "/Machine_Learning-learning-notes-and-files-CityUHK-cs5489/",
    "cs5494": "/Topics-in-Generative-AI-learning-notes-and-files-CityUHK-cs5494/"
  };
  const oldKey = prefix => course + ':' + prefix + ':' + (week === 'midterm' ? 'midterm-' : '') + 'reading:v1';
  const legacyKey = oldKey(base.pathname);
  const earlier = () => oldPaths[course] ? json(oldKey(oldPaths[course])) : null;
  const lastKey = 'cityu:' + course.slice(2) + ':last';
  const valid = item => item && typeof item.anchor === 'string' && Number.isFinite(item.percent);
  const clamp = n => Math.max(0,Math.min(100,n));
  const menu = one('.course-menu');
  const closeOutsideMenu = event => {
    if (menu && !menu.contains(event.target)) menu.open = false;
  };
  document.addEventListener('click', closeOutsideMenu);
  document.addEventListener('focusin', closeOutsideMenu);
  const dialog = byId('site-search');
  const input = byId('site-search-input');
  const status = byId('site-search-status');
  const results = byId('site-search-results');
  const navigation = byId('site-navigation');
  const files = byId('page-files');
  const fileOpener = byId('page-files-open');
  let fileTrigger = fileOpener;
  const navOpener = byId('site-nav-open');
  let previousFocus;
  function close(panel) {
    if (!panel?.open) return;
    panel.close();
    focus(panel === navigation ? navOpener : panel===files ? fileTrigger : previousFocus);
  }
  function showSearch() {
    if (dialog.open) { input.select(); return; }
    previousFocus = navigation?.open ? navOpener : document.activeElement;
    if (menu?.contains(previousFocus)) previousFocus = one('summary',menu);
    if (navigation?.open) navigation.close();
    if (!previousFocus || previousFocus.tabIndex < 0) previousFocus = byId('site-search-open');
    dialog.showModal();
    input.focus();
    input.select();
  }
  for (const panel of [dialog, navigation, files].filter(Boolean)) {
    // An input[type=search] otherwise consumes the first Escape when it contains text.
    panel.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      close(panel);
    });
    panel.addEventListener('cancel', e => {e.preventDefault(); close(panel);});
    panel.addEventListener('click', e => {
      if (e.target.closest('a[href]') && panel!==files) {
        close(panel);
        setTimeout(reveal,0);
      } else if (e.target === panel) {
        const r = panel.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(panel);
      }
    });
  }
  byId('site-search-open').addEventListener('click', showSearch);
  byId('site-search-close').addEventListener('click', () => close(dialog));
  navOpener?.addEventListener('click', () => {
    navigation.showModal();
    focus(byId('site-nav-close'));
  });
  byId('site-nav-close')?.addEventListener('click', () => close(navigation));
  for (const button of all('[data-nav-tab]')) button.addEventListener('click', () => {
    for (const tab of all('[data-nav-tab]')) {
      tab.setAttribute('aria-pressed', String(tab === button));
      byId(tab.getAttribute('aria-controls')).hidden = tab !== button;
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu?.open) { menu.open=false; focus(one('summary',menu)); }
    if (one('dialog[open]:not(#site-search):not(#site-navigation)')) return;
    const hotkey = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
    const typing = event.target.closest('input,textarea,select,[contenteditable]');
    if (hotkey || (event.key === '/' && !typing && !event.altKey && !event.ctrlKey && !event.metaKey)) {
      event.preventDefault();
      showSearch();
    }
  });
  dialog.addEventListener('keydown', event => {
    if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
    const links = all('a',results);
    if (!links.length) return;
    const old = links.indexOf(document.activeElement);
    const next = old < 0 ? (event.key === 'ArrowDown' ? 0 : links.length-1)
      : (old + (event.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
    event.preventDefault();
    links[next].focus();
  });

  // Search only the local, published indexes. The all-courses directory contains no lesson bodies.
  const scripts = new Map();
  function loadScript(url) {
    if (!scripts.has(url)) scripts.set(url,new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = new URL('assets/'+url,base);
      script.onload=resolve;
      script.onerror=() => {scripts.delete(url);reject(new Error('Index unavailable'));};
      document.head.append(script);
    }));
    return scripts.get(url);
  }
  const norm = s => String(s || '').normalize('NFKC').toLocaleLowerCase();
  if (files && fileOpener) {
    const field=one('input',files), format=one('select',files);
    const list=all('[data-format]',files);
    function filterFiles() {
      const query=norm(field.value.trim());
      let matches=0;
      for (const li of list) {
        li.hidden=Boolean((format.value && li.dataset.format!==format.value) || !norm(one('b',li).textContent).includes(query));
        if (!li.hidden) matches++;
      }
      one('[role=status]',files).textContent=matches?'显示 '+matches+' / '+list.length+' 个文件':'没有匹配的文件';
    }
    function showFiles(event) {
      fileTrigger=event.currentTarget;
      format.value=fileTrigger.dataset.fileFilter||'';
      field.value='';
      filterFiles();
      files.showModal();
      files.scrollTop=0;
      field.focus();
    }
    fileOpener.hidden=false;
    fileOpener.addEventListener('click',showFiles);
    for (const bar of all('[data-format-shortcuts]')) {
      bar.hidden=false;
      for (const button of all('[data-file-filter]',bar)) button.addEventListener('click',showFiles);
    }
    byId('page-files-close').addEventListener('click',()=>close(files));
    field.addEventListener('input',filterFiles);
    format.addEventListener('change',filterFiles);
    files.addEventListener('click',event=>{
      const button=event.target.closest('[data-save-file]');
      if (!button) return;
      const url=new URL(one('a',button.closest('li')).href);
      if (url.origin!==location.origin) return;
      const download=document.createElement('a');
      download.href=url.href;download.download='';download.click();
    });
  }
  let scope = course === 'hub' ? 'all' : 'local';
  let worker,serial=0,timer;
  let useWorker = isWeek && location.protocol !== 'file:' && typeof Worker === 'function';
  function highlight(target,value,terms) {
    const safe=terms.filter(Boolean).map(t=>t.replace(/[.*+?^$()|[\]{}\\]/g,'\\$&')).sort((a,b)=>b.length-a.length);
    if (!safe.length) {target.textContent=value;return;}
    let pos=0;
    for (const m of value.matchAll(new RegExp(safe.join('|'),'gi'))) {
      target.append(value.slice(pos,m.index));
      const mark=document.createElement('mark');mark.textContent=m[0];target.append(mark);
      pos=m.index+m[0].length;
    }
    target.append(value.slice(pos));
  }
  function renderResults(data) {
    if (data.id !== serial) return;
    results.replaceChildren();
    if (data.error) {status.textContent=data.error;return;}
    const limit=data.total>40 ? (en?' · Top 40 shown':'，显示前 40 条') : '';
    status.textContent = data.total ? (en ? data.total+' matches' : '找到 '+data.total+' 处相关内容')+limit
      : en ? 'No results. Try a shorter keyword.' : '没有找到相关内容。试试英文术语或更短的关键词。';
    for (const item of data.results) {
      const dest=new URL(item.href,base);
      if (course==='hub' && dest.hash && dest.origin===base.origin && dest.pathname===base.pathname) {
        dest.pathname=location.pathname;
      }
      const li=document.createElement('li'), a=document.createElement('a');
      if (scope==='local' && isWeek) dest.searchParams.set('q',input.value.trim());
      a.href=dest.href;
      const label=document.createElement('span');
      label.className='site-result-label';
      label.textContent=item.context || (item.kind==='assignment' ? item.label+' · 课程作业' :
        item.kind==='topic' ? '期中复习 · '+item.title :
        item.kind==='materials' ? item.label : '第 '+item.week+(course==='cs5486'?' 周 · ':' 讲 · ')+item.weekTitle);
      a.append(label);
      const title=document.createElement('strong');
      highlight(title,item.title,data.terms);
      a.append(title);
      if (item.breadcrumb && item.breadcrumb!==item.title) {
        const trail=document.createElement('span');trail.className='site-result-path';trail.textContent=item.breadcrumb;a.append(trail);
      }
      const excerpt=document.createElement('p');
      highlight(excerpt,item.snippet || '',data.terms);
      a.append(excerpt);li.append(a);results.append(li);
    }
  }
  async function search() {
    clearTimeout(timer);
    const id=++serial;
    const query=input.value.trim();
    results.replaceChildren();
    if (!query) {
      status.textContent = scope==='all' ? (en?'Search all courses, lectures and projects':'搜索全部课程的讲次、资料和作品标题') : '输入中英文关键词搜索本课全文';
      return;
    }
    status.textContent=en?'Searching…':'正在搜索…';
    try {
      if (scope==='local' && useWorker) {
        if (!worker) {
          try {
            worker=new Worker(new URL('assets/search-worker.js',base),{type:'module'});
            worker.onmessage=e=>renderResults(e.data);
            worker.onerror=event => {
              event.preventDefault();
              worker.terminate();worker=null;useWorker=false;
              if (scope==='local') search();
            };
          } catch {useWorker=false;}
        }
        if (worker) {worker.postMessage({id,query});return;}
      }
      const across=scope==='all';
      await loadScript(across?'directory.js':'search.js');
      if (id!==serial) return;
      const index=across ? window.STUDY_DIRECTORY : window.STUDY_INDEX || window.CS5494_SEARCH;
      const terms=norm(query).split(/\s+/);
      const matches=[];
      for (const item of index) {
        const title=norm(item.title);
        const body=norm([item.context,item.weekTitle,item.chapter,item.group,item.aliases,item.text].join(' '));
        if (!terms.every(t=>title.includes(t)||body.includes(t))) continue;
        const score=terms.reduce((n,t)=>n+(title.includes(t)?12:1),title===norm(query)?50:0);
        const text=item.text||'';
        const offsets=terms.map(t=>norm(text).indexOf(t)).filter(i=>i>=0);
        const start=offsets.length?Math.max(0,Math.min(...offsets)-42):0;
        matches.push({score,title:item.title,context:item.context || item.chapter || item.group || item.label || item.weekTitle || course.toUpperCase(),
          href:item.href || item.url,snippet:(start?'…':'')+text.slice(start,start+145)+(text.length>start+145?'…':'')});
      }
      matches.sort((a,b)=>b.score-a.score);
      renderResults({id,terms,total:matches.length,results:matches.slice(0,40)});
    } catch {
      if (id===serial) status.textContent=en?'Index unavailable. Browse the course list.':'索引暂时无法加载，仍可使用课程目录。';
    }
  }
  for (const button of all('[data-scope]')) button.addEventListener('click', () => {
    scope=button.dataset.scope;
    all('[data-scope]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    search();input.focus();
  });
  input.addEventListener('input', () => {serial++;clearTimeout(timer);timer=setTimeout(search,110);});
  byId('site-search-form').addEventListener('submit',e=>{e.preventDefault();search();});

  function expand(node) {
    for (let n=node;n;n=n.parentElement) if(n.tagName==='DETAILS') n.open=true;
  }
  // Resolve previously shared controls after the change of shell, but never override a lesson ID.
  function legacyFragment(id) {
    if (/^(search(-heading|-status)?|query|results|ln-(find|search(-help)?|result-count|result-list|results))$/.test(id)) {
      showSearch();
    } else if (/^(toc(-heading)?|u-curriculum|ln-(chapter|menu|panel(-title)?|navigation|course|tab-course|tab-chapter))$/.test(id)) {
      if (!navigation?.open) navOpener?.click();
      one('[data-nav-tab="'+(id.endsWith('chapter')?'chapter':'course')+'"]')?.click();
    } else if (['theme','u-theme','study-theme'].includes(id)) {
      focus(byId('site-theme'));
    } else if (['u-continue','resume','progress','study-progress','progress-label'].includes(id)) {
      const node=[byId('site-resume'),byId('site-continue'),byId('study-status'),byId('site-progress-label')].find(exists);
      if (node) {node.scrollIntoView({block:'center'});focus(node);}
    }
  }
  function currentSection() {
    if (!byId('study-routes')) return;
    const fragment=location.hash.slice(1);
    const active=({work:'work','course-materials':'materials','final-cheatsheet':'review',
      curriculum:'read',lectures:'read','u-curriculum':'read'})[fragment] || 'home';
    for (const a of all('[data-section]')) {
      if (a.dataset.section===active) a.setAttribute('aria-current',active==='home'?'page':'location');
      else a.removeAttribute('aria-current');
    }
    if (active==='read') navOpener?.setAttribute('aria-current','location');
    else navOpener?.removeAttribute('aria-current');
  }
  function reveal() {
    currentSection();
    if (!location.hash || root.dataset.special==='exam') return;
    let id=location.hash.slice(1),target=byId(id);
    try {target ||= byId(decodeURIComponent(id));} catch {return;}
    if (!target) {legacyFragment(id);return;}
    expand(target);
    requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}));
  }
  window.addEventListener('hashchange',reveal);
  reveal();

  // An old pathname and its directory/index.html variants refer to one reading record.
  function recordFor(url,number) {
    const name=canonical(url);
    const saved=json(keyPrefix+name);
    if (valid(saved)) return saved;
    if (isWeek) {
      const old=json(legacyKey)?.weeks?.[number] ?? earlier()?.weeks?.[number];
      if (valid(old)) return old;
    }
    if (course==='cs5494') {
      for (const prefix of [base.pathname,oldPaths[course]]) {
        for (const suffix of ['', '/', '/index.html']) {
          const y=Number(read('cs5494:progress:'+prefix+name+suffix));
          if (Number.isFinite(y) && y>0) return {y,anchor:'',percent:0};
        }
      }
    }
    return null;
  }
  function refreshHome() {
    const routes=byId('study-routes');
    if (!routes) return;
    const lessons=JSON.parse(routes.textContent);
    const legacyLast=isWeek?(json(legacyKey)?.last ?? earlier()?.last):read(lastKey);
    const oldPath=isWeek?lessons.find(l=>l.no===legacyLast)?.paths[0]:legacyLast;
    const last=read(keyPrefix+'last') || oldPath;
    let completed=0,total=0;
    for (const lesson of lessons) {
      const records=lesson.paths.map(url=>recordFor(url,lesson.no));
      const mean=records.reduce((sum,r)=>sum+clamp(r?.furthest??r?.percent??0),0)/records.length;
      const percent=mean===100 ? 100 : Math.min(99,Math.round(mean));
      const card=one('[data-card-week="'+lesson.no+'"]');
      const started=records.some(Boolean);
      const label=one('[data-progress-week]',card);
      card.toggleAttribute('data-started',started);
      one('progress',card).value=percent;
      label.textContent=percent===100?'已读完':percent?'读至 '+percent+'%':started?'已开始':'未开始';
      total+=percent;
      if (percent===100) completed++;
      const matched=last && lesson.paths.find(url=>canonical(url)===canonical(last));
      if (matched) {
        const dest=new URL(matched,base);
        const record=recordFor(matched,lesson.no);
        dest.searchParams.set('resume','1');
        if (record?.anchor) dest.hash=encodeURIComponent(record.anchor);
        const link=byId('site-continue');
        link.hidden=false;link.href=dest.href;link.textContent='继续阅读 · '+lesson.no;
        byId('start-lesson').className='secondary';
        const recent=document.createElement('a');
        recent.textContent='最近阅读　'+lesson.no+' · '+lesson.title+' →';recent.href=dest.href;
        byId('recent').replaceChildren(recent);
      }
    }
    byId('finished').textContent='已读完 '+completed+' / '+lessons.length;
    const percent=completed===lessons.length ? 100 : Math.min(99,Math.round(total/lessons.length));
    byId('overall').value=percent;byId('overall-label').textContent=percent+'%';
    try { void localStorage.length; } catch {byId('recent').textContent='浏览器已禁用本地存储';}
  }
  refreshHome();
  addEventListener('pageshow',e=>{if(e.persisted)refreshHome();});
  addEventListener('storage',e=>{if(e.key?.startsWith(keyPrefix)) refreshHome();});

  const meter=byId('site-progress');
  if (!meter || !week) return;
  const before=recordFor(path,week);
  const scopeNode=one('.prose');
  const headings=all('h1[id],h2[id],h3[id],h4[id]',scopeNode);
  const resume=byId('site-resume');
  const outlines=all('.right-rail a[href^="#"],.site-chapter-list a[href^="#"]');
  function restore() {
    if (!before) return;
    const target=byId(before.anchor);
    if (target) {
      expand(target);
      const sameSize=Math.abs((before.width||innerWidth)-innerWidth)<80;
      const delta=sameSize&&Number.isFinite(before.offset)?before.offset:-100;
      scrollTo({top:target.getBoundingClientRect().top+scrollY+delta,behavior:'instant'});
    } else if (before.y>0) scrollTo({top:before.y,behavior:'instant'});
    resume.hidden=true;
  }
  if (before && (before.percent>1 || before.y>0)) {
    resume.hidden=false;resume.addEventListener('click',restore);
    if (new URLSearchParams(location.search).get('resume')==='1' &&
        (!location.hash || location.hash.slice(1)===encodeURIComponent(before.anchor))) {
      requestAnimationFrame(()=>requestAnimationFrame(restore));
    }
  }
  let scheduled=false, moved=false,printing=false,previous;
  let high=clamp(before?.furthest??before?.percent??0);
  addEventListener('storage',e=>{
    if (e.key===keyPrefix+path) {
      const other=json(e.key);
      if (valid(other)) high=Math.max(high,clamp(other.furthest??other.percent));
    }
  });
  function update(persist) {
    scheduled=false;
    if (printing) return;
    const box=scopeNode.getBoundingClientRect();
    const ratio=(94-box.top)/Math.max(1,box.height-innerHeight+114);
    const percent=ratio>=1 ? 100 : Math.min(99,clamp(Math.round(100*ratio)));
    meter.value=percent;
    byId('site-progress-label').textContent='阅读位置 '+percent+'%';
    let active=headings[0];
    for (const h of headings) if (exists(h) && h.getBoundingClientRect().top<=146) active=h;
    if (active && active!==previous) {
      previous=active;
      for (const a of outlines) {
        if (a.hash==='#'+active.id) {
          a.setAttribute('aria-current','location');
          const rail=a.closest('.rail');
          if (rail && exists(rail)) {
            const r=rail.getBoundingClientRect(), t=a.getBoundingClientRect();
            if (t.bottom>r.bottom||t.top<r.top) rail.scrollTop+=t.top-r.top-70;
          }
        } else a.removeAttribute('aria-current');
      }
    }
    if (!persist || !active) return;
    // Returning to the global navigation must not replace a saved paragraph with the page title.
    if (percent<=1 && (high>1 || before?.y>0)) return;
    high=Math.max(high,percent);
    const data={anchor:active.id,offset:-active.getBoundingClientRect().top,width:innerWidth,percent,furthest:high};
    write(keyPrefix+path,JSON.stringify(data));
    if (week!=='midterm') write(keyPrefix+'last',path);
    // Maintain the existing per-week format for bookmarks, portable tools and old tabs.
    if (isWeek) {
      const old=json(legacyKey) || {};
      write(legacyKey,JSON.stringify({...old,last:week,weeks:{...old.weeks,[week]:data}}));
    }
  }
  update(false);
  window.addEventListener('scroll',()=>{
    moved=true;
    if (!scheduled) {scheduled=true;requestAnimationFrame(()=>update(true));}
  },{passive:true});
  window.addEventListener('resize',()=>update(false));
  window.addEventListener('pagehide',()=>{if(moved||!before)update(true);});
  let printState;
  function beforePrint() {
    printing=true;
    printState ||= all('details',scopeNode).map(d=>[d,d.open]);
    printState.forEach(([d])=>{d.open=true;});
    all('img',scopeNode).forEach(i=>{i.loading='eager';});
  }
  function afterPrint() {
    printState?.forEach(([d,open])=>{d.open=open;});
    printState=null;printing=false;
  }
  addEventListener('beforeprint',beforePrint);
  addEventListener('afterprint',afterPrint);
  byId('site-print').addEventListener('click',async event=>{
    const button=event.currentTarget;
    button.disabled=true;
    button.setAttribute('aria-busy','true');
    beforePrint();
    try {
      await Promise.all(all('img',scopeNode).map(i=>i.decode().catch(()=>{})));
      await document.fonts.ready;
      window.print();
    } finally {afterPrint();button.disabled=false;button.removeAttribute('aria-busy');}
  });
})();
