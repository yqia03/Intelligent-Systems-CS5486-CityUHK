# 课程材料更新记录

## 2026-12-06 全学期导出

本次导出含 18 份 PDF 和 2 份 PowerPoint。14 份原件与已有归档的 SHA-256 一致，下面 6 份首次入库。所有导出文件在材料清单中有 `export_relative_path` 和原件指纹。课程说明及两份早期讲义仍可按原页码查阅。[材料清单](../materials/catalog.json)

| 首次归档的原件 | 本次教材采用的内容 |
| --- | --- |
| [CS5486.pdf](../Lecture/00/lecture-slides-365-pages.pdf) | 365 页。前 187 页与原分册对应，后 178 页中有 17 张在旧全学期课件中无对应页。第 6 周解释 MAXNET 的竞争差距，第 7、9 周补稳定性判据和退火接受率，第 10 周比较 Mamdani 与 T–S 后件，第 11、12 周连接自然选择、蚁群选路与 TSP。 |
| [Bidirectional_associative_memories.pdf](../References/papers/bidirectional-associative-memories.pdf) | Kosko 论文，第 7 周用矩阵、内积和能量验证双向稳定、双极编码和时序检索，第 8 周介绍连续与自适应 BAM。刊页 54、58 的表印值与模式重算有差异，教材分别列明。 |
| [Tutorial 10 Fuzzy Systems.pdf](../Tutorials/10/tutorial-10-fuzzy-systems.pdf) | 第 10 周贯穿温度曲线、截集、规则与风速。28°C 时中心平均为 59%，聚合面积的质心约为 63.85%。另解释模糊 C 均值中每个数据点的归属约束。 |
| [Tutorial 9 BAM.pdf](../Tutorials/09/tutorial-09-bam.pdf) | 第 7 周手算前向和反向更新，用带噪线索恢复配对，并检查另一线索的吸引域。 |
| [Tutorial11_Evolutionary_Computation.pptx](../Tutorials/11/tutorial-11-evolutionary-computation.pptx) | 第 11 周手算一代六位染色体的锦标赛、交叉、变异与替换，再用四位串自测。输入数值与选择规则可逐步对照。 |
| [Tutorial8_Hopfield_Networks.pptx](../Tutorials/08/tutorial-08-hopfield-networks.pptx) | 第 7 周用十条无向边复算五节点的纠错能量，比较零局部场的约定，并把像素恢复接到第 8 周的旅行商编码。 |

归档中的两份旧讲义分别为 187 页分册和 324 页全学期版。新版中的 17 张新增页按 PDF 物理页计为 190、208–209、252、254–255、298、305–307、311–312、336–340。网站参考资料可从新版页码返回对应章节。[便携版材料目录](../textbook/references.html#course-archive)

## 2026-10-15 新增资料覆盖

本轮是第05、06周的增量编辑，十二周次序与原有设计不变。原件在项目外的“学习笔记”目录；编辑前已备份，两周通过正式导入更新。开始时十二份原件的 SHA-256 均与旧 manifest 一致。新增目录递归盘点得到以下5份 PDF，无子目录、压缩包或读取失败文件。原 PDF 未改动，也未上传。

“已读”包含正文和参考文献列表；“核验”仅指实际采用的内容及注明的计算，不表示已逐篇阅读被引文献或审计研究附录全部公式。所有页码为 PDF 从首页起算的实际页序。旧教材和生成提示词只用于确定编辑位置，不是独立知识证据。

| 新增资料 / 实际页序 | 知识点 | 周次 / 稳定锚点 | 采用状态 |
| --- | --- | --- | --- |
| SVR.pdf，1–5（全5页） | ε管道、两类松弛、primal/dual、KKT、核 | [05 ε](../source/weeks/05.html#epsilon)、[primal](../source/weeks/05.html#svr-primal)、[dual](../source/weeks/05.html#svr-dual) | 全文及全部页面原图已读；主干与已有正文合并，纠正后采用，不重复添加同一推导 |
| 同上3–5 | 偏置四界、复杂度、多项式系数 | [05 偏置](../source/weeks/05.html#svr-bias-bounds)、[多项式](../source/weeks/05.html#polynomial-audit) | 原图与独立代数核验；排除错误的合并界限和缺阶乘展开 |
| SVR-tutorial.pdf，1–4 | 基本SVR、KKT、支持向量、核 | [05 完整核算例](../source/weeks/05.html#svr-kernel-example) | 核心内容交叉核验；式(16)不照抄；新例题独立检查KKT及原始/对偶目标相等 |
| 同上5–8 | 损失、稀疏性、方法联系 | [05 损失比较](../source/weeks/05.html#svr-reading-bridge) | 已读表1–2、图2–4；取损失比较与表示意义，不外推支持向量数的普遍单调性 |
| 同上8–19、19–24（全24页已读） | 优化、ν-SVR、正则化/容量、算法附录；参考文献 | [05 选读](../source/weeks/05.html#svr-advanced-reading) | 已读并说明课程联系；研究级附录未逐式审计、不改写为基础算法；旧软件/算力结论不当作当前事实；书目仅用于溯源 |
| NPL-LS_SVM.pdf，1–5 | 传统SVM对照；分类目标、等式、带标签KKT | [05 分类系统](../source/weeks/05.html#ls-classification-system)、[分类算例](../source/weeks/05.html#ls-classification-example) | 全读；保留原回归推导/算例，补分类系统、间隔偏差及迁移练习 |
| 同上5–8（全8页已读） | 双螺旋与其他例子、图2、书目 | [05 双螺旋](../source/weeks/05.html#spiral) | 原图与主课件162页核对；360点/每类180、原核约定σ=γ=1有原文支持；无测试准确率猜测或复现声明 |
| LS-SVM-load.pdf，1–9 | STLF/NARX、94维输入、核和回归、图8 | [05 输入](../source/weeks/05.html#load-narx)、[负荷图](../source/weeks/05.html#load) | 全读；图8与主课件163页相符；已有回归推导合并，新增特征与预测时域解释 |
| 同上9–15（全15页已读） | fixed-size、Nyström、调参、实验比较、误差和残差、书目 | [05 FS](../source/weeks/05.html#load-fixed-size)、[评估](../source/weeks/05.html#load-evaluation)、[MAPE](../source/weeks/05.html#load-mape) | 应用和规模区别已采用；高级推导仅选读；式25归一化待核对；式27明确均值与百分比后教学；原表数值仅标为作者报告 |
| Adaptive Resonance Theory.pdf，3–10 | stability–plasticity、结构、选择/匹配/reset/更新 | [06 稳定性](../source/weeks/06.html#art-stability)、[原算法](../source/weeks/06.html#art-algorithm) | 与主课件172–177页交叉核对；已有算法保留，不把匹配率当选择分数 |
| 同上11–16、18（全18页已读） | 五位输入、警戒对照、局限与比较、书目 | [06 五位例](../source/weeks/06.html#art-five-bit)、[比较边界](../source/weeks/06.html#art-comparison-limits) | 全文和关键页原图已读；ρ=.5两类/.8三类独立复算；补未承诺节点和并列约定；保留六位原例。1–2、17为封面/目录/结束页，不另扩写 |

## 独立计算摘要

- 核 SVR：四点二次核矩阵、系数和、两类松弛、四个互补乘积均以精确分数复算；`b=1`，`‖w‖²=11/16`，`P=D=19/32`，`f(1/2)=17/16`。无自由乘子对照的偏置区间为 `[-3/2,3/2]`，原始/对偶目标均为5。ε=0单点反例满足KKT但两乘子可同时为正。
- LS-SVM分类：线性核的两点系统独立求解，γ=1得到`α=(1/3,1/3)`、`b=−4/3`、`w=2/3`、目标`1/3`；γ=2得到`α=(2/5,2/5)`、`b=−8/5`、训练间隔`4/5`。分类偏差与回归残差的标签关系逐点核对。
- ART1：完整候选评分的有理数模拟得到ρ=.5时模板`11000,00011`，ρ=.8时增加`00111`。P3的未承诺节点直接胜出；P4高ρ时拒绝C2后选未承诺节点，C1未受检。不是讲义简写的逐个旧类拒绝轨迹。
- MAPE示例为15%，复制全部观测后仍为15%；未平均的和会翻倍。94维输入为48+3+12+7+24；36,000²个8字节元素约10.37 GB（十进制）。

## 未采用与尚待核对

- 不采用两份SVR资料的错误偏置合并式、中文稿缺阶乘式或“预测成本与输入维数完全无关”的无条件表述。
- 不采用ART“永不遗忘”、MLP“只能训练一次”、K-means“新数据只能全量重跑”的绝对说法。算法家族和典型训练安排须区分；仅用官方增量实现文档核实反例。
- 负荷论文式(25)的特征向量/特征值归一化不充分；按普通单位特征向量的核矩阵分解，其额外M会改变重建尺度。仅采用近似思路，不将原式作为计算题或实现依据。
- 负荷论文表2中MSE百分数的缩放、十折的时间分组方式，以及两项应用的原始数据/代码仍缺失。不能独立复现、重算每个实验指标或凭图猜测试准确率。
- SVR算法附录已阅读定位但未逐式审计；所有参考文献列表均不等于其中论文已逐篇核验。ART2/Fuzzy ART不扩成新增算法章节，原C/E/F缺完整数值输入的限制保留。

逐项纠正见 [CONTENT_REVIEW.md](CONTENT_REVIEW.md)。导入保真记录见 [IMPORT_REPORT.md](IMPORT_REPORT.md)。代码 MIT 不覆盖教材正文、公式、课程图片和第三方内容，见 [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)。
