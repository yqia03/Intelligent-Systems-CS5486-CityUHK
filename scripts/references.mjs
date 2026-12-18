import { all, attr, hasClass, set, text, norm, esc, parse, sourceReferenceId, path } from './lib.mjs';

const isCourseFile = value => /\.(pdf|pptx)(?:#|$)/i.test(value) && !/^https?:/i.test(value);
const anchorNodes = (node) => all(node, n => n.tagName === 'a' && attr(n, 'href'));
const protectedTags = new Set(['math', 'svg', 'img', 'pre', 'code']);
// The original mirror is gone. Caltech's author record includes the same paper and a PDF.
export function stableReferenceLinks(value) {
  return value.replaceAll('https://redwood.berkeley.edu/wp-content/uploads/2018/08/hopfield84.pdf',
    'https://authors.library.caltech.edu/records/rhj8z-8dj90');
}
export function pathForReference(catalog, file) {
  const matches = catalog.files.filter(item =>
    path.posix.basename(item.path) === file || path.posix.basename(item.archive_path || '') === file || path.posix.basename(item.source_relative_path || '') === file);
  return matches.find(item => /^(?:Lecture|Tutorials|References)\//.test(item.path) && /\.(pdf|pptx)$/i.test(item.path))?.path;
}
export const encodePath = p => p.split('/').map(encodeURIComponent).join('/');
export function collectReferences(body, week, refs, external) {
  let heading = 'page-title';
  for (const node of all(body)) {
    if (/^h[2-4]$/.test(node.tagName) && attr(node, 'id')) heading = attr(node, 'id');
    if (hasClass(node,'caption-credit') && norm(text(node))) {
      refs.captionCredits ??= [];
      refs.captionCredits.push({week,anchor:heading,credit:norm(text(node))});
    }
    if (node.tagName !== 'a') continue;
    const href = stableReferenceLinks(attr(node, 'href') || '');
    const definitions = isCourseFile(href)
      ? [refs, sourceReferenceId(href), () => ({ id:sourceReferenceId(href), file:decodeURIComponent(href.split('#')[0]).split('/').pop(), page:/#page=(\d+)/.exec(href)?.[1] || null })]
      : /^https?:\/\//i.test(href) ? [external, href, () => ({ href, labels: [] })] : null;
    if (!definitions) continue;
    const [map,key,create] = definitions;
    if (!map.has(key)) map.set(key,{ ...create(), occurrences: [] });
    const ref = map.get(key);
    const locator = attr(node, 'data-locator');
    const anchor = attr(node, 'data-section') || heading;
    if (!ref.occurrences.some(o => o.week === week && o.anchor === anchor && o.locator === locator)) {
      ref.occurrences.push(locator ? { week, anchor, locator } : { week, anchor });
    }
    const label=norm(text(node));
    if (ref.labels && label.length >= 4 && !ref.labels.includes(label)) ref.labels.push(label);
  }
}
function replace(node, ...items) {
  const parent = node.parentNode;
  parent.childNodes.splice(parent.childNodes.indexOf(node), 1, ...items);
  for (const item of items) item.parentNode = parent;
}
const fragment = markup => all(parse(markup), n => !['html','head','body'].includes(n.tagName))[0];
// Move citations out of the reading flow. Keep old IDs as empty destinations;
// browser bookmarks and old cross-links still land at the appendix entrance.
export function cleanReferences(body, refHref, {midterm=false}={}) {
  for (const heading of all(body, n => ['sources','source-limits'].includes(attr(n, 'id')))) {
    const id = attr(heading, 'id'), section = heading.parentNode;
    if (section.tagName !== 'section') throw new Error('Unexpected reference appendix structure');
    const aliases = all(section, n => attr(n,'id') && n !== heading).map(n => `<span id="${esc(attr(n,'id'))}"></span>`).join('');
    const scope = midterm ? '<p>复习范围到 MAXNET 为止。这里的练习用于自测，不是官方试题；分值和答题要求以课程通知为准。</p>' : '';
    const retained = all(section,n=>protectedTags.has(n.tagName));
    const facts = [
      ['这里的固定偏置写作 {0}，不是用来启动更新的初始线索。','双极性向量的范数平方为 {1}。向量之间正交不等于已经归一化。','零偏置下，稳定模式的反模式 {2} 也可以稳定；它却未必是指定存储的模式。'],
      ['采用教材的记号时，两股吸引力的系数和随机项可以合写为 {0}。算例中，每个粒子、每一维的两项随机数独立采样。','同一目标若通过 {1} 转成最大化，得分越高等价于原目标越低。只看到正的递增得分，不能确定实验用了这个转换。']
    ];
    const factIndex = retained.length===3 && /orthogonal/i.test(text(section)) ? 0 : retained.length===2 && /Swarm best/.test(text(section)) ? 1 : -1;
    if(retained.length && factIndex<0)throw new Error('Unmapped appendix formulas');
    const takeaway = factIndex<0?'':facts[factIndex].map(t=>'<p>'+t.replace(/\{(\d)\}/g,(_,i)=>`<span data-retained="${i}"></span>`)+'</p>').join('');
    const updated = fragment(`<section>${takeaway}${scope}<div class="lesson-appendix-link"><h2 id="${id}">References（参考资料）</h2>${aliases}<p>查阅<a href="${esc(refHref)}">全书参考资料</a>。</p></div></section>`);
    for(const n of all(updated,n=>attr(n,'data-retained')!==undefined))replace(n,retained[Number(attr(n,'data-retained'))]);
    replace(section,updated);
  }
  const protectedRewrites = [
    t=>`每个径向基函数可以有自己的中心，因此中心写作 ${t[0]}。线性最小二乘只用于求输出权重。`,
    t=>`这里取 ${t[0]}，用两个中心和偏置演示怎么把局部响应合成输出。`,
    t=>`这个三点算例中，${t[0]}，原始目标与对偶目标均为 0.5。`,
    t=>`用 ${t[0]} 表示 TSP 目标。它与有限增益下网络的完整 Lyapunov 能量不是同一个量。`,
    t=>`沿用四城市数据。为了便于手算，取 ${t[0]}。`
  ];
  for (const node of all(body,n=>hasClass(n,'source'))) {
    const data = all(node,n=>protectedTags.has(n.tagName));
    const attrs = attr(node,'id') ? ` id="${esc(attr(node,'id'))}"` : '';
    if (!data.length) { replace(node, ...(attrs?[fragment(`<span${attrs}></span>`)]:[])); continue; }
    if (!data.every(n=>n.tagName === 'math')) throw new Error('Non-math asset inside source passage');
    const original=norm(text(node)), table=[
      /中心未加下标/, /两中心与 bias/, /原始目标与对偶目标/, /有限增益的完整/, /沿用第 4\.3 节/
    ];
    const i=table.findIndex(re=>re.test(original));
    if(i<0) throw new Error('Unknown mathematical source passage: '+original);
    const replacement=fragment(`<p${attrs}>${protectedRewrites[i](data.map((_,i)=>`<span data-retained-math="${i}"></span>`))}</p>`);
    for(const marker of all(replacement,n=>attr(n,'data-retained-math')!==undefined))replace(marker,data[Number(attr(marker,'data-retained-math'))]);
    replace(node,replacement);
  }
  // Keep useful prose when an external hyperlink is used as part of a sentence.
  // File/page labels, unlike meaningful prose, belong only in References.
  for (const a of anchorNodes(body)) {
    const href=attr(a,'href');
    if (isCourseFile(href)) {
      const parent = a.parentNode;
      if (parent.tagName === 'li' && parent.childNodes.every(n=>n===a || n.nodeName==='#text' && !norm(n.value))) {
        replace(parent); continue;
      }
      const copy = a.childNodes.some(n=>n.tagName && protectedTags.has(n.tagName));
      replace(a, ...(copy ? [...a.childNodes] : []));
    } else if (/^https?:\/\//i.test(href)) replace(a,...a.childNodes);
  }
  for(const n of all(body,n=>hasClass(n,'caption-credit')))replace(n);
  polishReaderProse(body);
  const empty = all(body,n=>['p','li'].includes(n.tagName)&&!attr(n,'id')&&!norm(text(n))&&!all(n,c=>protectedTags.has(c.tagName)).length);
  for (const n of empty) replace(n);
}

// These locators were written as prose rather than as links. Keep model
// conventions and quantitative results, but remove the publication workflow.
function polishReaderProse(body) {
  const rules=[
    [/主课件第\s*23\s*页的报刊截页上可读到/, '一则报刊截页的日期是'],
    [/第\s*10\s*页注明的旧新闻标题及第\s*22\s*页的机器人报道同样主要承担历史背景作用/, '同一时期的机器人报道也只提供历史背景'],
    [/课件第\s*37\s*页将 E 概括为/, '更一般地，E 可以表示'],
    [/课件第\s*35\s*页列出约/, '生物大脑可有约'],
    [/主课件第\s*59\s*页的 /, ''],
    [/主课件第\s*73\s*页在顶点旁标出的/, '顶点旁标出的'],
    [/；第\s*74[–—-]\s*75\s*页则加入了具体阈值平面。/, '。阈值平面把输出不同的顶点分隔开。'],
    [/按主课件第\s*62\s*页用语，/, '本书把下列更强的条件称为 '],
    [/已对照作者提供的 Rojas《Neural Networks》全文PDF实际第\s*141[–—-]\s*142\s*页，§6\.2\.2、Table 6\.1，确认原实验抽样的是/, '原实验抽样的是'],
    [/这里没有新跑模拟来冒充课件数据。/, ''],
    [/课件第\s*88\s*页列出/, ''],
    [/第\s*89\s*页对应的标准结果是：/, '在这些条件下，最大区域数满足：'],
    [/因此主课件第\s*95\s*页图注的/, '因此图注中的'],
    [/主课件第\s*108\s*页把这一层称为/, '有的图把这一层称为'],
    [/课件第\s*111\s*页把 μ 记作 α，不要与第\s*84\s*页的线性增益混淆。/, '动量系数 μ 与线性增益是两个量。'],
    [/主课件第\s*112\s*页内层写成/, '若将内层写成'],
    [/教材采用上面的标准形式说明可靠的表示思想，不把课件的共同外函数／固定权重简式仅改一个下标后就当成已证明的精确版本。也不从 Lippmann 的简述推断/, '应使用上面这套下标一致的表示。这个结果并不说明'],
    [/主课件第\s*118\s*页把它称为/, '若称为'],
    [/；Broomhead[–—-]Lowe 第\s*7\s*页说 three-layer，则把输入层也计入。/, '；若称为 three-layer，则把输入层也计入。'],
    [/第\s*119\s*页还用 Unsupervised（无监督）标记输入到 RBF 部分、Supervised（有监督）标记输出权重部分：一种常见分工是/, '训练时常把无监督和有监督分开：'],
    [/主课件第\s*125\s*页底部的 /, ''],
    [/主课件第\s*129[–—-]\s*130\s*页画出多条分离直线：它们/, '可能有多条分离直线都'],
    [/主课件第\s*131\s*页把最大间隔与“Robust to outliners”联系起来。对硬间隔不能这样泛化：/, '硬间隔不抗任意离群点：'],
    [/新版课件的最大间隔和对偶对应实际第\s*151[–—-]\s*165\s*页；其中线性判别式同样需/, '线性判别式要'],
    [/课件的核列表需结合第\s*150\s*页的有效性条件阅读。LIBSVM 作者资料也指出 sigmoid 的核矩阵可能不满足正定性。/, ''],
    [/本节、主课件第\s*149\s*页和\s*/, '比较两个常见的高斯核约定：'],
    [/课件第\s*158\s*页写的是线性内积，替换为 K 就得到核 SVR。/, '把线性内积换成核函数 K，就得到核 SVR。'],
    [/原论文实际第\s*5\s*页式\(20\)首行写/, '另一种等价写法在首行用'],
    [/新增证据补足参数：Suykens[–—-]Vandewalle（1999）实际第\s*5\s*页明确使用/, 'Suykens–Vandewalle 的分类算例使用'],
    [/该论文第\s*2\s*页的核定义是/, '该算例采用'],
    [/论文实际第\s*3\s*页明确区分：/, '区分训练和预测：'],
    [/该论文实际第\s*5\s*页式\(9\)使用/, '该算例使用'],
    [/出处：\s*[。；]/, ''],
    [/已核看原图：实际第\s*10\s*页式\(25\)写了/, '系数有时被写作'],
    [/实际第\s*13\s*页式\(27\)印成绝对相对误差的求和，没有均值因子；这不是 Mean（平均）。本教材明确采用下式：/, 'Mean（平均）要求用总和除以有效样本数。'],
    [/实际第\s*14\s*页一处写成 Series 2 与5，与同段前后、图注及表2不一致；这里按一致证据采用 Series 1与5。/, ''],
    [/因此，本教材对课件第\s*167\s*页结论使用以下范围：/, '下面的收敛结论需要这些条件：'],
    [/在这些限定下，课件报告/, '在这些条件下，该模型有'],
    [/Lippmann 实际第\s*9\s*页解释段写有“零初始化”，但同文第\s*8\s*页 Box 3 与课件第\s*174\s*页均明确规定/, '本节初始化取'],
    [/；本教材采用后者。另一个边界差异是 Lippmann Box 3 写“>ρ”，课件写“≥ρ”：本教材所有计算统一按课件“≥ρ”处理，不混用。第9页将失败后的新增过程作了简写；完整流程仍须按 Box 3 和课件先重试其他候选。/, '。警戒检验采用 ≥ρ；若候选未通过，先尝试其他候选，再决定是否新增类别。'],
    [/第\s*237\s*页把 dⱼ称为 Distance，但式子没有平方根，实际是平方欧氏距离；找赢家时等价。该页更新左侧写 Δwⱼᵢ，右侧仍用 wᵢⱼ，与开头 n×m 定义不一致。按同页定义及 Lippmann 实际第\s*16\s*页 Box 7，统一写作/, '这里用平方欧氏距离。平方根是单调的，省略它不改变赢家。保持权重下标一致，写成'],
    [/Lippmann 实际第\s*17\s*页图19提供另一组相关实验：/, '另一个实验使用'],
    [/不能与课件第\s*240\s*页那组标号混为同一实验/, '这些时间标号属于这组实验'],
    [/主课件第\s*201\s*页在分离信号与串扰后，把正、反向的符号结果分别写成目标/, '分离信号与串扰后，希望正、反向的符号结果分别等于目标'],
    [/课件第\s*202\s*页采用共同/, '这个简化模型采用共同'],
    [/，也对应课件第\s*215\s*页写作 iia 的输入量/, ''],
    [/实际第\s*225\s*页给的是另一条/, '另一种选择是'],
    [/再看课件的两张原图：第\s*226\s*页红线是 Temperature，第\s*227\s*页红线是 Energy。/, '两张图的红线分别表示 Temperature（温度）和 Energy（能量）。'],
    [/课件第\s*231\s*页把局部场写作 ui、外加项写作 xi；这里改成 h、b，避免与下一单元 ESN 的输入 u、状态 x 混淆。/, '本节用 h 表示局部场，b 表示外加项，区别于后面 ESN 的输入 u 和状态 x。'],
    [/课件第\s*230\s*页把这一随机网络联系到 Hinton 与 Sejnowski 的 1983 年工作。Hinton 的作者文献列表确实收录了二人在 1983 年发表的/, 'Hinton 与 Sejnowski 在 1983 年发表了'],
    [/这里区分早期构想与后来发表的学习算法，不把课件括号中的机构名当成 1983 年任职史证据。/, ''],
    [/在课件第\s*254\s*页按高度定义：/, '看隶属函数的高度：'],
    [/资料边界：本周主资料是\s*，共22页。页序从PDF第一页计数；本段页脚编号为281[–—-]302，不能拿它替代实际页序。第278页虽题为 Swarm-Based Search，这里只取其群体搜索的直觉；第299页开始的 Swarm Intelligence 不在本周范围内。/, '这一周先用遗传算法理解群体搜索。粒子群算法放到下一周。'],
    [/本章第\s*314\s*页定义的/, '本章定义的'],
    [/课件第\s*323\s*页这样换算/, '只有一栏正得分的结果这样换算'],
    [/已核实校正：主课件实际第\s*86[–—-]\s*87\s*页的“ADALINE 只能 batch”不能作为一般限制；LMS 也有有效的逐样本形式，原 Tutorial 第\s*15[–—-]\s*16\s*页就给出实例。/, 'ADALINE 可批量训练，也可以用逐样本的 LMS 更新。'],
    [/已核实校正：课件实际第\s*103\s*页的 /, '注意：'],
    [/课件实际第\s*155\s*页及新增 SVR\.pdf 第\s*1\s*页偏置号不一致，此处全程采用 \+b；/, '本书统一用 +b 表示偏置；'],
    [/新版课件将对应的 RBF 定义与高斯例子放在实际第\s*139[–—-]143\s*页；两份课件的物理页序不同，不能用前一份的页码查找后一份。/, ''],
    [/完整覆盖与来源索引/, '复习范围与练习索引'],
    [/课件第\s*111\s*页把 /, '有时把动量系数 '],
    [/，不要与第\s*84\s*页的线性增益混淆。/, '，但它不是前面 ADALINE 的线性增益。'],
    [/（1999）实际第\s*5\s*页明确使用 RBF 核/, '的分类算例使用 RBF 核'],
    [/原页将负权连接写为 “self inhibitory connections”。同页首条已说明是 laterally inhibitory，第二条说明自连接为 \+1；Lippmann 实际第\s*5\s*页正文、第\s*6\s*页 Box 2 又明确给出对角线 \+1、非对角线 −ε。因此这里应理解为/, '对角线上的自连接权重为 +1；不同神经元之间的权重为 −ε，形成'],
    [/，也对应课件第\s*215\s*页写作 /, '。有的写法用 '],
    [/ 的输入量。将高增益二次网络能量写成：/, ' 表示同一个输入量。高增益下的二次网络能量为：'],
    [/课件第\s*231\s*页把局部场写作 /, '若将局部场写作 '],
    [/；这里改成 h、b，避免与下一单元 ESN 的输入 u、状态 x 混淆。/, '，含义仍分别是本节的 h 和 b。它们和下一节 ESN 的输入 u、状态 x 不同。'],
    [/本周主资料是\s*，共22页。页序从PDF第一页计数；本段页脚编号为281[–—-]302，不能拿它替代实际页序。第278页虽题为 Swarm-Based Search，这里只取其群体搜索的直觉；第299页开始的 Swarm Intelligence 不在本周范围内。/, '这一周先用遗传算法理解群体搜索。粒子群算法放到下一周。'],
    [/主课件实际第\s*86[–—-]\s*87\s*页的“ADALINE 只能 batch”不能作为一般限制；LMS 也有有效的逐样本形式，原 Tutorial 第\s*15[–—-]\s*16\s*页就给出实例。/, 'ADALINE 可批量训练，也可以用逐样本的 LMS 更新。'],
    [/课件实际第\s*103\s*页的 /, ''],
    [/课件实际第\s*155\s*页及新增 SVR\.pdf 第\s*1\s*页偏置号不一致，此处全程采用 /, '本书用 '],
    [/已核实校正：/, '注意：'],
    [/新增证据补足参数：/, '参数换算：'],
    [/^资料边界：$/, "本周内容："],
    [/\s*(?:［\s*］|【\s*】|\[\s*\])/, ''],
  ];
  const areas=all(body,n=>['p','td','th','figcaption','li'].includes(n.tagName));
  const seen=new Set();
  function visit(n){
    if(protectedTags.has(n.tagName)||n.tagName==='a'||seen.has(n))return;
    seen.add(n);
    if(n.nodeName==='#text'){
      for(const [pattern,replacement] of rules)n.value=n.value.replace(pattern,replacement);
    }
    if(n.childNodes) {
      for(let i=n.childNodes.length-1;i>0;i--){
        const a=n.childNodes[i-1],b=n.childNodes[i];
        if(a.nodeName==='#text'&&b.nodeName==='#text'){a.value+=b.value;n.childNodes.splice(i,1);}
      }
    }
    for(const c of n.childNodes||[])visit(c);
  }
  for(const n of areas){
    if(n.tagName==='p'&&/^实际第\s*\d+\s*页$/.test(norm(text(n)))&&!attr(n,'id'))replace(n);
    else visit(n);
  }
}
function exportArchive(catalog, linkFor) {
  const groups = [['lectures', '课程说明与课件'], ['tutorials', '教程'], ['papers', '论文与补充阅读']];
  const sections = groups.map(([directory, title]) => {
    const records = catalog.files.filter(item => item.export_relative_path && (item.archive_path || item.path).startsWith('materials/' + directory + '/'));
    const links = records.map(item => {
      const name = path.posix.basename(item.path);
      return `<li><a href="${esc(linkFor(item.path))}">${esc(name)}</a></li>`;
    }).join('');
    return `<h3>${title}</h3><ul>${links}</ul>`;
  });
  return `<section id="course-archive"><h2>课程材料归档</h2><p>2026 年 12 月 6 日导出的课件、教程与补充阅读。PDF 可按页查阅，PowerPoint 保留原始幻灯片。</p>${sections.join('')}</section>`;
}

export function referenceBody({refs, external, catalog, linkFor, contextFor, back, showCourse=true}) {
  const grouped = new Map();
  for (const ref of refs.values()) {
    if (!grouped.has(ref.file)) grouped.set(ref.file, []);
    grouped.get(ref.file).push(ref);
  }
  const groups=[...grouped].map(([file, matches])=> {
    const entry = pathForReference(catalog,file);
    const link = linkFor(entry);
    return `<section class="site-reference-group"><h2>${esc(file)}</h2><p><a href="${esc(link)}">${entry?'打开原文件':'打开课程资料目录'}</a></p><ul>${matches.sort((a,b)=>Number(a.page||0)-Number(b.page||0)).map(r=>`<li id="${r.id}"><strong>${entry && r.page && !/^https:\/\/github\.com\//.test(link) ? `<a href="${esc(link)}#page=${r.page}">PDF 第 ${r.page} 页</a>` : r.page ? `PDF 第 ${r.page} 页` : '全文'}</strong><span class="site-reference-context">对应章节：${r.occurrences.map(o=>contextFor(o) + (o.locator ? '（' + esc(o.locator) + '）' : '')).join('、')}</span></li>`).join('')}</ul></section>`;
  }).join('');
  const others=[...external.values()].map(r=>{
    const title=r.labels.find(l=>!/^\s*(?:原文|链接|论文|官方文档|网页|来源)\s*$/.test(l))||new URL(r.href).hostname;
    return `<li><a href="${esc(r.href)}">${esc(title)}</a></li>`;
  }).join('');
  const credits = (refs.captionCredits || []).map(c=>`<li>${contextFor(c)}：${esc(c.credit)}</li>`).join('');
  const label=showCourse ? '<p class="site-eyebrow">CS5486 · INTELLIGENT SYSTEMS</p>' : '';
  return `<div class="site-document">${label}<h1>References（参考资料）</h1><p class="site-lead">课件、教程和论文集中收录在这里。页码从 PDF 的第一页起算。</p><p><a href="${esc(back)}">返回教材目录</a> · <a href="#course-archive">本次导出的全部原件</a></p>${exportArchive(catalog, linkFor)}${groups}<section id="notes"><h2>课件与论文的勘误及限制</h2><ul><li>新版课件第 305 页的一条说明把 Mamdani 的模糊集后件写到了 T–S 名下。按第 306–307 页的公式，T–S 的每条规则先产生数值后件，再按激活度加权平均。</li><li>Kosko 论文刊页 54 的权重表有两项与原模式的外积和不符。刊页 58 的时序矩阵也有一项符号差异。第 7 周列出了重算的权重、能量和两个方向的回忆结果。</li><li>模糊控制算例没有给全输出隶属函数，不能只凭图验证课件中的质心值 70。</li><li>遗传算法中的 Inversion 通常指把一段编码倒序。原图没有清楚标出具体操作。</li><li>粒子群实验的 500 与 5000 次迭代记载不一致；教材中的算例不依赖这个次数。</li></ul></section>${others?`<section><h2>论文与在线文档</h2><ul>${others}</ul></section>`:''}${credits?`<section><h2>图表出处</h2><ul>${credits}</ul></section>`:''}</div>`;
}
