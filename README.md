# 工具集市（Next.js + Cloudflare Pages + R2）

一个独立品牌的在线工具站：静态导航首页 + 每个工具独立 URL + 浏览器本地处理 + R2 承载大体积 WASM/模型。**品牌、配色、文案、图标均为原创**，与任何同类站点明显区分，降低侵权风险。

**视觉风格**：科技蓝紫主题（靛蓝 #4f46e5 + 青色 #06b6d4）——双层导航（原创 logo「工具集市」）、蓝紫渐变 Banner + 搜索框 + 热门标签、蓝紫青彩色图标的横向工具卡片。核心样式在 `app/globals.css`，首页结构在 `components/ToolBrowser.tsx`，图标配色在 `components/ToolIcon.tsx`。

**当前规模**：共 **366 个工具**，10 个分类（PDF/图片/文字/程序员/日常/音视频/趣味/对照表等），全部静态生成独立页面并写入 sitemap。**366 个工具全部有真实可用实现**（100%），不再有"建设中"占位页。

**引擎架构**：用配置驱动的通用引擎批量覆盖，而不是为每个工具写一个组件。

| 引擎 | 组件 / 映射 | 覆盖能力 |
|---|---|---|
| 通用文本编码计算 | `lib/toolLogic.ts` + `lib/genericMap.ts` + `GenericTool.tsx` | JSON/Base64/URL/哈希/去重/统计/进制/中文大写/时间戳等 ~128 个 |
| 对照表数据 | `lib/refData.ts` + `DataTable.tsx` | HTTP 码/ASCII/MIME/端口/键盘符号/Office 快捷键/纸张克重/尺码/历代皇帝/五十音/GB2312/Android 权限等 39 个 |
| 打印纸生成器 | `components/tools/PrintSheet.tsx` + `lib/printMap.ts` | 田字格/米字格/点阵/作文纸/横线本/课表/日历/各类证明申请单/食品标签等 35 个，SVG 生成 + 打印 + 导出 HTML |
| 图片处理 | `components/tools/ImageTool.tsx` + `lib/imageMap.ts` | Canvas 格式转换/旋转/镜像/裁剪/分割/圆形/圆角/边框/水印/拼接/锐化/马赛克/黑白等 53 个 |
| PDF 处理 | `components/tools/PdfTool.tsx` + `lib/pdfMap.ts` | pdf-lib 拆分/旋转/提取/水印/页码/裁剪/插页/删页/重排/缩放/签名/遮蔽/元数据/图片转PDF/文本转PDF 等 51 个 |
| 音频处理 | `components/tools/AudioTool.tsx` + `lib/audioMap.ts` | Web Audio 裁剪/倒放/循环/拼接/混音/音量/淡入淡出/变速/转WAV/波形显示 26 个 |
| 视频处理 | `components/tools/VideoTool.tsx` + `lib/videoMap.ts` | FFmpeg.wasm 转码/提音轨/压缩/旋转/倒放/变速/转GIF/镜像/去水印 19 个（需 R2 部署核心） |
| 证件照 / 录屏 | `IdPhotoTool.tsx` / `ScreenRecordTool.tsx` | Canvas 证件照排版换底 / 浏览器原生屏幕录制 |

**工具实现架构**（`components/tools/ToolRenderer.tsx` 按优先级分发）：
1. 专用组件（9 个，如 JsonFormat、ImageCompress）
2. 对照表 `DataTable`（数据见 `lib/refData.ts`）
3. 图片处理 `ImageTool`（Canvas，见 `lib/imageMap.ts`）
4. PDF 处理 `PdfTool`（pdf-lib，见 `lib/pdfMap.ts`）
5. 通用文本/编码/计算 `GenericTool`（约 128 个，配置见 `lib/genericMap.ts`，逻辑见 `lib/toolLogic.ts`）
6. 占位页 `PlannedTool`

**SEO / AdSense 基建**：每个工具页含独立 title/description/keywords、canonical、Open Graph、JSON-LD（WebApplication + FAQPage）、面包屑、原创说明与 FAQ 内容；首页 WebSite + SearchAction 结构化数据；独立「关于/隐私政策/联系我们」页面（AdSense 审核要求）；页脚导航；sitemap 收录全部页面。搜索流量是这类站的核心，工具和文章互相导流。

## 技术栈

- **Next.js App Router**，`output: 'export'` 纯静态导出
- `generateStaticParams` 为每个工具生成独立静态页，`generateMetadata` 生成独立 title/description/keywords
- 自动产出 `sitemap.xml`、`robots.txt`
- **Cloudflare Pages** 托管静态文件 + CDN
- **Cloudflare R2** 存放大体积 WASM / AI 模型，按需跨域懒加载

## 本地开发

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # 产物在 out/ 目录
npm run typecheck
```

构建后 `out/` 就是可直接部署的纯静态站点，无任何服务端依赖。

## 部署到 Cloudflare

本站是 Next.js 静态导出（`output: 'export'`），产物在 `out/`，纯静态无服务端逻辑。
Cloudflare 上有两条路都可用，选一条即可。

### 方案 A：Cloudflare Pages（推荐）

Pages 无 deploy 命令、无 Worker 运行时额度、最省心。

**1. 推代码到 GitHub**

```bash
git remote add origin https://github.com/<你的账号>/<仓库名>.git
git push -u origin main
```

仓库 **public** 或 **private** 都可以：public 仓库 Cloudflare 连接时直接能选中；
private 需先在 Dashboard → Settings → Applications 里授权 GitHub App。

**2. 创建 Pages 项目**

Workers & Pages → Create → **Pages**（不是 Workers）→ **Connect to Git** → 选中仓库。

**3. 构建设置**

| 项 | 值 |
|---|---|
| Framework preset | **None** |
| Build command | `npm run build` |
| Build output directory | `out` |

> Framework preset 选 **None**：Next.js 预设会让 Cloudflare 走 SSR（Workers 运行时），
> 本站不需要服务端。选错会部署出空站。

**4. 环境变量**

| 变量 | 值 |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://<项目名>.pages.dev` |
| `NEXT_PUBLIC_R2_DOMAIN` | 留空 |
| `NEXT_PUBLIC_BASE_PATH` | 留空 |

**5. 部署**：Save and Deploy。之后每次 `git push` 自动重建。

### 方案 B：Cloudflare Workers 静态资源

若已经建了 Workers 项目（或更想用 `*.workers.dev` 域名），根目录的 `wrangler.jsonc`
已声明把 `out/` 作为静态资源部署，**直接复用现有项目即可，无需重建**。

Dashboard 设置：

| 项 | 值 |
|---|---|
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

`wrangler.jsonc` 里的 `assets.directory` 指向 `./out`，wrangler 会跳过
「检测到 Next.js → 跑 @opennextjs/cloudflare migrate」的自动流程，直接上传静态文件。

> ⚠️ **为什么必须保留 `wrangler.jsonc`**：没有它，wrangler 会检测到 `next` 依赖，
> 自动启用 OpenNext SSR 适配器并执行 `@opennextjs/cloudflare migrate`。而
> `output: 'export'` 不生成 `.next/standalone/`，OpenNext 必然报
> `ENOENT: .../.next/standalone/.next/server/pages-manifest.json`。
> 有 `wrangler.jsonc` 就没有这个问题。

### 两种方案的差异

| | Pages | Workers 静态资源 |
|---|---|---|
| 域名 | `<项目名>.pages.dev` | `<worker名>.<账号子域>.workers.dev` |
| 服务端运行时 | 无 | 无（纯静态资源 Worker） |
| Worker 请求额度 | 不计 | 计（但静态资源命中缓存，量很小） |
| 需要 deploy 命令 | 否 | 是（`npx wrangler deploy`） |

### Node 版本

仓库根目录的 `.node-version`（22）与 `package.json` 的 `engines.node`（`>=22.19.0`）已声明，
Cloudflare 会自动识别。若构建报 Node 版本错误，在环境变量加 `NODE_VERSION=22`。

> Node 22 是硬要求：新版 wrangler 要求 `>=22.19.0`，Node 20 下会报
> `zstd: createZstdDecompress.bind undefined`。

### 验证

- 打开 `https://<项目名>.pages.dev/tools/text2voice/`，确认 TTS 工具页面正常渲染。
- 打开 `https://<项目名>.pages.dev/sitemap.xml`，确认 URL 前缀是 `NEXT_PUBLIC_SITE_URL` 对应域名。
- 随便打开一个工具页，确认 JS 正常加载（本站工具全靠客户端 JS 处理）。

> 之所以用 `output: 'export'` + `out` 目录，而不是 Cloudflare 默认的 Next.js SSR 适配：本站工具全在浏览器本地运行，不需要服务端，纯静态更快更省事，也避开 Node 兼容性坑。

## 语音代理 Worker（可选，独立部署）

`worker/` 目录下是一个独立的 Cloudflare Worker，与 Pages 项目**无关**，不参与 Pages 构建，
也不需要部署才能让站点正常工作。

它的作用是解除「文字转语音」工具的浏览器限制：微软 Edge 朗读服务在握手时校验
User-Agent 必须同时含 `Mozilla/` 与 `Edg`，浏览器无法伪造该标识，因此 Chrome /
Safari / Firefox 直连会被 403。部署这个 Worker 后，前端在非 Edge 浏览器下改走
代理，由代理在出站时替换 UA。

部署（Dashboard 方式）：

1. Cloudflare Dashboard → Workers & Pages → Create → **Worker**（注意不是 Pages）
2. 把 `worker/tts-proxy.js` 的内容粘贴进「编辑代码」→ Deploy
3. 在 Pages 项目的环境变量里加 `NEXT_PUBLIC_TTS_PROXY` = `https://<你的worker>.workers.dev`
4. 重新部署 Pages

不部署也不影响使用——只是非 Edge 浏览器下 TTS 工具会提示改用 Edge。

命令行方式（需要 Node ≥ 22.19）：

```bash
cd worker && npx wrangler deploy
```

## 部署到 GitHub Pages（备选）

若不使用 Cloudflare，GitHub Pages 也可托管本站产物：

```bash
NEXT_PUBLIC_SITE_URL=https://<账号>.github.io NEXT_PUBLIC_BASE_PATH=/<仓库名> npm run build
```

`NEXT_PUBLIC_BASE_PATH` 必须是子路径，否则 `_next/` 静态资源和站内链接会 404。
推送产物到 `gh-pages` 分支：

```bash
git subtree push --prefix out origin gh-pages
```

再在仓库 Settings → Pages → Source 选 `gh-pages` 分支 / root。

## R2 大文件（WASM / AI 模型）

图片 OCR、AI 抠图、FFmpeg 视频压缩这类工具，模型体积从几 MB 到几十 MB，不应打进 JS bundle。做法：

1. 创建 R2 bucket（如 `toolbox-assets`），按 `lib/tools.ts` 里的 `r2Asset` 路径上传文件，例如：
   ```
   models/ocr/tesseract-core.wasm
   wasm/ffmpeg/ffmpeg-core.wasm
   ```
2. 给 bucket 绑定自定义域名（Settings → Custom domains），如 `assets.your-domain.com`。
   - 必须用自定义域名，**不要用** `*.r2.dev` 作为生产域（有速率限制）。
3. 给该域名配 CORS，可参考 `public/r2-cors.json`，把 AllowedOrigins 改成你的站点域名。浏览器跨域加载 WASM/模型必须有 CORS，否则 `WebAssembly.instantiateStreaming` 失败。
4. 在 `.env` 里设置 `NEXT_PUBLIC_R2_DOMAIN`，代码里用 `lib/site.ts` 的 `r2Url(key)` 拿到完整地址。
5. 工具组件内按需 `fetch(r2Url(key))` 并展示加载进度，加载完再实例化。

## 部署 FFmpeg 核心到 R2（视频工具）

19 个视频工具依赖 FFmpeg.wasm。未配置 R2 时这些工具页会显示明确提示，其余 347 个工具不受影响。

1. 从 ffmpegwasm 官方 release 下载 `@ffmpeg/core`（单线程版，约 30MB）：
   ```
   npm pack @ffmpeg/core@0.12.6
   tar -xzf ffmpeg-core-0.12.6.tgz
   ```
2. 把 `package/dist/umd/ffmpeg-core.js` 和 `ffmpeg-core.wasm` 上传到 R2 的 `ffmpeg/` 目录：
   ```
   ffmpeg/ffmpeg-core.js
   ffmpeg/ffmpeg-core.wasm
   ```
   代码里 `VideoTool.tsx` 用 `r2Url('ffmpeg/ffmpeg-core.js')` 和 `r2Url('ffmpeg/ffmpeg-core.wasm')` 定位。
3. **必须走自定义域名**（不要用 `r2.dev`），并按 `public/r2-cors.json` 配好 CORS：
   - AllowedOrigins 填你的站点域名
   - AllowedMethods 至少含 `GET, HEAD`
   - AllowedHeaders 填 `*`
4. 设置环境变量后重新构建：
   ```
   NEXT_PUBLIC_R2_DOMAIN=https://assets.your-domain.com npm run build
   ```
5. 验证：打开 `/tools/s2mp4/`，上传一个短视频，能看到「FFmpeg 核心」提示消失并开始转码即成功。

CORS 配错的典型症状是 `SharedArrayBuffer is not defined` 或 `fetch failed`，先查这一项。

## 文章模块

文章存在 `content/posts/*.md`，静态生成，与工具站共用一套导航和部署。

**发文流程（推荐用一键命令）：**
1. `npm run post -- "文章标题"` —— 自动在 `content/posts/` 生成 `当天日期-标题.md`，frontmatter（`title / date / description / tags`）和正文骨架都填好，直接编辑正文即可。
2. `npm run dev` 打开 `/blog/当天日期-标题` 本地预览。
3. `git push` → Cloudflare Pages 自动构建，文章页与 sitemap 一起更新。

也可以手动新建：`content/posts/xxx.md`，顶部写 frontmatter，下面是 Markdown 正文。

`lib/posts.ts` 负责读取解析（gray-matter 解析头部 + 已装的 marked 渲染正文），文章列表 `/blog`、详情 `/blog/[slug]`、sitemap 都从它读。新增文章无需改任何代码，重新 build 即自动收录。

> 文件式的代价是必须 commit 才发布。若以后要像公众号后台那样在网页里写、带草稿预览，需改用 Nuxt Studio 或 Headless CMS（Sanity 免费版够用），但那会引入服务端，失去纯静态导出的简单性。

## 新增一个工具（重要）

全站是数据驱动的，加工具只需两步：

1. **`lib/tools.ts`** 注册表加一条记录，填 `slug / name / description / category / icon / keywords / status`。
2. 若要真实功能：在 **`components/tools/ToolRenderer.tsx`** 的 `registry` 里加 `slug -> 组件`，并新建对应组件文件（放在 `components/tools/`）。参考现有 `JsonFormat.tsx`、`ImageCompress.tsx`（本地处理）和 `PdfMerge.tsx`（动态 import 第三方库）。

`generateStaticParams`、`sitemap`、首页分类、搜索都会自动包含新工具，重新 build 即可。

- `status: 'ready'` → 显示真实工具
- `status: 'planned'` → 显示占位页（URL 和 SEO 已就绪）

### 优先复用现有引擎

多数需求不需要新写组件，先看有没有现成引擎能覆盖：

| 需求 | 做法 |
|---|---|
| 文本/编码/计算类 | 在 `lib/toolLogic.ts` 加一个 `case`，在 `lib/genericMap.ts` 给 slug 配 actions |
| 查表类 | 在 `lib/refData.ts` 加一条数据，slug 自动匹配 |
| 打印纸/表格/证明 | 在 `lib/printMap.ts` 加一条配置，指定 kind + rows/cols/headers/fields |
| 图片处理 | 在 `lib/imageMap.ts` 加 slug → 已有 op；需要新算法才改 `ImageTool.tsx` |
| PDF 操作 | 在 `lib/pdfMap.ts` 加 slug → 已有 op；需要新算法才改 `PdfTool.tsx` |
| 音频操作 | 在 `lib/audioMap.ts` 加 slug → 已有 op；需要新算法才改 `AudioTool.tsx` |
| 视频操作 | 在 `lib/videoMap.ts` 加 slug → 已有 op（依赖 R2 的 FFmpeg 核心） |

只有现有 op 都不匹配时才新建组件文件，然后在 `ToolRenderer.tsx` 的 `registry` 注册。

## 目录结构

```
app/
  page.tsx                  首页（分类导航 + 搜索）
  tools/[slug]/page.tsx     工具详情页，静态生成 + SEO
  about / privacy / contact 合规页（AdSense 审核要求）
  sitemap.ts / robots.ts    自动生成的 SEO 文件
  layout.tsx / globals.css
  icon.svg / favicon.ico / apple-icon.png   站点图标（Next.js 文件约定，自动注入 head）
components/
  ToolBrowser.tsx           首页搜索与分类过滤（客户端）
  ToolCard.tsx / ToolIcon.tsx
  tools/
    ToolRenderer.tsx        slug -> 引擎分发（专用组件 → 对照表 → 打印纸 → 图片 → PDF → 音频 → 视频 → 通用 → 占位）
    PlannedTool.tsx         占位页
    JsonFormat / Base64Tool / ImageCompress / QrcodeTool /
    TextCounter / Md2Html / UrlEncode / TimestampTool / PdfMerge
    GenericTool.tsx         通用文本/编码/计算引擎
    DataTable.tsx           对照表展示引擎
    PrintSheet.tsx          打印纸/表格/证明生成引擎
    ImageTool.tsx           图片处理引擎（Canvas）
    PdfTool.tsx             PDF 处理引擎（pdf-lib）
    AudioTool.tsx           音频处理引擎（Web Audio）
    VideoTool.tsx           视频处理引擎（FFmpeg.wasm）
    IdPhotoTool.tsx         证件照制作
    ScreenRecordTool.tsx    屏幕录制
lib/
  tools.ts                  工具注册表（单一数据源）
  site.ts                   站点常量 + r2Url()
  toolLogic.ts              通用转换逻辑库
  genericMap.ts             slug -> 通用引擎配置
  refData.ts                对照表数据
  printMap.ts               slug -> 打印纸配置
  imageMap.ts               slug -> 图片操作配置
  pdfMap.ts                 slug -> PDF 操作配置
  audioMap.ts               slug -> 音频操作配置
  videoMap.ts               slug -> 视频操作配置
  posts.ts                  文章读取解析
content/posts/              文章 Markdown
public/
  r2-cors.json              R2 CORS 配置参考
scripts/
  new-post.mjs              一键建稿脚本（npm run post）
  gen-icons.py              生成 favicon.ico / apple-icon.png（改配色后重跑）
```

## 备注

- 图标用 `lucide-react`，在 `components/ToolIcon.tsx` 做名字到组件的映射（若构建提示缺图标，补一条映射即可）。
- 域名改动只需改 `lib/site.ts` 或环境变量。
