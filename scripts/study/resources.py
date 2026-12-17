"""Build a document's file picker from its existing, public local links only."""
from html import escape
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit
from pathlib import PurePosixPath
from ui import icon

FORMATS={'pdf','ipynb','tex','zip','md','txt','pptx','m','mat','py','json','csv','mp4','wav','srt','vtt'}
PREVIEW={'pdf','txt','mp4','wav'}


class LinkedFiles(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows={}

    def handle_starttag(self,tag,attrs):
        if tag!='a':
            return
        href=dict(attrs).get('href') or ''
        dest=urlsplit(href)
        if dest.netloc or dest.scheme or not dest.path or '\\' in dest.path:
            return
        file=PurePosixPath(unquote(dest.path))
        ext=file.suffix[1:].lower()
        if ext in FORMATS:
            self.rows.setdefault(file.as_posix(), (ext,file.name,dest.path))


def picker(body,counts=None):
    links=LinkedFiles()
    links.feed(body)
    links.close()
    files=list(links.rows.values())
    if not files:
        return '',''
    options=''.join(f'<option value="{ext}">{ext.upper()}</option>' for ext in sorted({f[0] for f in files}))
    items=''
    for ext,name,path in files:
        if counts is not None:
            counts[ext]=counts.get(ext,0)+1
        title=escape(name)
        url=escape(path)
        label='预览' if ext in PREVIEW else '打开'
        items+=f'''<li data-format="{ext}"><span>{ext.upper()}</span><b>{title}</b>
<a href="{url}" target="_blank" rel="noopener" aria-label="{label} {title}（新窗口）">{label} {icon('out')}</a>
<button type="button" data-save-file aria-label="下载 {title}">{icon('download')} 下载</button></li>'''
    trigger=f'<button type="button" id="page-files-open" hidden aria-haspopup="dialog" aria-controls="page-files">{icon("file")}本页文件 · {len(files)}</button>'
    panel=f'''<dialog id="page-files" aria-labelledby="page-files-title">
<div class="panel-title"><h2 id="page-files-title">本页文件</h2><button type="button" id="page-files-close" aria-label="关闭文件列表">{icon("close")}</button></div>
<div class="file-filters"><input type="search" aria-label="筛选文件名" placeholder="筛选文件名">
<select aria-label="按格式筛选"><option value="">全部格式</option>{options}</select></div>
<p role="status">共 {len(files)} 个文件</p>
<ul>{items}</ul></dialog>'''
    return trigger,panel
