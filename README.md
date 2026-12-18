# SUPPLIERS1 — BC mechanical & electrical supplier directory and catalogue feed

The supplier directory and item catalogue for **Ferralith Consulting**, feeding
**SlipCurve Estimating** directly: the Estimating module's Pricing Library has a
**Suppliers** tab that reads this repo on every open (via SlipCurve's
`engine/mc-suppliers.js`). Nothing is copied into SlipCurve — correct or extend
the data here and every SlipCurve install sees it on its next open, with no deploy.

Catalogue growth for Motion Canada and Trane Supply publishes to
[SUPPLIERS2](https://github.com/GOSTROGIS/SUPPLIERS2); the loader merges each
supplier's part files across both repos, so the two together are the full feed.
Everything already published here stays here.

## Files

- `data/suppliers.json` — the canonical directory (91 verified BC suppliers).
- `data/suppliers.csv` — a flat mirror (one row per supplier) for spreadsheet use and
  for SlipCurve's price-book CSV import.
- `data/items-index.json` — the catalogue index: per-supplier item counts and part
  files, with a `generated` stamp. This index, not this README, is the source of
  truth for counts.
- `data/items/` — catalogue part files, one JSON array per file, split per supplier
  as catalogues grow. Prices are numeric or `null` (login-gated prices stay `null`,
  shown as `n/a`); prices are never guessed.

## Directory record shape

| field | meaning |
| --- | --- |
| `id` | stable slug for the supplier |
| `name` | trading name |
| `trades` | `electrical`, `mechanical`, or both |
| `categories` | what they sell (plumbing, HVAC, wire & cable, …) |
| `divisions` | MasterFormat divisions served (21/22/23/26/27/28/33) |
| `hq` | head office city |
| `locations` | verified BC branch cities (`{city, address?, phone?}`) |
| `phone` | head-office or main BC branch line, as published |
| `website` | company site |
| `notes` | one line of context (ownership, founding, caveats) |
| `source` | where the record was verified |

## Rules for edits

- A supplier belongs here only with a **verified physical presence in BC** and a
  source checked at edit time. Branch lists are the verified subsets — large
  nationals may run additional small counters; add them as they are verified.
- Companies checked and found to have **no** BC presence stay out (Marks Supply,
  Johnstone Supply Canada, Lumen, Franklin Empire, Gerrie Electric, etc. —
  researched 2026-12-03).
- EMCO divisions that trade under their own names and counters (Noble BC,
  Independent Supply, Westlund, Universal Supply) are separate records on purpose:
  an estimator calls the counter, not the parent.

## Expansion sweep (2026-12-03, second pass)

Nine more suppliers verified against their own sites/locators and added: Kasa Supply, Gregg Distributors, Motion Canada, Grainger Canada, Viking SupplyNet, Spartan Controls, Wajax, Commercial Lighting Products, Convoy Supply. Checked and rejected this pass: Würth Canada (sales reps only, no BC location), Desco, United Refrigeration Canada (Ontario only), Titan Enersave, CD/M2 Lightworks, PS Refrigeration (not wholesalers). White Cap Canada, Fastenal Canada, and Flocor, unverified in this pass, were verified and added in later sweeps.
