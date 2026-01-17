---
description: Setup and Generate CCISB Promo Video
---

This workflow reproduces the setup and snapshot generation for the CCISB Video.

1. **Check Requirements**: Ensure `storyboard.md` exists in the Brain artifacts.
2. **Initialize Project**:
   - Run `npm init @motion-canvas@latest video` (if `video/` folder doesn't exist).
   - Select "TypeScript" and "Video (FFmpeg)".
3. **Install Dependencies**:
   - Run `cd video && npm install`.
4. **Prepare Assets**:
   - Create `video/images/` directory.
   - Copy `Logo.png` from `../public/`.
   - Copy Screenshots (captured during troubleshooting) from Brain directory.
5. **Implement Scenes**:
   - Create `video/src/scenes/promo.tsx` implementing the scenes defined in `storyboard.md`.
   - Update `video/src/project.ts` to import and use `promo?scene`.
6. **Verify & Snapshot**:
   - Run `npm start`.
   - Use browser subagent to capture snapshots at t=0s, t=2s, t=5s.
