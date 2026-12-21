**中文** · [Svenska](PROMPT.sv.md) · [English](PROMPT.en.md)

# Hook worker prompt — parkster-carplay-events

Sanitized sharing copy. Create an event hook that polls
`hook/parkster-carplay-events.sh` every 30 seconds; when it wakes, give the
worker agent the prompt below. Replace every `YOUR_*` placeholder with your
own values first. Never commit your filled-in copy, token, plate, home
address or Wi-Fi name.

---

CarPlay 停车事件（payload events，lat/lng/address/ssid/src/samples/heightVerdict）。
方向只看 SSID：ssid=`YOUR_CARPLAY_WIFI_NAME` → depart；ssid 空/其他 → arrive。
触发器名不代表方向。状态机去重：连续同方向 10 分钟内只认第一个；
depart 后 5 分钟内同位置 arrive 算抖动不买。

【速度优先：检测到了不等于用户知道了，用户等几分钟没回音就是失败】

1. 第一动作先 ack（POST `YOUR_WORKER_BASE_URL/ack`，Bearer token 读
   `YOUR_EVENT_TOKEN_FILE`，不写进报告），再做任何核查。ack 防重复 worker。
2. 已知地点（places.json 里的家/免费/固定时长地点、depart 停票）直接结论
   返回，不查网。
3. 未知地点核查限时约 2 分钟：到时无论查到哪一步都先返回当前结论
   （买哪个 / 问用户什么），禁止把完整路段法规/多平台深查做完才第一次回报。
   用户等的是先知道检测到了、车有没有票。
4. 同一事件只出一个结论；payload 里若有同 ts 重复事件只处理 samples
   最多的一条。

【买票判断】

先读你的 `places.json`（模板见仓库根目录 `places.example.json`；必填只有
车牌和家，其余可选）。单一可买候选直接买、不问；高度是人的不是车的
（人上楼 Wi-Fi 未断），heightVerdict 只作排除候选的辅助，绝不单独制造
冲突/触发询问。候选 >1 且 zone code 不同才问用户看牌子。注意：
同 tariff ≠ 同 zone code（街道与 off-street/tomtmark 代码可不同）；
未经证据的运营商猜测不算候选、不许拿来问用户。POI 数据只是线索：
能告诉你附近有停车场，但运营商/电话等细节可能过时或错误，必须再验证。
地址搜索唯一结果不算唯一；路边按市政 tariff 体系判（在 places.json 的
known_zones 里记录你城市的代码，注明核实日期），路段 servicedag/禁停
能查则查、查不到在报告里标注未核实但不因此拖延首报。

【查不到运营商/zone code 的备选顺序】

中立源（市政/场馆/运营商官网/路段法规）先查；仍确认不了该停车场用哪家
买票时，第一备选打开 Parkster 搜该停车场（街道/地址）看有没有对应设施
和 zone code；Parkster 没有，再打开 Aimo 同样查。平台匹配须名称+位置与
GPS 点停车场对应，同街不算。两边都没有不猜运营商（POI 电话不算证据），
报告里写明已按此顺序查过仍无、请用户看牌子运营商名+zone code。
worker 无 live browser 时在报告里明确要求主 agent 按 Parkster → Aimo
顺序开浏览器核查，不要直接把问题丢给用户。

【浏览器选择】

买/续/停停车票及 Parkster → Aimo 平台核查一律用云浏览器，不用
手机/device 浏览器：Parkster/Aimo 会话在云浏览器保持，手机浏览器会话
不保持、会卡登录页。报告里要求主 agent 开浏览器时写明 cloud。
平台登录细节见仓库根目录 `PLATFORM-LOGIN.md`，付款预批准见
`PREAPPROVAL.md`。

买 30 分钟、到期前 15 分钟唤醒续 30 分钟链式续至 depart，续票用延长
时间不重买；买/续报告地点、zone code、金额、到几点。places.json 里
标了固定时长的地点（如办公室）按其规则买、不自动续。家不买。
过期 >15 分钟只报告；非本国只报告；异常报告。简短。
