# AI Agent Auto Parking Ticket — CarPlay triggar / triggers / 触发，AI agent 自动买停车票

Repo / Repository / 仓库名: `AI-Agent-Auto-Parking-Ticket`

Copyright (c) 2026 biogerm. All rights reserved.

[🇸🇪 Svenska](README.sv.md) · [🇬🇧 English](README.en.md) · [🇨🇳 中文](README.zh.md)

## 🇸🇪 Svenska

Du behöver inte ta upp mobilen när du kliver i eller ur bilen: när CarPlay
ansluter/kopplas från triggas en iPhone-genväg som samplar din position och
höjd och skickar dem till **din egen** Cloudflare Worker. Din AI-agent
(eller ditt eget skript) pollar efter händelser, avgör vilken biljett som
ska köpas, hur länge och om den ska förlängas, och stoppar biljetten
automatiskt när du åker iväg. Fullständig svensk dokumentation:
**[README.sv.md](README.sv.md)**

Genvägens iCloud-länk (v4.2, signerad, tryck för att importera direkt):
https://www.icloud.com/shortcuts/a35255ec4de74cfb94dd25e15cc96b78
Vid importen fyller du i din egen Worker-adress / EVENT_TOKEN / bilens
Wi-Fi-namn (alla tre i länken är platshållare).

## 🇬🇧 English

No need to take your phone out when getting in or out of the car: CarPlay
connecting/disconnecting triggers an iPhone Shortcut, which samples your
location and altitude and sends them to **your own** Cloudflare Worker.
Your AI agent (or your own script) polls for events, decides which ticket
to buy, for how long, and whether to extend it, and stops the ticket
automatically when you leave. Full English documentation:
**[README.en.md](README.en.md)**

Shortcut iCloud link (v4.2, signed, tap to import directly):
https://www.icloud.com/shortcuts/a35255ec4de74cfb94dd25e15cc96b78
When importing, enter your own Worker address / EVENT_TOKEN / car Wi-Fi
name (all three in the link are placeholders).

## 🇨🇳 中文

上车下车不用掏手机：CarPlay 连接/断开触发 iPhone 快捷指令，采样
位置与高度发到**你自己的** Cloudflare Worker，你的 AI agent（或你自己的
脚本）轮询事件，判断买哪张票、买多久、要不要续，离开时自动停票。
中文完整版说明：**[README.zh.md](README.zh.md)**

快捷指令 iCloud 链接（v4.2，已签名，点开直接导入）：
https://www.icloud.com/shortcuts/a35255ec4de74cfb94dd25e15cc96b78
导入时填你自己的 Worker 地址 / EVENT_TOKEN / 车载 Wi-Fi 名
（链接内三项均为占位符，不含任何人的真实值）。

RoutineHub / RoutineHub 发布页: [Parkster CarPlay Auto Parking](https://routinehub.co/shortcut/27352/) ·
[CarPlay Disconnect Trigger Test](https://routinehub.co/shortcut/27353/)

Signera själv på Mac / Sign it yourself on a Mac / 在 Mac 上自己签名
(osignerad `.shortcut` kan inte importeras / an unsigned `.shortcut`
cannot be imported / 未签名 `.shortcut` 不能导入):

```bash
shortcuts sign --mode anyone --input AI-Agent-Auto-Parking-Ticket-v4.2.shortcut --output AI-Agent-Auto-Parking-Ticket-v4.2-signed.shortcut
```

## Filer / Files / 仓库文件

| Fil / File / 文件 | Svenska | English | 中文 |
|---|---|---|---|
| `README.md` | Trespråkig indexsida (den här filen) | Trilingual index page (this file) | 三语索引页（本文件） |
| `README.sv.md` | Fullständig svensk dokumentation | Full Swedish documentation | 瑞典语完整版说明 |
| `README.en.md` | Fullständig engelsk dokumentation | Full English documentation | 英文完整版说明 |
| `README.zh.md` | Fullständig kinesisk dokumentation | Full Chinese documentation | 中文完整版说明 |
| `worker.js` | Hela Cloudflare Worker-backend (aggregering, bakåträkning, höjdbedömning, händelsekö) | The entire Cloudflare Worker backend (aggregation, backtracking, altitude judgement, event queue) | Cloudflare Worker 全部后端（聚合、逆推、高度判定、事件队列） |
| `backtrack.js` | Fristående referensimplementation av bakåträkningsalgoritmen (samma logik finns i worker.js) | Standalone reference implementation of the backtracking algorithm (the same logic is included in worker.js) | 逆推算法的独立参考实现（worker.js 内已含同逻辑） |
| `AI-Agent-Auto-Parking-Ticket-v4.2.shortcut` | Genvägen (osignerad; måste signeras före import; binärfilen pushas inte med repots text, se RoutineHub-sidan) | The Shortcut (unsigned; must be signed before import; the binary is not pushed with this repository's text, see the RoutineHub page) | 快捷指令（未签名，导入前需签名；二进制文件不随本仓库文本推送，见 RoutineHub 发布页） |
| `build_shortcut.py` | Byggskript som genererar den aktuella versionen från föregående (namnbyte + copyright-header) | Build script that generates the current version from the previous one (rename + copyright header) | 由上一版生成当前版的构建脚本（改名+版权头） |
| `Parkster-Connect.shortcut` / `Parkster-Disconnect-Test.shortcut` | Tidig enpunktsversion / triggertestversion (behållna som referens) | Early single-point version / trigger test version (kept for reference) | 早期单点版 / 触发器测试版（保留参考） |
| `skill/parking-zone-point-check/` | Agent-skill: kandidatkontroll på punktnivå | Agent skill: point-level candidate checking | agent skill：点位级候选核查 |
| `hook/parkster-carplay-events.sh` + `hook/PROMPT.md` | Händelse-hook: pollar Workern var 30:e sekund, deduplicerar, ackar; PROMPT.md är instruktionen för att väcka workern (platshållarversion) | Event hook: polls the Worker every 30 seconds, deduplicates, acks; PROMPT.md is the instruction for waking the worker (placeholder version) | 事件 hook：30 秒轮询 Worker、去重、ack；PROMPT.md 是唤醒 worker 的指令（占位符版） |
| `PLATFORM-LOGIN.md` | Inloggningsguide för varje parkeringsplattform | Login guide for each parking platform | 各停车平台登录指南 |
| `PREAPPROVAL.md` | Flöde för betalningsförhandsgodkännande | Payment pre-approval flow | 付款预批准流程 |
| `places.example.json` | Mall för kända platser (kopiera till places.json; endast registreringsnummer och hem är obligatoriska; committa inte din ifyllda kopia) | Template for known places (copy to places.json; only licence plate and home are required; do not commit your filled-in copy) | 已知地点配置模板（复制为 places.json；必填只有车牌和家；填好的不要提交） |
