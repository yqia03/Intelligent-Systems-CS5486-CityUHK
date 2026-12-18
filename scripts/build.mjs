import { execFile, execFileSync } from 'node:child_process';
import postcss from 'postcss';
import { buildMidterm } from './build-midterm.mjs';
import { buildAssignments } from './build-assignments.mjs';
import { collectReferences, cleanReferences, referenceBody, encodePath } from './references.mjs';
import { buildTextbook } from './build-textbook.mjs';
import { root, read, json, write, sha, weekForFilename, all, attr, set, text, norm, article, bookHeader, headings, esc, args, basePath, parse, serializeOuter, fs, path } from './lib.mjs';

const config = await json('site.config.json');
const base = basePath(args().base || process.env.BASE_PATH || config.base);
const url = p => base + p.replace(/^\/+/, '');
// Published answer IDs originally included the project path in their hash input.
// Preserve that namespace across renames. Only the current base is used for navigation.
const answerNamespace = '/Intelligent_Systems-learning-notes-and-files-CityUHK-cs5486/';
const manifest = await json('source/manifest.json');
if (manifest.weeks.length !== 12) throw new Error('Import all twelve weeks before building');
const docs = await Promise.all(manifest.weeks.map(async w => parse(await read(`source/weeks/${w.id}.html`))));
await fs.rm(path.join(root, 'dist'), { recursive: true, force: true });
await fs.mkdir(path.join(root, 'dist/assets/materials'), { recursive: true });
await fs.cp(path.join(root, 'source/assets'), path.join(root, 'dist/assets/materials'), { recursive: true });
await fs.cp(path.join(root, 'web'), path.join(root, 'dist/assets'), { recursive: true });

// Common original CSS is shared; week-specific extensions only load on that week.
const styles = docs.map(d => postcss.parse(text(all(d, n => n.tagName === 'style')[0])));
let sharedLength = 0;
while (styles[0].nodes[sharedLength] && styles.every(s => s.nodes[sharedLength]?.toString() === styles[0].nodes[sharedLength].toString())) sharedLength++;
function scopedCSS(nodes) {
  const css = postcss.root({ nodes: nodes.map(n => n.clone()) });
  css.walkAtRules('page', rule => rule.remove());
  css.walkRules(rule => {
    const selectors = postcss.list.comma(rule.selector).filter(s => !/^(?::root|html|body|main)(?:$|[.#[:])/.test(s.trim()) && !/(?:#ln-|\.ln-|\.(?:book-bar|book-brand|book-actions|book-layout|book-sidebar|book-footer|book-mark|book-label|toc|skip-link|sidebar-note|nav-label|panel-head|nav-tabs|fallback-navigation|page-links)\b)/.test(s));
    if (!selectors.length) rule.remove(); else rule.selector = selectors.map(s => `.lesson-content ${s}`).join(', ');
  });
  return css.toString();
}
await write('dist/assets/textbook.css', scopedCSS(styles[0].nodes.slice(0, sharedLength)));
for (const [i, w] of manifest.weeks.entries()) await write(`dist/assets/week-${w.id}.css`, scopedCSS(styles[i].nodes.slice(sharedLength)));

const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#17645b"/><path d="M18 16h22a6 6 0 0 1 6 6v27H23a5 5 0 0 1-5-5V16Zm0 25h28M26 24h13M26 31h9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;
await write('dist/assets/favicon.svg', icon);
const weekHref = w => url(`weeks/${w.id}/`);
function shell({ title, route, body, week, toc = '', totals, counts, tasks }) {
  const styles = [
    ...(week ? ['textbook.css', 'week-' + week.id + '.css'] : []), 'site.css',
  ].map(name => '<link rel="stylesheet" href="' + url('assets/' + name) + '">').join('');
  const extra = '<link rel="canonical" href="' + config.origin + url(route) + '">' +
    '<link rel="icon" href="' + url('assets/favicon.svg') + '" type="image/svg+xml">' +
    (week?.kind === 'topic' ? '<script type="module" src="' + url('assets/midterm.js') + '"></script>' : '');
  const args = { key:'cs5486', base, body, route, toc, styles, extra, totals, counts, tasks,
    title: title === config.title ? title : title + ' · ' + config.title,
    desc: week?.subtitle };
  // Drain stdout while writing the source. Several chapters exceed a system pipe buffer.
  return new Promise((resolve, reject) => {
    const child = execFile('python3', ['-B', path.join(root, 'scripts/study/render.py')], {
      encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 60000,
    }, (error, html) => error ? reject(error) : resolve(html));
    child.stdin.on('error', reject);
    child.stdin.end(JSON.stringify(args));
  });
}

const references = new Map(), external = new Map(), searchIndex = [];
const weekOutputs = [];
for (const [i, w] of manifest.weeks.entries()) {
  const doc = docs[i], body = article(doc);
  collectReferences(body, w.id, references, external);
  cleanReferences(body, url('sources/'));
  for (const n of all(body)) {
    if (n.tagName === 'img') set(n, 'src', url(`assets/materials/${path.posix.basename(attr(n, 'src'))}`));
    if (n.tagName === 'a') {
      const href = attr(n, 'href') || '';
      const textbookLink = /^(?:\.\/)?([^/#]+\.html)(#.*)?$/.exec(href);
      const targetWeek = textbookLink && weekForFilename(manifest.weeks, textbookLink[1]);
      if (targetWeek) {
        set(n, 'href', weekHref(targetWeek) + (textbookLink[2] || ''));
        continue;
      }

    }
  }
  // WebKit does not consistently constrain MathML's intrinsic inline width.
  // An HTML scroll container preserves every MathML node while containing it.
  for (const math of all(body, n => n.tagName === 'math' && attr(n, 'display') === 'inline')) {
    const parent = math.parentNode;
    const wrapper = { nodeName: 'span', tagName: 'span', attrs: [{ name: 'class', value: 'site-inline-math' }], namespaceURI: 'http://www.w3.org/1999/xhtml', childNodes: [math], parentNode: parent };
    parent.childNodes[parent.childNodes.indexOf(math)] = wrapper;
    math.parentNode = wrapper;
  }
  // Sections and answer blocks form independent search passages.
  const records = [];
  let trail = [], active = null;
  const ids = new Set(all(doc, n => attr(n, 'id')).map(n => attr(n, 'id')));
  function record(anchor, title, breadcrumb, aliases = []) {
    const value = { week: w.id, weekTitle: w.title, title, breadcrumb: breadcrumb.join(' › '), href: weekHref(w) + '#' + anchor, aliases, text: '' };
    records.push(value); return value;
  }
  active = record('page-title', w.title, []);
  function indexNode(n) {
    if (n.nodeName === '#text') { active.text += n.value; return; }
    if (['style', 'script'].includes(n.tagName)) return;
    const saved = n.tagName === 'details' ? { active, trail: [...trail] } : null;
    if (/^h[2-4]$/.test(n.tagName || '')) {
      const title = norm(text(n)), level = Number(n.tagName[1]);
      trail = trail.filter(t => t.level < level); trail.push({ level, title });
      const aliases = (attr(n, 'data-aliases') || '').split('|').map(norm).filter(Boolean);
      active = record(attr(n, 'id'), title, trail.map(t => t.title), aliases);
    } else if (saved) {
      if (!attr(n, 'id')) {
        const stableContext = answerNamespace + active.href.slice(base.length);
        const seed = 'answer-' + sha(`${stableContext}:${norm(text(n))}`).slice(0, 12);
        let key = seed, suffix = 2; while (ids.has(key)) key = `${seed}-${suffix++}`;
        set(n, 'id', key); ids.add(key);
      }
      active = record(attr(n, 'id'), `答案 · ${trail.at(-1)?.title || w.title}`, trail.map(t => t.title));
    }
    for (const child of n.childNodes || []) indexNode(child);
    if (/^(p|li|td|tr|div|summary|h[1-6])$/.test(n.tagName || '')) active.text += ' ';
    if (saved) { active = saved.active; trail = saved.trail; }
  }
  indexNode(body);
  const passages = records.map(r => ({ ...r, text: norm(r.text) }));
  for (const [position, passage] of passages.entries()) {
    if (passage.text !== passage.title || !passage.breadcrumb) continue;
    // A heading directly followed by a subheading has no paragraph of its own.
    // Use a verbatim excerpt from its first substantive child for its preview.
    const child = passages.slice(position + 1).find(r => r.breadcrumb.startsWith(passage.breadcrumb + ' › ') && r.text !== r.title && r.text);
    if (child) {
      const excerpt = child.text.startsWith(child.title) ? child.text.slice(child.title.length).trim() : child.text;
      passage.text = `${passage.title} ${excerpt.slice(0, 600)}`;
    }
  }
  searchIndex.push(...passages.filter(r => r.text));
  const toc = `<ol class="site-chapter-list">${headings(doc).map(h => `<li class="site-toc-level-${h.tagName[1]}"><a href="#${esc(attr(h, 'id'))}">${esc(norm(text(h)))}</a></li>`).join('')}</ol>`;
  await write(`dist/weeks/${w.id}/index.html`, await shell({ title: `第 ${w.id} 周｜${w.title}`, route: `weeks/${w.id}/`, week: w, toc, body: `<div class="lesson-content">${serializeOuter(bookHeader(doc))}${serializeOuter(body)}</div>` }));
  weekOutputs.push({ id: w.id, href: weekHref(w), title: w.title, headings: headings(doc).map(n => ({ id: attr(n, 'id'), title: norm(text(n)), level: Number(n.tagName[1]) })) });
}

const totals = docs.reduce((counts, doc) => {
  for (const node of all(article(doc))) {
    if (node.tagName === 'h2') counts.chapters++;
    if (node.tagName === 'details') counts.answers++;
  }
  return counts;
}, { weeks: docs.length, chapters: 0, answers: 0 });
for (const {path: source, download} of (await json('materials/catalog.json')).files.filter(item => item.download)) {
  if (!/^Review\/Final\/[\w.-]+\.(pdf|zip)$/.test(source) || !/^materials\/final\/[\w.-]+\.(pdf|zip)$/.test(download))
    throw new Error('Invalid review download path');
  await write('dist/'+download,await fs.readFile(path.join(root,source)));
}
const counts = Object.fromEntries(manifest.weeks.map(w => {
  const c = w.editorial?.counts || w.baseline.counts;
  return [w.id, c.h2 + ' 章 · ' + c.details + ' 处练习与补充'];
}));
await write('dist/index.html', await shell({title:config.title,route:'',totals,counts,body:`<section class="site-reading-note"><h2>怎么读这本书</h2><p>先读每周的讲解和算例。做完理解检查，再展开解析，看哪一步需要重读。遇到陌生术语，试着用右上角的搜索找回定义。</p><p>周次按知识顺序编排，不是授课日历。评级表示内容对理解和应用的作用，不代表考试概率。课件、教程与论文可从<a href="${url('sources/#course-archive')}">课程材料归档</a>打开。</p></section>` }));
await write('dist/visual/index.html', execFileSync('python3', ['-B', path.join(root,'scripts/study/visual.py'), 'cs5486'], {encoding:'utf8'}));

const midterm = await buildMidterm({ shell, url, manifest, references, external, searchIndex });
const assignments = await buildAssignments({ shell, url, searchIndex, repository: config.repository });
await buildTextbook();
const materialCatalog = await json('materials/catalog.json');
const bibliography = referenceBody({
  refs:references, external, catalog:materialCatalog, back:base, showCourse:false,
  linkFor:p=>p ? url(encodePath(p)) : `https://github.com/${config.repository}/tree/main/References`,
  contextFor:o=>`<a href="${url(o.week === 'midterm' ? 'midterm/' : `weeks/${o.week}/`)}#${esc(o.anchor)}">${o.week === 'midterm' ? '期中复习' : `第 ${o.week} 周`}</a>`
});
await write('dist/sources/index.html', await shell({ title:'References（参考资料）', route:'sources/', body:bibliography }));
await write('dist/about/index.html', await shell({ title: '关于与许可', route: 'about/', body: `<div class="site-document"><p class="site-eyebrow">关于本站</p><h1>为理解而整理</h1><p class="site-lead">CS5486 智能系统学习手册是一份个人整理的中文学习资料，关键术语保留英文。本站不是官方课程网站。</p><h2>教材内容</h2><p>全书分十二周，按概念之间的依赖排序。另有一篇截至 MAXNET 的期中复习和课程作业。各章的参考资料收录在全书末尾。</p><h2>许可范围</h2><p>新编写的网站程序、构建脚本及界面样式采用 MIT License。教材正文、课程截图、第三方图文、引用与原教材样式不因网站代码许可而获得 MIT 授权；其权利归原权利人所有。已知来源沿用原教材标注，未明确提供再分发许可的内容不宣称已获得该许可。原始课程资料在仓库 <a href="https://github.com/${config.repository}/tree/main/References">materials 目录</a>归档，作业题面和个人完成记录在<a href="${url('assignments/')}">课程作业</a>中查阅。</p><p>详细文件范围与说明见仓库中的 LICENSE 和 THIRD_PARTY_NOTICES.md。</p><h2>阅读位置与隐私</h2><p>主题及阅读位置仅保存于当前浏览器，不上传至服务器，也不跨设备同步。清除浏览器站点数据会重置记录。本站没有账号系统或分析追踪脚本；托管服务可能记录常规访问日志。</p><h2>更新与反馈</h2><p>教材可按周重新导入、验证和发布。发现问题时，请附周次、小节链接、问题描述与可核对依据，提交至<a href="https://github.com/${config.repository}/issues">GitHub Issues</a>。</p></div>` }));
await write('dist/404.html', await shell({ title: '未找到页面', route: '404.html', body: `<div class="site-document"><p class="site-eyebrow">404</p><h1>这个页面暂时找不到</h1><p>可以返回课程目录，或搜索你正在查阅的知识点。</p><a class="site-primary" href="${base}">返回课程首页 →</a></div>` }));
await write('dist/search-index.json', JSON.stringify(searchIndex));
await write('dist/assets/search.js', 'window.STUDY_INDEX = ' + JSON.stringify(searchIndex) + ';\n');
await write('dist/site-manifest.json', { base, weeks: weekOutputs, topics: [{ id: midterm.id, blocks: midterm.blocks.length, examples: midterm.examples }], assignments, references: [...references.values()] });
await write('dist/.nojekyll', '');
await write('dist/robots.txt', `User-agent: *\nAllow: ${base}\nSitemap: ${config.origin}${url('sitemap.xml')}\n`);
await write('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', 'visual/', 'sources/', 'about/', 'midterm/', 'assignments/', ...assignments.map(a => `assignments/${a.id}/`), ...manifest.weeks.map(w => `weeks/${w.id}/`)].map(r => `<url><loc>${config.origin}${url(r)}</loc></url>`).join('')}</urlset>`);
await write('output/external-links.json', [...external.keys()].sort());
console.log(`Built ${manifest.weeks.length} weeks, ${searchIndex.length} search passages, ${references.size} source references at ${base}`);
