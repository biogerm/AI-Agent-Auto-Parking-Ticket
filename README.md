# CarPlay 自动停车票：到达自动买、离开自动停

上车下车不用掏手机：CarPlay 触发 iPhone 快捷指令，把位置发到你自己的
Cloudflare Worker，再由你的 AI agent（或你自己的脚本）判断买哪张票、
买多久、能不能续。

## 原理

1. iPhone 个人自动化：CarPlay 连接时触发。
   - 注意：很多无线 CarPlay 盒子上「断开时」触发器不工作，
     「连接时」在连接和断开时都会触发。所以只用连接触发器，
     靠 Wi-Fi 名判断方向：连着车载 Wi-Fi = 出发，不是 = 到达停车。
2. 快捷指令等 5 秒让 Wi-Fi 稳定，查 Wi-Fi 名 + GPS + 街道，
   GET 请求发到你的 Worker：`/ping?type=arrive|depart&src=connect&lat=&lng=&ssid=&street=`
3. Worker 把事件存进 KV；你的 agent/脚本轮询 `/events`，
   收到 arrive 后查停车规则、找区域代码、买票并自动续，
   收到 depart 后结束。处理完调 `/ack`。

## 你需要准备

- iPhone（iOS 16+）+ CarPlay（原厂或无线盒子）
- Cloudflare 免费账号（Worker + KV 免费额度足够）
- Parkster 账号（或你当地的停车 app）
- 一个能轮询事件并操作网页的 AI agent，或你自己的脚本

## 第一步：部署 Worker

1. Cloudflare 控制台 → Workers & Pages → 创建 KV 命名空间，名字随意（如 `parkster-events`）。
2. 创建 Worker，把本包 `worker.js` 的内容粘进去部署。
3. Worker 设置 → 变量：绑定 KV，变量名 `EVENTS`；添加 Secret `EVENT_TOKEN`，
   值自己生成一串随机字符（如 `openssl rand -hex 16`）。
4. 记下 Worker 地址，如 `https://parkster-events.你的子域.workers.dev`，
   浏览器打开 `/health` 应返回 `{"ok":true}`。

## 第二步：从 RoutineHub 安装快捷指令

两个快捷指令在 RoutineHub 发布：[Parkster CarPlay Auto Parking](https://routinehub.co/shortcut/27352/)、[CarPlay Disconnect Trigger Test](https://routinehub.co/shortcut/27353/)，
点 Get Shortcut 导入。导入时会依次问你 Worker 地址、EVENT_TOKEN
（正式版还问车载 Wi-Fi 名），按文末「导入时要填什么」填，
不用手动改任何占位符。

- **Parkster CarPlay Auto Parking**：正式版，只做一件事——等 5 秒、查 Wi-Fi 名
  和位置、判断 depart/arrive、发事件。无第三方依赖。
- **CarPlay Disconnect Trigger Test**：纯测试版，只发事件+弹通知，
  验证你的「断开时」触发器灵不灵，不挂业务逻辑。

## 第三步：建自动化（触发器不能导入，必须手动建）

快捷指令 app → 自动化 → + → CarPlay：
- 连接时 → 立即运行 → 运行快捷指令「Parkster-Connect」
- 再建一条：断开时 → 立即运行 → 运行「Parkster-Disconnect-Test」（测试用）

定位权限：设置 → 隐私与安全性 → 定位服务 → 快捷指令，给「使用 App 期间」或「始终」。
锁屏状态下自动化照常触发，发事件没问题；打开 app 那步会等解锁。

## 第四步：事件处理方（agent/脚本）规则建议

- 到家不买票；坐标不在本国只报告不买（国外租车车牌/区域都对不上）。
- 买之前预检：最大停车时长、禁停时段（如斯德哥尔摩 servicedag 扫街日）、
  每日封顶。有硬性限制不能续的，提前提醒车主最长能停到几点。
- 策略：每次买 30 分钟，快到期自动续，直到 depart。
  Parkster 按实际停车时间收费，短买续着走不亏；
  私人账号无服务费（Komplett 每笔 +5 kr，别开）。
- 紧挨多个收费区（路边+私人停车场）无法唯一确定时问车主，不猜。
- 每次买票/续票后提醒车主：地点、区域、金额、买到几点；
  车主说某地不用买/只买固定时长，记住地点下次照办。
- 事件过期（>15 分钟）、字段为空、连续两个 arrive：只报告不买。

斯德哥尔摩查禁停/允许停车可用开放 API（无需 key）：
`https://openparking.stockholm.se/LTF-Tolken/v1/servicedagar/within?radius=100&lat=..&lng=..&outputFormat=json`
（`ptillaten` 为允许停车路段。）

## 已知坑

- 「断开时」触发器在部分无线盒子上永远不触发，连接触发器连接/断开都响——
  这就是靠 Wi-Fi 名判断方向的原因。先用测试版验证你的车。
- Parkster 条款：部分停车场必须预选时长、不能延长；现场标志优先于 app 信息；
  选错区域/车牌的罚单由车主承担。自动化买票前先确认区域唯一。
- Parkster 没有公开 API，买票靠网页/App 操作；替别人保管账号买票不可取，
  这套方案是每人部署自己的 Worker + 自己的 agent。

## 免责

自用折腾方案，买错票/漏买的罚单自己承担。先手动验证几次再全自动。

## 导入时要填什么（Import Questions）

两个快捷指令导入时会依次问你，不用手动改占位符：

1. **Worker 地址**：部署 `worker.js` 后 Cloudflare 给的地址，
   形如 `https://parkster-events.你的子域.workers.dev`，不要带结尾斜杠。
2. **EVENT_TOKEN**：自己生成一串随机字符当口令。生成方法任选：
   - 终端：`openssl rand -hex 16`
   - 或随便敲一长串字母数字（至少 16 位，别用生日/密码）。
   填进导入问题后，把**同一串**设为 Worker 的 Secret `EVENT_TOKEN`
   （Cloudflare 控制台 → 你的 Worker → Settings → Variables and Secrets）。
   两边不一致事件会被拒（401）。
3. **车载 Wi-Fi 名**（仅正式版）：连上车后 iPhone 设置 → Wi-Fi 里
   当前连接的名字，靠它判断出发/到达。

## v3 定位精度（2026-12-20）

单独的定位快捷指令只做一件事：触发后 Best 精度连续采样。
到达（Wi-Fi 不是车载名）时每 3 秒采一点、共 6 点（经纬度+高度+街道+seq），
逐点发 Worker；出发采 1 点。旧快捷指令可保留，两个 CarPlay 自动化同时触发不冲突。

为什么：CarPlay 断开时人已走出约 10–20 米，单点定位偏在行走方向上。
后台用 `backtrack.js` 对 6 点做最小二乘行走方向，沿反方向回推 15 米估车位，
高度区分停车楼楼层/露天/路边。Worker v3 存 seq/alt，旧版兼容。

## v3.2 气压高度（2026-12-21）

定位快捷指令每点多采两个数：Actions app 的 Get Elevation（气压计海拔，米）
和 Get Barometric Pressure（hPa），随 `elev=`/`pressure=` 发 Worker。
**依赖免费 Actions app**（Sindre Sorhus），装好打开一次、允许 Motion & Fitness；
原生快捷指令读不了气压计，GPS Altitude 室内为空。

Worker 聚合时对逆推车位点查 Open-Meteo 地面高程（中心 + 50/100/200m 八方向
半径采样，一次调用），事件多带 `phoneElev/pressure/groundElev/groundSpread/
heightDiff/heightVerdict/heightConfidence`。判据：手机海拔与地面差绝对值 >8m
→ `indoor_likely`（楼内/地下/山体停车楼）；≤5m → `roadside_likely`；中间
`uncertain`。半径 spread >15m 说明地形陡（如悬崖边停车楼），置信降为 low，
结合已知地点表用，不单独定案。
