# IQAC SDUAHER: Evidence ERP (prototype)

Prototype of the Internal Quality Assurance Cell's evidence workflow for Sri Devaraj Urs Academy of Higher Education and Research.

## Workflow

Department → Nodal Officer (checks) → Principal / Head → NAAC Criterion Convener → IQAC Coordinator / Registrar (final approval: validates, scores 0 to 4 and locks) → Data Analytics (releases, or requests a recheck) → External Validator

- A return goes back to whoever submitted the record, with a remark.
- The SDG and NIRF Coordinators review tags alongside the flow without holding it up.
- Binary criteria are verified alongside the flow: criteria 1 to 7 by the NAAC Convener with the same number, and criteria 8, 9 and 10 by the IQAC Coordinator / Registrar.
- Evidence that fits no AQAR metric can be sent as "binary only". The Convener of its binary criterion verifies it; for criteria 8 to 10 it goes from the Principal straight to the IQAC.
- Nodal Officers can also enter evidence directly, for units without a department login.

## Desks (72)

46 departments, 7 Nodal Officers, 7 Principals / Heads, 7 NAAC Criterion Conveners, SDG Coordinator, NIRF Coordinator, IQAC Coordinator / Registrar, Data Analytics, External Validator.

## Frameworks

- NAAC: 7 criteria, 35 Key Indicators and 126 metrics, as in SDUAHER's AQAR 2024-25 (Health Sciences University format).
- NIRF: 5 parameters. SDG: 17 goals.
- Binary accreditation (draft): 10 criteria and 68 metrics from a third-party summary dated 19-03-2024. Not an official NAAC manual; verify with NAAC. The link from AQAR metrics to binary metrics and the Good / Concern / Weak cut-off are working assumptions.

Scores are an internal IQAC readiness score, not a NAAC grade or NIRF rank.

## AI-enabled data collection: the website's own AI

A department adds a PDF or photo, and an AI that runs inside the visitor's browser suggests the title, date, description, NAAC metric (three best matches), binary metric, NIRF parameter and SDGs. There is no API key, no cost and no outside AI company: reading a document sends it nowhere. It is uploaded only when the form is submitted.

- Code: `assets/ai/reader.js`. Metric index: `assets/ai/index.json`.
- Model: all-MiniLM-L6-v2 (Apache 2.0), stored in `assets/ai/model` in 8 parts that the reader joins. Open-source tools loaded from jsDelivr: pdf.js, Tesseract.js and Transformers.js.
- Accuracy on 45 passages from SDUAHER's AQAR 2024-25, where the correct metric is known: first suggestion right 67%, correct metric in the top three 80%. On 178 evidence document names: 62% and 78%. The passages were used only for testing. The word mix was chosen on the same sets, so new documents may score a little lower.
- When the confidence shown is "high", the first suggestion was right for 20 of 21 passages and 95 of 113 names.
- Binary metric: read from the document itself; when the AI is unsure, it follows the AQAR metric. On 26 sample sentences written by the developer the first suggestion was right for 25, so expect lower accuracy on real documents.
- Limits: English only. Handwriting and poor scans are unreliable. It reads 10 pages of a PDF, or 3 pages of a scan.
- It only suggests. A person must confirm every field before the form can be sent.

## Data

This is a shared demo: everyone using the link sees the same demo records, approvals, scores and uploaded documents (stored in Supabase; see `supabase-setup.sql`). All submitted records are demo data, marked "Demo". Upload sample files only, never real or personal documents. Add `?local=1` to the address to practise alone in your own browser.

The Frameworks page has a separate, read-only "Previous years" section with the evidence links SDUAHER published with its AQAR 2024-25.

SDG icons are used under the UN guidelines for use of the SDG logo and icons: https://www.un.org/sustainabledevelopment/news/communications-material/ . NAAC and NIRF logos identify those frameworks and do not imply endorsement.
