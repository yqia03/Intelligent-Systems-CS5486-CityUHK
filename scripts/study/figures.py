"""Small, self-contained teaching diagrams. Coordinates and labels use source data."""
from html import escape
from math import sin

INK='var(--ink)'
TEAL='var(--accent)'
COPPER='var(--rust)'
SOFT='var(--accent-soft)'
LINE='var(--rule-strong)'
PAPER='var(--surface)'
MUTED='var(--muted)'


def text(x, y, label, color=INK, size=15, align='middle'):
    return (f'<text x="{x}" y="{y}" fill="{color}" text-anchor="{align}" '
            f'font-size="{size}" font-weight="600">{escape(str(label))}</text>')


def line(x,y,x2,y2,color=LINE,w=1.4,attr=''):
    return f'<path d="M{x} {y}L{x2} {y2}" stroke="{color}" stroke-width="{w}" {attr}/>'


def rect(x,y,w,h,fill=SOFT,stroke=TEAL,r=4):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}" stroke-width="1.4"/>'


def dot(x,y,color=TEAL,r=4):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{color}" stroke="{PAPER}" stroke-width="1.1"/>'


def stage(i, *parts):
    return f'<g class="layer layer-{i}">' + ''.join(parts) + '</g>'


def regression(samples):
    # Project the 2-D inputs on x+y. The curve is the target, not a fitted model.
    def coords(t,z):
        return round(248+20*t,1),round(109-58*z,1)
    path=' '.join('%s,%s'%coords(i/20,sin(i/20)) for i in range(-200,201))
    dots=[f'<g data-fold="{fold}">'+dot(*coords(x,z), COPPER if fold==5 else TEAL, 5.1 if fold==5 else 3.5)+'</g>'
          for x,z,fold in samples]
    return (line(48,109,454,109)+line(48,35,48,183)+text(31,56,'1',MUTED,13)
            +text(29,171,'−1',MUTED,13)+text(44,24,'z',MUTED,15)
            +text(450,130,'x + y',MUTED,13)
            +''.join(text(x,198,t,MUTED,13) for x,t in [(48,'−10'),(148,'−5'),(248,'0'),(348,'5'),(448,'10')])
            +stage(1,f'<polyline points="{path}" fill="none" stroke="{TEAL}" stroke-width="2.4"/>',
                   text(449,25,'z = sin(x + y)',TEAL,15,'end'))
            +stage(2,''.join(dots))
            +stage(3,dot(118,226,TEAL,5),text(131,231,'Fit · 80',TEAL,15,'start'),
                   dot(281,226,COPPER,5),text(294,231,'Valid · 20',COPPER,15,'start')))


def ner(complete=False):
    def span(x,y,w,label,kind,wrong=False):
        color=COPPER if wrong else TEAL
        return (rect(x,y,w,38,'var(--warm)' if wrong else SOFT,color,5)
                +text(x+w/2,y+25,label,color,17)+text(x+w/2,y-9,kind,color,13))
    person=span(98,136,135,'Aster Vale','PER') if complete else (
        span(98,136,74,'Aster','PER',True)+text(205,160,'Vale',MUTED,16)+line(183,172,224,172,COPPER,2.3))
    return (stage(1,text(27,74,'Gold',MUTED,15,'start'),span(98,50,135,'Aster Vale','PER'),
                  text(260,74,'…'),span(288,50,160,'Lantern Lab','ORG'))
            +stage(2,text(27,160,'Model',MUTED,15,'start'),person,
                   text(260,160,'…'),span(288,136,160,'Lantern Lab','ORG'))
            +stage(3,line(98,191,449,191),text(167,220,'9 / 9 tokens' if complete else '8 / 9 tokens',TEAL if complete else COPPER,16),
                   text(367,220,'2 / 2 spans' if complete else '1 / 2 spans',TEAL,16)))


def adapter(rank=2):
    def matrix(x,y,cols,rows,col,light,unit=14):
        return ''.join(rect(x+i*unit,y+j*unit,unit-2,unit-2,
                            col if (i*13+j*7)%5 in [1,2] else light,col,1.8)
                       for i in range(cols) for j in range(rows))
    return (stage(1,text(30,85,'x',INK,21),line(46,79,114,79,TEAL,2),
                   matrix(114,38,6,6,TEAL,SOFT),text(155,24,'4-bit',TEAL,16),
                   text(155,140,'Frozen W',TEAL,14),line(198,79,377,79,TEAL,2))
            +stage(2,line(70,79,70,180,COPPER,2),line(70,180,125,180,COPPER,2),
                   matrix(125,181-6*rank,6,rank,COPPER,'var(--warm)',12),
                   matrix(292-6*rank,145,rank,6,COPPER,'var(--warm)',12),
                   line(196,180,292-6*rank,180,COPPER,2),
                   text(161,233,f'A · {rank}×6',COPPER),text(292,233,f'B · 6×{rank}',COPPER),
                   line(292+6*rank,180,394,180,COPPER,2),line(394,180,394,96,COPPER,2))
            +stage(3,dot(394,79,INK,16),text(394,86,'+',PAPER,21),
                   line(410,79,448,79,INK,2),text(460,85,'y',INK,21),
                   text(346,42,'Wx + B(Ax)',INK,18)))


def attribution():
    rows=[('Low',-.386,.037),('Mid',-.814,.039),('High',-1.125,.042)]
    out=text(114,34,'Black mask',COPPER,16)+text(399,34,'Blur',TEAL,16)
    out+=line(345,48,345,210)+text(345,231,'0',MUTED,14)
    for i,(label,black,blur) in enumerate(rows):
        y=77+53*i
        out+=f'<g data-band="{i}">'+rect(12,y-29,454,48,'var(--accent-soft)','none',5).replace('<rect ','<rect class="spotlight" ')
        out+=text(26,y+5,label,MUTED,15,'start')+line(79,y,448,y,LINE,1,'stroke-dasharray="3 5"')
        x1=round(345+black*180,1)
        x2=round(345+blur*180,1)
        out+=stage(1,line(x1,y,345,y,COPPER,6),dot(x1,y,COPPER,6),
                   text(x1-10,y-9,f'{black:.3f}'.replace('-','−'),COPPER,14,'end'))
        out+=stage(2,line(345,y,x2,y,TEAL,6),dot(x2,y,TEAL,6))
        out+=stage(3,text(409,y-9,f'+{blur:.3f}',TEAL,15))+'</g>'
    return out


# Independent practice, mirroring the three fictional cases in dispatch-review-lab/dispatch.py.
CASES=[
    (60,[('Wheel',50,10),('Brake',30,9),('Chain',30,8)]),
    (45,[('Hub',45,11),('Light',12,3),('Bell',12,3)]),
    (35,[('Rim',40,12),('Tire',15,6),('Seat',10,5)]),
]


def schedule(case=0):
    budget,jobs=CASES[case]
    grid=(line(82,51,382,51)+''.join(
        line(82+5*m,47,82+5*m,200,LINE,1,'stroke-dasharray="3 4"')+
        text(82+5*m,36,str(m),MUTED,14) for m in [0,15,30,45,60])+text(432,36,'min',MUTED,15))
    grid+=line(82+5*budget,48,82+5*budget,200,INK,1.8)
    queue=''
    for i,(name,minutes,points) in enumerate(jobs):
        y=64+i*53
        queue+=rect(82,y,5*minutes,34,SOFT,TEAL)
        queue+=text(69,y+23,name,MUTED,15,'end')+text(86+5*minutes,y+23,f'{minutes}′',INK,15,'start')
        queue+=text(433,y+23,f'{points} pt',TEAL,16)
    def plan(label,y,density,color,fill):
        result=text(44,y+26,label,color,17)
        elapsed=total=0
        for name,minutes,value in sorted(jobs,key=lambda j:(-j[2]/j[1] if density else -j[2],j[0])):
            if elapsed+minutes>budget:
                continue
            x=82+5*elapsed
            caption=name+' · '+str(minutes) if minutes>=25 else name
            result+=rect(x,y,5*minutes-2,40,fill,color)
            result+=text(x+2.5*minutes,y+26,caption,color,16 if minutes>=25 else 13)
            elapsed+=minutes
            total+=value
        return result+text(432,y+26,f'{total} pt',color,16)
    return (stage(1,grid,'<g class="initial-jobs">'+queue+'</g>')
            +stage(2,plan('A',78,False,COPPER,'var(--warm)'))
            +stage(3,plan('B',147,True,TEAL,SOFT),text(233,225,f'Budget · {budget} min',MUTED,15)))


def figure(key,course,stage_number=3,language='zh',interactive=False):
    renderers={'cs5486':lambda:regression(course['samples']), 'cs5489':ner,
               'cs5494':adapter,'cs5495':attribution,'cs6480':schedule}
    if key not in renderers:
        return ''
    alt=escape(course[language+'Caption'],quote=True)
    variants={'cs5489':([0,1],0),'cs5494':([1,2,3],2),'cs6480':([0,1,2],0)}
    if interactive and key in variants:
        values,default=variants[key]
        body=''.join(f'<g data-example="{i}" visibility="{"visible" if i==default else "hidden"}">'+
                     renderers[key](i)+'</g>' for i in values)
    else:
        body=renderers[key]()
    return (f'<svg class="study-plot" data-step="{stage_number}" viewBox="0 0 480 250" '
            f'role="img" aria-label="{alt}" xmlns="http://www.w3.org/2000/svg">'
            +body+'</svg>')
