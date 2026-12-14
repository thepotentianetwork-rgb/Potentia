-- Remove "Floor Weather Guard" and "Radiant Roof Barrier" from the live price sheet.
-- NOT RUN. Run only after Nando approves go-live AND the worker is deployed.
-- Guarded on the updated_at read on 2026-12-14 (set by the Dec 12 price cut); if anyone
-- edited pricing since, this matches 0 rows and changes nothing. Expect changes = 1.
-- Back up first: /workspace/remove-addons-data/pricing_config-id1-before.json (also take a fresh D1 export).
UPDATE pricing_config
SET data = json_remove(data,
      '$.SELL.options.perSqft."Floor Weather Guard"',
      '$.SELL.options.perSqft."Radiant Roof Barrier"'),
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id = 1 AND updated_at = '2026-12-12T22:52:09.037Z';
