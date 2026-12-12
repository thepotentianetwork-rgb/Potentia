# Base-shed price cut: -10% under 200 sq ft (PREPARED, NOT LIVE)

Scope (Nando, 12 Dec 2026): only the base size/style price of the shed, only sizes with W x L < 200 sq ft.
Doors, add-ons, upgrades and every shed of 200 sq ft or more stay exactly as they are.

The base prices are NOT in git. They live in D1 potentia-shed, table pricing_config id=1
(snapshot keys baseSheets.* and SELL.baseSheets.*, kept identical). So the cut is a data change, not a code change:
no worker code changes on this branch.

- build-under200-cut.py: reads the live snapshot (GET /shed/pricing-config), writes the cut snapshot + CSV
- price-cut-base-under200.csv: every changed cell (230 cells across 8 sheets), current -> new, nearest $1 (same convention as the 23 Nov raise)
- Exactly-200 sqft sizes (10x20 on every sheet) are NOT changed.
- The cut snapshot and the apply SQL are kept on the box in /workspace/price-cut-data/, not in git.

Go live: D1 backup (and guard on updated_at), apply SQL to pricing_config id=1. No worker deploy is needed because no code changed.
Saved/sent quotes keep their stored prices.
