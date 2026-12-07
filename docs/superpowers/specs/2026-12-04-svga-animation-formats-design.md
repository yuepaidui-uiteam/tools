# 动画预览器多格式与 PNG 序列设计

## 意图

在现有 `svga-preview.html` 中增加 Lottie、动画 GIF、动画 WebP 的预览与逐帧 PNG 序列导出；延续现有页面的拖放/选文件、时间轴和逐帧控件。PNG 序列统一下载为 ZIP。用户选择不把解码依赖放进项目的本地 vendor 目录。

## 目标

- 保留既有 SVGA 预览、文件信息、素材列表和逐帧控制，不回归。
- 支持 `.json` Lottie、`.lottie` 包，以及包含 Lottie JSON 和 `images/` 资源目录的 `.zip` 包。
- 支持动画 GIF 与动画 WebP 的播放、暂停、时间轴跳转和前后逐帧。
- 将当前动画完整逐帧渲染为透明背景 PNG，按连续序号命名，压缩成一个 ZIP 下载。
- 解析/渲染在浏览器中完成；选中的动画文件及 ZIP 内容不上传到服务器。解码/归档依赖通过固定版本 CDN 加载，不复制入本地项目；动画 WebP 使用浏览器的 WebCodecs `ImageDecoder` 能力，并在不可用时明确提示。

## 非目标

- 不改变 SVGA 现有解码器及动画行为。
- 不把用户文件发送到远程转换服务。
- 不导出 GIF/WebP/Lottie 或音频；只导出 PNG 序列 ZIP。
- 不把输出 PNG 序列重采样或改色；保留解码画布尺寸和透明度。

## 用户确认的范围

- 输入格式：`.svga`（现有）、Lottie `.json`、`.lottie`、包含 Lottie JSON 与图像资源的 `.zip`、动画 `.gif`、动画 `.webp`。
- Lottie 包内若包含多个动画 JSON/manifest 条目，显示选择项，不静默挑选错误动画；单个 JSON 可直接预览。
- 输出：ZIP 内按帧序号命名 PNG（如 `frame_0001.png`），由浏览器触发下载。
- 解码库由 CDN 提供，不保存在仓库的 vendor 文件中；输入文件仍在浏览器本地处理。

## 实现方案与取舍

1. **使用浏览器原生 API 加 CDN 解码/归档库（选定）**：Lottie 使用固定版本的 Lottie Web CDN；GIF 使用固定版本的 GIF 解码器 CDN；JSZip 由 CDN 加载用于读入 `.lottie`/`.zip` 并创建序列 ZIP；动画 WebP 使用 WebCodecs `ImageDecoder`。优点是不在仓库增加解码器/归档器文件，符合用户选择；缺点是首次使用依赖网络，WebP 受浏览器 `ImageDecoder` 支持情况影响，页面需检测并显示清晰错误。
2. **所有解码器随页面本地打包**：离线可用且版本稳定，但增加项目文件体积，和用户要求相反。
3. **远程转换服务**：可扩大格式兼容，但会上传用户素材并增加服务部署，不符合本地工具隐私边界。

## 交互与技术边界

- 文件选择器和拖放支持上列扩展名；按扩展名与内容特征共同识别，拒绝错误格式并在状态区说明原因。
- 所有格式统一映射为 `{ width, height, frameCount, frameDuration[], renderFrame(index) }` 的帧源接口，现有播放/暂停、时间轴、计数器和逐帧按钮消费同一接口；SVGA 适配现有渲染器。
- Lottie 使用可逐帧调用的 Canvas renderer，处理 JSON 内嵌资源；`.lottie` 和 ZIP 包由 CDN 版 JSZip 在内存解包，按包内相对路径关联 `images/` 文件。多个动画候选以文件名/manifest 名称列出。Lottie 按动画原始帧率取帧并导出。
- GIF 解码后按帧延时播放；透明、局部帧、帧处置按解码器给出的帧块信息合成到完整画布，确保每个导出的 PNG 是完整画面而非局部 patch。
- WebP 使用 `ImageDecoder` 取得帧数、时间戳、时长和完整帧；创建失败或格式不支持时提示浏览器能力不足，不回退为只导出首帧。
- 导出按帧顺序调用统一 `renderFrame`，每帧写入 ZIP 并更新进度。需防止重复点击；完成、失败和取消/切换文件时清理临时对象 URL、解码器和播放器状态。
- 使用 CDN 时固定版本号；CDN 加载失败须显示可理解错误，既有 SVGA 本地预览仍可使用。

## 验收

- SVGA 原有播放、时间轴和逐帧控制回归通过。
- 各新格式均能显示画布尺寸、帧数和帧率/时长；播放与前后逐帧一致。
- JSON Lottie、含图片资源的 `.lottie`、含 JSON 与 `images/` 的 ZIP 可预览；多 JSON 包可显式选择。
- GIF 与 WebP 的逐帧导出 PNG 数量与解码帧数相同，文件按顺序可打开，透明区域保留。
- CDN 不可用、WebP ImageDecoder 不支持、损坏 ZIP/动画 JSON 时显示错误而不破坏现有页面。
- 导出结果为可打开 ZIP，内含完整编号的 PNG 序列；进度结束后恢复页面交互。
