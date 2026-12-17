"""Editorial text for the five worked examples. No remote embeds or runtime data fetches."""
from html import escape
from figures import figure
from ui import Page, icon

STORIES = {
    'cs5486': [
        ('先看目标函数','实验的输入有两个维度 x 和 y，目标为 z = sin(x + y)。为了在一张平面图上看清关系，把横轴写成两项之和。图中的线表示已知的目标函数。'),
        ('把样本分成五份','原始表里有 100 行。每轮取 80 行拟合，留出 20 行验证。默认的橙色大点是第 5 折留出的样本。每个点的位置由原始输入和目标值决定。'),
        ('用同一套划分比较误差','按同样的五折做交叉验证，ε-SVR 和 LS-SVM 选中配置的均方误差分别为 0.037405 和 0.037464。两者相差 0.000059。这个比较只描述这组数据和配置。')
    ],
    'cs5489': [
        ('标出整个人名和机构名','读这句虚构的例句 “Aster Vale presented a concept at Lantern Lab .”。把句号也算作一个词元，共有 9 个词元。人名 Aster Vale 与机构名 Lantern Lab 各占两个词。'),
        ('漏掉一个词','模型只标出 Aster，漏掉了 Vale。逐词看有 8 个标签正确，准确率为 8/9。图中只展开人名和机构名，省略的词元标注均正确。'),
        ('按完整边界重新计分','两次预测中只有机构名的类型、起点和终点全部正确。精确率和召回率都是 1/2，调和平均 F1 等于 0.50。人名同时贡献一次误报与一次漏报。')
    ],
    'cs5494': [
        ('冻结基础权重','把基础矩阵 W 以 4-bit 形式存储。前向计算时需要把它还原到计算精度，图中用 Wx 表示这条支路的输出。训练期间保留基础权重。'),
        ('用两块小矩阵学习修正','输入 x 还会经过低秩支路，先乘 A 降维，再乘 B 映回输出空间。微调时更新这两块参数。图中用 6 × 6 的矩阵做算例，方格大小仅用于说明结构。'),
        ('让两条支路相加','将适配器输出 ΔWx 加到基础输出 Wx 上。低秩分解让可训练参数更少，量化降低冻结权重的存储开销。两者影响的是不同部分。图中省略缩放系数。')
    ],
    'cs5495': [
        ('用黑块遮挡','团队在低、中、高三种氧气水平各分析 100 个决策。对比遮住氧气表与遮住邻近区域后，原动作领先幅度的下降量。用前者减后者，填黑时三个值都为负。'),
        ('换成模糊处理','保留同一批画面和同样的区域，只换掉遮挡方式。模糊处理下，三个差值都移到了零线右侧。横轴仍然使用相同尺度。'),
        ('限定解释范围','从低氧到高氧，模糊处理的差值为 +0.037、+0.039 和 +0.042。差值的方向取决于如何替换像素。它只说明即时动作分数的变化，不能用来推断死亡的原因。')
    ],
    'cs6480': [
        ('先约定同一个时限','虚构的维修店有 60 分钟。修车轮用 50 分钟，得 10 分。修刹车和链条各用 30 分钟，分别得 9 分和 8 分。横轴每格 15 分钟。先看每项任务需要的时间和分值。'),
        ('先做单项分值最高的任务','规则 A 选择车轮。剩下的 10 分钟容不下另外任何一项任务，因此方案 A 的总分为 10。'),
        ('换成每分钟分值','刹车、链条、车轮的单位时间得分依次为 0.30、约 0.27 和 0.20。规则 B 先选刹车，再选链条，刚好 60 分钟，合计 17 分。另两个场景中 A 获胜一次、两者打平一次。')
    ]
}


# These are parameter changes to reproducible examples, never additional course results.
EXPERIMENTS={
    'cs5486': ('换一折做验证',5,[
        (n,f'第 {n} 折',f'橙色大点是第 {n} 折的 20 个验证样本，另外 80 个样本用于拟合。报告中的均方误差汇总了全部五折。')
        for n in range(1,6)]),
    'cs5489': ('把预测的人名标到哪里？',0,[
        (0,'Aster','原例中 8/9 个词标注正确，只有 1/2 个实体完整匹配。实体 F1 = 0.50。'),
        (1,'Aster Vale','假设只修正人名的右边界。现在 9/9 个词、2/2 个实体都匹配，实体 F1 = 1.00。')]),
    'cs5494': ('改变适配器的秩 r',2,[
        (r,f'r = {r}',f'以 6 × 6 的 W 为例。A 和 B 共含 6 × {r} + {r} × 6 = {12*r} 个可训练参数，相当于 W 参数量的 {100*r/3:.0f}%。这里只比较参数个数。')
        for r in (1,2,3)]),
    'cs5495': ('选择氧气水平',0,[
        (0,'低氧','低氧时，填黑得到 −0.386，模糊处理得到 +0.037。两次干预给出了方向相反的差值。'),
        (1,'中氧','中氧时，填黑得到 −0.814，模糊处理得到 +0.039。比较时两组都使用同一个对照区域。'),
        (2,'高氧','高氧时，填黑得到 −1.125，模糊处理得到 +0.042。三组中填黑造成的差值绝对值最大。')]),
    'cs6480': ('换一个维修场景',0,[
        (0,'60 分钟','规则 B 的刹车和链条合计 17 分，比规则 A 多 7 分。'),
        (1,'45 分钟','规则 A 做一项 45 分钟的花鼓维修，得 11 分。规则 B 先修车铃和车灯，得 6 分，剩余 21 分钟放不下花鼓维修。'),
        (2,'35 分钟','40 分钟的轮圈维修超过预算。两条规则都能修好轮胎和座椅，各得 11 分，顺序不同。')]),
}


def experiment(key):
    prompt,default,options=EXPERIMENTS[key]
    controls=''
    for n,label,message in options:
        checked=' checked' if n==default else ''
        controls+=f'<label><input type="radio" name="example" value="{n}" data-description="{escape(message)}"{checked}><span>{label}</span></label>'
    return f'''<fieldset id="experiment" hidden><legend>{prompt}</legend>
<div>{controls}</div><output id="effect" aria-live="polite"></output></fieldset>'''



def visual(key):
    page=Page(key,'visual/index.html')
    c=page.course
    title=c['feature']
    start=page.start(title+' · '+key.upper(),c['zhCaption'],extra=f'<script defer src="{page.url("assets/visual.js")}"></script>')
    steps=''
    for n,(heading,explanation) in enumerate(STORIES[key],1):
        exercise=experiment(key) if n==len(STORIES[key]) else ''
        steps+=f'<section id="step-{n}" data-stage="{n}"><div class="kicker">0{n} / 03</div><h2>{heading}</h2><p>{escape(explanation)}</p>{exercise}</section>'
    source=c['target']
    if key=='cs5494':
        source='Project/index.html#qlora-presentation'
    return start+f'''
<main id="{page.main_id}" tabindex="-1" class="study-visual wrap">
<header class="story-title"><p class="kicker"><a href="{page.entry}">{key.upper()} · 课程首页</a>　/　分步图解</p>
<h1 id="page-title">{title}</h1><p>{c["kind"]}　·　向下滚动，或用图下方的按钮逐步查看。</p></header>
<div class="story">
<figure class="scene"><div class="visual-plot">{figure(key,c,interactive=True)}</div>
<figcaption class="step-controls"><button type="button" data-move="-1" aria-label="上一步">{icon("back")}</button>
<span id="scene-count" aria-live="polite">3 / 3</span><button type="button" data-move="1" aria-label="下一步">{icon("arrow")}</button>
<button type="button" id="replay">{icon("reset")}重播</button></figcaption>
<noscript>当前是完整图，三步说明均可直接阅读。</noscript></figure>
<div class="steps">{steps}</div></div>
<div class="story-end"><h2>回到原始材料</h2><p>{c["zhCaption"]}</p>
<div class="study-actions"><a class="primary" href="{page.url(source)}">查看作品与依据 {icon('arrow')}</a><a class="secondary" href="{page.url('#curriculum')}">返回课程目录</a></div></div>
</main>'''+page.end()
if __name__=='__main__':
    import sys
    sys.stdout.buffer.write(visual(sys.argv[1]).encode('utf-8'))
