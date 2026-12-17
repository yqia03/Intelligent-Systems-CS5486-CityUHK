# CS5486 智能系统学习手册

个人整理的十二周智能系统学习资料。包括十二周教材的基础补充、讲解、具体推导、例题、图表、记忆提示、练习、折叠答案、重要性评级与来源索引；使用模型为GPT-6-Astra-Ultra

- 在线浏览网站：<https://yqia03.github.io/Intelligent_Systems-learning-notes-and-files-CityUHK-cs5486/>

## 期末速查表（Final Cheatsheet）

- [综合版（A4 PDF）](materials/final/CS5486_Final_Integrated_Cheatsheet_A4.pdf)
- [三类模型专题版（A4 PDF）](materials/final/CS5486_Final_Three_Model_Groups_Cheatsheet_A4.pdf)
- [LaTeX 源码包（ZIP）](materials/final/CS5486_Cheatsheet_Color_Minimal_Margins_LaTeX.zip)
- [课程网站下载入口](https://yqia03.github.io/Intelligent_Systems-learning-notes-and-files-CityUHK-cs5486/#final-cheatsheet)

## 课程材料与教材

2026 年 12 月 6 日的完整导出共 20 份原件。365 页全学期课件、BAM 论文与 Tutorial 8–11 已归档。第 6–12 周补充了随课推导和可复算示例。在线版与便携版均可按周次、中文关键词或英文术语搜索。[在线材料归档](https://yqia03.github.io/Intelligent_Systems-learning-notes-and-files-CityUHK-cs5486/sources/#course-archive) · [便携教材](textbook/index.html) · [本次更新对照](docs/NEW_MATERIALS.md)

## 作业与原始资料

Assignment 栏目分别介绍三次作业的任务要求。Assignment 1、2 附归档答案、处理方法和实验结果；Assignment 3 尚未完成，仅公开题目介绍及原始题面，不包含答案或处理过程。发布日期为 2026-11-01。

| 目录 | 内容 |
| --- | --- |
| `assignments/assignment-1/` | 题面截图、脱敏 PDF 报告（报告内含代码） |
| `assignments/assignment-2/` | 题面、脱敏 PDF/Markdown 报告、MATLAB 代码、CSV/MAT 数据、图表、LS-SVMlab 依赖 |
| `assignments/assignment-3/brief/` | 仅题面截图 |
| `materials/lectures/` | 课程说明与课件原文件 |
| `materials/tutorials/` | Tutorial 原文件 |
| `materials/papers/` | 论文及补充资料 |
| `textbook/` | 十二周便携离线教材：首页、章节、图片与索引 |
| `materials/study-notes/` | 十二周旧文件名兼容副本及独立期中复习篇；十二周副本依赖仓库中的 `textbook/` 资源 |
| `materials/prompts/` | 已去除本机路径的教材生成提示词归档 |
| `materials/midterm/` | 期中 PDF、LaTeX 源码、构建脚本、验证记录与项目压缩包 |

根据手写照片转录的期中题目共 4 题，年份与学期均待确认。[期中题目 · 照片转录版（PDF）](materials/midterm/CS5486-midterm-questions-photo-transcription.pdf)

## 文件与许可

- scripts/：导入、静态生成、预览和验证程序。
- web/：网站界面、搜索 Worker 和阅读功能。
- source/：教材副本、无损图片及保真清单。
- docs/：导入记录、内容疑点和外部链接检查。
- assignments/：按作业、题面、报告、代码、数据、图表及依赖分类的发布副本。
- textbook/：可直接离线打开的十二周教材与图片。
- materials/：按材料用途分类的原文件及可移植的脱敏副本。
- .github/workflows/：验证和 Pages 部署。

网站代码使用 MIT License。教材正文、课程图片、第三方图文和原教材样式不适用该许可证；来源与许可边界见 THIRD_PARTY_NOTICES.md

## 学习平台与维护

[课程总览](https://yqia03.github.io/CityUHK-MScAI-Coursework/zh.html) · [共享模板仓库](https://github.com/yqia03/CityUHK-MScAI-Coursework)

原 Node 构建会用 Python 3 生成页面外层。修改课程原文后仍须运行 `npm run build`、`npm run check` 和 `npm run test:browser`。便携教材继续使用自己的离线目录。公共模板与课程元数据的同步方法见总览仓库的 `platform/README.md`。
