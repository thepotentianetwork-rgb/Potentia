# Potentia backend — setup guide

One Cloudflare Worker (`potentia-assistant`) serves three things:

1. **`/chat`** — the AI assistant widget (`/assistant.js`) on the public site.
2. **`/admin/*`** — the password-gated dashboard (`/admin-login.html`,
   `/admin.html`) where you view Shed Co. customer submissions and edit
   their pricing.
3. **`/shed/pricing`** and **`/shed/submit`** — public endpoints the Shed
   Co. website will eventually call to read live pricing and send in
   customer design submissions (not wired up on their end yet — see the
   bottom of this doc for what to hand them).
4. **`/shed/consult`** — public. The designer's "talk to a designer"
   call-back request. Unlike `/shed/submit` it requires a phone number
   rather than an email, does not supersede the customer's existing new
   submissions, and is not geocoded. It stores a submission flagged
   `consult: true`, which the admin list renders as a "Wants a call" badge.

Current deployed URL: `https://potentia-assistant.thepotentianetwork.workers.dev`

## Already done

- ✅ Worker created and code deployed
- ✅ `ANTHROPIC_API_KEY` secret set (chat widget works once billing has
  credit — see console.anthropic.com → Plans & Billing)

## Still needed for the admin dashboard

### 1. Add two more secrets

Same place as before: Worker → **Settings → Variables and Secrets** →
**Add variable**, Type = **Secret**.

| Name | Value |
|---|---|
| `ADMIN_PASSWORD` | Whatever password you want to log into `/admin-login.html` with. Pick something you don't use anywhere else. |
| `ADMIN_SESSION_SECRET` | A long random string used only to sign login sessions — not something you type in, just a secret key. Use this one, or generate your own the same way: `4c4388e3c3d35593c49cdde32df9b18cc0b6b1cc71498ad2c84be9f69de7378d` |

### 2. Create the D1 database (this is where submissions & pricing live)

1. In the Cloudflare sidebar, go to **Storage & Databases → D1 SQL Database**
   (or search "D1" in the quick search).
2. **Create database**, name it `potentia-shed` → Create.
3. Open it, go to its **Console** tab, and paste in the contents of
   `worker/schema.sql` from this repo, then run it. This creates the
   `submissions` and `pricing` tables (empty, ready to use).

### 3. Bind the database to the Worker

1. Go back to the `potentia-assistant` Worker → **Settings → Bindings**.
2. **Add binding → D1 database**.
3. Variable name: `DB` (must be exactly this — the code refers to `env.DB`).
4. Database: pick `potentia-shed`.
5. Save/Deploy.

### 4. Try it

- Visit `admin-login.html` on the live site, log in with your
  `ADMIN_PASSWORD`.
- You should land on `admin.html` with empty "Customer Submissions" and
  "Pricing" sections. Add a pricing row to confirm it saves.

If login or the dashboard doesn't work, check that all three secrets
(`ANTHROPIC_API_KEY`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`) and the
`DB` binding are all present on the **same** Worker.

## Shed Co. designer tool integration

The designer (`designer.html`, the 3D shed configurator) already has its
own quote-request flow and its own full pricing engine + editor screen
(`#admin` on that page). Rather than rebuild those, we connect them
straight to this backend:

**Quote requests** — change `QUOTE_ENDPOINT` near the top of the
`QUOTE REQUEST` section in `designer.html` from `/api/quote` to:
```js
var QUOTE_ENDPOINT = 'https://potentia-assistant.thepotentianetwork.workers.dev/shed/submit';
```
No other changes needed there — `submitQuote()`'s existing payload shape
(`contact`, `config`, `permalink`, `quotedPrice`, `redline`) is what the
backend expects. Every submission lands in `/admin.html` under Customer
Submissions, showing the quoted price and a link back to the exact 3D
design.

**Pricing engine** — change `PRICING_ENDPOINT` from `/api/pricing` to:
```js
var PRICING_ENDPOINT = 'https://potentia-assistant.thepotentianetwork.workers.dev/shed/pricing-config';
```
The boot-time `GET` (every visitor loading current prices) is public and
needs no changes. The `POST` from `paSave()` (saving edited prices) now
requires login — see below for the exact diff, since right now anyone
who adds `#admin` to the URL can open and save pricing changes with no
password at all.

**Required: add a login gate to `#admin`.** Find this block near the
bottom of `designer.html`:
```js
if(/[#&]admin/.test(location.hash||'')) setTimeout(openPricingAdmin,300);
```
Replace it, and add the small login helper above it:
```js
var ADMIN_API = 'https://potentia-assistant.thepotentianetwork.workers.dev';
var shedAdminToken = sessionStorage.getItem('shed_admin_token');
function ensureShedAdmin(cb){
  if (shedAdminToken) { cb(); return; }
  var pass = prompt('Admin password:');
  if (!pass) return;
  fetch(ADMIN_API + '/admin/login', {
    method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({password: pass})
  }).then(function(r){ return r.json().then(function(d){ return {ok:r.ok, d:d}; }); })
    .then(function(res){
      if (!res.ok) { alert('Incorrect password.'); return; }
      shedAdminToken = res.d.token;
      sessionStorage.setItem('shed_admin_token', shedAdminToken);
      cb();
    })
    .catch(function(){ alert('Could not reach the server.'); });
}

if(/[#&]admin/.test(location.hash||'')) setTimeout(function(){ ensureShedAdmin(openPricingAdmin); },300);
```
This uses the **same** `ADMIN_PASSWORD` you set for `admin-login.html` —
one password for both.

Then update `paSave()` to send the login token, and to re-prompt if it's
expired:
```js
function paSave(){
  paCollect();
  if(typeof buildShed==='function') buildShed();
  if(typeof updateSum==='function') updateSum();
  paMsg('Saving...');
  fetch(PRICING_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+shedAdminToken},
    body:JSON.stringify(paSnapshot())})
    .then(function(r){
      if(r.status===401){ sessionStorage.removeItem('shed_admin_token'); shedAdminToken=null; throw 0; }
      if(!r.ok) throw 0;
      paMsg('Saved — live on every device.','#86EFAC');
    })
    .catch(function(){ paMsg('Applied here, but the save endpoint didn\'t answer. Use Export to keep a copy.','#ffd7a0'); });
}
```

**Required: allow their domain.** Add the shed site's real live domain to
the `ALLOWED_ORIGINS` list near the top of `worker/index.js` (there's a
placeholder comment marking where), then redeploy — otherwise the
browser blocks these requests as cross-origin.

## CRM upgrade: customers, order history, notes, quote documents

The dashboard now groups submissions by **customer** (matched by email or
phone, so the same person submitting multiple designs doesn't create
duplicate entries), keeps their **full order history**, supports
**notes** with a visible history, and can generate a **printable quote
document** per order. New pages: `admin-customer.html` (customer detail
+ notes + order history) and `quote.html` (the printable/PDF quote).

### Migrate the existing database

Since the live database already has data, run this **once** in the D1
console instead of `schema.sql` (running it twice will duplicate
customers):

Paste in the contents of `worker/migrate_customers.sql` and run it. This
adds the `customers` and `notes` tables, links your existing
submissions to a customer record, and is safe to run even with the one
test submission already in there.

### Redeploy the Worker

The code changed again — paste the latest `worker/index.js` into
**Edit code** and Deploy, same as before. No new secrets or bindings are
needed for this part.

### Using it

- `admin.html` now lists **customers**, not raw submissions — columns for
  name, email, phone, latest quote, status, and latest note.
- Click **View →** on a customer to see their full order history (every
  design they've submitted, oldest to newest) and their notes.
- **Generate Quote** on any order opens `quote.html` — a clean,
  ShedPro-branded document with customer info, design specs, and price.
  Click **Print / Save as PDF** to get a file to email or text the
  customer.
- Notes: type in the box and hit **Add Note** — the most recent shows
  first with an orange accent, older notes stay below it.

## Floor plans and 3D view renders on the quote document

`quote.html` now also shows:
- **A floor plan** — drawn as an SVG straight from the door/window
  wall + position data the designer already captures in `config`. No
  new setup needed, this works automatically once orders come through.
- **5 building images** (perspective, front, right, back, left) —
  captured by the designer at the moment of submission and stored in
  Cloudflare R2 (object storage — images are too big to put in the D1
  database). This part needs one more piece of infrastructure.

### 1. Create an R2 bucket

1. Cloudflare dashboard → **Storage & Databases** (or search "R2") →
   **R2 Object Storage**.
2. **Create bucket**, name it `potentia-shed-renders` → Create.
3. Open the bucket → **Settings** → under **Public Development URL**,
   click **Enable**. Copy the URL it gives you — looks like
   `https://pub-xxxxxxxxxxxx.r2.dev`. Renders aren't sensitive (they're
   just shed pictures), so a public URL is fine and much simpler than
   proxying every image through the Worker.

### 2. Bind the bucket to the Worker

1. `potentia-assistant` Worker → **Settings → Bindings** → **Add binding**.
2. Type: **R2 Bucket**. Variable name: `RENDERS` (exactly that).
3. Bucket: pick `potentia-shed-renders`.
4. Save/Deploy.

### 3. Add one more variable (not a secret — it's just a URL)

1. Same Worker → **Settings → Variables and Secrets** → **Add variable**.
2. Type: **Text** (not Secret this time).
3. Name: `RENDERS_PUBLIC_BASE`. Value: the `pub-....r2.dev` URL from step 1.
4. Save/Deploy.

### 4. Redeploy the Worker code and update designer.html

- Paste the latest `worker/index.js` into Edit code and Deploy (adds the
  upload-to-R2 logic).
- Swap in the latest `designer.html` — the render capture now grabs 5
  labeled angles (front/back/left/right/perspective) instead of 3
  unlabeled ones. Ask for the updated file if you don't have it handy.

Once that's deployed, new quote submissions will include real building
images automatically — nothing else to wire up. Orders submitted before
this was set up just won't have images (floor plan still works for
those, since it doesn't depend on R2).

## Pricing moved server-side — deploy now needs one extra step

The whole price sheet (`SELL`/`COST`, every rate and cost the designer used
to compute prices with) used to live in `designer.html` itself — anyone
could view-source the page and read it. It now lives in **`worker/pricing.js`**,
a second file the Worker imports, and never ships to a browser. The
designer just POSTs the current build to `POST /shed/quote` and gets back
a total (and, for logged-in staff, the full cost/margin breakdown).

This changes how you redeploy. Cloudflare's dashboard **Edit code** box only
accepts one file, so pasting `worker/index.js` alone will fail — it can't
find `./pricing.js`. Two ways to redeploy from here:

**Easiest — paste the bundled file (same workflow as before):**
Paste the contents of **`worker/dist/index.bundle.js`** into Edit code
and Deploy, exactly like you always pasted `index.js`. That file has
`pricing.js` folded into it automatically — nothing else changes about
how you deploy.

If you ever ask me for a code change to `worker/index.js` or
`worker/pricing.js`, I'll regenerate `worker/dist/index.bundle.js` (via
`node worker/build-bundle.mjs`) as part of that change, so it's always
the one to grab and paste.

**Alternative — `wrangler deploy` from a terminal:** if you're ever set up
with Node and the `wrangler` CLI, `cd worker && wrangler deploy` reads
both files directly from `wrangler.toml`'s `main = "index.js"` and needs
no bundling step. Not required — just mentioned in case it's ever more
convenient than the dashboard.

Either way, `GET /shed/pricing-config` (the admin pricing editor's data
endpoint) is now behind the same login as everything else in `/admin/*` —
it used to be public, which made moving the designer's own copy
server-side pointless (the same numbers were one fetch away).

## Simple flat `/admin/pricing` table (not currently used by the designer)

The `pricing` table and the "Pricing" section in `admin.html` were built
before we saw the designer's own pricing engine. They're independent and
harmless to leave as-is, but editing them does **not** change what the
shed designer charges — that's driven entirely by `pricing_config`
above. Worth removing later to avoid confusion, once the designer
integration is confirmed working.

## Cost control already built in

- Chat replies capped at 400 tokens; history capped at last 20
  messages / 1000 characters each. Model is Claude Haiku 4.5 (cheap, fast).
- Admin sessions expire after 12 hours.
- Submission `details` capped at 20,000 characters; the pricing engine
  snapshot at 200,000; pricing labels/units capped to sane lengths — all
  just to stop a malformed request from writing huge rows into the
  database.

## Optional next steps

- **Rate limiting**: add a Cloudflare KV namespace to throttle abusive
  traffic on `/chat` or `/shed/submit`. Not included here to keep setup
  simple.
- **Email on new submission**: have `/shed/submit` also POST to your
  existing Formspree endpoint so a new lead pings your inbox instantly
  instead of only showing up in the dashboard.
- **Multiple admin accounts**: right now there's one shared password. If
  Shed Co. staff need their own logins later, this can be upgraded to a
  proper per-user accounts table in D1.

# Potentia's own client CRM (`/crm/*`)

Everything above this line belongs to the **shed partner**. This section is
Potentia's own CRM — the web-design clients, from first inquiry through
launch and into their monthly plan.

It runs in the same Worker, but on **its own D1 database** (`potentia-crm`,
bound as `CRM_DB`) with its own login page and its own password. No Potentia
client data is stored in `potentia-shed`. The one thing still shared is the
Worker itself — same code deploy, same `ANTHROPIC_API_KEY`, same bill.

New pages: `crm-login.html`, `crm.html` (client list + headline numbers),
`crm-client.html` (one client: details, work, notes, payments).

## Setup

### 1. Add one secret — required, the CRM will not open without it

Worker → **Settings → Variables and Secrets** → **Add variable**,
Type = **Secret**.

| Name | Value |
|---|---|
| `CRM_PASSWORD` | The password for `crm-login.html`. Make it different from `ADMIN_PASSWORD` — that's the whole point. |

The CRM has its **own** password. It does not accept `ADMIN_PASSWORD`, not
even as a fallback: the shed partner knows that one, and it must never open
Potentia's client list, revenue or notes. Until `CRM_PASSWORD` is set,
`crm-login.html` refuses every attempt and tells you the secret is missing.
Failing shut is the right direction here.

The separation runs both ways and is enforced by the Worker on every
request, not just in the browser:

| | `/admin/*` (ShedPro) | `/crm/*` (Potentia) |
|---|---|---|
| `ADMIN_PASSWORD` | opens it | rejected |
| `CRM_PASSWORD` | rejected | opens it |
| a logged-in shed session | works | 401 |
| a logged-in CRM session | 401 | works |

Different login page, different password, different session. Losing one
password does not expose the other side.

## The packages, and what a build costs

The website tiers and their build prices live in **one** place:
`CRM_PACKAGE_LIST` in `worker/index.js`.

| Key | Shown as | Build | Monthly |
|---|---|---|---|
| `tier1` | Tier 1 — Home & Contact | $500 | $20 |
| `tier2` | Tier 2 — Home, Gallery & Contact | $1,200 | $75 |
| `tier3` | Tier 3 — Gallery + Scheduling | $1,800 | $150 |
| `crm` | Custom CRM | from $2,000 | from $250 |
| `platform` | Sales Platform | from $5,000 | from $350 |
| `custom` | Custom | — | — |

The last two carry `from: true`, which means the figure is a **floor, not a
price**. Both are scoped per business. The CRM fills the box with 2000 either
way, so without that flag the difference is invisible and someone quotes a
custom CRM at exactly $2,000 — which is why the page prints *"Starts at —
scope it"* beside those two and *"List:"* beside the website tiers.

The Sales Platform includes **2 logins**; further logins are `perSeat` $50+
per month each. That is on `pricing.html` as a feature (the count, not the
price) because it shapes what a customer expects before they call.

Every tier carries a retainer — hosting, patching and upkeep. That is load-
bearing copy: `pricing.html` used to promise Tier 1 *"No monthly
subscription"* and the home page *"no monthly ransom to keep it online"*, and
both lines are now gone. A test fails if a tier loses its retainer while that
copy stays deleted, or if either claim comes back.

**The prices are internal.** Nothing on the public site quotes a figure —
every plan on `pricing.html` says *Request Info*, and the site's assistant is
told in its system prompt never to state a dollar amount. That is why the
list is served from `GET /crm/packages` (CRM login required) rather than
written into `crm.html`: **crm.html is a public file.** A login gates the data
a page fetches, not the page itself, so anything typed into one is published.
`worker/packages.test.mjs` fails the build if a price appears in a page or in
the assistant's prompt.

`crm.html`, `crm-client.html` and `crm-data.html` all read that endpoint, so
changing a price is one edit here and a bundle paste — no page changes.

Selecting a package in the CRM fills in **both** the build fee and the monthly
retainer, and **clears** either one when the new package has no list price — so
a Custom CRM is never left quoted at the price of a two-page website. It never
touches a number someone typed, and the two fields are tracked separately: a
negotiated retainer survives changing the tier. The rules live once in
`crm-lead.js`, which both CRM pages load.

Four package names are **retired**: `foundation`, `booking`, `gallery` and
`operator`, from the old four-tier lineup. They are still in the list and
marked `retired: true` — not offered for new work, but still shown on the
clients who have one. They are deliberately **not** migrated onto the new
tiers: a client who bought a 4-Page Gallery Site bought that, and rewriting
their row would falsify what they paid for.

### 2. Create a second D1 database — Potentia's own

The CRM does **not** share the shed partner's database. `potentia-shed`
holds their customers, quotes and renders; Potentia's client list, revenue
and notes go somewhere else entirely, so the two can never be read out of
one place.

1. Cloudflare sidebar → **Storage & Databases → D1 SQL Database**.
2. **Create database**, name it `potentia-crm` → Create.

You do **not** need to paste any SQL into its console. The Worker creates
its four tables the first time you use the CRM. (`worker/schema-crm.sql`
has them written out if you ever want to read or recreate the schema by
hand — it is a different file from `schema.sql`, which builds
`potentia-shed`.)

### 3. Bind it to the Worker

1. `potentia-assistant` Worker → **Settings → Bindings** → **Add binding**.
2. Type: **D1 database**. Variable name: `CRM_DB` (exactly that — the code
   refers to `env.CRM_DB`).
3. Database: pick `potentia-crm`.
4. Save/Deploy.

The Worker now has two D1 bindings, and they are not interchangeable:

| Binding | Database | Used by |
|---|---|---|
| `DB` | `potentia-shed` | `/admin/*`, `/shed/*` — the shed partner |
| `CRM_DB` | `potentia-crm` | `/crm/*` — Potentia's clients |

If `CRM_DB` is missing, the CRM refuses with "CRM database not connected"
rather than quietly falling back to the shed database — and the login page
tells you so. Failing shut, again.

### 4. Redeploy the Worker

Paste `worker/dist/index.bundle.js` into **Edit code** and Deploy, same as
always.

Then open `crm-login.html` on the live site and sign in.

## Using it

**`crm.html`** — every client in one table, with four numbers across the
top: monthly recurring revenue (the sum of the monthly plans for clients
who are building or live), active clients, open leads, and everything
collected in the last 30 days. Filter by pipeline stage, search by name /
email / domain, change a client's stage straight from the row, or add a
client by hand with **+ New Client**.

The stages are `lead → contacted → proposal → building → live`, plus
`paused` and `lost`. A client sitting at `lead` is highlighted so a fresh
inquiry can't be missed.

**`crm-client.html`** — one client's whole picture:

- **Details** — contact info, package, build fee, monthly fee, live URL,
  domain, domain renewal date, launch date. Editing the renewal date is what
  makes "when does this domain come up for renewal?" answerable a year from
  now.
- **Original Inquiry** — what they actually typed into the contact form,
  kept verbatim.
- **Work & Edit Requests** — the running to-do list per client, with due
  dates. Open items sort to the top, overdue ones go red, and the count
  shows on the main list so you can see at a glance who's waiting on you.
- **Notes** — call notes, decisions, follow-ups. Newest first.
- **Payments** — each one tagged as a build payment, a monthly retainer, an
  add-on, or other. The totals show what's been collected all time, how much
  of that was retainers, and what's still outstanding on the build fee.

## Leads arrive on their own

`contact.html` now posts every inquiry to `POST /crm/lead` alongside its
existing Formspree email — so a form submission becomes a lead in the CRM
without anyone typing it in. The Formspree email still goes out exactly as
before; the CRM call is fire-and-forget, so if the Worker were ever down the
form still works normally.

If the email or phone matches someone already in the CRM, the new inquiry is
logged as a **note on their existing record** rather than creating a
duplicate — and their current stage is left alone, so a repeat inquiry from
a live client doesn't knock them back to "lead".

## Checking a change didn't break it

`worker/crm.test.mjs` runs every CRM route against **two** real SQLite
databases standing in for the two D1 bindings, so the separation is
actually exercised rather than assumed:

```
node --experimental-sqlite worker/crm.test.mjs
```

It exits non-zero if anything fails. Worth running after any change to the
`/crm/*` half of `worker/index.js`. Among the 64 checks:

- the shed password is refused by the CRM login, and the CRM password is
  refused by the shed login
- with `CRM_PASSWORD` unset, nothing gets into the CRM at all
- after a full run of CRM activity, the shed database contains **none** of
  the four CRM tables and not one new row
- with `CRM_DB` unbound, a CRM write returns 503 instead of landing in the
  shed database

That fourth one is the guard rail worth keeping: if a query in the CRM half
of the file ever reaches for `env.DB` instead of `env.CRM_DB`, these checks
fail loudly.

---

## Onboarding sheet: projects, photos, deposit

`contractorform.html` posts the whole sheet to `POST /crm/intake`, which
stores it in `client_intake` and drops a summary on the client's timeline.

**It was written and never read.** No endpoint returned a sheet and no page
showed one, so every answer a contractor gave went into the database where
nobody could see it. `GET /crm/clients/:id/intake` and the Onboarding Sheet
section on `crm-client.html` are the other half of that.

**Photos** live in `client_intake_photos`, one row per photo, as a data URL.
Not because that is how images should be stored — R2 is — but because R2 needs
a bucket and a binding added in the dashboard, and this Worker ships by
pasting a bundle, so a feature depending on new plumbing does not work until
someone does the plumbing. The form resizes to ~150KB a photo in the browser,
so ten is about 1.5MB per sheet: fine for a form filled in a handful of times
a month, and the obvious thing to move to R2 if that stops being true.

Ten is the cap. Extras are dropped rather than the sheet refused, and so is
anything that is not a JPEG, PNG or WebP data URL under the size limit. A
photo that cannot be stored must never cost the sheet it came with.

The photos are stripped from `body` **before** the payload is built. They were
not, at first: `payload` is capped at 60,000 characters and one base64 photo
is bigger than that alone, so the JSON was truncated mid-string and every
answer on the sheet came back null. The pictures destroyed the answers.

`GET /crm/intake/photo/:id` returns one image. The sheet listing carries
metadata only, so opening a client with four sheets of ten photos moves no
image bytes until someone looks at one.

**The deposit** is `POST /crm/intake/deposit`, and it sits on the SHEET, not
the client: a client can send a second sheet for a second project, and "did we
get paid" is a question about a project. Re-saving the amount keeps the
original date — editing a number should not move the day the money arrived.

## Lead enrichment pipeline

Sources local businesses from Google Places, researches each with Grok, scores
it, and inserts the good ones into the CRM `clients` table as leads ranked by
`lead_score`.

Qualification is one question: do they have a usable website? A business with
no site, with nothing but a Facebook page, with a dead `business.site` page,
with a site still on plain http, or with one that fails Google's own mobile
speed test, is a lead. Everything else is not. The first four are answered by
the Places row the search already paid for; the last is answered by PageSpeed
Insights, which is free and which has Google fetch the page rather than us.

### Environment variables

All server-side, set as Worker secrets — none of these reach the browser.

| Variable | Required | Purpose |
|---|---|---|
| `GOOGLE_PLACES_API_KEY` | yes | Places API (New) Text Search, and PageSpeed Insights |
| `LEADS_DAILY_USD_CAP` | no | rolling 24h ceiling, default `5.00` |
| `LEADS_MIN_RATING` | no | star rating a business must clear, default `4.0` |
| `LEADS_PASSWORD` | yes, to use the generator | unlocks the lead generator |
| `CRM_CALLERS` | no | who is on the phones, comma-separated |

Moving `LEADS_MIN_RATING` only affects businesses found after the change: one
already screened out carries a tombstone that dedupes it away. To apply a new
cut-off to everything already seen, run once with `?rescreen=1`, which clears
the screening tombstones and puts those businesses back in the queue. It never
touches a business that was actually checked and turned down on its website.

One key, two APIs: both must be enabled on the Cloud project, and if the key
carries an API restriction both must be listed on it. PageSpeed is free and
needs no key at all — the key is passed only because Google asks for one on
automated traffic. A run with the key restricted to Places alone still works;
the businesses with no website still qualify, and the run stops cleanly at the
first one that needs a speed test and says so.

Set the key with `wrangler secret put NAME`, or in the dashboard under
Settings → Variables and Secrets. `scheduled()` returns immediately if
`GOOGLE_PLACES_API_KEY` is unset.

### The lock

Everyone working the phones gets a CRM login. The lead generator spends money
and rewrites the search grid, so it sits behind a second password,
`LEADS_PASSWORD`.

That is its own secret, with no fall back to `ADMIN_PASSWORD` — the password
ShedPro staff type to see prices in the designer. Those are two different jobs
for two different businesses, and one password doing both means the one handed
out daily is also the one guarding the spending. Until `LEADS_PASSWORD` is set
nobody can unlock the generator at all, which is the right way round to fail.

Unlocking returns a separate token sent as `X-Leads-Unlock`, not in
`Authorization`: it says what you may do, not who you are, so unlocking never
swaps out a caller's identity. Every `/crm/leads/*` endpoint checks it. The
page hides the section too, but that is a convenience — a hidden button is not
a lock, and the endpoints are one fetch away from anyone with a login.

`401` and `403` are kept apart on purpose: a `401` sends someone to the login
screen, a `403` shows the unlock box. Collapsing them would bounce a signed-in
caller to a login they have already done.

### Lead ownership

Whoever first gets the customer on the phone owns the lead. The call log takes
a `logged_by` name; an outcome of `connected` or `callback` writes it to
`clients.owner`, but only into an empty one — a later caller opening the record
cannot take a lead off the person who earned it. Voicemail, no answer and wrong
number claim nothing; you can leave five voicemails and have spoken to nobody.

The name is picked from a list, not typed: "Fernando M", "fernando" and
"Fernando" are three owners of the same lead, and nobody notices until someone
asks whose it is. `GET /crm/callers` returns `roster` — from `CRM_CALLERS`, so
the people on the phones change in Cloudflare rather than in a deploy — merged
with every name already in the call log, so someone leaving the roster never
makes the leads they own unattributable.

### Rechecking

A lead with a real website should carry a speed score. One that does not was
judged while PageSpeed was unavailable, so nobody ever looked at its site.
`POST /crm/leads/recheck` re-runs the website check on those: the ones that
still fail keep their place and gain the evidence they should have had, and the
ones whose site turns out to be fine are marked `lost` with a reason.

Only untouched leads are considered — status still `lead`, no owner, no calls
logged. Once a person has engaged with a business, what the pipeline thinks
about their website stops being the deciding fact.

Marked, not deleted. It was put in front of someone as a lead, and a row that
quietly disappears is worse than one that says why it is no longer worth a
call.

### Categories

Every category is seeded for every city whether or not it ships switched on,
so turning one on is an `UPDATE`, not a reseed — a reseed would throw away
which cities have already been searched.

| Category | Ships | Offer |
|---|---|---|
| Home Services | on | Credibility Website |
| Auto detailers | off | $99 Website |
| Car dealerships | off | Dealership CRM |

Home Services covers the specialty trades that sub to general contractors, the
small GCs who hire them, and handymen — one category because it is one sales
conversation. For a trade that is a general contractor picking a bid list; for
a handyman it is a homeowner deciding who to let through the door. Same
product. Established GCs are not the target, but nothing needs to know that:
the review ceiling sends anyone big enough to have an agency straight out.

The `subcontractor`, `general` and `handyman` categories it replaces are
renamed in place on startup, in `lead_sources`, `lead_candidates` and
`clients`, so no rebuild is needed and no row loses its `last_run_at`.

The CRM's Lead Pipeline section has a chip per category; clicking one calls
`POST /crm/leads/segments` with `{segment, enabled}`. There is no separate
setting to keep in step — a category is on when its searches are on, and
`lead_sources` is the only place that is recorded.

A category toggle never switches on the home state (`HOME_STATE`, currently
`UT`). Turning on "Auto detailers" should not start ringing the shop down the
road.

A new category is one entry in `SEGMENTS`: key, label, offer, default, and its
search terms. Everything else — the seed grid, the key list, the CRM's toggles
and filters — derives from it.

### Running it

```
# dry run — sources and dedupes, makes NO paid AI calls. Start here.
curl -X POST "$WORKER/crm/leads/run-now?dry=1" -H "Authorization: Bearer $CRM_TOKEN"

# real run, 5 leads
curl -X POST "$WORKER/crm/leads/run-now?limit=5" -H "Authorization: Bearer $CRM_TOKEN"

# what the last 30 runs did, and what they cost
curl "$WORKER/crm/leads/runs" -H "Authorization: Bearer $CRM_TOKEN"
```

The cron trigger runs the same code hourly. **Keep the interval at an hour or
more** — see the comment in `wrangler.toml` for why.

### Adding or changing search queries

Everything the pipeline searches for lives in `lead_sources`. Nothing is
hardcoded.

```sql
-- add one
INSERT INTO lead_sources (query_template, city, state, segment, offer_hint, enabled, created_at)
VALUES ('gutter installer', 'Boise', 'ID', 'contractor', 2, 1, datetime('now'));

-- turn a whole state on or off
UPDATE lead_sources SET enabled = 1 WHERE state = 'UT';

-- stop one query without deleting its history
UPDATE lead_sources SET enabled = 0 WHERE query_template = 'landscaping contractor';
```

`segment` is one of `subcontractor` / `general` / `handyman` / `dealer` and
decides which research questions get asked. `offer_hint` is a starting guess
(1 = $99 site, 2 = credibility site, 3 = dealership CRM); the scorer can
overrule it.

**Who is targeted, as shipped:** specialty trades who sub to general
contractors, plus general contractors that turn out to be small or new.
Handyman and dealer rows are seeded but `enabled = 0` — one UPDATE brings
either back without rebuilding the city list.

**How established a business looks is a hard gate**, not a tiebreaker. The
research step judges it from review volume, years trading, crew and fleet size,
multiple locations and how polished their current site is; the scorer then caps
`growing` at 70 and `established` at 30, which puts the latter below the
qualifying score. General contractors are held to a stricter bar again. A big
settled firm does not buy a cheap website, and calling one wastes the call.

### Changing which segments or cities ship

`lead_sources` is written ONCE, on the first run against an empty table. Editing
`defaultSources()` in the code therefore does nothing to a database that has
already been seeded. To apply a change to the shipped grid:

```
POST /crm/leads/run-now?dry=1&reseed=1
```

That replaces the grid from the code's defaults. **It drops manual edits with
it** — any row you enabled by hand goes back to what the file ships, so re-apply
those afterwards. For a one-off change, the UPDATE statements above are safer.

**Utah ships disabled.** Every UT row has `enabled = 0`, because "businesses
that aren't local" needs a home town to be meaningful. Enable whichever you
want with the UPDATE above.

### What it stores, and what it deliberately doesn't

Google's Places terms allow `place_id` to be stored indefinitely and little
else. So Places fields live in `lead_candidates` only while a candidate is being
judged. On judgement — pushed or rejected — the row is stripped to
`place_id` + status + score + a one-line reason, and the Places and research
blobs are nulled.

That tombstone stops the pipeline paying to re-source the same dead end every
hour, and holds no Places content. A lead that reaches the CRM carries the
phone and website the **business itself publishes**, taken from the enrichment
step's `source_urls`, not a copy of the Places record.

One consequence worth knowing: once a lead is rejected you cannot see the
detail behind it. The score and reason survive; nothing else does. To
re-examine a rejected business you have to re-source it, and pay for it again.

### Safety rails

- **Never overwrites.** The only write to `clients` is an INSERT. A business
  already in the CRM — matched on `place_id`, phone digits, or website domain —
  is skipped entirely, so a caller's hand-typed notes are never touched.
- **`do_not_contact`** on a `clients` row keeps that business out of any future
  run, because dedupe finds it before anything is spent on it.
- **Per-run cap** (`?limit=`, default 5) and a **rolling 24-hour cost ceiling**
  checked before every paid call, so a run that crosses the line mid-batch
  stops cleanly instead of finishing.
- **Three attempts** per candidate, then `status='failed'` and it is left alone.

### Costs

`enrichment_runs.est_cost_usd` is an estimate from `LEAD_COST` in
`leadpipeline.js`. Only the Claude figure is derived from published per-token
rates; the Places and xAI numbers are **placeholders set deliberately high**.
Compare them against a real bill after the first week and correct them —
the daily ceiling is only as good as those constants.

# Invoicing from the quote (Stripe)

The shed CRM raises the deposit and the balance invoice straight off the
quote, sends them from Stripe, and records the payment on its own when the
money clears. It replaces typing the same figures into Invoice 2 Go by hand.

Where it lives: **customer page → each order card → Invoice**.

## Setup

### 1. Add two secrets

Worker → **Settings → Variables and Secrets** → **Add variable**,
Type = **Secret** for both. These are server-side only; nothing Stripe-related
is ever sent to a browser.

| Name | Where to get it |
|---|---|
| `STRIPE_SECRET_KEY` | Stripe → **Developers → API keys** → Secret key. Starts `sk_test_` while testing, `sk_live_` when you go live. |
| `STRIPE_WEBHOOK_SECRET` | Given to you when you create the webhook in step 2. Starts `whsec_`. |

Without `STRIPE_SECRET_KEY` the buttons still price a preview — that is all
local arithmetic — but sending fails with Stripe's own error. Without
`STRIPE_WEBHOOK_SECRET` every incoming webhook is rejected, so invoices go
out and are never marked paid.

### 2. Create the webhook

Stripe → **Developers → Webhooks → Add endpoint**.

- URL: `https://potentia-assistant.thepotentianetwork.workers.dev/stripe/webhook`
- Event to send: **`invoice.paid`** (just that one)

Stripe then shows a signing secret — that is `STRIPE_WEBHOOK_SECRET`.

Every request to that URL is checked against it before the body is even
parsed, and only the `v1` signature scheme is accepted. An unsigned or
wrongly-signed call gets a 400 and nothing is written. That matters: the URL
is public, and what it does is mark an $11,000 shed paid.

### 3. Turn on ACH

Stripe → **Settings → Payment methods** → enable **ACH Direct Debit**.

Invoices offer ACH **and** card. On an $11,000 shed that is **$5 instead of
about $363**, so it is worth mentioning to a customer. Stripe decides how the
two are laid out on the payment page — listing ACH first in the code does not
make it appear first.

The trade-off is real and worth knowing: ACH takes a few days to settle, and
an ACH dispute is final — there is no appeal the way there is with a card
chargeback.

## How a job runs

1. **Invoice → Work out the deposit.** Nothing is sent. You get the exact
   lines and the exact total.
2. Check it, then **Send this deposit invoice**. Stripe emails it.
3. The row changes to **Sent — unpaid**, with **Open ↗** (the page the
   customer pays on) and **Void**.
4. When they pay, the webhook flips it to **Paid** and writes the payment
   into the customer's payment list against that shed. Nothing to type.
5. **Work out the balance** later. It credits what has actually been paid,
   so the balance is the rest of the job.

## What the invoice says

The invoice is the quote, in the quote's own words — nothing gets retyped and
the customer never has to check one document against the other.

- **Across the top:** order number, the build (`10x16 ft · barn · vertical`),
  whether this is the deposit or the balance, and the job total.
- **Line items:** each phase at its pre-tax price — followed by what is in
  that phase — then each adjustment with the note you wrote for it, then sales
  tax — the same lines, in the same
  order, as the quote's price breakdown. A deposit invoice then shows the
  whole job and takes 70% back off as "balance due on completion", so the
  customer can see what they are *not* being asked for yet. A balance invoice
  credits each payment separately instead.
- **Memo:** the build, phase by phase with prices, as far as 500 characters
  allows — it sheds the package contents first, then the sub-items, keeping
  the phases. It never sends a truncated invoice.
- **Footer:** anything thrown in free, what they saved, how the two payments
  work, and that the amounts already include tax.

Press **Work out the deposit** and open *What the customer sees* in the
preview to read the whole thing before it goes.

## Which address it went to

The invoice row shows **to <address>** — where Stripe says it sent it, not
where we asked it to. Those differ when Stripe's copy of the customer is out
of step, and the whole point of the field is that case.

The CRM is the source of truth for the address: the name, email and phone are
pushed to Stripe on **every** invoice, not just the first. Correcting a typo
in the CRM now fixes the next invoice. It did not used to — Stripe's copy was
written once and never touched again, so every later invoice went to the old
address, with Stripe reporting each send as successful.

**In test mode, Stripe does not email customers at all.** It only delivers to
addresses belonging to your Stripe team or a verified domain, so a test cannot
reach a real person. To see a test invoice actually arrive, use the address you
log into Stripe with, or add the one you want under **Settings → Team and
security**. Live mode emails customers normally.

## Texting the link instead of emailing it

Every unpaid invoice row has **Copy pay link** beside **Open ↗**. It copies the
payment page so you can paste it into a text message. Same page the email
links to.

Worth preferring: email is the part of this nobody controls — spam folders,
a wrong address, a provider having a bad day — and these customers text
already. The button disappears once an invoice is paid or voided, because
there is nothing left to pay.

## Activity — knowing a customer paid

`admin-activity.html`, with a count in the header of every admin page.

One stream, newest first: money in, invoices out, new designs and call-back
requests. Filters for each. Every row opens the customer; an invoice row also
links to the invoice.

**Seen** is a timestamp in `localStorage`, not a flag in the database. Per
device, deliberately — marking something read on the phone in the truck should
not hide it from the laptop in the shop — and the server keeps no per-person
state.

The **first load anywhere in the admin draws the line** and flags nothing.
Flagging sixty rows of existing history as new is noise on day one and teaches
you to ignore the dot; leaving the badge dark until you press "mark all as
seen" is a notification that only works after you acknowledge the ones you
never got. Everything after that line is genuinely new.

### Getting told on your phone

The CRM badge only shows when you open it. For an actual push notification the
moment a customer pays, use Stripe — it already does this and needs no code:

- **Stripe iOS app** → sign in → push notifications for successful payments.
- **Dashboard → Settings → Notifications** → email on successful payments.

Stripe knows before the CRM does, so this is the faster signal as well as the
free one. The Activity page is for what happened while you were not watching.

## The admin nav

One menu button, top right, on every admin page. It names the page you are on,
opens the list of the rest, and carries the activity count — on the button and
beside Activity in the menu, so the two cannot disagree.

Defined once, in `admin-nav.js`. Six pages used to hand-write their own header
bar and they had drifted: Activity had no link to Data, Pricing appeared on two
pages out of six, and the same destination was called "Customers" on one and
"All Customers" on another. `tests/admin-nav.test.mjs` fails if any page starts
hand-writing links in its header again.

To add a page, put it in `PAGES` at the top of `admin-nav.js`. Nothing else.

## The schedule page

`admin-schedule.html`, linked from the header on every admin page. Every
concrete pour and shed install across every customer, grouped by date, with
**Today** and **Tomorrow** called out.

Each job shows the customer (tap through to their page), the build, the
address, the note, how many days it takes, and the order it belongs to —
plus **Call**, **Text** and **Map**. No second page load: the
endpoint returns everything the page draws.

Two views, **Month** and **List**, remembered per device.

**Month** is a real calendar — six weeks of cells, today outlined, each job a
chip on its day. A multi-day install occupies every day it runs, not just the
day it starts; a calendar that marks only start dates tells you the yard is
free on a day it is not. Continuing days are prefixed with a dot so they do
not read as a second job. Tap any day to open its jobs in full underneath,
with Call, Text and Map. Arrows step the month; Today comes back.

On a phone the chips become dots — a truncated name is worse than no name —
and tapping the day shows them properly.

**List** is the original: range buttons for next 7 days, next 30 (the
default), everything, and past. `GET /admin/schedule?from=&to=` bounds it by install date, inclusive
at both ends, plain `YYYY-MM-DD`. Anything else in those parameters is
ignored rather than obeyed.

The dates are the part that fails silently. `new Date('2026-10-15')` parses as
UTC midnight, which in Utah is the evening of the 14th — a page built that way
heads every job a day early and looks completely normal doing it. The page
builds dates from their parts in local time, and the browser test runs Chrome
under `TZ=America/Denver` for exactly this reason: in UTC, where this machine
and Cloudflare both run, the wrong version passes everything.

## Planning a build from one date

On a won order, **Build schedule → Plan the build**. Enter one date and the
rest follow. It shows the plan before booking anything.

| Foundation | You enter | What gets booked |
|---|---|---|
| Concrete pad | Pour date | prep (working day before), pour, shop build (day before install), install a **week** after the pour |
| Gravel pad | Pad date | materials, shop build, **then** the pad (the date entered — the working day before the install), install the next working day. The shed is already built when the gravel goes in; the crew often starts setting it the same afternoon |
| None | Install date | shop build the working day before, then the install |

The install is **2 days** by default; change it in the form. Only the install
takes more than a day.

**Working days are Monday to Friday.** Saturday is a catch-up day, not a day to
start something on, so nothing is ever scheduled onto a weekend. That matters
most for the shop day: an install on a Monday is built on the Friday, not the
Sunday. A weekend date typed into the form is moved to the Monday, and
everything else is planned from there rather than being quietly a day out.

The cure week is counted in **calendar** days — concrete cures over the
weekend too — then moved onto a working day if it needs to be.

Every foundation also gets a **materials** day, the working day before the
shop build.

Concrete and gravel run in **different orders**: concrete is poured first so it
cures while the shed is built; gravel needs no cure, so it goes in last. On the
customer's tracking page a concrete pour is part of *Pre-build* and a gravel pad
is part of *Build day*. Customers see those dates on their portal.

Example — gravel, pad date Tue Oct 13 2026: materials Fri Oct 9 → shop build
Mon Oct 12 → gravel pad Tue Oct 13 → install Wed Oct 14.
Concrete, pour date Wed Oct 7 2026: prep Tue Oct 6 → pour Wed Oct 7 → materials
Mon Oct 12 → shop build Tue Oct 13 → install Wed Oct 14.

Re-planning replaces what is already booked, so it never happens by default:
the preview says how many bookings it would lose and the button says *Replace
and book*. The dates are recomputed on the server when you confirm, never
taken from the browser.

The rules live in `worker/schedule.js` and are tested against named weekdays,
including in six timezones — local-time arithmetic moves a plain calendar day
for anyone east of UTC, and this machine and Cloudflare both run in UTC where
the wrong version looks identical.

## Google Calendar invites (removed)

Google Calendar **Invite ↗** buttons used to open a pre-filled event with the
customer as a guest. That is gone. Customers now see their dates on the
portal, so the CRM no longer builds `calendar.google.com` links, and
`INSTALL_CALENDAR_GUESTS` is unused.

The schedule page and the customer page still show the booked dates themselves.
The build-schedule message lists those dates and the tracking link; it no
longer appends add-to-calendar URLs.

## Going live

Three things change together, and the third is easy to miss:

1. Replace `STRIPE_SECRET_KEY` with the `sk_live_` key.
2. Create a **second** webhook endpoint in live mode — same URL, same
   `invoice.paid` event — and replace `STRIPE_WEBHOOK_SECRET` with its
   signing secret. Test and live webhooks are separate. Skipping this is the
   classic mistake: invoices send fine and never flip to Paid.
3. Nothing, as it happens — but only because the code now handles it. Stripe
   customer ids are per-environment, so every customer invoiced in test mode
   has a test-mode `cus_...` stored against them that a live key cannot see.
   That used to mean the first real invoice of every existing customer would
   fail. Now a customer id Stripe reports as missing is replaced with a fresh
   one and the new id stored. Any other Stripe refusal still stops, so a bad
   key or an outage cannot quietly produce a duplicate customer.

To prove email works on live without spending anything: invoice yourself,
confirm it arrives, then **Void** it. Voiding an unpaid invoice is free.
Do not pay it — a live payment is a real charge, and Stripe keeps its
processing fee even after a refund.

## When an invoice says unpaid and you think it isn't

Press **Check Stripe** on the invoice row. It asks Stripe what actually
happened and updates the CRM from the answer — records the payment if it
cleared, marks it voided or written off if that is what Stripe says, and
restores the pay link if one was missing.

It reads from Stripe and writes only to our own records. Nothing on the
customer's invoice changes, and pressing it repeatedly cannot record the same
payment twice: both it and the webhook go through one function that stops at
an invoice already marked paid.

Why it exists: the webhook is the normal path and webhooks get missed. The
failure mode is the CRM insisting a customer has not paid when they have,
which costs you chasing someone who already sent you money — and nothing about
it looks broken.

If Check Stripe says the invoice is still unpaid, the payment genuinely has
not reached Stripe. If it flips the row, the webhook is the thing to look at:
**Developers → Webhooks → your endpoint** shows every delivery and the
response it got. A `400` there means `STRIPE_WEBHOOK_SECRET` does not match
that endpoint's signing secret.

## The things that will bite, and what stops them

- **A sent invoice cannot be edited.** Stripe treats a finalized invoice as a
  legal document. Wrong figure → **Void** it (which voids the customer's copy
  too) and send a corrected one. This is why every send shows a preview first
  and why there is no one-click send.
- **Two invoices out at once double-bills.** The balance credits money
  *received*, not money invoiced — the only honest basis for a bill. So if you
  raise the balance while the deposit is still unpaid, the customer holds two
  bills adding up to more than the shed. The preview says so in yellow, gives
  the combined figure, and makes you confirm twice. Normally: wait for the
  deposit to clear.
- **Payments with no shed against them are not credited.** A repeat customer
  can have two builds; a payment not assigned to one is not netted off either.
  The preview warns, and the payment list has a dropdown to assign it.
- **A failed send does not lock the shed out.** Stripe remembers an
  idempotency key for 24 hours and refuses to reuse one with different
  parameters. The key used to be built from the shed, the kind and the count
  of prior invoices — nothing about the request — so a failed attempt followed
  by any change came back *"Keys for idempotent requests can only be used with
  the same parameters they were first used with"* and stayed stuck for a day.
  The key now carries a fingerprint of what is being sent: an unchanged
  request still collapses a double tap into one invoice, while a corrected one
  gets a fresh key immediately.
- **One live invoice of each kind per shed.** A second attempt is refused
  until the first is voided, so a double-tap a week apart cannot bill twice.
- **A paid invoice has no Void button.** The money has moved — that is a
  refund, done in Stripe.
- **Stripe's string limit is 500, and it is enforced.** Stripe documents the
  header-field limits (40 / 140) and not the memo's, so the memo was first
  capped at a "conservative" 1200 — until a real invoice came back *"must be
  at most 500 characters"* and did not send. Everything is capped at 500 now,
  measured rather than guessed, and `worker/invoices.test.mjs` checks every
  string against that figure written out on its own. The old cap test could
  not have caught it: it compared the memo to the same wrong constant the code
  was using.
- **What is in a phase is named on the phase's line**, not in the memo — 500
  characters does not fit a real shed's itemisation, and beside the money is
  where it is most use anyway. Names only: the sub-items add up to the figure
  on the same line, and printing both invites a check that will not balance.
- **Tax is not recalculated by Stripe.** `automatic_tax` is off on purpose:
  the quote already applied Utah's 7.25% and the line amounts are
  tax-inclusive. Turning it on in Stripe would tax the tax.

## Testing it before going live

Use the `sk_test_` key and Stripe's test mode. Card `4242 4242 4242 4242`,
any future expiry, any CVC. Send yourself a deposit invoice, pay it, and
check the CRM flips it to Paid on its own. Then swap in the live key.

## Checking a change didn't break it

```
node --test worker/invoices.test.mjs worker/stripe.test.mjs \
  worker/stripewebhook.test.mjs worker/invoiceendpoints.test.mjs
node --experimental-sqlite tests/invoice-buttons.test.mjs
```

The last one drives the real page in a real browser against the real Worker
with Stripe stubbed, and its main job is to prove that the first click on an
invoice button sends nothing.

## Send Build Schedule

On a won order with dates booked, **Send Build Schedule** (when that control
is present) asks the worker for a message: each booked stage in plain words
("Gravel pad: Tue Oct 13 - at your place") and their private tracking link.
There are no add-to-calendar links; dates also appear on the customer portal.

The message is written by the worker — `POST /admin/submissions/:id/schedule-message`,
using `scheduleMessage()` in `schedulemsg.js` — not by the page. When Twilio is
connected, that same function is what sends it automatically; only delivery
changes.


---

## Payments come off the Stripe bill

Every payment recorded against a build — marked by hand (cash, check,
cashier's check, Invoice2go, Venmo, Zelle, card, other) or written by the
Stripe webhook / Check Stripe when an invoice is paid — is subtracted before
anything is billed:

- **Balance invoice** = job total (tax incl.) − all payments on that build.
- **Deposit invoice** = 50% deposit − all payments on that build (it used to
  ignore them, so a deposit taken by check or on Invoice2go was billed again).
- Nothing left → no Stripe call; the endpoint answers `code: "paid_in_full"`
  or `"deposit_covered"` and the CRM shows "Paid in full".
- All sums are in integer cents; amounts are stored rounded to the cent.
- A payment with **no build** is not credited anywhere (the CRM asks before
  saving one). A Stripe invoice that is sent but unpaid is not subtracted.

Endpoints (admin auth):

- `GET /admin/customers/:id/balances` — per priced build: `job_total`,
  `paid`, `balance_due`, `deposit_due`, `paid_in_full`, `payments[]`,
  `open_invoices[]`; plus `unassigned {count,total}`. Read-only.
- `POST /admin/payments/:id` — edit `amount`, `method`, `paid_at`, `note`,
  `submission_id`. Amount/method of a `stripe` row are refused (409).

No D1 migration: the payments/invoices tables and columns already exist.
Deploy the worker before the page: `admin-customer.html` falls back to the
old buttons if `/balances` is missing, but the Edit button needs the new route.

---

## Billing by phase

The quote already splits each job into phases (quoteLines rows: site
clearance if any, Concrete Pad, Shed, Interior) and prints a 50% deposit per
phase. Phase billing uses those figures: each phase = its 50% deposit
(collected before it starts) + the remaining 70% (due once it is done, added
to the next phase's bill). The CRM ticks the next bill for you (next unpaid
deposit + the rest of earlier started phases) and you can change it.

- `POST /admin/invoices {submission_id, kind:"phase", parts:[{phase, part:"deposit"|"remainder"}], preview?}`
  — one Stripe invoice, a line per phase part, credits per payment, a memo
  explaining how phased payment works. Due on receipt. A part already on a
  sent, unpaid phase invoice is refused (409).
- `GET /admin/customers/:id/balances` now also returns `phases`, `suggested`,
  per-payment `applied_to`, and `phase_tracking`.
- `POST /admin/payments/:id {phase: n|null}` and `POST .../payments {phase}` tag
  a payment to a phase.

Which phase a payment covers lives in `payments.phase_alloc` (JSON), added by
**`worker/migrations/0001_payment_phases.sql` — run by hand after a D1 backup**.
Until it runs, everything works except tagging (409 `needs_migration`); untagged
payments fill phase deposits first, then remainders, in phase order. A paid
phase invoice books its payment against the parts it billed (stored on the
invoice's `lines` JSON as `covers`).

### Several builds billed together

`POST /admin/invoices {submission_id, builds:[7,38], kind:"phase", parts:[{phase, part, sub?}]}`
bills a customer's builds as one job: one Stripe invoice per step. Phases are
matched by kind (quoteLines tags rows clearance / foundation / shed / interior),
numbered over the kinds any of the builds has; `phase` in `parts` is that
combined number, and `sub` narrows a part to one build. Lines are one per build
per part ("Phase 2: Shed deposit (50%) — 10x20 Gable / A-Frame"). Every cover
carries its `sub`; the invoice row is stored against the first build.
Paid -> one payment per build (each with its own `phase_alloc`), written in one
batch with the status flip. Parts on any open phase invoice — combined or not —
are refused from every side. `GET /admin/customers/:id/balances?together=7,38`
returns the combined view and suggestion. Builds must belong to one customer.

Every line is what is LEFT on that part, payments folded in; the memo says what
was applied. Payments not assigned to a build are never credited (warning).

## Briefing API (`/api/briefing`, "Good morning, Jarvis")

Read-only, server-to-server JSON for the Jarvis dashboard's Node server. Never
called from a browser (no CORS headers). Every response includes
`requires_approval: true` and `side_effects: "none"`: the API suggests and
drafts, and the user acts. Nothing in it sends, saves or schedules anything.

| Route | What it returns |
|---|---|
| `GET /api/briefing?days=1&sections=...` | Full briefing: `quote`, `recommended_action`, `display` sections, `spoken` (about 150 words max), `intents` |
| `GET /api/briefing/lead/:id` | One lead: contact info, designs, last 3 notes, call count, plus a `spoken` summary |
| `GET /api/briefing/follow-ups` | Follow-ups due today or overdue, dormant customers included |
| `GET /api/briefing/emails` | Important emails waiting on a reply (`status`: ok, disabled or error) |
| `GET /api/briefing/draft?kind=lead\|follow_up\|email&id=...` | Draft text only (`sent: false, saved: false`) |

All routes need `Authorization: Bearer <BRIEFING_API_KEY>`. Without the
secret they return 503; with a wrong key, 401. The limit is 30 requests a
minute per IP, kept in memory, so the API makes no D1 writes.

### Secrets

| Name | Required | Purpose |
|---|---|---|
| `BRIEFING_API_KEY` | yes | Shared bearer key. Keep it only in the Jarvis Node server's env, never in browser code. |
| `BRIEFING_EMAIL_ENABLED` | for email | Must be exactly `true`, otherwise the email section is `disabled`. |
| `GMAIL_CLIENT_ID` / `GMAIL_CLIENT_SECRET` | for email | OAuth client (type "Web application" or "Desktop") in a Google Cloud project you own. |
| `GMAIL_REFRESH_TOKEN` | for email | Refresh token for info@shedpro-utah.com, consented with ONLY `https://www.googleapis.com/auth/gmail.readonly`. |
| `GMAIL_SELF_ADDRESSES` | for email | Comma list of your own addresses, e.g. `info@shedpro-utah.com`. Threads where you wrote last are skipped. |

### Why this email design

The options considered:

- **OAuth refresh token restricted to `gmail.readonly`, stored as Worker secrets (chosen).** Read-only is enforced twice. Google grants only that scope, and `gmail.js` checks the scope Google reports on every token exchange: a token carrying send, modify or full-mail access is refused and the section shows `error`. Revoking access takes one click at myaccount.google.com → Security → Third-party access.
- **Google Workspace service account with domain-wide delegation (rejected).** The key is a long-lived private key that can impersonate any user in the domain. That is far more power than reading one inbox needs.
- **Jarvis's Node server reads Gmail itself (acceptable alternative).** This keeps Google credentials off Cloudflare entirely. If you prefer it, leave `BRIEFING_EMAIL_ENABLED` unset and run the same `filterImportantEmails` logic in Node. The worker's briefing works without email.

What is read: unread inbox threads from the last 3 days, excluding the
Promotions, Social, Updates and Forums categories. For each thread the worker
fetches only From, Subject and Date headers plus Gmail's own short snippet
(`format=metadata`, which does not mark anything read). The snippet is trimmed
to 140 characters. A thread counts as needing a reply when its last message is
unread and inbound, is not from you or from an automated or no-reply sender,
and is either marked IMPORTANT by Gmail or comes from a CRM customer's email
address. Email content is never written to D1 or cached; it is fetched fresh
for each request.

### Setup steps (when you decide to turn email on)

1. In Google Cloud Console (a project you own), enable the **Gmail API**.
2. Under OAuth consent screen, add the single scope `.../auth/gmail.readonly`. Use Internal if this is a Workspace account, otherwise add info@shedpro-utah.com as a test user.
3. Create an OAuth client ID. Note the client ID and secret.
4. Get a refresh token for info@shedpro-utah.com with `access_type=offline&prompt=consent&scope=https://www.googleapis.com/auth/gmail.readonly`, for example via the OAuth 2.0 Playground with "Use your own OAuth credentials" ticked.
5. Add the secrets above to the Worker (Settings → Variables and Secrets, type Secret), then set `BRIEFING_EMAIL_ENABLED` = `true`.
6. Check it: `curl -H "Authorization: Bearer $KEY" https://<worker>/api/briefing/emails` should show `"status":"ok"`.

## Sessions (security hardening, Oct 26 2026)

- Secrets per area: `ADMIN_SESSION_SECRET` (shed admin), `CRM_SESSION_SECRET` (CRM),
  `LEADS_SESSION_SECRET` (lead-generator unlock). An unset CRM/LEADS secret falls back
  to `ADMIN_SESSION_SECRET` for backwards compatibility — **production should set all
  three to distinct random values** (`openssl rand -base64 48`).
- Every session is a row in `sessions` (admin → `DB`, crm/leads → `CRM_DB`); auth requires
  the row to exist, match the area, be unrevoked and unexpired. Table is created lazily;
  `migrations/0004_sessions.sql` creates it explicitly.
- Lifetime: `SESSION_TTL_MS` = 4 hours.
- `POST /admin/logout` and `POST /crm/logout` (also revokes `X-Leads-Unlock`) revoke server-side.
- Uncaught errors return `{ "error": "Server error" }`; detail goes to `console.error` only.

## Who worked with the customer (closer) on a quote

An emailed quote is signed `<First name>, ShedPro` by whoever the sender picks in
**Who worked with this customer?** It is required before sending.

- **The list:** `worker/closers.js` (`CLOSERS`, plus `OWNER_CLOSER` for the admin login only). Edit it there; the
  pickers, the signature and the server-side check all read it. All three closers have `teams: ["absolute_built"]` (Kayden's
  team). A partner team with no closers gets no picker: its quote emails are signed with the rep's own first name
  and no closer is stored.
- **Invoice notices:** signed by the closer saved on that quote, else `Kayden, ShedPro`.
- **No contact or call line** in either quote email.
- **Admin:** `quote.html` (toolbar, above the quote). Email quote stays off until a closer is picked; picking saves it
  via `POST /admin/submissions/:id/closer` and the mailto draft is signed with their name. The sales role may use
  the same routes (no owner option).
- **Partner portal:** the Email quote dialog on `portal-partner-lead.html`. `quote/preview` and `quote/send` return
  400 `closer_required` without a closer on that team's list; the closer is saved only after a successful send.
- **Stored on the quote:** `submissions.closer` (id), `closer_name`, `closer_set_at`, `closer_set_by`
  (`admin`, `sales`, `team:<team>`). Migration `migrations/0011_submission_closer.sql`; the worker also adds the
  columns lazily. Shown as "Closer: …" on the customer page order card and the partner quote card.
- **Default:** this quote's saved closer, else the customer's last one, else the last one that login/team used.
