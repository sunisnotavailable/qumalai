# 当前桌面 Demo 的自动构建与发布

本项目使用仓库根目录的 `netlify.toml`。每次向 Netlify 关联分支提交源码后，Netlify 以 Node 22 自动运行构建和校验，再发布 `output/netlify-publish/publish/`。当前构建生成 43 个发布文件：41 个运行文件（含 23 张图片）、根入口和 onetake 授权文件。调研、PPT、QA、历史版本和本清单均不在公开目录内。

## 重新构建

在原项目中执行（Node 22 或更高，无 npm 依赖）：

```sh
node output/netlify-publish/build-publish.mjs
```

也可以明确指定另一份完整项目 checkout：

```sh
node output/netlify-publish/build-publish.mjs --source-root /absolute/path/to/qumalai-project
```

构建会重新生成本目录下的 `publish/`、`publish-manifest.json`、`validation.json` 和 `checks/`。这些均为构建产物，无需提交约 42 MB 的发布副本。源项目不修改。`publish-manifest.json` 列出每个发布文件的来源、字节数及 SHA-256。

构建包含素材清单与 SHA 校验、发布白名单、资源路径完整性、JavaScript 语法检查，以及现有剧情交互、音频逻辑和时间线回归。检查失败时进程退出，阻止部署不完整的更新。现有 QA 源码及音频对比用的历史 fixture 需保留在私有仓库中供构建使用；它们不会被复制到公开目录。

## GitHub 与 Netlify

保留原 GitHub 仓库为私有，Netlify 连接该仓库及实际发布分支。Base directory 留空，使用仓库根目录配置：

```toml
[build]
  command = "node output/netlify-publish/build-publish.mjs"
  publish = "output/netlify-publish/publish"

[build.environment]
  NODE_VERSION = "22"
```

更新 `website-demo` 中的源文件、运行素材和对应 QA 后，提交到关联分支即可触发重新构建。不必手工同步生成的 `publish/`；未提交的本地改动不会自动上线。素材变动时同时维护源 `assets-manifest.json`，否则构建校验会明确失败。构建脚本和项目源码留在私有仓库，Netlify 只公开生成的 `publish/`。

若仅需要手动上传，先在本地完成构建，再上传 `publish/` 内容即可；无需另设嵌套的 `netlify.toml`。

根网址自动进入 `pasture-cloud/`，并保留 `?scene=pasturelens`、`?scene=hoofreply`、`?scene=snowfall` 等参数。源网页中的两处视觉稿链接仅在发布副本里改为回到故事开场。

这是桌面版；本包不声称已完成移动端适配或公网访问验收。
