# MAL · Our Days

一个用于记录相识时长、生日与回忆归档的轻量静态 PWA。

主站基于 React 19、TypeScript、Vite 和 Tailwind CSS 4，采用 Liquid Glass 交互，支持阴历 / 阳历生日倒计时、回忆时间线、天气、每日一言、音乐播放器、离线访问与主屏安装。

线上地址：[mlforever.cn](https://mlforever.cn)

## 功能

- 相识纪念日实时计时，支持天、小时、分钟和秒。
- 点击人物名字查看下一次生日倒计时。
- 支持阳历、阴历生日以及闰月年份。
- 按日期自动分组的回忆时间线。
- 缓存优先天气：先显示缓存或默认城市，再后台更新。
- 每日一言与可最小化音乐播放器。
- Liquid Glass 控件、可展开的时间线弹窗和品牌启动动画。
- 响应式布局，兼容桌面、移动端和矮屏设备。
- PWA 主屏安装、离线主页壳和版本化资源缓存。
- `prefers-reduced-motion` 与无 `backdrop-filter` 环境降级。

## 快速开始

使用 Node.js 24 和 npm，在仓库根目录执行以下命令。

```bash
npm ci
npm run dev
```

开发服务器默认使用 `http://localhost:5173/`。开发模式不注册离线缓存。使用下面的命令测试生产版本。

```bash
npm test
npm run build
npm run preview
```

打开 `http://localhost:4173/`。首次进入可滑动开启并尝试播放音乐，或点击「跳过」静音进入。当前标签页会记住选择，天气旁的回转箭头可以重播开场。点击名字或拖动下方选项切换生日，轻点背景产生水波，双击触发爱心。

### 动效与性能

- 使用 [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass/tree/eb79ea775ff7f099145a2731c4468dc756337fbf) 的 React 组件与 WebGL2 引擎。上游文件及 MIT 授权保存在 `src/components/liquid-glass/`。动效参数和页面配色由主站组件传入。
- 触控设备优先均衡模式。连续多次交互帧率偏低时减少粒子和自定义动画，精简模式下计时卡与进度条使用普通控件。系统减少动态效果或缺少 WebGL2 时也会降级。
- 音频可视化依赖 Web Audio。设备倾斜视差只在浏览器已经允许传感器事件时生效，未授权时仍可通过触控或鼠标移动感受视差。

## 配置

主页数据集中在 [`src/config/site.ts`](src/config/site.ts)。生日使用设备的本地日期，相识时长从配置指定的本地时间起算。可在 `milestones` 里补充相识天数彩蛋。

```javascript
const CONFIG = {
  mainTargetDate: '2025-06-07T02:21:00',
  people: [
    { key: 'mikasa', name: 'Mikasa', birthMonth: 4, birthDay: 11, isLunar: false },
    { key: 'linlin', name: '琳琳', birthMonth: 6, birthDay: 19, isLunar: true },
  ],
  backgrounds: {
    desktop: 'image/pc.jpg',
    mobile: 'image/m.jpg',
  },
  footer: {
    description: 'This website is a gift for you — to celebrate our meeting.',
    copyright: '© 2025–2026 Mikasa & Linlin. All Rights Reserved.',
  },
  app: {
    defaultWeatherCity: {
      name: '杭州市',
      latitude: 30.2741,
      longitude: 120.1551,
    },
    enableInstallPrompt: true,
    weatherCacheMinutes: 30,
    locationCacheDays: 7,
    geoIpTimeoutMs: 1200,
  },
};
```

`isLunar: true` 表示阴历生日，`false` 表示阳历生日。

## 添加回忆归档

1. 在 `archives/<year>/` 创建独立纪念页面。
2. 将该页面所需的图片、脚本和音乐放进同一归档目录。
3. 在 `src/config/site.ts` 的 `GALLERY_CONFIG` 中注册：

```javascript
const GALLERY_CONFIG = [
  {
    date: '2025-06-07',
    title: '愿你拥有搞砸一些事的勇气',
    description: '这是我们故事的开始，也是一切美好的起点。',
    imageUrl: 'image/m.jpg',
    pageUrl: 'archives/2025/index.html',
  },
  {
    date: '2026-06-07',
    title: '第二年的故事',
    description: '继续记录值得回看的时刻。',
    imageUrl: 'image/pc.jpg',
    pageUrl: 'archives/2026/index.html',
  },
];
```

年份统一由 `date` 派生，不需要额外填写 `year`。

> 归档生日页以 `archives/<year>/` 为维护入口。根目录的 `css/birthday.css` 和 `js/birthday.js` 是旧版副本。

## 项目结构

| 位置 | 用途 |
| --- | --- |
| `src/main.tsx` | 主站入口、天气工具栏、每日一言与安装入口 |
| `src/features/` | 开场、计时器、播放器与回忆时间线 |
| `src/components/liquid-glass/` | 上游玻璃控件、光学渲染和弹簧动效 |
| `src/effects/`、`src/hooks/` | 场景特效、性能分级 |
| `src/services/` | 日历、计时和天气 |
| `src/config/site.ts` | 人物、纪念日、音乐、归档与彩蛋 |
| `src/styles/site.css` | 主站主题与响应式布局 |
| `archives/`、`image/`、`music/` | 独立页面、图片和音频，构建时按原路径复制 |
| `scripts/static.mjs`、`scripts/sw.js` | 生成离线资源清单、处理静态缓存和分段音频 |
| `tests/` | 阳历、农历闰月、数字进位与纪念日回归测试 |

## 天气策略

- 天气缓存有效期：30 分钟。
- 位置缓存有效期：7 天。
- 首屏立即展示缓存数据或杭州占位。
- GeoIP 在后台更新，超时不会阻塞页面。
- 不主动申请 GPS 权限。
- 网络失败时保留旧缓存；无缓存时显示友好降级状态。

## 品牌资源

- `image/mal-mark.svg`：页头和开场使用的单色丝带，也是 `scripts/icons.mjs` 生成各尺寸图标的母版。
- `image/mal-app-icon.svg`：旧版普通应用图标母版。
- `image/mal-maskable.svg`：旧版 Maskable 图标母版。
- `image/logo-legacy.png`：旧 Logo 备份。

PNG 图标用于 favicon、Apple Touch Icon、PWA 和播放器封面。

## 部署

GitHub Pages 从 `main` 根目录发布。修改主站时编辑 `src/`、`scripts/index.html` 和 `scripts/sw.js`。发布前执行 `npm ci`、`npm test`、`npm run pages`，将更新后的根目录 `index.html`、`sw.js`、`assets/`、`image/pwa-v2/` 和授权文件随源码一起提交。GitHub Actions 负责测试和构建检查。其他静态托管可以直接使用 `dist/`。

- 保留 `CNAME` 中的 `mlforever.cn` 并启用 HTTPS。
- 构建脚本将清单放在站点根目录，按文件内容生成缓存版本。首次联网安装成功后主站支持离线重开，关闭旧标签页后可启用新版。在线天气、一言和归档使用的外部资源仍需网络。
- 构建后用 `diff -r archives/2025 dist/archives/2025` 检查归档。新版主站样式与运行时代码只在主站入口加载。

## 主要依赖

- [lunar-javascript](https://github.com/6tail/lunar-javascript)：阴历 / 阳历转换。
- [Open-Meteo](https://open-meteo.com/)：天气数据。
- [一言](https://hitokoto.cn/)：每日一言。
- [Three.js](https://threejs.org/) 与 [GSAP](https://gsap.com/)：2025 归档页动画。

## 近期更新

### 2026-12 · 2.2.0 星河与时光

- 拖动计时卡的空白处或数字，松手后卡片回弹。玻璃边缘的光和折射强度随移动变化，横滑仍可切换计时器。
- 支持方向感应的手机可在「风景」里点「开启重力感应」。以当前握持角度为起点，背景、粒子和计时卡分层移动。感应数据只用于本页绘制，不上传、不保存。未授权或收不到数据时可继续触控。
- 星夜模式下长按空白背景 0.65 秒，星光会聚成两个人的名字和爱心，再化作流星。轻点画面或按 Esc 可收起。
- 相识第 520、666、888、1000、1314 天和每年周年首次进入主页时播放纪念动画。每个纪念日按标签页会话记忆，保留生日优先级。
- 系统开启「减少动态效果」时停用视差和拖拽动效，星光以静态画面呈现。精简模式仍保留轻量触控。

### 2026-12 · 2.1.2 逐秒计时与音乐进度

- 把英文赠言恢复到版权信息上方。每日一言单独展示，离线或请求失败时仍可看到赠言。
- 相识时间和生日倒计时对齐系统整秒。仅变化的数位滚动一格，耗时 260 毫秒。切回页面时直接校时，开启「减少动态效果」后直接显示新数字。
- 主站《One Last Kiss》保留原始 AAC 音轨，改用文件头含完整时长的 M4A，修复部分设备只显示 4 秒的问题。修复首次访问时跳转进度可能中断播放、暂停拖动后进度回弹的问题。

### 2026-12 · 2.1.1 丝带与光影

- 将回忆、音乐、许愿、风景收进同一块玻璃底座。四个单色图标随昼夜切换深浅，播放时音符变成五条音频柱，精简模式下保持静止。
- 鼠标悬停、键盘聚焦或手机长按可查看入口名称。长按松手只收起提示，轻点打开面板。手机横屏时透镜沿侧栏上下滑动。
- 调整页头与开场的 ML 丝带曲线，用同一条路径生成深蓝底白色丝带的主屏幕图标、网站图标和播放器封面。

### 2026-12 · 2.1.0 四季与流星

- 新增液态玻璃 Dock，集中「回忆」「音乐」「许愿」「风景」四个入口。鼠标靠近时图标弹起，手机横屏时移至侧边。安装入口移到天气旁。
- 在计时卡或背景上左右滑动，可循环切换「我们」、Mikasa 和琳琳。下拉面板顶部可关闭，保留键盘和点击操作。
- 「风景」可单独选择时段和季节，设置保存在当前浏览器。自动模式按设备当地时间在 05:00、08:00、17:00、19:00 切换晨曦、白昼、黄昏、星夜。3、6、9、12 月起分别呈现樱花、流萤、枫叶和飘雪，自动季节优先显示实际雨雪。
- 星夜里轻点流星，或随时从 Dock 打开「许愿」。每个浏览器可保存、更新或删除一个愿望。愿望以明文保存在当前站点的本地存储中，不上传或同步，清除站点数据会移除愿望。
- 精简模式下停止流星与季节粒子，保留风景配色和 Dock 许愿入口。新增时段、季节、存储异常与手势识别测试。

### 2026-12 · 2.0.1 液态转场与主屏幕安装

- 点击名字、切换计时器和返回主页时，波浪从对应控件向外展开。轻点背景可触发折射水波，双击仍会出现爱心粒子。开启减少动态效果后直接切换。
- 每日一言改为深色玻璃卡片，保留作者和出处。
- iPhone 和 iPad 上可从播放器旁打开「添加到主屏幕」指引。支持原生安装提示的浏览器会显示「安装」按钮。从主屏幕独立启动时隐藏安装入口。
- 更新网页加载画面、状态栏颜色与主屏幕图标。开发和构建前由 `scripts/icons.mjs` 使用原有丝带标志生成 `image/pwa-v2/` 下的图标，也可以单独执行 `npm run icons`。

### 2026-12 · 2.0.0 Liquid Glass Edition

- 将主站迁移到 React 19、TypeScript 和 Vite，保留原有照片、域名、音乐、姓名和回忆地址。
- 接入滑动开场与波浪过渡、玻璃分段导航、数字滚轮、年份展开和胶囊播放器。
- 加入播放进度拖动、声音频谱、光影视差、天气效果、双击爱心和纪念日提示。
- 修正闰月生日换算。2025 年农历六月十九和闰六月十九分别对应 7 月 13 日和 8 月 12 日。
- 新增自动化测试、构建部署工作流、按内容版本化的离线缓存与音频分段响应。保留 2025 独立归档及历史更新记录。

### 2026-06 · Brand Refresh

- 重构 Liquid Glass 设计系统和桌面 / 移动端布局。
- 新增回忆时间线抽屉与日期派生年份。
- 新增原创 ML 记忆丝带 Logo 和完整 PWA 图标。
- 天气改为缓存优先，移除自动 GPS 等待。
- 加入液态玻璃品牌启动动画。
- 优化 Footer、矮屏布局、键盘操作和动效降级。
- 更新 Service Worker 缓存策略，减少新旧资源混用。

## License

这是一个个人纪念项目。站点内容与私人素材的使用权归项目所有者所有。
