# CS5486 · Maintenance · 维护说明

The Node build calls Python for page templates. The portable edition uses its own index. The material and assignment manifests bind repository files to published downloads.

Node 构建用 Python 生成外层。便携版使用独立索引。材料与作业清单将实际文件映射到下载路径。

[Material hashes](../materials/catalog.json) · [Assignment downloads](../source/assignments/files.json) · [Offline edition](../textbook/)

```sh
node scripts/build.mjs
node scripts/check-suite.mjs
node scripts/browser-suite.mjs
```

Run from the repository root using the existing project environment. 从仓库根目录使用已有构建环境执行。

[Shared templates and validation · 共享模板与验证](https://github.com/yqia03/CityUHK-MScAI-Coursework/tree/main/platform) · [Course home · 课程主页](../)
