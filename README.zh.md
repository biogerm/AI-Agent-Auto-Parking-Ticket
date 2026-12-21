# AI Agent Auto Parking Ticket — CarPlay 触发，AI agent 自动买停车票

仓库名：`AI-Agent-Auto-Parking-Ticket`

Copyright (c) 2026 biogerm. All rights reserved.

[🇸🇪 Svenska](README.sv.md) · [🇬🇧 English](README.en.md) · [🇨🇳 中文](README.zh.md) · [三语索引](README.md)

上车下车不用掏手机：CarPlay 连接/断开触发 iPhone 快捷指令，采样
位置与高度发到**你自己的** Cloudflare Worker，你的 AI agent（或你自己的
脚本）轮询事件，判断买哪张票、买多久、要不要续，离开时自动停票。

```
CarPlay 连接/断开
  → iPhone 自动化 (手动建, 见下)
  → 快捷指令 AI-Agent-Auto-Parking-Ticket
      等5秒 → 读Wi-Fi名判方向 → Best精度采样(到达6点/出发1点)
      每点: lat/lng + GPS高度 + 气压计海拔/气压 + 街道 + SSID + seq
      → GET {Worker}/ping?k=TOKEN&type=arrive|depart&src=location-v3&seq=0..5&...
  → Cloudflare Worker (worker.js) + KV
      arrive 6点聚合 → 行走方向逆推20m估车位 → 查地面高程 → 1条事件
  → 你的 AI agent / 脚本 轮询 GET /events (Bearer TOKEN)
      查规则找候选 → 唯一候选直接买 / 多候选问车主 → 30分钟票自动续
      depart → 停票; 处理完 POST /ack {id}
```

## 仓库文件

| 文件 | 作用 |
|---|---|
| `README.md` | 三语索引页（瑞典语 / 英文 / 中文简介与链接） |
| `README.sv.md` | 瑞典语完整版说明 |
| `README.en.md` | 英文完整版说明 |
| `README.zh.md` | 中文完整版说明（本文件） |
| `worker.js` | Cloudflare Worker 全部后端（聚合、逆推、高度判定、事件队列） |
| `backtrack.js` | 逆推算法的独立参考实现（worker.js 内已含同逻辑） |
| `AI-Agent-Auto-Parking-Ticket-v4.2.shortcut` | 快捷指令（未签名，导入前需签名，见下；二进制文件不随本仓库文本推送，见 RoutineHub 发布页） |
| `build_shortcut.py` | 由上一版生成当前版的构建脚本（改名+版权头） |
| `Parkster-Connect.shortcut` / `Parkster-Disconnect-Test.shortcut` | 早期单点版 / 触发器测试版（保留参考） |
| `skill/parking-zone-point-check/` | agent skill：点位级候选核查（路边/停车场分开、路段规则、查不到运营商时 Parkster → Aimo 备选、单一候选直接买、云浏览器） |
| `hook/parkster-carplay-events.sh` + `hook/PROMPT.md` | 事件 hook：30 秒轮询 Worker、id+签名去重、ack；PROMPT.md 是唤醒 worker 的完整指令（占位符版） |
| `PLATFORM-LOGIN.md` | 各停车平台登录指南（云浏览器、身份陷阱、首次设置清单） |
| `PREAPPROVAL.md` | 付款预批准流程（提前批准、不用在买票时等批准卡） |
| `places.example.json` | 已知地点配置模板（复制为 places.json 填自己的；必填只有车牌和家，其余可选；填好的不要提交） |

**快捷指令 iCloud 链接（v4.2，已签名，点开直接导入）：
https://www.icloud.com/shortcuts/a35255ec4de74cfb94dd25e15cc96b78**
导入时填你自己的 Worker 地址 / EVENT_TOKEN / 车载 Wi-Fi 名
（链接内三项均为占位符，不含任何人的真实值）。

RoutineHub 发布页：[Parkster CarPlay Auto Parking](https://routinehub.co/shortcut/27352/)、
[CarPlay Disconnect Trigger Test](https://routinehub.co/shortcut/27353/)。

## 你需要准备

- iPhone（iOS 16+）+ CarPlay（原厂或无线盒子）
- 免费 [Actions app](https://apps.apple.com/app/actions/id1586435171)（Sindre Sorhus）：
  原生快捷指令读不了气压计，高度靠它的 Get Elevation / Get Barometric Pressure。
  装好打开一次，允许 Motion & Fitness。
- Cloudflare 免费账号（Worker + KV 免费额度足够）
- 停车 app 账号（如 Parkster；或你当地的）
- 一个能轮询事件并操作网页的 AI agent，或你自己的脚本

## 第一步：部署 Worker

1. Cloudflare 控制台 → Workers & Pages → 创建 KV 命名空间（如 `parkster-events`）。
2. 创建 Worker，把 `worker.js` 内容粘进去部署。
3. Worker → Settings → Variables：绑定 KV，变量名 `EVENTS`；
   添加 Secret `EVENT_TOKEN`，值自己生成：`openssl rand -hex 16`。
4. 记下地址 `https://parkster-events.你的子域.workers.dev`，
   打开 `/health` 应返回 `{"ok":true}`。

事件都存在单个 KV key `events`（轮询 = 1 次 KV read，省免费额度）；
arrive 采样暂存 `pending_arrive`，聚合后删除。

## 第二步：导入快捷指令

最简单：iPhone 上点开上面的 iCloud 链接直接导入（已签名）。
也可以用未签名文件自己签名：未签名 `.shortcut` 不能导入，
在 Mac 上签名（文件名按实际路径调整）：

```bash
shortcuts sign --mode anyone --input AI-Agent-Auto-Parking-Ticket-v4.2.shortcut --output AI-Agent-Auto-Parking-Ticket-v4.2-signed.shortcut
```

把 signed 文件传到 iPhone 打开导入。导入时依次问三项，**不用导入后再改占位符**：

1. **Worker 地址**：形如 `https://parkster-events.你的子域.workers.dev`，
   不要带结尾斜杠、**不要带 `/event`**（带了会 401 unauthorized）。
2. **EVENT_TOKEN**：与 Worker Secret 同一串。两边不一致事件被拒。
3. **车载 Wi-Fi 名**：连上车后 iPhone 设置 → Wi-Fi 里当前连接的名字。

三项都是多行文本框，粘贴带换行没关系：快捷指令会 strip 空白/尾斜杠。
打开快捷指令先是两个注释块（版权/GitHub/RoutineHub 与安装说明，不执行），其后三项 Text 才是上面三个值（变量名 Worker URL / EVENT_TOKEN / CarPlay Wi-Fi Name）。

**首次手动运行一次**完成授权：Wi-Fi、定位、Get Elevation、
Get Barometric Pressure、网络请求各弹一次 Always Allow，选允许。
采样在 Repeat 循环里共用一组动作，所以每类只弹一次；
第二次运行应零弹窗。验收：Worker 收到 `samples=6` 且
`phoneElev`/`pressure` 非空的 arrive 事件（在家手动跑判 arrive 正常）。

## 第三步：配置 trigger（自动化不能导入，必须手动建一次）

快捷指令 app → 自动化 → `+` → CarPlay：

1. 选 **Is Connected or Disconnected**（连接或断开都触发）。
   没有这一项的系统版本：建两条，Connects 和 Disconnects 各一条，
   都指向同一个快捷指令。
2. 选 **Run Immediately（立即运行）**，关掉 Notify When Run（运行时通知）。
3. 动作选 **Run Shortcut → AI-Agent-Auto-Parking-Ticket-v4.2**（你导入的名字）。

注意：

- **触发器名字不代表方向。** 无线 CarPlay 盒子上 Disconnects 可能不响、
  Connects 在连接和断开时都响。方向由快捷指令读 Wi-Fi 名判断：
  精确等于车载 Wi-Fi 名 = 出发（采 1 点）；空 SSID 或其他 Wi-Fi = 到达
  （采 6 点）。空 SSID 绝不能判出发——没连任何 Wi-Fi 到达时 SSID 本来就空。
- 旧的单点版/测试版自动化建过的话，把它们关掉，避免重复发事件；
  快捷指令本身可留着。
- 定位权限：设置 → 隐私与安全性 → 定位服务 → 快捷指令，
  给「使用 App 期间」或「始终」。锁屏下自动化照常触发发事件。

## 事件协议（agent / 脚本对接）

| 接口 | 鉴权 | 说明 |
|---|---|---|
| `GET /ping?k=TOKEN&type=arrive\|depart&src=location-v3&seq=&lat=&lng=&alt=&elev=&pressure=&ssid=&street=` | query `k` | 快捷指令逐点发；arrive seq 0–5 |
| `POST /event` `{type,lat,lng,address,ts}` | Bearer | 通用事件入口（旧版/脚本用） |
| `GET /events` | Bearer | 待处理事件数组；顺带 flush 超时未聚合的采样 |
| `POST /ack` `{id}` | Bearer | 处理完确认，事件移出队列 |
| `GET /health` | 无 | `{"ok":true}` |

聚合规则：`src=location-v3` 的 arrive 点先暂存，seq 5 到齐（或 30 秒超时）
才发出**一条** arrive。6 点做最小二乘行走方向，沿反方向逆推 20 m 估车位
（CarPlay 断开时人已走出约 10–20 m，加快捷指令开头 5 秒 Wi-Fi 稳定期）。
静止（速度 <0.5 m/s）不逆推。`seq<0` / `src=warmup` 直接忽略。
数值参数容错解析（`33,5 m`、`1 009,5 hPa` 这类带单位文本也能读）。

聚合后事件字段：`id, type, lat, lng, alt, street, ssid, src, seq,
samples, samplePoints[{seq,lat,lng,alt,elev,pressure,address,ssid,received}],
method(single|stationary|backtrack), backMeters, walkDirDeg,
phoneElev, pressure, groundElev, groundMin/Median/Max, groundSpread,
heightDiff, heightVerdict, heightConfidence, received`。
`samplePoints` 保留全部原始采样点（聚合后暂存会被删，不留就没法
troubleshoot 轨迹/逆推）；事件在 KV 保留 7 天（最多 100 条）。

高度判定：`phoneElev` 是气压计海拔中位数；`groundElev` 是 Open-Meteo
在逆推车位点查的地面高程（中心 + 50/100/200 m 八方向半径采样，一次调用）。
`|heightDiff| > 8 m` → `indoor_likely`（楼内/地下/山体停车楼）；
`≤ 5 m` → `roadside_likely`；中间 `uncertain`。`groundSpread > 15 m`
说明地形陡（如悬崖边停车楼），`heightConfidence=low`。

⚠️ 高度是**手机（人）**的高度，不一定是车的：车停路边、人上楼后
Wi-Fi 才断，高度差会很大。高度只用来在多个候选之间**排除**，
不单独定案，更不能因为高度判楼内就去问车主。

## 第四步：agent 买票规则（建议，照此实现）

1. **唯一候选直接买，不问。** 先做点位级核查：GPS 反查确切路段/门牌、
   市政路边体系与该路段规则（禁停日/扫街日 servicedag、限时、居民区）、
   停车平台三路搜索（街道名、相邻街道、市政区域代码）合并候选。
   地址搜索只有一个结果不算唯一——路边停车用地址搜不到。
2. **多个候选或路段不确定才问车主**，列清每个候选的确切位置与规则区别；
   高度/已知地点表用来排除候选，排除到只剩一个就直接买。
3. 到家不买；坐标在国外只报告不买（租车车牌/区域对不上）。
4. 策略：每次买 30 分钟，**到期前 15 分钟唤醒续票**（延长同一张，
   不要重买——有些平台每张新票收服务费、延长不收），链式续到 depart；
   depart 停票。不能延长/有最大时长/禁停时段的，提前提醒最长停到几点。
5. 每次买/续/停后报告：地点、区域代码、金额、买到几点。
   车主说某地不用买/只买固定时长，记进地点表下次照办。
6. 事件过期（>15 分钟）、字段为空、连续两个 arrive：只报告不买。
7. 商场 ANPR 停车场（免费时长 + 事后付）不要预买，只提醒事后付期限。

斯德哥尔摩查禁停/允许停车可用开放 API（无需 key）：
`https://openparking.stockholm.se/LTF-Tolken/v1/servicedagar/within?radius=100&lat=..&lng=..&outputFormat=json`
（`ptillaten` 为允许停车路段。）

## 已知坑（都是真机踩过的）

- Worker 地址带 `/event` 或 token 两边不一致 → 每点弹 `error unauthorized`。
- Measurement 输出带单位和空格（`33,5 m`），原样拼 URL 会让请求发不出去；
  快捷指令已清洗，Worker 也容错解析。街道/SSID 含空格必须 URL Encode。
- Repeat 序号用 `Repeat Index` 变量；引用 End Repeat 的输出拿到的是
  每轮返回值列表，会弹 Choose an item 且序号算错。
- Actions 动作标识符是 `com.sindresorhus.Actions.GetElevation` /
  `GetBarometricPressure`（**无 Intent 后缀**），且 AppIntentDescriptor
  必须是完整字典，空字符串会让 Mac 签名崩溃。别猜第三方标识符，
  从真机导出的动作里读。
- 导入问题只能挂在顶部 Text 动作上；挂在条件动作参数上 iOS 不显示。
- 授权按快捷指令存，单独的预热快捷指令不能替正式版预授权；
  重复采样放 Repeat 循环共用一组动作，首跑每类只弹一次。
- Parkster 无公开 API，买票靠网页/App 操作；条款规定选错区域/车牌
  罚单由车主承担，现场标志优先于 app 信息。本方案每人部署自己的
  Worker + 自己的 agent，不替别人保管账号买票。

## 免责

自用折腾方案，买错票/漏买的罚单自己承担。先手动验证几次再全自动。
