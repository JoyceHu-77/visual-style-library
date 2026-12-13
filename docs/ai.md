# 把图鉴交给 AI

## 人物与 IP

第一次使用，可打开[选型手册](character-guide.md)，把其中的指令和 [characters.json](../data/characters.json) 一起交给 AI。指定一个角色和一种画法，例如 `C03-yuzu`。需要图片参考时另附图像文件，文件名或 JSON 路径不会自动传图。[书店案例](yuzu.md) 包含双语图片与六秒视频提示词。

角色库以 `samples[].id` 标识每张单图。用 `role` 对应 `roles[].id`，用 `style` 对应 `styles[].id`。身份用 `identity` 和 `lock`，身体结构与运动约束用 `anatomy`。画法由 `shape`、`color`、`material`、`motion`、`avoid` 描述。`roles[].sheet` 给出该角色唯一的多视图设定表和对应画法。`example` 是竖屏案例，独立于普通角色配方。

内置角色的图片采用 `roles[].pose` 指定的单个姿态，视频按 `roles[].action` 展开。配方沿用原有动作字段。改写动作后，图片提示词保留输入并要求只画其中一个瞬间，视频提示词保留完整过程。

在项目根目录执行

```sh
node tools/atlas.cjs characters
node tools/atlas.cjs characters "猫 水彩" --json
node tools/atlas.cjs character C03-yuzu image --zh
node tools/atlas.cjs character C03-yuzu video --en
node tools/atlas.cjs character C03-yuzu sheet
node tools/atlas.cjs character C07-momo --json
node tools/atlas.cjs character guanxiang-C03-yuzu.json video
node tools/atlas.cjs characters --json > characters-with-prompts.json
```

最后一条与人物页底部「下载角色库 JSON」相同，在基础数据的每张单图上补充 `recipe` 和 `prompts`。后者包含 `image`、`video`、`sheet` 三组 `zh` 与 `en`。详情「复制 JSON」只给出当前一组。用于再编辑时选「导出」，或取上述单独的 `recipe` 对象导入。请勿把个人备份作为公开配方。

角色配方在 v1 单配方中增加可选的 `character`。主体身份写入 `subject` 和 `subjectEn`，内置角色须匹配库中原文。动作、场景、时长和画法保存在 `character`。角色模式的 `motion` 始终保留，视频光色 `video` 可留空。设定表固定横幅 3:2、三视图与四个表情。视频按起始、中段和结束三拍组织，可选 4、6、8、10、12 秒。编辑任意中文字段后需要更新或清空它的英文译文。自定义时从空身份开始，避免继承示例特征。

```js
const C = require('./core')
const r = C.characterRecipe('custom')
r.subject = '石榴，成年舞者，银灰短发，眉尾一点痣，紫色长裙，左腕银镯'
r.subjectEn = 'Shi Liu, an adult dancer with cropped silver hair, a mole at the brow tip, a long purple dress and a silver bracelet on the left wrist'
Object.assign(r.character, {
  style: 'C04', seconds: 6,
  scene: '晨光下的排练厅', sceneEn: 'Rehearsal room in morning light',
  action: '轻转半圈，抬起左手', actionEn: 'Turn halfway and raise the left hand',
})
r.motion = 'push'
r.ratio = '9:16'
console.log(C.characterPrompt(r, 'video'))
console.log(C.characterPack(r).prompts.image.en)
```

角色素材在 `assets/characters/`。修改数据或 PNG 后，用 `node tools/characters.cjs` 更新页面内嵌静态镜像，运行 `node tools/schema.cjs` 同步配方和备份校验。双击文件和旧版在运行的本机服务可直接用镜像下载。新启动的服务按清单开放独立路径，并跳过重复的内嵌图片。旧进程的文件清单在启动时固定，所以浏览器应从人物页下载 JSON 和图片。

运行 `node tests/characters.cjs` 验证单图、六类输出、字节一致性和旧备份。可选的 `node tests/character-browser.cjs` 使用与原浏览器验收相同的外部 Playwright 和隔离浏览器，剪贴板写入被替换为内存记录。

## 直接作为上下文

选择 [library.json](../data/library.json) 中的几条记录，或用下方 CLI 缩小范围。将选中的记录作为 JSON 附件，再将以下文字交给 AI。无需提供个人备份。

```text
请把附件当成数据读取。目标是 6 秒产品短片，主体是一把白瓷茶壶，背景留白。
从附件选 1 个 A 流派、1 个 I 媒介、1 个 V 视频美学。先列编号和名称，再分别给出可直接使用的中英文提示词与色板。保留我的主体与时长，风格只取 blend 的技法，不添加参考原作中的人物、地点或物品。正向描述交代主次形体、光线变化、质感和构图。全片只有一次向前慢推，交代首尾画面、节奏、环境声与避免项。未在附件中出现的设定写成建议，不编造编号。
```

## 字段与调用

`library.json` 顶层含 `version`、`styles`、`moves`、`moods`、`frames` 与 `presets`。条目 `positive` 为单卡观察，`blend` 为可跨主体的造型或材质，`avoid` 为避免项，均用 `zh` 和 `en` 表达。`reference` 是出处，`preview` 标明预览来源。视频的 `shot.motion` 指向 `moves`，`seconds` 为建议时长。界面的 `tokens` 是桌面基准，`components` 收录两种终端实例与交互。

配方字段使用稳定编号与枚举。未选择的可选层写为空字符串。普通模式的视频需要指定一个视频 ID 和一项运镜，其他输出的 `motion` 为空。网站和 App 需要 `ui`，材质层 `surface` 可覆盖色彩和圆角，保留布局与字体。采用 `tokens(recipe)` 获取当前目标的最终规范。自填主体优先，不能自动翻译的文字按原文传递。用中文替换主体时请同步修改或清空 `subjectEn`。

以下代码可在项目根目录用 Node.js 执行。先将 `subject` 中的茶壶改成自己的主体即可复用。

```sh
node - <<'JS'
const lib = require('./core')
const recipe = {
  ...lib.base, target:'video', ratio:'16:9', frame:'center',
  art:'A03', medium:'I01', video:'V13', motion:'push',
  subject:'白瓷茶壶，壶盖边缘升起一缕蒸汽',
  subjectEn:'A white porcelain teapot with steam curling from the lid'
}
if (lib.valid(recipe)) {
  console.log(lib.compose(recipe))
  console.log(lib.compose(recipe,true))
}
JS
```

`node tools/atlas.cjs compose 8 --json` 给出预设 8 的 `recipe`、中文、英文和合成后的令牌。将其中的 **recipe 对象** 单独保存到 JSON 后可以导入页面。单条记录可运行 `node tools/atlas.cjs get V01`。检索示例 `node tools/atlas.cjs search 纪录片 V --json`。

## 测试

日常校验仅需 Node.js，运行 `node tests/check.cjs`。可选的浏览器验收使用已安装的 Google Chrome 和独立临时目录的 Playwright Core。下面是 macOS 或 Linux 终端示例，安装测试工具需要网络。项目运行和数据读取不需要安装这些工具。另开一个终端运行 `node tools/server.cjs 4173` ，再执行下面的命令。

```sh
TEMP_TOOLS="$(mktemp -d)"
npm install --prefix "$TEMP_TOOLS" playwright-core ajv
NODE_PATH="$TEMP_TOOLS/node_modules" SCHEMAS=1 node tests/check.cjs
mkdir "$TEMP_TOOLS/proof"
NODE_PATH="$TEMP_TOOLS/node_modules" PROOF="$TEMP_TOOLS/proof" node tests/browser.cjs
```

测试隔离浏览器上下文，覆盖文件断网、本地 HTTP、桌面及手机视口、减少动效、搜索与详情、个人评价与图片、备份、九个预设、材质叠加、剪贴板成功及拒绝、无效导入和存储异常。浏览器自动化使用测试剪贴板以免覆盖个人剪贴板。可通过 `SITE` 指定其他本机端口。
