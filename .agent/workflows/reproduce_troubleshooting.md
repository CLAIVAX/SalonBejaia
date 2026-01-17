---
description: Reproduce Registration Form Troubleshooting (Load -> Fill -> Submit)
---

This workflow reproduces the troubleshooting steps for the CCISB Registration Form.

1. **Phase 1: Verify Initial Load**
   - Check that `npm run dev` is running.
   - Using a browser subagent:
     - Navigate to `http://localhost:5173`.
     - Verify the page loads and the "S'inscrire" button is visible.
     - Capture a screenshot named `repro_phase1_load`.

2. **Phase 2: Fill Registration Form**
   - Using the same browser subagent:
     - Click "S'inscrire au séminaire".
     - Fill the form with test data:
       - Raison Sociale: "Test Company"
       - Email: "test@example.com"
       - Tel: "0555123456"
       - NIF/NIS: "12345"
     - Capture a screenshot named `repro_phase2_filled`.

3. **Phase 3: Attempt Submission**
   - Using the same browser subagent:
     - Click "Confirmer".
     - Wait 5 seconds.
     - Capture a screenshot named `repro_phase3_outcome`.
     - Return a summary of any validation errors seen.
