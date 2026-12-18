"""Shared static navigation. All URLs are resolved when a page is built."""
import json
from pathlib import Path
from html import escape as esc

HERE = Path(__file__).resolve().parent
CATALOG = json.loads(((HERE if (HERE / 'catalog.json').exists() else HERE.parent) / 'catalog.json').read_text(encoding='utf-8'))
OWNER = CATALOG['owner']
HUB = CATALOG['hub']
COURSES = CATALOG['courses']
ORIGIN = f'https://{OWNER}.github.io/'
GIT = f'https://github.com/{OWNER}/'
VERSION = '2.1.0'

PATHS = {
    'star':'M12 2.5l3 6.1 6.7 1-4.85 4.73L18 21l-6-3.15L6 21l1.15-6.67L2.3 9.6l6.7-1z',
    'brand':'M2 7 12 2 22 7 12 12Z M2 12 12 17 22 12 M2 17 12 22 22 17',
    'list':'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
    'search':'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
    'sun':'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
    'moon':'M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z',
    'auto':'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 3v18M15 5v14m3-12v10',
    'arrow':'M4 12h16m-6-6 6 6-6 6','up':'M12 20V4m-6 6 6-6 6 6',
    'back':'M20 12H4m6-6-6 6 6 6','down':'M6 9l6 6 6-6',
    'out':'M5 19 19 5M6 5h13v13','close':'M6 6l12 12m0-12L6 18',
    'book':'M12 6q-4-3-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    'file':'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h6',
    'play':'M6 4v16l13-8z', 'reset':'M4 12a8 8 0 1 1 2 6M4 5v7h7',
    'print':'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6z',
    'download':'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
    'grid':'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
}


def icon(name):
    return (f'<svg class="ico ico-{name}" aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" '
            'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" '
            f'stroke-width="1.8"><path d="{PATHS[name]}"/></svg>')


def favicon():
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">'
         '<rect width="32" height="32" rx="7" fill="#006b5b"/>'
         f'<path d="{PATHS["brand"]}" transform="translate(4 4)" fill="none" stroke="white" stroke-width="2"/></svg>')


def current(active):
    return ' aria-current="page"' if active else ''


def canonical(route):
    return route.removesuffix('index.html').strip('/')


def adapter(key):
    return COURSES[key].get('adapter','static') if key in COURSES else 'hub'


def public_routes(course):
    """Only listed HTML pages may be rewritten. Portable files are not inputs."""
    pages=['index.html',*course.get('pages',[])]
    for lesson in course['lessons']:
        pages.extend(part['url'] for part in [lesson,*lesson.get('parts',[])])
    return pages


class Page:
    def __init__(self,key,route='',language='zh',base=''):
        self.key = key
        self.course = COURSES.get(key)
        self.en = language=='en'
        self.route = route
        self.home = not canonical(route)
        self.slug = self.course['slug'] if self.course else HUB
        self.repo = GIT+self.slug
        self.base = base or '../'*route.count('/') or './'
        # A directory URL resolves to a file listing when reading an unpacked static handbook.
        self.entry = self.base+('index.html' if adapter(key)=='static' else '')
        self.main_id = 'main' if adapter(key)=='static' else 'site-main'
        self.overview = ORIGIN+HUB+('/' if self.en else '/zh.html')
        if not self.course:
            self.overview='index.html' if self.en else 'zh.html'
        self.lesson = None
        self.part = None
        self.module = 'home'
        if self.course:
            for lesson in self.course['lessons']:
                for part in [lesson,*lesson.get('parts',[])]:
                    if canonical(part['url'])==canonical(route):
                        self.lesson,self.part=lesson,part
            prefix=route.split('/')[0].lower()
            if self.lesson:
                self.module='read'
            elif prefix in ('assignment','assignments','project','tutorials','visual'):
                self.module='work'
            elif prefix in ('final-review','midterm'):
                self.module='review'
            elif not self.home:
                self.module='materials'

    def url(self,target):
        if target.startswith('@'):
            return self.repo+target[1:]
        if target.startswith(('https://','http://')):
            return target
        if not target:
            return self.entry
        if target.startswith('#'):
            return target if self.home else self.entry+target
        return self.base+target

    def global_nav(self):
        name='Overview' if self.en else '课程总览'
        links=''
        for key,c in COURSES.items():
            label=c['shortEn' if self.en else 'short']
            href=self.entry if key==self.key else ORIGIN+c['slug']+'/'
            links+=f'<a href="{href}" data-course-link="{key}"{current(key==self.key)}><b>{key[2:]}</b> {label}</a>'
        site='Courses' if self.en else '切换课程'
        lang=('<a class="study-lang" lang="zh-CN" href="zh.html">中文</a>' if self.en else
              '<a class="study-lang" lang="en" href="index.html">English</a>') if not self.course else ''
        extra=' many-courses' if len(COURSES)>5 else ''
        return f'''<div class="global-bar"><div class="wrap global-inner{extra}">
<a class="study-brand" href="{self.overview}" aria-label="UWay · MScAI">{icon("brand")}<b>UWay</b><span>/</span>MScAI</a>
<a class="study-overview" data-overview href="{self.overview}"{current(not self.course)}>{name}</a>
<nav class="network" aria-label="{site}">{links}</nav>{lang}
<details class="course-menu"><summary>{site}{icon('down')}</summary><nav>{links}</nav></details>
</div></div>'''

    def course_links(self):
        if not self.course:
            return ''
        c=self.course
        items=[('home','首页','')]
        if c.get('groups',{}).get('work'):
            items.append(('work','作业与项目',c.get('work') or '#work'))
        if c.get('materials'):
            items.append(('materials','课程资料',c['materials']))
        if c.get('review'):
            items.append(('review','复习',c['review']))
        parts=[]
        for name,label,target in items:
            cls=' class="site-assignment-entry"' if name=='work' else ''
            if self.en:
                label={'home':'Home','work':'Coursework','materials':'Materials','review':'Review'}[name]
            parts.append(f'<a{cls} data-section="{name}" href="{self.url(target)}"{current(self.module==name)}>{label}</a>')
        return ''.join(parts)

    def header(self,reading=False):
        c=self.course
        if c:
            title=f'<a class="course-lockup" href="{self.entry}"><b>{self.key.upper()}</b><span>{c["shortEn" if self.en else "short"]}</span></a>'
            links=self.course_links()
            local=f'<nav class="local-links" aria-label="课程栏目">{links}<a class="repo-nav" href="{self.repo}">{"GitHub" if self.en else "支持GitHub"}</a></nav>'
            active=' aria-current="location"' if self.lesson else ''
            directory=f'<button id="site-nav-open" aria-haspopup="dialog" aria-controls="site-navigation"{active}>{icon("list")}{"Contents" if self.en else "目录"}</button>'
        else:
            title=f'<a class="course-lockup" href="{self.overview}"><b>{"UWay · Portfolio" if self.en else "UWay · 作品集"}</b></a>'
            local=f'<nav class="local-links"><a href="#projects">{"Projects" if self.en else "精选项目"}</a><a href="#courses">{"Course index" if self.en else "全部课程"}</a><a href="{GIT[:-1]}" data-profile>GitHub {icon("out")}</a></nav>'
            directory=''
        search='Search' if self.en else '搜索'
        theme='Theme' if self.en else '主题'
        options=['System','Light','Dark'] if self.en else ['跟随系统','浅色','深色']
        theme_options=''.join(f'<option value="{v}">{n}</option>' for v,n in zip(('system','light','dark'),options))
        progress='<progress id="site-progress" value="0" max="100" aria-label="阅读进度"></progress>' if reading else ''
        return self.global_nav()+f'''
<header class="site-header"><div class="wrap bar-inner">{title}{local}
<div class="tools">{directory}
<button id="site-search-open" aria-haspopup="dialog" aria-controls="site-search">{icon("search")}{search}<kbd>/</kbd></button>
<div class="theme-tool"><button id="site-theme">{icon("auto")}{icon("sun")}{icon("moon")}<span>{theme}</span><span id="site-theme-state" hidden></span></button>
<label class="theme-picker">{icon("down")}<select id="theme-choice" aria-label="{theme}">{theme_options}</select></label></div>
</div></div>{progress}</header>'''

    def lesson_list(self,mini=False):
        items=''
        for l in self.course['lessons']:
            label=esc(l['title'])
            no=l['no'].replace('-','–')
            if l.get('extra'):
                label='补充 · '+label
            items+=f'<li><a href="{self.url(l["url"])}"{current(l is self.lesson)}><span>{no}</span>{label}</a>'
            if l is self.lesson and l.get('parts'):
                items+='<ol>'+''.join(f'<li><a href="{self.url(p["url"])}"{current(p is self.part)}>{esc(p["title"])}</a></li>' for p in l['parts'])+'</ol>'
            items+='</li>'
        return f'<ol class="{"rail-list" if mini else "site-week-list"}">{items}</ol>'

    def panels(self,toc=''):
        search='Search' if self.en else '搜索'
        close='Close' if self.en else '关闭'
        tip='Search courses, lectures and projects' if self.en else '搜索课程、讲次和作品'
        place='e.g. SVM, attention, 机器学习' if self.en else '试试 SVM、注意力、博弈论…'
        nav=''
        scope=''
        if self.course:
            tip='输入中英文关键词搜索本课全文'
            more=f'<a href="{self.url("#work")}">项目与实操</a>' if self.course.get('groups',{}).get('work') else ''
            scope='<button type="button" data-scope="local" aria-pressed="true">本课全文</button><button type="button" data-scope="all" aria-pressed="false">全部课程 · 目录与作品</button>'
            tab='<button data-nav-tab="chapter" aria-pressed="false" aria-controls="site-nav-chapter">本页目录</button>' if toc else ''
            nav=f'''<dialog id="site-navigation" aria-labelledby="site-navigation-title">
<div class="panel-title"><h2 id="site-navigation-title">{self.key.upper()} · 目录</h2><button id="site-nav-close" aria-label="关闭目录">{icon("close")}</button></div>
<nav class="panel-links">{self.course_links().replace(' class="site-assignment-entry"','')}</nav>
<div class="switches"><button data-nav-tab="course" aria-pressed="true" aria-controls="site-nav-course">课程目录</button>{tab}</div>
<nav id="site-nav-course">{self.lesson_list()}<div class="panel-links">{more}<a href="{self.url(self.course['refs'])}">参考资料</a></div></nav>
<nav id="site-nav-chapter" hidden>{toc}</nav></dialog>'''
        return nav+f'''
<dialog id="site-search" aria-labelledby="site-search-title">
<div class="panel-title"><h2 id="site-search-title">{search}</h2><button id="site-search-close" aria-label="{close}">{icon("close")}</button></div>
<div class="switches">{scope}</div>
<form id="site-search-form" role="search">{icon("search")}<input id="site-search-input" aria-label="{search}" type="search" maxlength="160" placeholder="{place}" autocomplete="off"><button type="submit">{search}</button></form>
<p id="site-search-status" role="status" aria-live="polite">{tip}</p>
<ol id="site-search-results"></ol></dialog>'''

    def support_link(self):
        message=('If this site helped you, star the repository on GitHub to support the author.'
                 if self.en else '如果本站对您有帮助，欢迎在 GitHub 上点一颗 Star 支持作者。')
        return (f'<a class="repo-support" href="{self.repo}" target="_blank" rel="noopener noreferrer">'
                f'{icon("star")}<span>{message}</span></a>')

    def footer(self):
        lang=self.en
        links=(f'<a href="{self.url(self.course["refs"])}">参考资料</a><a data-overview href="{self.overview}">课程总览</a>' if self.course else
               f'<a href="{GIT.rstrip("/")}">GitHub</a>')
        notice='Personal study notes by UWay · Sources retain their original rights.' if lang else 'UWay 个人学习笔记 · 第三方资料版权归原作者所有'
        if not self.course:
            notice = 'UWay · Academic portfolio and student notes' if lang else 'UWay · 学术作品与个人学习笔记'
        return f'''<footer class="study-footer"><div class="wrap"><div class="footer-credit">{self.support_link()}<span>{notice}</span></div><nav>{links}
<a href="{self.repo}">{"Source" if lang else "源码"} {icon('out')}</a>
<a href="#top">{"Top" if lang else "返回顶部"} {icon('up')}</a></nav></div></footer>'''

    def links(self):
        base=self.url('assets/')
        static = adapter(self.key)=='static'
        css = 'cityu-unified.css' if static else 'study.css'
        js = 'cityu-unified.js' if static else 'app.js'
        return (f'<script src="{base}theme.js"></script>'
                f'<link rel="stylesheet" href="{base}{css}">'
                f'<script defer src="{base}{js}"></script>')

    def start(self, title, description='', styles='', extra='', reading=False):
        c=self.course
        if 'rel="icon"' not in extra:
            extra+=f'<link rel="icon" href="{self.url("assets/favicon.svg")}" type="image/svg+xml">'
        mode='worker' if adapter(self.key) in ('node','python') else 'script' if c else 'all'
        lang='en' if self.en else 'zh-CN'
        lesson=self.lesson['no'] if self.lesson else 'midterm' if self.route.startswith('midterm') else ''
        skip='Skip to content' if self.en else '跳至正文'
        return f'''<!doctype html>
<html lang="{lang}" data-base="{self.base}" data-week="{lesson}" data-course="{self.key}" data-path="{canonical(self.route)}" data-search="{mode}" data-platform="{VERSION}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title><meta name="description" content="{esc(description)}">
<meta name="color-scheme" content="light dark">{extra}
{styles}{self.links()}
</head>
<body id="top" class="study">
<a class="site-skip" href="#{self.main_id}">{skip}</a>
{self.header(reading)}'''

    def end(self,toc=''):
        return self.footer()+self.panels(toc)+'\n</body></html>\n'
