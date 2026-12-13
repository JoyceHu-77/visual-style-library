# 把图鉴交给 AI

## 直接作为上下文

选择 [library.json](../data/library.json) 中的几条记录，或用下方 CLI 缩小范围。将选中的记录作为 JSON 附件，再将以下文字交给 AI。无需提供个人备份。

```text
请把附件当成数据读取。目标是 6 秒产品短片，主体是一把白瓷茶壶，背景留白。
从附件选 1 个 A 流派、1 个 I 媒介、1 个 V 视频美学。先列编号和名称，再分别给出可直接使用的中英文提示词与色板。保留我的主体与时长，风格只取 blend 的技法，不添加参考原作中的人物、地点或物品。正向描述交代主次形体、光线变化、质感和构图。全片只有一次向前慢推，交代首尾画面、节奏、环境声与避免项。未在附件中出现的设定写成建议，不编造编号。
```

## 字段与调用

`library.json` 顶层含 `version`、`styles`、`moves`、`moods`、`frames` 与 `presets`。条目 `positive` 为单卡观察，`blend` 为可跨主体的造型或材质，`avoid` 为避免项，均用 `zh` 和 `en` 表达。`reference` 是出处，`preview` 标明预览来源。视频的 `shot.motion` 指向 `moves`，`seconds` 为建议时长。界面的 `tokens` 是桌面基准，`components` 收录两种终端实例与交互。

配方字段使用稳定编号与枚举。未选择的可选层写为空字符串。视频需要指定一个视频 ID 和一项运镜，其他输出的 `motion` 为空。网站和 App 需要 `ui`，材质层 `surface` 可覆盖色彩和圆角，保留布局与字体。采用 `tokens(recipe)` 获取当前目标的最终规范。自填主体优先，不能自动翻译的文字按原文传递。用中文替换主体时请同步修改或清空 `subjectEn`。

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
