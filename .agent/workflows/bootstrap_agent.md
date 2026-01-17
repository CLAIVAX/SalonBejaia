---
description: How to install this agent workflow system into a NEW workspace.
---

# Agent Bootstrap Protocol

Use this workflow when you open a **NEW** workspace and want to enable the "Living Workflow" system immediately.

## Manual Steps (User)
Since I cannot see files outside the active workspace, you must perform the transfer:

1.  **Copy Folder:** Copy the entire `.agent` folder from this project.
2.  **Paste Folder:** Paste it into the root directory of your **NEW** project.
3.  **Activate:** 
    *   Open the new project in your IDE.
    *   Tell me: *"Initialize the master workflow from the .agent folder"*
    *   I will read `.agent/workflows/master_workflow.md` and know exactly how to proceed.

## Agent Initialization (Once activated)
// turbo-all
1.  Read `.agent/workflows/master_workflow.md` to understand the project history.
2.  Check for required dependencies (npm, python, etc.) as listed in the log.
3.  Report readiness to the user.
