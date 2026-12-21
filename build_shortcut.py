#!/usr/bin/env python3
"""AI-Agent-Auto-Parking-Ticket v4.1: rename + header, logic = v4.0 verified.
Header is a plain Text action at index 0 (visible on open, no execution
effect, not referenced). Import questions shift to Text 1/2/3.
"""
import plistlib, pathlib, uuid
SRC=pathlib.Path.home()/"workspace/your_files/Parkster-Location-v4.0.shortcut"
NAME="AI-Agent-Auto-Parking-Ticket-v4.1.shortcut"
OUTS=[pathlib.Path.home()/"workspace/your_files"/NAME,
      pathlib.Path.home()/"workspace/parkster-auto/v4.1"/NAME,
      pathlib.Path.home()/"workspace/parkster-auto/repo"/NAME]
d=plistlib.load(open(SRC,"rb")); acts=d["WFWorkflowActions"]
header=("AI Agent Auto Parking Ticket v4.1\n"
"让你的 AI agent 自动买停车票：CarPlay 触发 → 本快捷指令采样位置/高度 → "
"你的 Cloudflare Worker → 你的 AI agent 判断买哪张票、自动买/续/停。\n\n"
"Copyright (c) 2026 biogerm. All rights reserved.\n"
"Project / 教程 / Worker 源码: https://github.com/biogerm/parkster-carplay-auto\n"
"RoutineHub: https://routinehub.co/shortcut/27352/\n\n"
"依赖: 免费 Actions app (Get Elevation / Get Barometric Pressure)，"
"装好打开一次并允许 Motion & Fitness。\n"
"触发器不能随文件导入：导入后手动建 CarPlay 自动化"
"「Is Connected or Disconnected → 立即运行 → 本快捷指令」，详见 repo README。\n"
"导入时依次填: Worker 地址(不带 /event、不带结尾斜杠) / EVENT_TOKEN / 车载 Wi-Fi 名。")
acts.insert(0,{"WFWorkflowActionIdentifier":"is.workflow.actions.gettext",
 "WFWorkflowActionParameters":{"UUID":str(uuid.uuid4()).upper(),"WFTextActionText":header}})
for q in d["WFWorkflowImportQuestions"]: q["ActionIndex"]+=1
assert [q["ActionIndex"] for q in d["WFWorkflowImportQuestions"]]==[1,2,3]
for i,q in enumerate(d["WFWorkflowImportQuestions"]):
    assert acts[q["ActionIndex"]]["WFWorkflowActionParameters"]["WFTextActionText"]==q["DefaultValue"]
blob=plistlib.dumps(d,fmt=plistlib.FMT_BINARY)
for bad in [b"CarPlayBox",b"Norrtullsgatan",b"NMT315",b"neogerm.workers"]:
    assert bad not in blob,bad
# all OutputUUID refs resolve
uuids={a["WFWorkflowActionParameters"].get("UUID") for a in acts}
import re
refs=set(re.findall(rb'"OutputUUID":\s*"([0-9A-F-]{36})"',plistlib.dumps(d,fmt=plistlib.FMT_XML)))
refs={r.decode() for r in refs}
assert refs<=uuids, refs-uuids
for o in OUTS:
    o.parent.mkdir(parents=True,exist_ok=True); o.write_bytes(blob); print(o,len(acts),"actions, refs",len(refs))
