# CVC Check-In: Setup

## Update to v20: codes point to diagnoses

- **Adjustment code** is a button (98940 / 98941 / 98942). With no pick, the code that matches the charted regions is used. Picking a code that needs more regions than are charted shows a warning and stops the note from being signed. A code that's too low only warns. A region set to DNP doesn't count.
- **Billing card:** each CPT code lists the diagnoses it points to (up to 4, in claim order). Links are suggested from the areas treated; tap to change. It flags regions or joints with no matching diagnosis, the wrong side, and 97140 in an adjusted region.
- **Exam codes:** New Exam and Re-Exam notes (or a visit flagged "Exam today") get buttons for 99202–99204 and 99212–99214. The level is never picked automatically. Exams point to the pain codes first. With an adjustment the same day, modifier 25 is added.
- **Segments:** one tap opens Left / Right / Both.
- The front desk sees each code with its diagnoses, and the signed note prints them.

To update: open the Apps Script project, paste the new `apps-script/Code.gs` over the old one, Save, then **Deploy → Manage deployments → ✏️ → New version → Deploy**. The Waiting Room works before this; the front desk sees the links only after it.

## Update to v19: Daily Visit by default

Charts open as **New Exam** only when the patient says they're new to the clinic (or Jane booked them as new). Before, anyone without a signed portal note opened as New Exam. The at-home paperwork link now asks "Have you been seen at our office before?" so established patients open as Daily Visit too. Paste the new `Code.gs`, then **Deploy → Manage deployments → ✏️ → New version → Deploy**.

## Update to v18: Record visit + recording permission

What's new: **⏺ Record visit** on every chart. One tap and the mic stays on for the whole visit (up to 45 minutes). Keep charting while it runs. **Finish & fill note** turns the conversation into a first-pass draft; then tap the mic and dictate what's missing. It never signs by itself and never talks out loud.

- **Permission:** the Informed Consent form (I-5, English and Spanish) has a "Ambient Clinical Documentation" section with yes or no. Patients who already did paperwork get the question once at their next iPad sign-in. The answer is saved in the `recordOk` column of Patients and printed on what they signed. If someone skipped it, you're asked once in the chart, and the iPad still collects their signature next time. The script refuses to record anyone who hasn't said yes. Tap **✓ OK to record** in the chart to turn it off for a patient.
- It only charts what was said. Patient words go to the subjective; findings and treatment come only from what the doctor says out loud, each with the quote it came from.
- Anything already tapped in the chart wins over the recording.
- Audio isn't stored. The conversation text is saved in the `VisitText` tab of the data sheet until the note is signed (or the visit is removed, or the recording is discarded), then deleted. Google Sheets version history can still hold older copies.
- If the page closes mid-visit, reopen the chart and tap **Fill from unfinished recording**.

1. Open the **CVC Check-In** Apps Script project, select everything in the code file, delete it, paste in the new `apps-script/Code.gs`, and press ⌘S.
2. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy.** URL and keys stay the same. No new permissions. The `VisitText` tab and `visitRecJson` column are added automatically.
3. Refresh the Waiting Room and reload the check-in iPad. Test on a fake patient first, in the treatment room, on the device you'll use.

## Update to v16: voice notes (and the MARK 52 Map tab)

What's new: **🎙 Voice notes** in the Waiting Room (top bar, and a **🎙 Dictate** button on every chart). Works on your phone too (drrhude.github.io/checkin/waiting.html, same ⚙ settings). Tap a patient, tap the mic, talk. Gemini fills in the chart: subjective, segments and sides, technique, extremities, modalities, palpation, diagnoses, prognosis, return. Say **"sign it and send it"** at the end and it reads the note back and asks for yes or no; "yes" signs it (PDF to Drive, codes to Omi like always). Anything else lands in **Ready to sign** on every device. Only Daily Visits can be voice-signed; it won't voice-sign if there's no diagnosis, a claim to confirm, or anything it wasn't sure it heard.

Where the audio goes: this script → Gemini in the clinic's Google Cloud project **cvc-voice-note** (Google Cloud HIPAA BAA accepted Dec 21, 2026). No API key. The audio isn't stored; the transcript and fields are saved on the visit (`voiceJson` column, added automatically).

One-time setup (already done: Cloud project, BAA, billing, Agent Platform API, Apps Script linked to project 771485977012):

1. **Give the script the Cloud permission.** In the Apps Script editor: ⚙ Project Settings → check **Show "appsscript.json" manifest file in editor**. Then open the ⓘ **Overview** page and note every scope under **Project OAuth Scopes**. Open `appsscript.json` and add an `"oauthScopes"` list with all of those **plus** `https://www.googleapis.com/auth/cloud-platform`. If Overview lists nothing extra, use:
   ```json
   "oauthScopes": [
     "https://www.googleapis.com/auth/spreadsheets",
     "https://www.googleapis.com/auth/drive",
     "https://www.googleapis.com/auth/script.external_request",
     "https://www.googleapis.com/auth/cloud-platform"
   ],
   ```
   Keep everything else in the file as it is. Save.
2. Open `Code.gs`, select everything, delete it, paste in the new `apps-script/Code.gs`, and press ⌘S.
3. Pick any function in the toolbar (e.g. `showKeys`) and click **Run** once. Click **Allow** on the permission popup (it now asks for Google Cloud too).
4. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy.** URL and keys stay the same. This also turns on the MARK 52 Map tab.
5. Test on a fake patient first: "Didn't sign in" → make a test patient → 🎙 Dictate.

Optional script properties: `VOICE_MODEL` (default `gemini-3.5-flash`), `VOICE_LOCATION` (default `global`), `VOICE_PROJECT` (default `cvc-voice-note`).

## Update to v15 (iPad keeps check-ins that didn't go through)
1. Open the **CVC Check-In** Apps Script project, select everything in `Code.gs`, delete it, paste in the new `apps-script/Code.gs`, and press ⌘S.
2. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy.** URL and keys stay the same. One sheet column (`subId`) is added to Visits automatically.
3. Reload the check-in iPad.

What's new: if the iPad loses Google when a patient taps **Submit**, the check-in is no longer lost. It's saved on the iPad, the patient sees "saved, please tell the front desk," and an amber bar at the top of the kiosk names who's waiting to send. The iPad resends every 20 seconds (or right away when someone taps the bar) and deletes its copy the moment Google confirms. The visit keeps the time the patient actually checked in. After this deploy, a resend never makes a second visit, even if the first try actually got through. The kiosk part works as soon as the page updates; until `Code.gs` is deployed, a resend after a timeout can occasionally create a duplicate visit (remove it in the waiting room).

**Front desk iPad alert (also v15):** the iPad checks in with Google every minute. If it has a stuck check-in, the front desk page shows a red banner naming who ("Look at the check-in iPad") and chimes every 2 minutes until it sends, even with the checkout sound off. If the iPad goes quiet for 3+ minutes during the day, the banner says so; tap **Got it (closed for the day)** to silence it at closing. The iPad itself also beeps every 3 minutes while something is stuck. The front desk alert needs the new `Code.gs` deployed.

## Update to v14 (Shockwave plan + agreement + care packet, past-visit paperwork)
1. Open the **CVC Check-In** Apps Script project, select everything in `Code.gs`, delete it, paste in the new `apps-script/Code.gs`, and press ⌘S.
2. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy.** URL and keys stay the same.
3. Reload the waiting room and the check-in iPad.

What's new:
- In **Signed today**, any signed visit that included shockwave (a Shockwave visit, or an exam with shockwave checked) has a **✍️ Shockwave** link. Pick what you recommend and what they chose (5, 8, 10, 12 or any number), areas, payment, first session date and language. It builds a recommendation sheet (findings, scores, options with prices), the agreement and a care packet (a session every 5 days, no Tylenol/ibuprofen/naproxen/aspirin for soreness, PRP wait rule, custom exercise program sent separately). Sign on paper, here, or on the iPad, same as NeuroPath.
- Pricing follows the website: 5-pack $550, 10-pack $990, extra sessions past a pack $79 each, single session $149. Change it in `PRICES` at the top of `shockwave/paperwork.js`.
- **Program Paperwork, Past Visits** (left column, tap to open) lists signed NeuroPath exams and shockwave visits from the last 45 days, so you can do the agreement for someone signed on an earlier day.

Have a Texas attorney review the shockwave agreement wording (`shockwave/paperwork.js`, the `AG` section) too.

## Update to v13 (NeuroPath program agreement + take-home care packet)
1. Open the **CVC Check-In** Apps Script project, select everything in `Code.gs`, delete it, paste in the new `apps-script/Code.gs`, and press ⌘S.
2. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy.** URL and keys stay the same. Two sheet columns (`agreementUrl`, `careUrl`) are added automatically.
3. Merge the pull request after the script is deployed, then reload the waiting room and the check-in iPad.

What's new: in **Signed today**, a signed **NeuroPath Exam** has a **✍️ Agreement** link. It opens the program agreement and care packet. Confirm the program, kit, device, visits, payment (paid in full, CareCredit or Cherry), start date and language, then pick one way to sign:
- **Print to sign on paper:** opens one PDF with a blank agreement and the care packet. The care packet is saved to the chart. Scan the signed paper into Jane.
- **Sign here:** the patient reads the agreement and signs on this screen. The signed agreement and the care packet are saved in Signed Notes.
- **Send to iPad:** the check-in iPad shows a button on its welcome screen. The patient reads and signs there, and the signed agreement is saved with the exam. The care packet is saved when you send. **Take it back** removes it from the iPad (it also clears itself after 30 minutes).

The yellow box lists device steps that still need your check (Anodyne and TheraRay sessions a day, with what each manual says; ReBuilder stays at the manual's twice a day). The nutrition kit section points patients to the instructions that come with the kit. Fill in the Anodyne and TheraRay sessions-a-day boxes to print them; left blank, the packet prints a line to write on. To make a value the default, set it in `CARE_DEFAULTS` at the top of `neuropath/paperwork.js`.

Have a Texas attorney review the agreement wording (`neuropath/paperwork.js`, the `AG` section) before using it with patients.

## Update to v12 (private gym tracker)
1. Open the **CVC Check-In** Apps Script project, select everything in `Code.gs`, delete it, paste in the new `apps-script/Code.gs`, and press ⌘S.
2. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy.** URL and keys stay the same.

What's new: `gym.html` (also at colleyvillechiropractic.com/portal/gym, and the 🏋️ Gym button in the Waiting Room) is Dr. Rudy's personal REBUILT 52 training log. It uses the **doctor key**, so only the doctor side can open it; on a device where the Waiting Room is already set up it signs in by itself. The first time it loads, the script creates a separate Google Sheet called **CVC Gym Log (Dr. Rudy, private)** in the script owner's Drive. That sheet is never shared and holds no patient data. Its ID is saved in the `GYM_SHEET_ID` script property.

## Update to v11 (Tanita body composition)
1. Open the **CVC Check-In** Apps Script project, select everything in `Code.gs`, delete it, paste in the new `apps-script/Code.gs`, and press ⌘S.
2. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy.** URL and keys stay the same.

What's new: every note type except Massage has an optional **⚖️ Tanita body composition** box in the waiting room (weight, BMI, body fat, fat mass, fat-free mass, muscle mass, body water, visceral fat, bone mass, BMR, metabolic age, physique). Filled readings print on the signed note with the change since the last and first reading. The box shows trend cards (weight, body fat, muscle mass, visceral fat). Works right away using the last 4 visits; after deploying, the trend uses every signed visit.

## Update to v10 (front desk To-Do tab)
1. Open the **CVC Check-In** Apps Script project, select everything in `Code.gs`, delete it, paste in the new `apps-script/Code.gs`, and press ⌘S.
2. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy.** URL and keys stay the same.

What's new: the front desk page has a **To-Do** tab (also at colleyvillechiropractic.com/portal/todo) with In Office, Social Media and High Level sections. The list itself lives in `tasks.json` and Claude updates it when you say what to add. The tab works as soon as the page updates; until `Code.gs` is deployed, checkmarks only save on the computer that clicked them. After deploying, checkmarks are shared and anyone at the desk can add or delete their own tasks in each section (`Tasks` and `TaskItems` sheets are created automatically). To see the same list on your own computer, open /portal/todo and enter the Apps Script URL and front desk key under ⚙ once.

## Update to v9 (progress graph + missed-field jump)
1. Open the **CVC Check-In** Apps Script project, select everything in `Code.gs`, delete it, paste in the new `apps-script/Code.gs`, and press ⌘S.
2. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy.** URL and keys stay the same.

What's new: after check-in, returning patients see an animated line of their pain score from visit 1 to today. If a patient misses a required answer, the app jumps to that question, highlights it and focuses it. The jump works as soon as the page updates; the graph needs the new `Code.gs`.


## Updating from v7 to v8: NeuroPath plan packet (5 minutes, do this BEFORE merging v8)

v8 makes the patient's NeuroPath plan sheet and packet when you sign a **NeuroPath Exam** note.

1. **Backend:** open the Apps Script project, select everything in `Code.gs`, delete it, paste in the new `apps-script/Code.gs` and Save.
2. **Prices:** Project Settings (⚙ on the left) → Script Properties → Add script property. Property: `NP_PRICES`. Value: the one line of prices Claude sent you in the chat (it isn't in this repo because the repo is public). Save script properties.
3. **Deploy:** Deploy → Manage deployments → ✏️ → Version: **New version** → Deploy. URL and keys stay the same. Two new sheet columns (`planUrl`, `packetUrl`) are added automatically.
4. Merge v8.

**In the exam note:** the **NeuroPath — Recommendation & Plan Packet** section has chips for the program (Essentials, Standard, Complete), the kit (Premium, Gut Health, Gut Health+), the device, whether visits are paid in the program or billed to insurance, and English or Spanish. The price line updates as you tap. **Preview / print packet** opens the packet without signing.

**When you sign:** the portal builds the plan sheet (prices, what's included, first steps) and the full packet (plan sheet + What to expect + Program guide) and saves both to **Signed Notes** next to the exam PDF, named like `Gonzalez_Juana_2026-12-07_NeuroPath_ES_Packet.pdf`. The done list and recent visits show a **Plan** link. The front desk uploads them to Jane with the note.

**Packet pages:** plan sheet (Day 1 pain, monofilament and balance filled in from the exam) → **exam results** (% sensory loss per foot/hand with severity, reaction time, balance and fall-risk, thermal, what the patient told us, when to call) → What to expect → Program guide.

**Exams already signed** (before v8, or no program picked yet): in **Signed today**, click **📄 Build packet** next to the NeuroPath Exam. Pick or confirm the program, kit, device, visits and language, then **Preview** or **Save to chart** (saves to Signed Notes like a normal packet; saving again replaces the link).

**Intake:** the exam's Health History pre-fills from the new-patient intake (conditions, meds and allergies, complaint, onset, trend). Diabetes from the intake goes in "Other history" so you confirm the type.

**Prices** live only in the `NP_PRICES` script property, not in this repo or on the public site. To change a price, edit that value in Script Properties. No new deployment is needed. The exam note itself shows the plan but no prices.

## Updating from v5 to v7: front desk screen, visit tracker, live draft codes (10 minutes)

v7 = v6 (front desk checkout screen) plus a **visit tracker**. Do the v6 steps below once; v7 needs no extra setup. New sheet columns (`visitsLeft`, `visitsPlan`, …) are added automatically.

**Visit tracker:** one shared "visits left" number per patient, stored once in the PHI sheet so the doctor side and the front desk always match.
- **Front desk:** tap the 🎟 chip on any card (or **＋ Track visits**), or use **🎟 Visits** in the top bar to search any patient by name or DOB. Set the number and an optional plan name (e.g. "12-visit plan"). **Stop tracking** clears it.
- **Doctor side:** the same 🎟 chip sits under the patient's name in the chart. Click it to set or fix the number.
- **Signing a note uses one visit** automatically. Late-entry backlog notes don't (that visit already happened).
- At 2 or fewer left the checkout card says **Mention renewing**; at 0 it says **Out of visits. Talk renewal before they leave.** The Google Chat ping includes visits left too.

**Live draft codes:** while you chart, every diagnosis and billable procedure you tap shows up within a couple of seconds on the front desk "Checked in" card, in a dashed box marked **Draft codes · don't charge yet**. Remove one and it drops off. When you sign, the final codes move to **Ready for checkout** as before.

**Diagnoses:** last visit's diagnoses no longer load silently. In **Assessment → Dx**, tap **Continue** to carry them over (they're listed right there and go to the front desk as draft codes); tap it again to take them back off. **Add a diagnosis** is now a dropdown of common chiro codes grouped by region, with "Not on the list? Type a code" for anything else. Signing any non-massage visit with no diagnosis asks you to confirm.


1. **Backend:** open the Apps Script project, paste the new `apps-script/Code.gs` over the old one and Save.
2. **Get Omi's key:** pick `showKeys` in the function menu and Run. Copy the **Front desk key** (starts with `f-`).
3. **Deploy:** Deploy → Manage deployments → ✏️ → Version: **New version** → Deploy. If Google asks you to approve access again, approve it (v6 can post to Google Chat).
4. **Front desk Mac:** open https://drrhude.github.io/checkin/frontdesk.html, click ⚙, paste the same Apps Script URL and the **front desk key**, then Test & save. Click **🔕 Sound off** once so it turns on (browsers need one click before they can chime).
5. **Google Chat backup (optional):** in Google Chat, make a space (e.g. "Front Desk") with Omi in it → space name → Apps & integrations → Webhooks → Add → copy the URL. In Apps Script: Project Settings → Script Properties → Add `CHAT_WEBHOOK_URL` = that URL. Then run `testChatPing` once (approve access) and check the space for a test message.

What the front desk sees: who's checked in, **Ready for checkout** (patient, visit type, CPT and diagnosis codes, the moment you sign), and who's checked out today. Omi taps **✓ Charged in Jane** after charging. The front desk key can't open notes, the backlog, patient lookups or the waiting room. Late-entry backlog notes never show up there.

Chat messages use first name + last initial and the codes only.

## Updating from v4 to v5 (5 minutes, do this BEFORE merging v5)
v5 adds **＋ Didn't sign in** and **📋 Backlog** to the waiting room.
1. Open your **CVC Check-In** Apps Script project, select everything in `Code.gs`, delete it, and paste in the new `apps-script/Code.gs`. Press ⌘S.
2. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy.** URL and keys stay the same.
3. Merge v5. A **Backlog** tab is added to the PHI sheet automatically.
4. Load the backlog: in Jane go to **Reports → Appointments**, set Dr. Urrutia, Nov 1 2023 → today, state **Arrived**, chart status **Draft**, then **⋯ → Export to CSV**. Repeat with chart status **No Chart**. In the waiting room click **📋 Backlog → Import Jane CSV** and pick both files. Re-importing later only adds new visits.

5. Load the billed codes: in Jane go to **Billing → Claim Submissions → Approved → ⋯ → Export All → CSV** (repeat for Response Received and Submitted if you want those too). Import those files with the same **Import Jane CSV** button. Codes attach to the matching backlog visit by patient and date of service.

**Claim codes on backlog notes:** diagnoses, modalities and exam type are pre-filled from the claim; adjusted segments are not. Before signing, tick **Codes confirmed** or write what needs correcting. If what you chart doesn't match what was billed, the visit is flagged automatically. Backlog → **Flagged: needs claim correction** is your fix list for Claim.MD.

**Patient didn't sign in:** ＋ Didn't sign in → search by name or DOB → pick them, or "Not on file" and enter first name, last name, DOB → type the subjective → Start chart. The note says the subjective was obtained verbally by the provider and has no patient signature. Next visit, the patient types name + DOB on the iPad and is asked to create a PIN.

**Backlog:** 📋 Backlog → **Chart it** opens the visit with the original date of service, technique pre-filled from Jane's appointment notes. Type the subjective from your records, chart, and sign. The PDF is stamped **LATE ENTRY** with today's signing date and saved to Signed Notes; the item drops off the list. **Skip** marks a visit handled outside the portal.

## Updating from v3 to v4 (5 minutes, do this BEFORE merging v4)
1. Open your **CVC Check-In** Apps Script project.
2. Select everything in `Code.gs`, delete it, and paste in the new `apps-script/Code.gs`.
3. Press ⌘S to save. Arwen is already set up as a signer.
4. Go to **Deploy → Manage deployments → ✏️ pencil → Version: New version → Deploy**. The URL and keys stay the same.
5. Once that's done, merge v4. The old iPad page keeps working with the new script, so the order is safe.
6. On each room computer, open ⚙ in the waiting room page, click **Test**, pick **Signing as**, and click **Save**.

New Sheet columns and a **New Patient Packets** folder are created automatically the first time v4 runs.

## Pre-visit paperwork link (new patients do it at home)
1. After deploying the new `Code.gs`, pick **`showPatientLink`** in the function dropdown and click **Run**.
2. Copy the link from the Execution log. It's the same link for every new patient.
3. Save it as a text/email template in Jane or GoHighLevel so it goes out when a new patient books.
4. When they arrive, they tap **"I did my paperwork online"** on the iPad, enter their PIN, and sign. The waiting room lists everyone who finished at home under **Paperwork Done Online**, so the front desk can upload their packet to Jane early.

The link can only *submit* new-patient paperwork. It can't look anyone up or read any data. If it ever gets abused, run `rotateKeys` and get a fresh link.

# First-time setup (about 10 minutes, one time)

**How it works:**
- **iPad (`checkin.html`)** → **Google Apps Script (your account)** → **Google Sheet + Drive**.
- The doctor's computer (`waiting.html`) reads from the same script.
- The iPad never logs into Google, so nothing on it can expire or disconnect.
- No patient info is saved on the iPad or the computers. It all lives in your Google Workspace, which is covered by your BAA.

## 1. Create the backend
1. Sign in to **the practice Google Workspace account**, the one with the HIPAA BAA, and go to https://script.google.com.
2. Click **New project** and name it **CVC Check-In**.
3. Delete what's in `Code.gs` and paste in everything from `apps-script/Code.gs` in this repo. Save.
4. In the function dropdown at the top, pick **`setup`** and click **Run**. Approve the permissions. Google will warn that the app is unverified. That's normal for your own scripts: click Advanced, then Go to CVC Check-In.
5. Open **Execution log**. It shows:
   - **Kiosk key** (`k-…`) for the iPad
   - **Doctor key** (`d-…`) for the room computers only
   - Links to the new **CVC Check-In Data (PHI)** sheet and the **Signed Notes** folder

## 2. Deploy it
1. Click **Deploy → New deployment**, then the gear icon → **Web app**.
2. Set **Execute as: Me** and **Who has access: Anyone**. The keys protect it. "Anyone" only lets a browser reach the URL.
3. Click **Deploy**, then copy the **Web app URL**. It ends in `/exec`.

> If you edit Code.gs later, go to **Deploy → Manage deployments → ✏️ → Version: New version**. That keeps the same URL.

## 3. Set up the iPad
1. Open `https://drrhude.github.io/checkin/checkin.html` in Safari, then tap **Share → Add to Home Screen**.
2. Open it, tap **⚙**, paste the **URL** and the **kiosk key**, and tap **Test & Save**.
3. Optional: turn on **Settings → Accessibility → Guided Access** so patients can't leave the app.

## 4. Set up Room 2 / Room 3 computers
1. Open `https://drrhude.github.io/checkin/waiting.html`, click **⚙**, and paste the **URL** and the **doctor key**.
2. Bookmark it, or install it as an app: in Chrome, **⋮ → Cast, save, and share → Install page as app**.
3. The screen locks itself after 10 minutes idle. Click anywhere to resume.

## Daily flow
1. The patient checks in on the iPad. They show up in **Waiting** with a chime.
2. Click their card, then **Room 2**.
3. Chart the visit. Use **Copy last visit's treatment** for repeat patients.
4. Click **Sign & Complete**. The PDF lands in **Signed Notes**.
5. The front desk uploads the PDF to Jane and checks **In Jane**.

## If a key leaks
Run **`rotateKeys`** in the script editor, then re-enter the new keys in ⚙ on each device.

## iPhone app (app.html)

1. On the iPhone, open https://www.colleyvillechiropractic.com/portal/app/ in Safari.
2. Share > Add to Home Screen, then open **CVC Portal** from the new icon.
3. Enter the Apps Script URL and doctor key once (Waiting Room), and the front desk key once (Front Desk).
   The Home Screen app keeps its own settings, separate from Safari.

`app.html` is a shell: every screen is the normal portal page in a frame (`?app=1`), so changes to those pages show up in the app too.
No Apps Script redeploy is needed.
