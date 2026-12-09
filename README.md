# CVC Check-In

Colleyville Chiropractic | CVC Spine: patient check-in kiosk + provider waiting room.

- `checkin.html`: iPad kiosk (name + DOB lookup, "Nothing's changed" one-tap, signature)
- `waiting.html`: provider waiting room + note charting, signs a PDF to Drive
- `neuropath/`: NeuroPath plan sheet + packet builder (`plan.js`), program agreement + take-home care packet (`paperwork.js`), static packet pages, vendored html2canvas and pdf-lib
- `paperwork/core.js`: shared engine for clinic paperwork (letter pages that grow as needed, PDF, merge, signature pad). Other programs (chiro, shockwave, weight loss) can reuse it the way `neuropath/paperwork.js` does
- `apps-script/Code.gs`: Google Apps Script backend (all PHI stays in Google Workspace)

Setup: see [SETUP.md](SETUP.md).
