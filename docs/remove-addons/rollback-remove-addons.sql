-- Puts the two per-sqft rates back (rates as of 2026-12-14). Only needed if the removal is reverted.
UPDATE pricing_config
SET data = json_set(data,
      '$.SELL.options.perSqft."Floor Weather Guard"', json('{"rate":6.04,"basis":"floor"}'),
      '$.SELL.options.perSqft."Radiant Roof Barrier"', json('{"rate":1.21,"basis":"roof"}')),
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id = 1;
