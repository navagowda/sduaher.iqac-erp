# IQAC SDUAHER: Evidence ERP (prototype)

Prototype of the Internal Quality Assurance Cell's evidence workflow for Sri Devaraj Urs Academy of Higher Education and Research.

## Workflow

Department → Nodal Officer (checks) → Principal / Head → NAAC Criterion Convener → IQAC Coordinator / Registrar (final approval: validates, scores 0 to 4 and locks) → Data Analytics (releases, or requests a recheck) → External Validator

- A return goes back to whoever submitted the record, with a remark.
- The SDG and NIRF Coordinators review tags alongside the flow without holding it up.
- Nodal Officers can also enter evidence directly, for units without a department login.

## Desks (72)

46 departments, 7 Nodal Officers, 7 Principals / Heads, 7 NAAC Criterion Conveners, SDG Coordinator, NIRF Coordinator, IQAC Coordinator / Registrar, Data Analytics, External Validator.

## Frameworks

- NAAC: 7 criteria, 35 Key Indicators and 126 metrics, as in SDUAHER's AQAR 2024-25 (Health Sciences University format).
- NIRF: 5 parameters. SDG: 17 goals.
- Binary accreditation (draft): 10 criteria and 68 metrics from a third-party summary dated 19-03-2024. Not an official NAAC manual; verify with NAAC. The link from AQAR metrics to binary metrics and the Good / Concern / Weak cut-off are working assumptions.

Scores are an internal IQAC readiness score, not a NAAC grade or NIRF rank.

## AI-enabled data collection

A department adds a document and the AI suggests the title, date, description, NAAC metric, binary metric, NIRF parameter and SDGs, with reasons and warnings. A person checks every field before sending. To switch it on, see `supabase/AI-SETUP.md`.

## Data

This is a shared demo: everyone using the link sees the same demo records, approvals, scores and uploaded documents (stored in Supabase; see `supabase-setup.sql`). All submitted records are demo data, marked "Demo". Upload sample files only, never real or personal documents. Add `?local=1` to the address to practise alone in your own browser.

The Frameworks page has a separate, read-only "Previous years" section with the evidence links SDUAHER published with its AQAR 2024-25.

SDG icons are used under the UN guidelines for use of the SDG logo and icons: https://www.un.org/sustainabledevelopment/news/communications-material/ . NAAC and NIRF logos identify those frameworks and do not imply endorsement.
