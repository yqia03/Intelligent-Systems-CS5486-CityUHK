import { all, article, attr, bookHeader, esc, hasClass, json, norm, parse, path, read, serialize, set, sha, text, weekForFilename, write } from './lib.mjs';
import { cleanReferences, collectReferences, encodePath, pathForReference, referenceBody } from './references.mjs';

const catalog=await json('materials/catalog.json');
const manifest=await json('source/manifest.json');
const index=await json('textbook/textbook-index.json');
const config=await json('site.config.json');
const refs=new Map(), external=new Map();
const docs=new Map();
const palette=`
:root{--paper:#fff;--surface:#fff;--ink:#20272c;--muted:#535e66;--accent:#14655b;--accent-soft:#e8f4f1;--line:#dce1e4;--example:#f4f5f6;--caution:#424c55;--caution-soft:#f2f3f4;}
.book-bar,.book-layout{background:var(--paper)}
.site-reference-group li{margin:.35rem 0}
.site-reference-context{display:block;color:var(--muted)}
`;
const edits=[
 ['这套教材沿用现有笔记的 12 周编排，按“怎样表示问题 → 怎样从数据学习 → 怎样由状态变化求解 → 怎样处理模糊信息和搜索”逐步推进。周次是教材组织方式，不额外推断教师的逐周授课进度。','用十二周回答四个问题：怎样表示问题？怎样让模型从数据学习？怎样通过更新状态寻找答案？怎样用模糊规则、进化和群体搜索解决问题？'],
 ['可直接打开本文件离线阅读。右上角“目录”合并课程与本章导航；“搜索”同时检索全部 12 周的英文术语、缩写、中文及正文，结果可跨章跳转。公式使用静态 MathML，原图随教材保存。外部论文链接需要网络；本地原资料链接回到课程资料目录。','无需联网即可读正文、看公式和图。右上角打开目录，或用中文、英文和缩写搜索十二周正文。需要追查原文时，打开文末的 References。'],
];
const tag = (doc,id)=>all(doc,n=>attr(n,'id')===id)[0];
const fragment = html => {const d=parse(html);return all(d,n=>!['html','body','head'].includes(n.tagName))[0];};
function replace(node, newNode) {
 newNode.parentNode=node.parentNode;
 node.parentNode.childNodes.splice(node.parentNode.childNodes.indexOf(node),1,newNode);
}
function add(node,n){ n.parentNode=node;node.childNodes.push(n); }
function addPalette(doc) {
 const head=all(doc,n=>n.tagName==='head')[0];
 const old=tag(doc,'cs5486-palette');
 const style=fragment(`<style id="cs5486-palette">${palette}</style>`);
 if(old) replace(old,style);else add(head,style);
}
for(const w of manifest.weeks){
 const raw=await read(`source/weeks/${w.id}.html`);
 const doc=parse(raw.replace(new RegExp(`(w${w.id}-svg\\d+-)\\1`,'g'),'$1'));
 const body=article(doc);
 collectReferences(body,w.id,refs,external);
 cleanReferences(body,'../references.html');
 for(const a of all(body,n=>n.tagName==='a')){
  const href=attr(a,'href')||'';
  const match=/^(?:\.\/)?([^/#]+\.html)(#.*)?$/.exec(href);
  const week=match&&weekForFilename(manifest.weeks,match[1]);
  if(week)set(a,'href',`week${week.id}.html${match[2]||''}`);
 }
 const p=`chapters/week${w.id}.html`;
 const portable=parse(await read('textbook/'+p));
 replace(article(portable),body);
 replace(bookHeader(portable),bookHeader(doc));
 addPalette(portable);
 docs.set(p,portable);
}
const home=parse(edits.reduce((s,[a,b])=>s.replace(a,b),await read('textbook/index.html')));
const legacy = tag(home,'source-coverage');
if (legacy?.parentNode.tagName === 'section') replace(legacy.parentNode,fragment('<section><h2 id="source-coverage">References（参考资料）</h2><p>课件、教程和论文集中在<a href="references.html">全书参考资料</a>。</p></section>'));
const limits = tag(home,'material-limits');
if (limits) replace(limits.parentNode.tagName === 'section' ? limits.parentNode : limits,fragment('<p id="material-limits"><a href="references.html#notes">课件与论文的勘误及限制</a></p>'));
for (const n of all(article(home),n=>n.tagName==='p')) {
 if (norm(text(n)).startsWith('“原资料”给出')) replace(n,fragment('<p>课件和论文放在文末。遇到不会的术语时，可以先搜索，再回到本章继续读。</p>'));
}

const duplicate=tag(home,'cs5486-offline-references');
if(duplicate)duplicate.parentNode.childNodes.splice(duplicate.parentNode.childNodes.indexOf(duplicate),1);
addPalette(home);
docs.set('index.html',home);
const refDoc=parse(serialize(home));
const refURL=`https://github.com/${config.repository}/tree/main/References`;
const bibliography=referenceBody({refs,external,catalog,back:'index.html',
 linkFor:p=>p?'../'+encodePath(p):refURL,
 contextFor:o=>`<a href="chapters/week${o.week}.html#${esc(o.anchor)}">第 ${o.week} 周</a>`
});
replace(article(refDoc),fragment(`<article class="textbook-body" id="references-title">${bibliography.replace(/<h1>[\s\S]*?<\/h1>/,'')}</article>`));
const refHeader=bookHeader(refDoc),heading=all(refHeader,n=>n.tagName==='h1')[0];
replace(heading,fragment('<h1 id="page-title">References（参考资料）</h1>'));
for (const a of all(refDoc,n=>n.tagName==='a'&&/^#(?:reading-route|reading-conventions|source-coverage|material-limits)$/.test(attr(n,'href')||'')))set(a,'href','index.html'+attr(a,'href'));
const subtitle=all(refHeader,n=>hasClass(n,'book-subtitle'))[0];
if(subtitle)replace(subtitle,fragment('<p class="book-subtitle">CS5486 · 十二周教材</p>'));
const title=all(refDoc,n=>n.tagName==='title')[0];title.childNodes[0].value='CS5486 · References';
docs.set('references.html',refDoc);
const sections = [];
const previous = new Map(index.sections.map(s => [s.path+'#'+s.anchor, s]));
function updateChapterMenu(doc, links) {
 const toc = '<ol class="toc">' + links.map(({level,anchor,title}) =>
   `<li class="toc-${level}"><a href="#${esc(anchor)}">${esc(title)}</a></li>`).join('\n') + '</ol>';
 const nav = tag(doc, 'ln-chapter');
 replace(all(nav, n => n.tagName === 'ol')[0], fragment(toc));
 for (const fallback of all(doc, n => n.tagName === 'noscript')) {
   const block = fallback.childNodes.find(n => n.value?.includes('fallback-navigation'));
   if (block) {
     const start = block.value.lastIndexOf('<ol class="toc">');
     if (start < 0) throw new Error('Missing fallback chapter menu');
     block.value = block.value.slice(0,start) + toc + block.value.slice(block.value.indexOf('</ol>',start)+5);
   }
 }
}
for (const [file, doc] of docs) {
 const links = [];
 for (const node of all(article(doc), n => attr(n,'id'))) {
   const anchor = attr(node,'id');
   const saved = previous.get(file+'#'+anchor);
   const heading = ['h2','h3'].includes(node.tagName);
   if (!saved && !heading && !['references-title','course-archive'].includes(anchor)) continue;
   const title = heading ? norm(text(node)) : anchor === 'course-archive' ? '课程材料归档' : saved?.title || 'References（参考资料）';
   const aliases = (attr(node,'data-aliases') || '').split('|').filter(Boolean);
   sections.push(saved || {path:file, anchor, title, aliases, source_ids:[]});
   if (heading || ['course-archive','notes'].includes(anchor) && file==='references.html') links.push({level:heading ? node.tagName : 'h2',anchor,title});
 }
 if (file.startsWith('chapters/')) updateChapterMenu(doc,links);
 if (file === 'references.html') {
   const archive = sections.find(s => s.path === file && s.anchor === 'course-archive');
   const paths = new Set(catalog.files.filter(item => item.export_relative_path).map(item => item.path));
   archive.source_ids = index.sources.flatMap((source, i) => paths.has(source.path) ? [i] : []);
 }
 if (file==='references.html') updateChapterMenu(doc,[{level:'h2',anchor:'course-archive',title:'课程材料归档'},{level:'h2',anchor:'notes',title:'资料限制'}]);
}
for (const ref of refs.values()) {
 const target = pathForReference(catalog,ref.file);
 const id = index.sources.findIndex(item => item.path === target);
 if (id < 0) continue;
 for (const context of ref.occurrences) {
   const section = sections.find(s => s.path === 'chapters/week'+context.week+'.html' && s.anchor === context.anchor);
   if (section && !section.source_ids.includes(id)) section.source_ids.push(id);
 }
}
index.sections = sections;
const old=JSON.parse(text(tag(home,'ln-book-data'))).entries;
const oldChapter=new Map(old.map(o=>[o.href,o.chapter]));
function passages(doc, anchors){
 const result=new Map();let current=null;
 function visit(node) {
  if(node.tagName==='script'||node.tagName==='style')return;
  const id=attr(node,'id');
  if(id && anchors.has(id))current=id;
  if(node.nodeName==='#text'&&current)result.set(current,(result.get(current)||'')+node.value);
  for(const child of node.childNodes||[])visit(child);
  if(current&&['p','li','td','section','div','h2','h3','h4','summary'].includes(node.tagName))result.set(current,(result.get(current)||'')+' ');
 }
 visit(article(doc));return result;
}
const passagesByFile=new Map([...docs].map(([p,d])=>[p,passages(d,new Set(sections.filter(s=>s.path===p).map(s=>s.anchor)))]));
function route(origin,target){
 return path.posix.relative(path.posix.dirname(origin),target)||path.posix.basename(target);
}
index.pages=[];
for(const [p,d] of docs){
 const records=sections.map(s=>{
  const target=tag(docs.get(s.path),s.anchor);
  if(!target)throw new Error(`Lost offline chapter anchor ${s.path}#${s.anchor}`);
  if(/^h[2-4]$/.test(target.tagName))s.title=norm(text(target));
  const relative=p===s.path?'':route(p,s.path);
  const oldHref=(s.path==='index.html'?'':s.path)+'#'+s.anchor;
  return {...{title:s.title,aliases:s.aliases},text:norm(passagesByFile.get(s.path).get(s.anchor)||text(target)),chapter:oldChapter.get(oldHref)||norm(text(tag(docs.get(s.path),'page-title')))||s.title,href:relative+'#'+s.anchor};
 });
 const data=tag(d,'ln-book-data');
 data.childNodes[0].value=JSON.stringify({entries:records}).replace(/</g,'\\u003c');
 const html=serialize(d);
 await write('textbook/'+p,html);
 index.pages.push({path:p,sha256:sha(html)});
 const m=/^chapters\/week(\d\d)\.html$/.exec(p);
 if(!m)continue;
 const mirror=`materials/study-notes/CS5486-Week${m[1]}-学习教材.html`;
 const copy=parse(html);
 function rebase(value){
  if(!value||/^(?:https?:|#|mailto:|data:)/.test(value))return value;
  const [target,hash]=value.split('#');
  const absolute=path.posix.normalize(path.posix.join('textbook/chapters',decodeURIComponent(target)));
  return encodePath(path.posix.relative(path.posix.dirname(mirror),absolute))+(hash?'#'+hash:'');
 }
 for(const n of all(copy))for(const a of n.attrs||[])if(['href','src'].includes(a.name))a.value=rebase(a.value);
 for (const placeholder of all(copy, n => n.tagName === 'noscript')) {
   for (const raw of placeholder.childNodes) if (raw.nodeName === '#text') {
     raw.value = raw.value.replace(/href="([^"]+)"/g, (_, href) => 'href="' + rebase(href) + '"');
   }
 }
 const mirrorData=tag(copy,'ln-book-data');
 const mirrorRecords=records.map(r=>({...r,href:rebase(r.href)}));
 mirrorData.childNodes[0].value=JSON.stringify({entries:mirrorRecords}).replace(/</g,'\\u003c');
 const mirrorHTML=serialize(copy);
 await write(mirror,mirrorHTML);
 const item=catalog.files.find(f=>f.path===mirror);
 if(!item)throw new Error('No catalogue entry for '+mirror);
 Object.assign(item,{bytes:Buffer.byteLength(mirrorHTML),sha256:sha(mirrorHTML),source_sha256:sha(html)});
}
await write('textbook/textbook-index.json',index);
await write('materials/catalog.json',catalog);
console.log(`Revised ${index.pages.length} portable pages with ${sections.length} searchable sections.`);
