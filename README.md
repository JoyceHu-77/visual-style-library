# 观象 · Visual Style Library

一座可离线翻阅的中文风格图鉴。**解压后双击 [index.html](index.html)**，可搜索中英文名称、作者、风格编号、情绪或颜色。点图看大图与出处，点心形收藏，点 ＋ 带入组合台，点复制图标取得中文提示词。按 `/` 搜索，详情用方向键翻页，用 Esc 关闭。

| 图鉴 | 条目 | 可复用内容 |
|---|---:|---|
| A · 艺术流派 | 17 | 中西绘画、视觉结构、参考原作 |
| I · 图片插画 | 14 | 摄影用光、笔触、印刷、纸材与模型 |
| V · 电影视频 | 19 | 景别、镜头、起止、光线、剪辑与声音 |
| U · 网站与 App | 15 | 字体层级、配色、组件、布局、材质和交互 |
| C · 人物与 IP | 12 × 4 | 身份、造型、体态、镜头与 48 张可下载单图 |
| M · 极简与符号 | 16 | 造型 × 面部可见信息、姿态、材质与双语提示词 |

## 用姿态表现情绪

打开[极简与符号](index.html#characters/minimal)，按「造型」与「面部」交叉筛选。先试[极简火柴人](index.html#characters/minimal/M01)或[无五官剪纸人](index.html#characters/minimal/M05)，点「无五官怎么表达情绪」对比期待、失落与欢呼。选择一种姿态后，可改动作、场景，复制中英文单帧或 6 秒视频提示词，下载参考图与本例 JSON。

这里的样图和编辑独立于原角色与组合台。修改只在当前页面会话中保留，刷新前请下载单例 JSON。完整的[极简 JSON](data/minimal.json)只含内置样例，配合[选型与使用说明](docs/minimal.md)交给 AI 即可。

维护时编辑 `data/minimal.json` 中的样例字段，运行 `node tools/minimal.cjs` 重建提示词及离线镜像，再运行 `node tests/minimal.cjs`。可选的 `node tests/minimal-browser.cjs` 需要外部 Playwright Core 与 Chrome，默认断网验证本地文件。提供 `SITE=http://127.0.0.1:4173/` 可检查已启动的本机站点。

## 用一个角色试十二种画法

打开 [人物与 IP](index.html#characters)，点「四足猫」横看柚子的十二种造型，或从下拉框选同一种画法，并排比较人物、四足猫、拟人狗和机器人。想从成品参考开始，可直接看 [柚子与窗外的银杏叶](index.html#characters/yuzu-window)，下载竖屏首帧，复制中文或英文的六秒视频提示词。

| 林夏 · 写实摄影 | 柚子 · 动漫赛璐璐 | 麦麦 · 电影感 3D | 豆灯 · 针毡毛绒 |
|---|---|---|---|
| ![林夏](assets/characters/C01-lin.png) | ![柚子](assets/characters/C03-yuzu.png) | ![麦麦](assets/characters/C07-momo.png) | ![豆灯](assets/characters/C09-dodo.png) |

- 点样张看大图，用两侧箭头切换画法。详情可复制图片、视频和设定表三类双语提示词，或复制含六段提示词的单组 JSON。「导出」保存可重新导入的配方。收藏和命名配方都在「我的」，旧版个人备份仍可导入。请在新版中恢复含角色的备份。
- 点「自定义角色」从空白身份开始。填写姓名、体态、脸、标志色、服饰和不能改变的细节。在「编辑动作、场景与镜头」中单独改动作、画幅和运镜。改写内置身份会切换到自定义，清除示例动作与场景。中文字段变化后，对应英文会清空。留空时沿用原文。
- 选「带入组合台」可叠加原有流派、媒介、情绪和光色。角色模式套用或复制预设时保留身份与动作，重置只重置组合参数。角色预览显示对应的静态参考或自填描述，画法切换不会实时生成图片。点「退出角色模式」回到普通组合。
- 所有角色图均为原创角色的 AI 预生成示例。按生成工具支持的输入类型使用角色设定表或单图。多视图适合核对特征，视频首帧应选单幅画面。逐次检查比例和标志，模型可能产生差异。本工具不调用生成服务。

[选型手册与给 AI 的指令](docs/character-guide.md) · [首帧示例与双语提示词](docs/yuzu.md) · [人物数据](data/characters.json) · [配方与命令行](docs/ai.md#人物与-ip)

## 从一把红伞开始

![雨桥三联画，预生成的 AI 样张](assets/triptych.png)

在「组合台 → 预设画廊」试用同景三种画法。图中的细节和纹理来自预生成的 AI 样张。可以单独放大、复制中英文或套用配方。[完整三联画指令](docs/triptych.md) · **[一把红伞，四种输出](docs/rain-bridge.md)** 收录图片、六秒视频、响应式网站和 App 的独立指令。

可直接复制给图像模型的示例

```text
4:5 竖幅。初夏细雨，一座木拱桥从左下斜跨河面。右侧三分线上，一名行人撑一把朱红纸伞向右走。靛蓝远岸有松树、低屋与一层薄雾。借浮世绘的平面轮廓与墨线套印安排形体，五层剪纸呈现和纸纤维，切边精确，左上柔光在纸层间留下细影。水面用横向短纸条组织，天空留白。仅伞使用朱红色。避免文字、印章、额外人物和塑料反光。
```

另有六组创作预设，示例依次为 Still. 水墨阅读站、ORBIT 拼贴科普片、暮帆旅行慢镜头、DAY 07 打卡 App、PULSE 音乐播放器、LIMEN 品牌海报。普通模式切换预设会整体替换组合。预览下方可放大原预设参考。

![六个预设的预生成 AI 样张](assets/examples.png)

## 如何组合

1. 先选输出。图片与视频可附加图文排版。视频仅选一种运镜。网站与 App 的配图、界面布局、表面材质分开控制。例子是选「便当网格」，再将「叠加材质」设为「玻璃拟态」。
2. 调整流派、媒介、情绪光影、构图与画幅。修改中文主体会清空旧英文，按需展开「英文主体」填写译文。未填时两种提示词共用已填写的主体原文，离线版不做机器翻译。
3. 切换中文或 EN，复制提示词。点色样复制 HEX。界面方案可复制令牌。可命名保存、从「我的」恢复，或导出单个配方。剪贴板被拒时使用弹出的手动复制框。
4. 选择卡片只更新对应层。切换输出可以保留已有图像层、电影光色或排版。需要从头探索时点「重置」。切换用途后请检查自行编写的主体中有无旧指令。

**模拟范围**　程序在本机按固定雨桥场景分层绘制远岸、桥面、前景，近似比较造型、纹理、色彩与光照。输入主体只修改文字。视频用图层位移、缩放、亮度或图形动画预演，卡片以静帧模拟，声音是提示词建议，不播放音频。可播放、暂停，系统启用减少动态效果时默认静止。界面为简化的 HTML/CSS 控件演示，缩放以适配预览框，实际尺寸以令牌为准。预生成样张用于对照。不会调用生成服务或输出成品影片。

## 个人资料与迁移

在详情「我的评价」填写喜欢之处、想保留的细节、URL、时间码，并可选本地 JPG/PNG（原图最多 5 MB，存为最长边 360px 的 JPEG）。记得点击保存。网址仅作为文本记录。笔记和参考图不会进入单卡复制、组合提示词、配方文件或静态库。

- 配方，包括自填主体，保存在本浏览器的本地存储。已命名的同名配方替换前会询问，最多 200 条。最近打开的组合另存为工作草稿。
- 「我的 → 导出个人备份」含收藏、评价、参考小图和已命名配方，**包含私密信息，勿直接分享给模型**。导入时须确认整体替换这些资料，不合并，当前草稿不变。仅需分享单条配方时请从组合台导出。
- 文件、站点、端口与浏览器之间存储通常不互通。浏览器清理、无痕窗口退出或移动文件可能使记录丢失。存储禁用或超出配额时应在离开前导出备份。建议用同一回环地址长期使用。单配方导入上限 20 KB，个人备份 7 MB，拒绝未知字段、版本、非法 ID 等。

## 启动与 AI 读取

只读图鉴无需安装依赖。若希望稳定保留浏览器资料，已安装 Node.js 20+ 的环境可双击 macOS 的 `启动.command`，或在项目目录运行以下命令。服务只绑定回环地址并按清单公开页面、图像和数据文件。

```sh
node tools/server.cjs 4173
```

访问 [本机图鉴](http://127.0.0.1:4173/)，终端按 Ctrl+C 停止。端口被占用可换成 4174。无需网络、模型、账号或密钥。仅主动打开参考出处才会访问外部站点。

将 [library.json](data/library.json) 或导出的单配方作为数据交给能读取文件的 AI。优先阅读 [AI 调用指南](docs/ai.md)。浏览器和命令行直接共用 `core.js`。

```sh
node tools/atlas.cjs search 水墨
node tools/atlas.cjs search film V --json
node tools/atlas.cjs get A01 --en
node tools/atlas.cjs presets
node tools/atlas.cjs compose 1
node tools/atlas.cjs compose 8 --json
node tools/atlas.cjs compose guanxiang-recipe-v1.json --zh
node tools/atlas.cjs characters 柚子
node tools/atlas.cjs character C03-yuzu video --en
node tools/atlas.cjs characters --json
```

## 添加风格与验证

1. 在 `data/library.json` 的 `styles` 复制同类记录，分配未用的 A/I/V/U 两位编号。保持既有 ID 稳定。提供双语名称、检索词、特征、组合技法、情绪、应用场景、出处、五色 HEX、正向词与避免项。视频补齐 `shot`，UI 补齐 `tokens`、`components`。
2. 有可用授权的图例放入 `assets/编号.webp`，记录来源。UI 需在 `view.js` 的演示列表与样式表中添加对应预览。新笔触和运镜可扩展 `scene.js`、`style.css`。必要时在 `core.js` 扩展可叠加材质。
3. 运行 `node tools/build.cjs` 更新供双击读取的静态镜像，运行 `node tools/schema.cjs` 更新枚举，再执行 `node tests/check.cjs`。不要直接修改 `data/library.js`。浏览器验收见 [测试说明](docs/ai.md#测试)。
4. JSON Schema 使用 Draft 7。分别见 [图鉴](data/library.schema.json)、[单配方](data/recipe.schema.json)、[个人备份](data/profile.schema.json)。扩展结构时同步更新 schema 生成器并考虑版本兼容。

## 参考与授权

- [图例出处与许可清单](docs/sources.md)逐条标明来源。公版数字图像来自 [大都会艺术博物馆开放计划](https://www.metmuseum.org/about-the-met/policies-and-documents/open-access) 及[克利夫兰美术馆的莫奈《睡莲》](https://www.clevelandart.org/art/1960.81)。[广重《大桥安宅骤雨》](https://www.metmuseum.org/art/collection/search/37386)可与[本地公版图](assets/bridge.webp)对照。
- 其余绘画、摄影和电影风格卡用预生成 AI 样张，界面和动态图形为本项目编写的示意。参考作品、作者与产品只作为学习线索，外链作品的权利归原权利人。CC0 标记只针对逐项注明的博物馆素材。字体使用系统回退，本项目不附第三方字体文件。
- 延伸阅读包括 [MoMA 艺术词条](https://www.moma.org/collection/terms/)、[大都会印象派专题](https://www.metmuseum.org/essays/impressionism-art-and-modernity)、[法国现实主义专题](https://www.metmuseum.org/essays/nineteenth-century-french-realism) 与 [NN/g 扁平化界面文章](https://www.nngroup.com/articles/flat-design/)。
- 组织方式参考 [handraw-style](https://github.com/yang0/handraw-style) 的编号图鉴、[fxi-camera-moves](https://github.com/fueledximagination/fxi-camera-moves) 的镜头描述结构、[UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) 的设计规范组织和 [HunyuanVideo 1.5](https://github.com/Tencent-Hunyuan/HunyuanVideo-1.5) 的运镜分类。数据、指令和代码独立编写。
