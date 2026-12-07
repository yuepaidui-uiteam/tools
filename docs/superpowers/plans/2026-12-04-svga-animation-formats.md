# 动画预览器多格式与 PNG 序列实施计划
> 执行要求：按任务逐项实施；先写失败测试，再实现；结束前运行验证。

**目标：** 在现有 `svga-preview.html` 中支持 Lottie、动画 GIF、动画 WebP 预览，并把完整帧序列导出为 PNG ZIP；保留 SVGA 行为。

**架构：** 各格式适配成统一帧源 `{ width, height, frameCount, frameDuration, renderFrame(index), dispose() }`。页面公共时间轴和导出流程只依赖帧源；Lottie/GIF/JSZip 从固定版本 CDN 懒加载，WebP 使用浏览器 `ImageDecoder`。文件不离开浏览器，不上传。

**技术：** 原生 HTML/JavaScript、Lottie Web、GIF 解码库、JSZip、WebCodecs、Node 测试、Playwright 浏览器测试。

**设计依据：** `docs/superpowers/specs/2026-12-04-svga-animation-formats-design.md`

## 全局约束

- 在 `G:\gpt\tools-github-sync` 的 `main` 分支直接修改；保留用户已有改动，不重置、不提交。
- 不新增本地 vendor 解码器；CDN 依赖必须固定版本、仅在需要时加载，加载失败应给出页面内错误。
- ZIP、JSON、图片及解码帧仅在浏览器内存处理；不得发起用户文件上传请求。
- SVGA 继续使用当前本地播放器与解析器；现有逐帧控件测试必须通过。
- 帧源在替换文件、出错及离开页面时释放 ImageBitmap、ImageDecoder、对象 URL 和播放器资源。

## 任务 1：先为统一帧时间轴和序列导出定义测试

**文件：** 新增 `tests/svga-animation-export.test.mjs`；如需纯逻辑模块则新增 `assets/tools/animation-frame-core.js`。

- [ ] 编写失败测试，覆盖帧索引边界、各帧时长/时间戳换算、帧序号文件名（`frame_0001.png`）及 ZIP 中帧数与文件顺序。
- [ ] 加入不调用网络、不读取真实用户文件的 fake frame source 与 ZIP stub，确保失败时进度/状态可恢复。
- [ ] 运行 `node tests/svga-animation-export.test.mjs`，确认新测试先失败。
- [ ] 实现最小公共帧工具/导出逻辑，让上述测试通过；避免把 DOM 和具体解码器耦合进纯逻辑。

## 任务 2：扩展页面交互并保住 SVGA 回归

**文件：** 修改 `svga-preview.html`；更新 `tests/svga-preview-frame-controls.test.ps1`；新增/更新页面结构测试。

- [ ] 先加测试要求文件选择支持 `.svga,.json,.lottie,.zip,.gif,.webp`、页面有“导出 PNG 序列 ZIP”按钮和进度状态，拖入继续可用；确认失败。
- [ ] 调整拖放提示、accept、错误/进度状态及导出按钮，保持现有布局、播放/暂停、上一帧/下一帧和时间轴标记。
- [ ] 引入统一的帧源状态，按加载新文件时先暂停并 dispose 旧帧源；成功后更新画布尺寸、帧数、帧率、时长与控制状态。
- [ ] 将 SVGA 映射到帧源适配层，但保持当前 SVGA.Parser/Player 渲染与原本逐帧精度。
- [ ] 运行现有 PowerShell 回归测试，修复断言或实现中确实造成的回归。

## 任务 3：Lottie JSON、`.lottie` 与 ZIP 支持

**文件：** 修改 `svga-preview.html`；新增 `tests/svga-lottie-loader.test.mjs` 或把可测解析逻辑放入 `assets/tools/animation-lottie-core.js`。

- [ ] 先测试扩展名/包内清单识别、单 JSON、含 `images/` 的 ZIP、`.lottie` 清单、多候选 JSON 选择、损坏包报错；确认失败。
- [ ] 固定并懒加载 Lottie Web 与 JSZip CDN 版本；加载失败只影响对应格式，不影响 SVGA。
- [ ] 用 JSZip 在内存读取 `.lottie`/`.zip`，关联相对路径图像资源；对多个动画候选显示可选择列表，不静默选择错误项。
- [ ] 以可逐帧调用的 Canvas renderer 渲染 Lottie，按原始帧率提供帧时间戳；处理内嵌及 ZIP 图片资源。
- [ ] 覆盖无效 JSON、缺失图片、CDN 失败和资源释放。

## 任务 4：GIF 与 WebP 逐帧预览

**文件：** 修改 `svga-preview.html`；新增/扩展 `tests/svga-animated-image.test.mjs`。

- [ ] 先测试 GIF 完整帧合成（局部帧、透明和 disposal）、按帧延时播放与 WebP 不支持时的明确信息；确认失败。
- [ ] 固定并懒加载 GIF 解码器 CDN；将 patch 合成为原尺寸完整帧，逐帧可 seek。
- [ ] WebP 使用 `ImageDecoder` 建立帧数/时间戳索引并读取完整帧；检测 API/格式不支持时说明浏览器限制，不退化成首帧导出。
- [ ] 播放、逐帧、切文件和出错时释放解码对象/帧位图。

## 任务 5：ZIP 导出与浏览器端端到端验证

**文件：** 修改 `svga-preview.html`、`tests/svga-animation-export.test.mjs`；必要时新增 `tests/svga-preview-multiformat.browser.mjs`。

- [ ] 先写集成断言：PNG 序列尺寸/透明保留、帧数一致、名称连续；导出过程中禁重复操作，结束后复原按钮。
- [ ] 加载 JSZip 后逐帧调用统一 `renderFrame`，将每帧以 `frame_0001.png` 命名加入 ZIP，并显示进度；处理取消/失败和临时资源清理。
- [ ] 为 GIF/WebP/Lottie 的渲染输出建立最小合成样本；若自动化环境无 CDN 网络，使用 stub 测试页面行为，并明确记录真实 CDN 联通未能实测，禁止把测试桩当成格式已验证。
- [ ] 运行所有新增 Node 测试、`tests/svga-preview-frame-controls.test.ps1`、相关格式测试以及可用的浏览器测试。
- [ ] 检查 git diff，确认无 vendor 解码库、无文件上传逻辑、无无关页面改动。

## 评审重点

- Lottie 的逐帧调用是否不会因播放器内部异步/帧率而导出重复帧。
- GIF disposal 和透明帧是否被合成为完整画布，避免 patch 帧错误。
- WebP 的时间戳和资源释放是否正确，且不支持时错误清晰。
- JSZip 对 `.lottie` manifest、多 JSON 和图片相对路径的候选解析是否正确。
- ZIP 导出是否保留 PNG alpha、按帧数产出且进度不会卡住；原有 SVGA 路径是否完整保留。

---

## 自检

- 覆盖设计目标、明确每项文件变更和测试命令。
- 实施顺序遵循测试先行；每个支持格式、包读取、错误路径和资源生命周期都有验证任务。
- CDN 与浏览器 API 的支持边界明确；不将离线或不支持环境误报为成功。
- 没有把浏览器处理扩大成服务器上传，也没有包含提交/发布。
