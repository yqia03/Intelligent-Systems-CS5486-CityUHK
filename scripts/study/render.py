"""Build HTML at source time. Lesson bodies are opaque to the shell."""
from html import escape as esc, unescape
import json
import re
import sys
from figures import figure
from resources import picker
from ui import Page, COURSES, GIT, ORIGIN, canonical, icon

LABELS={'work':'作业、项目与实操','materials':'课程资料','review':'复习与速查'}
START='<!--study:content-->'
END='<!--/study:content-->'


def region(content):
    return START+content+END


def plain(value):
    return ' '.join(unescape(re.sub(r'<[^>]+>','',value)).split())


def chapter_links(content):
    # Only authored, anchored headings belong in the chapter outline.
    items=[]
    for level,anchor,caption in re.findall(r'<h([234])\b[^>]*\bid="([^"]+)"[^>]*>(.*?)</h\1>',content,re.S):
        label=plain(caption)
        if label:
            items.append(f'<li class="site-toc-level-{level}"><a href="#{esc(anchor)}">{esc(label)}</a></li>')
    return '<ol class="site-chapter-list">'+''.join(items)+'</ol>' if items else ''


def topic_tags(topics):
    return '<ul class="topic-tags">'+''.join(f'<li>{esc(t)}</li>' for t in re.split('、|, ',topics))+'</ul>'


def feature(page):
    c=page.course
    if not c.get('feature'):
        return ''
    plot=f'''<a class="plot-link" href="{page.url('visual/index.html')}" aria-label="打开分步图解">
{figure(page.key,c)}
<span class="plot-hint">{icon("play")} 分步图解</span></a>''' if c.get('story') else ''
    return f'''<section class="study-feature" aria-labelledby="feature-title">
{plot}
<div class="feature-copy"><div class="kicker">代表作品　/　{c["kind"]}</div>
<h2 id="feature-title"><a href="{page.url(c["target"])}">{c["feature"]}{icon("out" if c["target"].startswith(("http","@")) else "arrow")}</a></h2>
<p>{c["zhCaption"]}</p></div></section>'''


def cards(page,counts):
    c=page.course
    items=[]
    for l in c['lessons']:
        n=l['no']
        label='补充' if l.get('extra') else 'Week' if c['unit']=='周' else 'Lecture'
        detail=counts.get(n,'')
        if l.get('parts'):
            detail=f'{1+len(l["parts"])} 个部分'
        resource=f'<a href="{page.url(l["material"])}" aria-label="{n} 资料">{icon("file")}资料</a>' if l.get('material') else ''
        items.append(f'''<li class="site-week-card" data-card-week="{n}">
<div class="card-meta"><span>{label} {n.replace("-","–")}</span>{resource}</div>
<h3><a href="{page.url(l["url"])}">{esc(l["title"])}</a></h3>
<div class="en-name" lang="en">{esc(l["en"])}</div>
<p>{esc(l["summary"])}</p>
<div class="card-bottom"><small>{detail}</small><span data-progress-week="{n}">未开始</span>{icon('arrow')}</div>
<progress max="100" value="0" aria-label="{n} 阅读进度"></progress></li>''')
    return '<ol class="lesson-grid">'+''.join(items)+'</ol>'


def groups(page):
    sections=''
    panel=''
    for group in LABELS:
        entries=page.course.get('groups',{}).get(group)
        if not entries:
            continue
        rows=''
        for label,target,detail in entries:
            attrs=''
            if target=='midterm/':
                attrs=' data-midterm-entry'
            if target=='assignments/':
                attrs=' data-assignments-entry'
            ext=target.split('.')[-1].lower()
            glyph='download' if ext in ('pdf','tex','zip') else 'out' if target.startswith(('http','@')) else 'arrow'
            if ext in ('tex','zip'):
                attrs+=' download'
            rows+=f'<li><a href="{page.url(target)}"{attrs}><b>{esc(label)}</b><span>{esc(detail)}</span>{icon(glyph)}</a></li>'
        title=LABELS[group]
        anchor={'work':'work','materials':'course-materials','review':'final-cheatsheet'}[group]
        pic=''
        if page.key=='cs5489' and group=='materials':
            pic='<a class="pca-figure" href="'+page.url(entries[1][1])+'"><img width="520" height="245" src="'+page.url('assets/projection.svg')+'" alt="主成分投影，虚线连接原位置和压缩后的坐标"></a>'
        heading=f'<h2 id="{anchor}-title">{title}</h2>'
        if group=='materials' and page.course.get('homeFiles'):
            control,panel=picker(rows)
            if control:
                heading=f'<div class="group-files">{heading}{control}</div>'
        sections+=f'''<section class="group" id="{anchor}">{heading}<div><ul class="file-rows">{rows}</ul>{pic}</div></section>'''
    return sections,panel


def home(page,content='',totals=None,counts=None):
    c=page.course
    sections,panel=groups(page)
    title=esc(c['zh'])
    if c.get('keepTogether'):
        phrase=esc(c['keepTogether'])
        title=title.replace(phrase,f'<span>{phrase}</span>')
    size=len(c['lessons'])
    routes=[dict(no=l['no'],title=l['title'],paths=[l['url']]+[part['url'] for part in l.get('parts',[])]) for l in c['lessons']]
    paths=json.dumps(routes,ensure_ascii=False).replace('<',r'\u003c')
    total=f'<span data-stat="weeks">{size}</span> {"个阅读单元" if page.key=="cs5494" else c["unit"]}'
    if totals:
        total+=f' <i>·</i> <span data-stat="chapters">{totals["chapters"]}</span> 章 <i>·</i> <span data-stat="answers">{totals["answers"]}</span> 处练习与补充'
    outline=f'<section id="curriculum" class="course-index"><div class="section-head" id="u-curriculum"><h2 id="lectures">课程目录</h2><div>{total}</div></div>{cards(page,counts or {})}</section>'
    note=region(content)
    if content.strip():
        note=f'<section class="study-notes">{note}</section>'
    return f'''<main id="{page.main_id}" class="wrap course-home" tabindex="-1">
<script type="application/json" id="study-routes">{paths}</script>
<div class="course-intro">
<section class="opening">
<p class="kicker">{page.key.upper()} <span> / </span> <span lang="en">{c["en"]}</span></p>
<h1 id="page-title">{title}</h1><p class="intro-text">{c["intro"]}</p>
{topic_tags(c["zhTopics"])}
<div class="study-actions"><a class="primary" id="start-lesson" href="{page.url(c["lessons"][0]["url"])}">从第一{c["unit"]}开始 {icon("arrow")}</a>
<a class="primary" id="site-continue" hidden>继续阅读</a><a class="secondary" href="#curriculum">{icon("list")}查看目录</a></div>
</section>
{feature(page)}</div>
<div class="course-progress" id="study-status"><div class="progress-line">{icon('book')}<b>学习进度</b><progress id="overall" max="100" value="0" aria-label="总阅读进度"></progress><b id="overall-label">0%</b>
<span id="finished">已读完 0 / {size}</span></div>
<div id="recent">进度保存在此浏览器</div></div>
{outline}<div class="resources" id="resources">{sections}</div>
{note}<nav id="references" class="references-link"><a href="{page.url(c["refs"])}">参考资料与来源 {icon('arrow')}</a><a href="{page.repo}">课程仓库 {icon('out')}</a></nav>
</main>''',panel


def adjacent(page):
    c=page.course
    order=[p for lesson in c['lessons'] for p in [lesson,*lesson.get('parts',[])]]
    i=order.index(page.part)
    links=[]
    for off,rel,label in [(-1,'prev','上一'),(1,'next','下一')]:
        if 0<=i+off<len(order):
            item=order[i+off]
            unit=c['unit'] if 'no' in item and (off<0 or page.lesson.get('parts',[])[-1:]==[page.part] or not page.lesson.get('parts')) else '节'
            links.append(f'<a rel="{rel}" href="{page.url(item["url"])}"><span>{label}{unit} {icon("back" if off<0 else "arrow")}</span><strong>{esc(item["title"])}</strong></a>')
    return '<nav class="adjacent" aria-label="前后章节">'+''.join(links)+f'<a href="{page.url("#curriculum")}">返回课程目录</a></nav>'


def sidebar(page,toc,reading):
    if reading:
        left=page.lesson_list(True)
        label='课程目录'
    else:
        label='课程导航'
        left=page.course_links().replace(' class="site-assignment-entry"','')
        if page.key in ('cs5486','cs5489'):
            left+=f'<a href="{page.url("#work")}">成果与实操</a>'
        left+=f'<a href="{page.url(page.course["refs"])}">参考资料</a>'
    rail=f'<aside class="rail left-rail"><h2>{label}</h2><nav aria-label="侧栏{label}">{left}</nav></aside>'
    # IDs for interaction are reserved for the drawer, not the static overview.
    side_toc=toc.replace('site-chapter-list','rail-list')
    right=f'<aside class="rail right-rail"><h2>本页目录</h2><nav aria-label="本页章节">{side_toc}</nav></aside>' if toc else ''
    return rail,right


def shortcuts(page,library,counts):
    """Keep each course's published lists intact, with shared entry points above them."""
    if library:
        targets=page.course.get('library',[])
    elif page.module=='work':
        targets=page.course.get('workTabs',[])
    else:
        return ''
    if not targets:
        return ''
    tabs=''
    for label,path in targets:
        active=' aria-current="page"' if canonical(path)==canonical(page.route) else ''
        tabs+=f'<a href="{esc(page.url(path))}"{active}>{esc(label)}</a>'
    if not library:
        return f'<nav class="work-tabs" aria-label="作业、项目与实操">{tabs}</nav>'
    filters=''
    if counts:
        buttons=''.join(f'<button type="button" data-file-filter="{ext}" aria-haspopup="dialog" aria-controls="page-files">{ext.upper()} <span>{n}</span></button>'
                        for ext,n in sorted(counts.items(),key=lambda pair:(-pair[1],pair[0])))
        filters=f'<div data-format-shortcuts hidden><b>按格式</b><div>{buttons}</div></div>'
    return f'<nav class="library-guide" aria-label="查找资料"><div><b>按用途</b><div>{tabs}</div></div>{filters}</nav>'


def document_guide(page,body,entries,links):
    marker='<!--study:guide-->'
    closing='<!--/study:guide-->'
    if marker in body:
        before,marked=body.split(marker,1)
        body=before+marked.split(closing,1)[1]
    if not entries and not links:
        return body
    rows=[]
    for entry in entries or []:
        target=entry['target']
        url=target if target.startswith('#') else page.url(target)
        meta=entry.get('meta','')
        extra=f'<span class="assignment-card-meta">{esc(meta)}</span>' if meta else ''
        pending=' assignment-status-pending' if entry.get('pending') else ''
        rows.append(f'''<li><a class="assignment-card" href="{esc(url)}">
<span class="work-label">{esc(entry["label"])}</span>
<strong>{esc(entry["title"])}</strong>
<span class="work-summary">{esc(entry["summary"])}</span>
<span class="assignment-card-status{pending}">{esc(entry["status"])}</span>{extra}{icon("arrow")}</a></li>''')
    cards='<nav aria-label="任务与公开材料"><ol class="assignment-card-grid">'+''.join(rows)+'</ol></nav>' if rows else ''
    guide=marker+links+cards+closing
    # The title is required by both the static source format and the generated document format.
    title,end,rest=body.partition('</h1>')
    if not end:
        raise ValueError('Missing document heading in '+page.route)
    return title+end+guide+rest


def document(page,content,toc='',tasks=None):
    reading=page.lesson is not None or page.module=='review'
    toc=toc or chapter_links(content)
    left,right=sidebar(page,toc,reading)
    title={'work':'作业与项目','review':'复习与速查','materials':'课程资料','read':'课程目录'}[page.module]
    category=page.route.split('/')[0].lower()
    if category in ('assignment','assignments'):
        title='作业与实验'
    elif category in ('project','tutorials','references','sources','about'):
        title=dict(project='项目与成果',tutorials='实操与练习',references='参考资料',sources='参考资料',about='关于与许可')[category]
    library=canonical(page.route)==canonical(page.course.get('materials') or '')
    if library:
        title='课程资料'
    trail=f'<a href="{page.entry}">课程首页</a><span>/</span>{title}'
    if page.lesson:
        n=page.lesson['no'].replace('-','–')
        trail=f'<a href="{page.url("#curriculum")}">课程目录</a><span>/</span>第 {n} {page.course["unit"]}'
    controls=''
    after=''
    files=''
    if reading:
        controls=f'''<span id="site-progress-label">阅读位置 0%</span><button id="site-resume" hidden>继续上次阅读</button><button id="site-print">{icon("print")}打印</button>'''
        if page.lesson:
            after=adjacent(page)
        else:
            after=f'<a class="secondary" href="{page.url("#curriculum")}">返回课程目录</a>'
    if page.key=='cs5494':
        after+='<a class="course-source" href="https://canvas.cityu.edu.hk/courses/70599">CityUHK Canvas（需学校账号）</a>'
    if not reading:
        entries=tasks or page.course.get('guides',{}).get(canonical(page.route))
        counts={}
        linked=content
        if library and page.course.get('homeFiles'):
            # This handbook publishes lecture files in the existing homepage section.
            linked+=''.join(f'<a href="{esc(page.url(path))}"></a>' for _,path,_ in page.course['groups']['materials'])
        controls,files=picker(linked,counts)
        content=document_guide(page,content,entries,shortcuts(page,library,counts))
        work=f'<a href="{page.url("#work")}">作业与项目</a>' if page.course.get('groups',{}).get('work') else ''
        materials=f'<a href="{page.url(page.course["materials"])}">课程资料</a>' if page.course.get('materials') else ''
        after+=f'<nav class="doc-exit">{work}{materials}<a href="{page.url("#curriculum")}">返回课程目录</a></nav>'
    kind='reading' if reading else 'reference'
    return f'''<div class="reading-grid {kind}">{left}
<main id="{page.main_id}" tabindex="-1" class="study-page">
<div class="article-tools"><div>{trail}</div>{controls}</div>
<noscript><details><summary>阅读目录</summary>{page.lesson_list(True)}{toc}</details></noscript>
<div class="prose">{region(content)}</div>
{after}</main>{right}</div>{files}''',toc


def render(key,route,title,body='',base='',desc='',styles='',extra='',toc='',totals=None,counts=None,tasks=None):
    page=Page(key,route,base=base)
    c=page.course
    if page.home:
        main,panel=home(page,body,totals,counts)
        toc=chapter_links(main)
        main+=panel
    else:
        main,toc=document(page,body,toc,tasks)
    reading=bool(page.lesson or page.module=='review')
    return page.start(title,desc or c['intro'],styles,extra,reading)+main+page.end(toc)


def hub(language):
    en=language=='en'
    page=Page('hub','',language)
    title='AI coursework' if en else '人工智能课程作品'
    intro=('Five courses, five examples of how I study AI. Explore the code, check the evidence and read the course notes in Chinese.' if en else
           '从回归模型的误差到智能体关注的像素，沿着五个具体问题，查看我的课程实验、独立练习、论文讲解与团队研究。')
    if len(COURSES)!=5 or not all(c.get('feature') for c in COURSES.values()):
        intro='Explore my coursework, projects and study notes in Chinese.' if en else '浏览课程笔记、实操练习与项目资料。'
    uni='City University of Hong Kong' if en else '香港城市大学'
    head=page.start(title+' · CityUHK MScAI · UWay',intro,extra='<link rel="alternate" hreflang="en" href="index.html"><link rel="alternate" hreflang="zh" href="zh.html">')
    name='Coursework & notes' if en else '课程与成果'
    source='Repository' if en else '课程仓库'
    enter='Course notes' if en else '进入课程'
    rows=''
    for key,c in COURSES.items():
        base=ORIGIN+c['slug']+'/'
        repo=GIT+c['slug']
        plot=work=tour=''
        if c.get('feature'):
            path=c.get('original') or c['target']
            target=repo+path[1:] if path.startswith('@') else path if path.startswith('https://') else base+path
            label=c['kindEn' if en else 'kind']
            nameplate=esc(c['featureEn' if en else 'feature'])
            if c.get('story'):
                detail='Interactive walkthrough in Chinese' if en else '分步图解'
                tour=f'<a class="portfolio-tour" href="{base}visual/index.html" aria-label="{detail} · {nameplate}">{icon("play")} {"Walkthrough" if en else "分步图解"}</a>'
                plot=f'<a class="portfolio-plot" href="{base}visual/index.html" tabindex="-1" aria-label="{detail} · {nameplate}">{figure(key,c,language=language)}</a>'
            work=f'<div class="portfolio-work"><span class="kicker">{label}</span><h4><a href="{target}">{nameplate} {icon("out")}</a></h4><p>{c[language+"Caption"]}</p></div>'
        rows+=f'''<article id="{key}" class="portfolio-row">
<div class="portfolio-title"><div class="kicker">{key.upper()}</div><h3><a href="{base}">{c[language]}</a></h3><p>{c[language+'Topics']}</p>{tour}</div>
{plot}
{work}
<div class="portfolio-actions"><a class="secondary" href="{base}" data-open="{key}">{enter} {icon('arrow')}</a><a href="{repo}">{source} {icon('out')}</a></div></article>'''
    return head+f'''<main class="wrap portfolio" tabindex="-1" id="site-main">
<section class="overview-intro"><div><p class="kicker">{uni}　/　MScAI</p><h1>{title}</h1>
<p>{intro}</p></div><img src="surface.svg" alt="" width="420" height="240"></section>
<section id="courses"><div class="section-head"><h2>{name}</h2><div class="jump">{''.join(f'<a href="#{k}">{v["shortEn" if en else "short"]}</a>' for k,v in COURSES.items())}</div></div>
{rows}</section></main>'''+page.end()


if __name__=='__main__':
    sys.stdout.buffer.write(render(**json.load(sys.stdin)).encode('utf-8'))
