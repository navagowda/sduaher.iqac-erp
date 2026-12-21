# IQAC SDUAHER — Evidence ERP (prototype)

Prototype of the Internal Quality Assurance Cell's evidence workflow for Sri Devaraj Urs Academy of Higher Education and Research.

## Workflow

Nodal Officer → Principal / Head → NAAC Criterion Convener → IQAC Coordinator / Registrar (validates and scores 0–4) → Data Analytics (analyses and sends) → External Validator

- SDG Coordinator and NIRF Coordinator review tags alongside the flow without holding it up.
- A return goes back to the Nodal Officer with a remark; Data Analytics can send a record back to the IQAC.

## Desks (26)

7 Nodal Officers, 7 Principals / Heads, 7 NAAC Criterion Conveners, SDG Coordinator, NIRF Coordinator, IQAC Coordinator / Registrar, Data Analytics, External Validator.

## NAAC structure

7 criteria, 35 Key Indicators and 126 metrics, taken from SDUAHER's AQAR 2024-25 (NAAC Health Sciences University format). Nodal Officers tag each record to a metric.

## Every desk

- My frameworks page: NAAC (criterion → Key Indicator → metric), NIRF and SDG views of the desk's own records, with counts, validated share and average IQAC score, plus Excel and ZIP downloads.
- Filters on record lists: stage, institution, NAAC criterion → Key Indicator → metric, NIRF parameter, SDG.

Scores are an internal IQAC readiness score (0 Insufficient to 4 Excellent), not a NAAC grade or NIRF rank.

## Data

This is a shared demo: everyone using the link sees the same practice records, approvals, scores and uploaded documents (stored in a Supabase project; see `supabase-setup.sql`). Upload sample files only, never real or personal documents. Add `?local=1` to the address to practise alone in your own browser.

SDG icons are used under the UN guidelines for use of the SDG logo and icons: https://www.un.org/sustainabledevelopment/news/communications-material/ . NAAC and NIRF logos identify those frameworks and do not imply endorsement.
