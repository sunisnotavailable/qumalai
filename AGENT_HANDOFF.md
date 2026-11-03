---
project: "黄河从这里出发"
snapshot: "2026-11-03"
language: "zh-CN"
baseline: "黄河从这里出发_作业定位与基础脚本.md"
active_demo: "website-demo/dist/pasture-cloud/"
review_scene: "hoofwind"
platform: "desktop-local"
package_files: 202
---

# 《黄河从这里出发》｜Agent 项目交接

**接手位置。** 这是青海玉树曲麻莱县文旅资源活化校地合作的团队作业。我们做了一件给来看展的小朋友体验的桌面交互影像。孩子是露珠“小玛曲”的同行者。希望孩子体验过后，既能认出曲麻莱的河源、牧野、扎加滩和玉珠峰，也能借一块从羊毛变成马背用具的马毡，说出水、草场和人的生活怎样相连。

**当前进度。** 桌面网页能从片头运行到代际延续的片尾。团队已收束情节，正在对着具体镜头调画风、交互与转场。最近可重播的样段是“扎加滩骑手 → 草尖起风 → 镜头升云 → 神驹回望”。接手后先对齐用户此次点名的镜头。只需要理解项目时，读到“文件索引”即可；开工时还要完整阅读项目基线。

## 1. 如何判断哪一版有效

| 要回答的问题 | 先查哪里 | 使用方式 |
|---|---|---|
| 团队确认了什么 | [仓库约定](AGENTS.md)、[作业定位与基础脚本](黄河从这里出发_作业定位与基础脚本.md) | 基线管方向。用户明确改变方向时先同步基线，再改下游文件 |
| 故事怎样讲，哪些是后来加的 | [完整故事 V1](黄河从这里出发_完整故事脚本_V1.md)、[文旅融入稿 V2](黄河从这里出发_完整故事脚本_V2_文旅资源融入版.md)、[新增内容与资产清单](黄河从这里出发_V2新增内容与资产清单.md) | V1 是已确认的故事骨架。V2 同时含已采用和待议内容，判断有无落地查运行版 |
| 观众现在实际能看到什么 | [当前运行版与时间表](website-demo/dist/pasture-cloud/README.md)、[交互时钟](website-demo/dist/pasture-cloud/journey.js)、[运行图片清单](website-demo/dist/pasture-cloud/assets-manifest.json) | 以当前程序、加载的素材和本地回放为准。下文秒数均为演出时间，另计观众停留 |
| 制作时以哪套画面为准 | [柔和动画绘本 V2](output/design-review-20261101-v2/README.md)、[全片镜头表](output/design-review-20261101-v2/全片镜头表_V1.md)、[牧野升云分镜](output/design-review-20261101-v2/牧野到神驹升云_详细分镜_V1.md) | 取 V2 目录内的统一稿和四张关键帧。这里两份分镜文档的文件名仍带 V1 |
| 旧 PPT 为什么讲得不一样 | [23 页口播原文](项目交接/课程与汇报/23页汇报口播稿_用户提供原文.md)、[教师 13 条意见](项目交接/课程与汇报/教师会议13条建议_用户提供原文.md)、[旧 P0 对照](黄河从这里出发_原始主线与P0脚本对照.txt) | 歌舞 MV、神话改编是最初备选。“护送回家、逐关求助、收集印记、Unity”属于旧汇报。九段视频、两个选择点、99 秒是旧 P0 参数。只在复盘时引用 |

## 2. 需要守住的创作决定

- **地方辨识度。** 每场戏都应让孩子看到水和一种当地景观、动物、器物或生活动作的关系。牧野段的因果已经确定为“水滋养草 → 草场养育牛羊 → 羊毛织成生活用品 → 马毡上马背 → 马蹄引出神驹”。小玛曲的视线、倒影和短句维持同行感。
- **三位叙事角色，两位环境角色。** 小玛曲从开场就有名字，白色河纹随形态变化保留。江噶佩布是伴它升云的神驹。可可赛极门是团队原创的玉珠峰雪之灵。雪山之王·雪豹与扎什加羊承载环境信息。羊已入画，雪豹专镜与可选编织体验仍是储备。
- **一种画风。** 已认可的版本偏柔和动画绘本，以蓝白、水光、薄雾和雪晶统一人、动物与地景。牧野可用暖草色、深色牲畜和羊毛质感。儿童需要看懂谁在做什么，神性来自光、留白与动作。团队已放弃偏写实、令人不适的人物处理。
- **地方依据与原创有别。** 扎加滩联系格萨尔赛马的地方记忆。具体比赛阻碍、人物关系和服饰须有属地依据才可写成当地版本。神驹入云、雪之灵与家族河纹属作品表达。玉珠峰融山与黄河河源之间用跨空间蒙太奇连接，不能据此推断真实水系。[视觉取材边界](output/design-review-20261101-v2/地方视觉依据与原创边界.md) · [地景与器物参考](website-demo/dist/assets-wave3-20261102/references.md)
- **本轮制作范围。** 桌面端、本地评审、沿用已有素材。用户将后续意见收束到画风、交互、转场。人物背景视频可由团队准备，尚待供片，当前没有代为生成或向外发布的授权。

## 3. 从孩子的视角走一遍

| 主线秒数 | 孩子看到什么、做什么 | 这个镜头带出什么 |
|---|---|---|
| 0–26 | “黄河之水天上来”。云的形状像一条河，镜头落到约古宗列湿地、巡护者和草叶 | 先让孩子知道故事发生在曲麻莱，片尾再回应天与河 |
| 26–94 | 露珠苏醒。**46 秒**从小玛曲身边画水路，松手让水流向小芽。**66 秒**轻点伙伴，它们一起汇成细流 | 从滋养一株芽，到想让更远的草场也有水。本次画下的路径留到春天 |
| 94–168 | **112 秒**左右拖动观察草场和牛羊。靠近帐篷、毛袋和马毡，沿小玛曲的视线看到马背、扎加滩骑手和马蹄 | 让观众看懂牧野如何养育人的生活，也给下一次抬镜一个理由 |
| 168–202 | 蹄声留下，草尖先动，镜头随风抬高，空中神驹回望。**188 秒**点击神驹或按空格回应三次 | 地上的骑手引出云中的同行者。角色先等观众回应，再带露珠升云 |
| 202–266 | 云到玉珠峰，雪之灵出现。**234 秒**按住雪晶向下轻带，松手后雪落山上。雪纹慢慢成为山纹 | 小玛曲选择留在山上，滋养的愿望有了新的形态 |
| 266–374 | 冬去春回。**298 秒**按住叶上水纹或小水灵，累计约 1.5 秒唤醒新一代，松手可续。孩子的水路再次出现，随后看见下一代、手作与巡护，最后回到河源 | 后代继承家族河纹和滋养愿望。片尾水循环回扣片头的云河意象 |

当前演出时钟为 **6 分 14 秒**，最终成片时长仍可调整。“与小玛曲同行”体验六个节点，“静静观看”自动经过。每个节点有替代操作。完整重播清除本次画线，片尾回看春回保留水路。

## 4. 从哪里运行、修改和验证

在新电脑上先完整解压，把同时含有 `AGENTS.md` 和 `website-demo/` 的文件夹作为 Agent 工作区。安装了 Node.js 的电脑可在此目录运行下面的命令，无需安装 npm 包。这里的 `127.0.0.1` 始终指向运行命令的那台电脑。仅有 Python 的预览方式见[先读这里](00_先读这里.md)。

```sh
node website-demo/preview.mjs
```

[完整体验](http://127.0.0.1:8765/pasture-cloud/) · [最新样段，从 2:39.5 播放](http://127.0.0.1:8765/pasture-cloud/?scene=hoofwind) · [草尖 167 秒](http://127.0.0.1:8765/pasture-cloud/?frame=167) · [升云 175 秒](http://127.0.0.1:8765/pasture-cloud/?frame=175) · [回望 188 秒](http://127.0.0.1:8765/pasture-cloud/?frame=188)

下表代码文件均在 `website-demo/dist/pasture-cloud/`。主线直接加载 22 张 PNG，其中 12 张来自同级的三个素材目录。迁移或解压时应保留 `dist/` 下的原相对路径。网页以 Canvas、镜头运动和合成音景演出，当前主线未接入角色背景视频。

| 手上的任务 | 首选文件 | 看哪一处确认效果 |
|---|---|---|
| 改等待、继续、暂停、重播 | `journey.js` | 互动模式会停在对应节点，自动观看可继续 |
| 改首次滋养、汇聚、玩家水纹 | `opening-scene.js`、`water-trace.js`、`finale-scene.js` | 亲手画一条有辨识度的路径，再回看春叶 |
| 改毛织近景、扎加滩到升云 | `culture-scene.js`、`culture-timeline.js`、`scene.js`、`audio.js` | 在样段点“看这一段”，回应马蹄，重播对照草尖、留白与回望 |
| 改落雪、融山、冬春与唤醒 | `snow-scene.js`、`finale-scene.js`、`scene.js` | 从雪晶上拖动，看松手后的下落方向。春叶长按一半再松手，确认进度保留 |
| 改可点区域、提示、镜头曲线、排版 | `interaction-layer.js`、`scene.js`、`onetake-motion.js`、`index.html`、`style.css` | 检查提示是否贴着可操作对象出现，以及完成后下一镜能否接住视线 |
| 找原画、分批试稿和入选图片 | `assets-manifest.json`、`assets/`；同级目录 `assets-trial-20261102/`、`assets-wave2-20261102/`、`assets-wave3-20261102/` | 清单逐项列出当前使用的图片，批次目录还含候选、旧图和过程图 |

交互、时序或声音改动后，可从仓库根目录运行已有回归。程序通过后仍要手动播放所改镜头，观察“操作前的表演 → 观众动作 → 画面回应 → 下一镜”。

```sh
node --test website-demo/qa/three-interactions/journey-test.mjs website-demo/qa/three-interactions/audio-test.mjs website-demo/qa/culture-integration/timeline-test.mjs
```

已有记录覆盖 22 项交互检查、18 项声音程序检查与时序检查，也做过三次马蹄回应后续播的本地走查。展览儿童实测、正式配音与最终混音仍待完成。[交互复核](website-demo/qa/interaction-polish/review.md) · [牧野因果复核](website-demo/qa/causal-continuity/review.md) · [最新样段截图](website-demo/qa/hoofwind/)

## 5. 已经做到哪里，下一轮讨论什么

| 工作线 | 现有画面 | 待团队逐镜评审 |
|---|---|---|
| 画风 | 已统一柔和绘本画风。生活近景保留小玛曲和倒影，雪晶增加蓝色冰核 | 雪晶能否一眼认出是小玛曲，马毡上马背的用途是否清楚 |
| 交互 | 六处已接通，画水路、马蹄回应、水纹传承贯穿首中尾 | 亲手画的水路到春叶时是否仍能认出，角色的反应是否足够清晰 |
| 转场 | 扎加滩样段已把草尖、抬镜、天空留白与神驹回望接成连续动作 | 雪晶落定到山体拉远、冬雪到春叶是两个候选打磨点，等团队指定镜头再动 |

交互参照为《Oat the Goat》。团队借鉴的是怎样用前景遮挡、留白、镜头推拉和角色停顿把操作交给观众。已有调研截图可用于和当前样段并看。[原站](https://oatthegoat.assemblyltd.com/) · [本地调研](output/research/oat-the-goat-20261031/)

## 6. 调研、汇报和结课

- **调研报告。** 后续修订从[精简版 Word](项目交接/调研报告/曲麻莱文旅交互影像与三维IP设计调研报告_精简修订版.docx)开始。[PDF](项目交接/调研报告/曲麻莱文旅交互影像与三维IP设计调研报告_精简修订版.pdf)供查版式。原制作记录为 12 页、约 9,138 个可见字符、7 图、5 表。四项案例是数字藏经洞、成都大运会蓉宝、Alba、Never Alone。报告中较早的玩法描述须与当前主线对照。
- **汇报与分工。** 23 页旧稿记载舒舸负责统筹剧本、宋初阳负责调研案例、赵宇轩负责 AI 视觉与分镜、刘嘉怡负责 Tripo 三维与 Unity 交互。教师随后要求均衡分工，最终贡献按实际执行核对。现存 Canva 编辑地址来自团队，盘点未找到本地 PPTX 导出件。[团队 Canva](https://www.canva.cn/design/DAHXV6BKXTo/QZFKVtRiz68AmGNJaoSFrA/edit)
- **课程提交。** 团队作业占 60%。第 16 周提交项目报告（PDF、Word 或 PPT，小于 200 MB）、1080P MP4、海报 1 张、作品图 4 张、剧照或团队照 1 张（JPG，至少 300 dpi，每张 3–10 MB），另交互评和分工创作总结 PDF。报告应含 200 字内介绍、分工、至少四个国内外图文案例、剧本与分镜、概设、制作方案、执行表及每人至少 500 字复盘。阶段汇报文件另限 500 MB。方向描述称 TripoAI 可选，团队作业表要求作品显式体现 Tripo AI 部分或全链路应用。[课程要求原图](项目交接/课程与汇报/课程团队作业及结课要求.png)
- **结课缺口。** 当前归档未确认现行版最终 MP4、正式 3D 模型与 Tripo 制作证据、提交版海报及照片、最终分工总结与互评。已有 Onetake 局部样段、V8 桌面录屏、V9 回放过程和旧 P0 媒体，引用时标明版本。工作包仅收录当前制作所需文件，历史录屏与样段保存在完整归档。

## 7. 工作包文件索引

每行对应解压目录中的一个实际文件，所有路径相对于此目录。“主线依赖”标出当前网页直接使用的 38 个文件。美术图、调研文档与历史测试依据分别保留在原来的子目录。

```tsv
路径	用途
00_先读这里.md	工作资料
AGENT_HANDOFF.md	工作资料
AGENTS.md	工作资料
output/design-review-20261101-v2/README.md	工作资料
output/design-review-20261101-v2/assets-manifest.json	工作资料
output/design-review-20261101-v2/build_review.py	工作资料
output/design-review-20261101-v2/comparison-v1/01-five-ip.png	工作资料
output/design-review-20261101-v2/comparison-v1/02-dew-keyframe.png	工作资料
output/design-review-20261101-v2/comparison-v1/03-pasture-keyframe.png	工作资料
output/design-review-20261101-v2/comparison-v1/04-cloud-keyframe.png	工作资料
output/design-review-20261101-v2/comparison-v1/05-yuzhu-keyframe.png	工作资料
output/design-review-20261101-v2/comparison-v1/storyboard-01.png	工作资料
output/design-review-20261101-v2/comparison-v1/storyboard-02.png	工作资料
output/design-review-20261101-v2/images/01-five-ip.png	工作资料
output/design-review-20261101-v2/images/02-dew-keyframe.png	工作资料
output/design-review-20261101-v2/images/03-pasture-keyframe.png	工作资料
output/design-review-20261101-v2/images/04-cloud-keyframe.png	工作资料
output/design-review-20261101-v2/images/05-yuzhu-keyframe.png	工作资料
output/design-review-20261101-v2/images/storyboard-01.png	工作资料
output/design-review-20261101-v2/images/storyboard-02.png	工作资料
output/design-review-20261101-v2/index.html	工作资料
output/design-review-20261101-v2/process/storyboard-01-style-pass1.png	工作资料
output/design-review-20261101-v2/prompts/01-five-ip.txt	工作资料
output/design-review-20261101-v2/prompts/02-dew-keyframe.txt	工作资料
output/design-review-20261101-v2/prompts/03-pasture-keyframe.txt	工作资料
output/design-review-20261101-v2/prompts/04-cloud-keyframe.txt	工作资料
output/design-review-20261101-v2/prompts/05-yuzhu-keyframe.txt	工作资料
output/design-review-20261101-v2/prompts/storyboard-01-redraw.txt	工作资料
output/design-review-20261101-v2/prompts/storyboard-01.txt	工作资料
output/design-review-20261101-v2/prompts/storyboard-02.txt	工作资料
output/design-review-20261101-v2/qa/browser-review.md	工作资料
output/design-review-20261101-v2/shots.json	工作资料
output/design-review-20261101-v2/storyboard.json	工作资料
output/design-review-20261101-v2/全片镜头表_V1.md	工作资料
output/design-review-20261101-v2/地方视觉依据与原创边界.md	工作资料
output/design-review-20261101-v2/牧野到神驹升云_详细分镜_V1.md	工作资料
output/design-review-20261101-v2/画风修正依据.md	工作资料
output/design-review-20261101-v2/视觉统一说明与评审指南.md	工作资料
output/research/oat-the-goat-20261031/01-scene-loading.jpg	工作资料
output/research/oat-the-goat-20261031/02-reading-options.jpg	工作资料
output/research/oat-the-goat-20261031/03-chapter-menu.jpg	工作资料
website-demo/dist/assets-trial-20261102/README.md	工作资料
website-demo/dist/assets-trial-20261102/assets-manifest.json	工作资料
website-demo/dist/assets-trial-20261102/assets/pasture-life.png	主线依赖
website-demo/dist/assets-trial-20261102/assets/source-wetland.png	工作资料
website-demo/dist/assets-trial-20261102/assets/wool-bag-closeup.png	主线依赖
website-demo/dist/assets-trial-20261102/assets/wool-props.png	工作资料
website-demo/dist/assets-trial-20261102/assets/zagatang-memory.png	工作资料
website-demo/dist/assets-trial-20261102/index.html	工作资料
website-demo/dist/assets-trial-20261102/prompts/closeup.txt	工作资料
website-demo/dist/assets-trial-20261102/prompts/pasture.txt	工作资料
website-demo/dist/assets-trial-20261102/prompts/props.txt	工作资料
website-demo/dist/assets-trial-20261102/prompts/source.txt	工作资料
website-demo/dist/assets-trial-20261102/prompts/zagatang.txt	工作资料
website-demo/dist/assets-trial-20261102/trial.css	工作资料
website-demo/dist/assets-trial-20261102/trial.js	工作资料
website-demo/dist/assets-wave2-20261102/README.md	工作资料
website-demo/dist/assets-wave2-20261102/assets/craft-inheritance.png	主线依赖
website-demo/dist/assets-wave2-20261102/assets/ground-rider.png	主线依赖
website-demo/dist/assets-wave2-20261102/assets/hoof-closeup.png	主线依赖
website-demo/dist/assets-wave2-20261102/assets/patrol-observer.png	主线依赖
website-demo/dist/assets-wave2-20261102/assets/patrol-successors.png	主线依赖
website-demo/dist/assets-wave2-20261102/assets/zagatang-clean.png	主线依赖
website-demo/dist/assets-wave2-20261102/index.html	工作资料
website-demo/dist/assets-wave2-20261102/manifest.json	工作资料
website-demo/dist/assets-wave2-20261102/process/ground-rider-clean-pass1.png	工作资料
website-demo/dist/assets-wave2-20261102/process/ground-rider-halo.png	工作资料
website-demo/dist/assets-wave2-20261102/prompts/craft-inheritance.txt	工作资料
website-demo/dist/assets-wave2-20261102/prompts/ground-rider-clean.txt	工作资料
website-demo/dist/assets-wave2-20261102/prompts/ground-rider-v3.txt	工作资料
website-demo/dist/assets-wave2-20261102/prompts/ground-rider.txt	工作资料
website-demo/dist/assets-wave2-20261102/prompts/hoof-closeup.txt	工作资料
website-demo/dist/assets-wave2-20261102/prompts/patrol-observer.txt	工作资料
website-demo/dist/assets-wave2-20261102/prompts/patrol-successors.txt	工作资料
website-demo/dist/assets-wave2-20261102/prompts/zagatang-clean.txt	工作资料
website-demo/dist/assets-wave2-20261102/review.css	工作资料
website-demo/dist/assets-wave2-20261102/review.js	工作资料
website-demo/dist/assets-wave3-20261102/README.md	工作资料
website-demo/dist/assets-wave3-20261102/assets/felt-pad-use.png	主线依赖
website-demo/dist/assets-wave3-20261102/assets/tent-life.png	主线依赖
website-demo/dist/assets-wave3-20261102/assets/yoguzonglie-basin.png	主线依赖
website-demo/dist/assets-wave3-20261102/assets/yuzhu-landform.png	主线依赖
website-demo/dist/assets-wave3-20261102/index.html	工作资料
website-demo/dist/assets-wave3-20261102/manifest.json	工作资料
website-demo/dist/assets-wave3-20261102/prompts/felt-pad-use.txt	工作资料
website-demo/dist/assets-wave3-20261102/prompts/tent-life.txt	工作资料
website-demo/dist/assets-wave3-20261102/prompts/yoguzonglie-basin.txt	工作资料
website-demo/dist/assets-wave3-20261102/prompts/yuzhu-landform.txt	工作资料
website-demo/dist/assets-wave3-20261102/references.md	工作资料
website-demo/dist/assets-wave3-20261102/review.css	工作资料
website-demo/dist/pasture-cloud-v3-finale/audio.js	工作资料
website-demo/dist/pasture-cloud/ONETAKE-LICENSE.txt	工作资料
website-demo/dist/pasture-cloud/README.md	工作资料
website-demo/dist/pasture-cloud/assets-manifest.json	工作资料
website-demo/dist/pasture-cloud/assets/character-atlas.json	主线依赖
website-demo/dist/pasture-cloud/assets/cloud-bank.png	主线依赖
website-demo/dist/pasture-cloud/assets/dew-garden.png	主线依赖
website-demo/dist/pasture-cloud/assets/horse-rig.png	主线依赖
website-demo/dist/pasture-cloud/assets/offspring-atlas-metadata.json	工作资料
website-demo/dist/pasture-cloud/assets/offspring-atlas.png	主线依赖
website-demo/dist/pasture-cloud/assets/opening-cast-metadata.json	主线依赖
website-demo/dist/pasture-cloud/assets/opening-cast.png	主线依赖
website-demo/dist/pasture-cloud/assets/pasture-cast.png	主线依赖
website-demo/dist/pasture-cloud/assets/pasture-clean.png	主线依赖
website-demo/dist/pasture-cloud/assets/prompts/cloud-bank.txt	工作资料
website-demo/dist/pasture-cloud/assets/prompts/dew-garden.txt	工作资料
website-demo/dist/pasture-cloud/assets/prompts/horse-rig.txt	工作资料
website-demo/dist/pasture-cloud/assets/prompts/offspring-atlas.txt	工作资料
website-demo/dist/pasture-cloud/assets/prompts/opening-cast.txt	工作资料
website-demo/dist/pasture-cloud/assets/prompts/pasture-cast.txt	工作资料
website-demo/dist/pasture-cloud/assets/prompts/pasture-clean-plate.txt	工作资料
website-demo/dist/pasture-cloud/assets/prompts/river-source.txt	工作资料
website-demo/dist/pasture-cloud/assets/prompts/snow-maiden.txt	工作资料
website-demo/dist/pasture-cloud/assets/prompts/snow-ridge.txt	工作资料
website-demo/dist/pasture-cloud/assets/prompts/spring-leaf.txt	工作资料
website-demo/dist/pasture-cloud/assets/prompts/yuzhu-snowfield.txt	工作资料
website-demo/dist/pasture-cloud/assets/river-source.png	工作资料
website-demo/dist/pasture-cloud/assets/snow-maiden-metadata.json	工作资料
website-demo/dist/pasture-cloud/assets/snow-maiden.png	主线依赖
website-demo/dist/pasture-cloud/assets/snow-ridge.png	主线依赖
website-demo/dist/pasture-cloud/assets/spring-leaf.png	主线依赖
website-demo/dist/pasture-cloud/assets/yuzhu-snowfield.png	工作资料
website-demo/dist/pasture-cloud/audio.js	主线依赖
website-demo/dist/pasture-cloud/culture-scene.js	主线依赖
website-demo/dist/pasture-cloud/culture-timeline.js	主线依赖
website-demo/dist/pasture-cloud/finale-scene.js	主线依赖
website-demo/dist/pasture-cloud/index.html	主线依赖
website-demo/dist/pasture-cloud/interaction-layer.js	主线依赖
website-demo/dist/pasture-cloud/journey.js	主线依赖
website-demo/dist/pasture-cloud/onetake-motion.js	主线依赖
website-demo/dist/pasture-cloud/opening-scene.js	主线依赖
website-demo/dist/pasture-cloud/scene.js	主线依赖
website-demo/dist/pasture-cloud/snow-scene.js	主线依赖
website-demo/dist/pasture-cloud/style.css	主线依赖
website-demo/dist/pasture-cloud/water-trace.js	主线依赖
website-demo/preview.mjs	主线依赖
website-demo/qa/causal-continuity/before/culture-scene.js	工作资料
website-demo/qa/causal-continuity/before/culture-timeline.js	工作资料
website-demo/qa/causal-continuity/before/scene.js	工作资料
website-demo/qa/causal-continuity/before/style.css	工作资料
website-demo/qa/causal-continuity/cloud-handoff.jpg	工作资料
website-demo/qa/causal-continuity/design-lock.md	工作资料
website-demo/qa/causal-continuity/felt-wish.jpg	工作资料
website-demo/qa/causal-continuity/journey-results.txt	工作资料
website-demo/qa/causal-continuity/lift.jpg	工作资料
website-demo/qa/causal-continuity/review.md	工作资料
website-demo/qa/causal-continuity/tent.jpg	工作资料
website-demo/qa/causal-continuity/timeline-results.txt	工作资料
website-demo/qa/culture-integration/craft.jpg	工作资料
website-demo/qa/culture-integration/design-lock.md	工作资料
website-demo/qa/culture-integration/ending.jpg	工作资料
website-demo/qa/culture-integration/felt.jpg	工作资料
website-demo/qa/culture-integration/journey-results.txt	工作资料
website-demo/qa/culture-integration/mountain.jpg	工作资料
website-demo/qa/culture-integration/pasture.jpg	工作资料
website-demo/qa/culture-integration/review.md	工作资料
website-demo/qa/culture-integration/rider.jpg	工作资料
website-demo/qa/culture-integration/snow.jpg	工作资料
website-demo/qa/culture-integration/tent.jpg	工作资料
website-demo/qa/culture-integration/timeline-results.txt	工作资料
website-demo/qa/culture-integration/timeline-test.mjs	工作资料
website-demo/qa/hoofwind/arrival.jpg	工作资料
website-demo/qa/hoofwind/grass.jpg	工作资料
website-demo/qa/hoofwind/horse.jpg	工作资料
website-demo/qa/hoofwind/sky.jpg	工作资料
website-demo/qa/hoofwind/tilt.jpg	工作资料
website-demo/qa/interaction-polish/before/culture-scene.js	工作资料
website-demo/qa/interaction-polish/before/culture-timeline.js	工作资料
website-demo/qa/interaction-polish/before/finale-scene.js	工作资料
website-demo/qa/interaction-polish/before/index.html	工作资料
website-demo/qa/interaction-polish/before/scene.js	工作资料
website-demo/qa/interaction-polish/before/snow-scene.js	工作资料
website-demo/qa/interaction-polish/before/style.css	工作资料
website-demo/qa/interaction-polish/design-lock.md	工作资料
website-demo/qa/interaction-polish/life-wipe.jpg	工作资料
website-demo/qa/interaction-polish/pasture.jpg	工作资料
website-demo/qa/interaction-polish/review.md	工作资料
website-demo/qa/interaction-polish/snow.jpg	工作资料
website-demo/qa/interaction-polish/wake-progress.jpg	工作资料
website-demo/qa/three-interactions/01-water-path.jpg	工作资料
website-demo/qa/three-interactions/02-hoof-answer.jpg	工作资料
website-demo/qa/three-interactions/03-mountain-trace.jpg	工作资料
website-demo/qa/three-interactions/04-trace-partial.jpg	工作资料
website-demo/qa/three-interactions/05-wake-handoff.jpg	工作资料
website-demo/qa/three-interactions/06-next-season.jpg	工作资料
website-demo/qa/three-interactions/07-river-inheritance.jpg	工作资料
website-demo/qa/three-interactions/08-button-next-season.jpg	工作资料
website-demo/qa/three-interactions/audio-notes.md	工作资料
website-demo/qa/three-interactions/audio-test.mjs	工作资料
website-demo/qa/three-interactions/journey-test.mjs	工作资料
website-demo/qa/three-interactions/review.md	工作资料
脚本细化提案_儿童展览版.md	工作资料
项目交接/课程与汇报/23页汇报口播稿_用户提供原文.md	工作资料
项目交接/课程与汇报/教师会议13条建议_用户提供原文.md	工作资料
项目交接/课程与汇报/课程团队作业及结课要求.png	工作资料
项目交接/调研报告/曲麻莱文旅交互影像与三维IP设计调研报告_精简修订版.docx	工作资料
项目交接/调研报告/曲麻莱文旅交互影像与三维IP设计调研报告_精简修订版.pdf	工作资料
黄河从这里出发_V2新增内容与资产清单.md	工作资料
黄河从这里出发_作业定位与基础脚本.md	工作资料
黄河从这里出发_原始主线与P0脚本对照.txt	工作资料
黄河从这里出发_完整故事脚本_V1.md	工作资料
黄河从这里出发_完整故事脚本_V2_文旅资源融入版.md	工作资料
```
