---
description: The Master Log of all automated workflows and recurring tasks for this project.
---

# Master Workflow Log

This file acts as the permanent memory for project operations. 
**Agent Protocol:** After successfully completing a complex or reusable task, I will append a new entry here with the steps required to reproduce it.

## 1. Project Setup (Bootstrap)
*Date: 2026-01-07*
To initialize this agent system in a new environment:
1. Ensure Node.js and npm are installed.
2. Copy the `.agent` folder to the root of the new project.
3. Review `.agent/workflows/master_workflow.md` for project-specific commands.

## 2. Publish Promo Video
*Date: 2026-01-07*
**Trigger:** `/publish_video` or "Publish the promo video"
1. `cd video`
2. `npm run render`
3. Wait for render to complete.
4. Rename output in `video/output/` to `CCISB_Promo_[Date].mp4`.
