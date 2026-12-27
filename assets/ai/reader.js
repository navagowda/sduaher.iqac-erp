// SDUAHER IQAC ERP: the website's own document reader.
// Everything runs in the visitor's browser. The document is never sent to any server or AI company.
//   1. PDF text is read with pdf.js; photos and scanned pages are read with Tesseract (English).
//   2. A small open-source language model (all-MiniLM-L6-v2, Apache 2.0) stored with this site compares the
//      document's meaning with each AQAR metric and each draft binary metric, together with a word match.
//      It returns the three best matches of each.
//   3. Title, date and description are picked from the document's own words by simple rules.
// It only suggests. A person checks every field.
const CDN = "https://cdn.jsdelivr.net/npm/";
const PDFJS = CDN + "pdfjs-dist@4.10.38/build/", OCR = CDN + "tesseract.js@5.1.1/dist/tesseract.esm.min.js", TRANSFORMERS = CDN + "@huggingface/transformers@3.8.1";
const MAX_PAGES = 10, OCR_PAGES = 3;

/* ---------- text rules (no libraries, also tested outside the browser) ---------- */
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const iso = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCMonth() == m - 1 && t.getUTCDate() == d ? `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` : ""; };
const MON = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
export function findDates(text, today) {
  const out = [], add = (y, m, d, i) => { const v = iso(+y, +m, +d); if (v && v >= "2010-01-01" && v <= today) out.push({ v, i }); };
  let m;
  const r1 = /\b(\d{1,2})\s*[-\/.]\s*(\d{1,2})\s*[-\/.]\s*(20\d{2})\b/g; while (m = r1.exec(text)) add(m[3], m[2], m[1], m.index); // day before month
  const r2 = new RegExp("\\b(\\d{1,2})(?:st|nd|rd|th)?(?:\\s*(?:to|and|&|-|–)\\s*\\d{1,2}(?:st|nd|rd|th)?)?\\s*(?:of\\s+)?[-,]?\\s*" + MON + "\\.?\\s*[-,]?\\s*(20\\d{2})\\b", "gi"); while (m = r2.exec(text)) add(m[3], MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, m[1], m.index);
  const r3 = new RegExp("\\b" + MON + "\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\s*,?\\s+(20\\d{2})\\b", "gi"); while (m = r3.exec(text)) add(m[3], MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, m[2], m.index);
  const r4 = /\b(20\d{2})-(\d{2})-(\d{2})\b/g; while (m = r4.exec(text)) add(m[1], m[2], m[3], m.index);
  // Prefer a date tied to the activity, then a labelled date, then the first one. Avoid "last date", "ref" and birth dates.
  for (const x of out) { const b = text.slice(Math.max(0, x.i - 45), x.i).toLowerCase();
    x.s = /(held|conducted|organi[sz]ed|celebrated|observed|took place|scheduled|inaugurated|attended)[^.]{0,38}$/.test(b) || /(date of (the )?(activity|event|programme|program|camp|workshop|meeting)|event date)\W*$/.test(b) ? 3 : /\bon\W+$/.test(b) ? 2 : /\bdated?\b\W*$/.test(b) ? 1.5 : 1;
    if (/(ref|letter|order|circular|no)\b[^.]{0,20}$/.test(b)) x.s -= 1; if (/(birth|dob|last date|valid|expir|deadline|before)[^.]{0,15}$/.test(b)) x.s -= 2; }
  return out.sort((a, b) => b.s - a.s || a.i - b.i);
}
const HEADER = /academy of higher education|deemed to be|university|medical college|college of|institut|department of|\bdept\b|tamaka|kolar|karnataka|india\b|affiliated|accredited|recogni[sz]ed by|estd|www\.|https?:|@|phone|^\W*(ref|no|date|to|from|the|sir|dear|respected|page|sl)\b\W*/i;
const EVENT = /camp|memorandum|workshop|seminar|conference|programme|program|training|meeting|minutes|report|celebrat|observ|day\b|awareness|audit|certificate|survey|lecture|symposium|cme|mou|agreement|policy|result|list|award|sanction|project|visit|drive|session|course|publication/i;
const tidy = (s) => s.replace(/\s+/g, " ").replace(/^[\W_]+|[\s:;,\-–_]+$/g, "").trim();
export function pickTitle(lines, fileName) {
  let best = null; const max = Math.max(1, ...lines.map((l) => l.size || 1));
  lines.slice(0, 40).forEach((l, i) => { let t = tidy(l.text); if (t.length < 8 || t.length > 170 || !/[a-z]{3}/i.test(t)) return;
    let s = (l.size || 1) / max * 2 - i * 0.03; if (EVENT.test(t)) s += 1.6; if (HEADER.test(t)) s -= 2.2; if (/^[a-z]/.test(t)) s -= 2; if (/[a-z]\. [A-Z]/.test(t)) s -= 1.5; if (t == t.toUpperCase()) s += 0.8; if (/[.!?]$/.test(l.text.trim()) || t.split(" ").length > 22) s -= 0.8; if (/^(report|minutes|list|certificate|programme|agenda|circular|notice)$/i.test(t)) s -= 1; if (/^[\d\W]+$/.test(t)) return;
    const sub = /^(subject|sub|title|topic|name of the (event|activity|programme))\s*[:\-–]\s*(.{8,})/i.exec(t); if (sub) { t = tidy(sub[3]); s += 3; }
    const n = lines[i + 1]; if (n && !sub && Math.abs((n.size || 1) - (l.size || 1)) < 0.6 && (l.size || 1) > 13 && !HEADER.test(n.text) && (t + n.text).length < 120) t = tidy(t + " " + n.text);
    if (!best || s > best.s) best = { t, s }; });
  let t = best && best.s > 0.9 ? best.t : ""; const guess = !t;
  if (!t) t = tidy(fileName.replace(/\.[a-z0-9]+$/i, "").replace(/[_\-.]+/g, " "));
  if (t == t.toUpperCase()) t = t.toLowerCase().replace(/(^|[\s(])([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/\b(A|An|Of|And|On|The|In|For|To|At|By|With)\b/g, (w) => w.toLowerCase()).replace(/^./, (c) => c.toUpperCase()).replace(/\b(Iqac|Nss|Mou|Cme|Icmr|Naac|Ipr|Phd|Fdp|Hiv|Aids|Bls|Neet|Pg|Ug|Mbbs|Nabh|Nabl|Ncd|Tb)\b/g, (w) => w.toUpperCase());
  return { title: hide(t).slice(0, 150), guess };
}
const PII = [[/[\w.+-]+@[\w-]+\.[\w.]+/g, "email address"], [/(?<!\d)(?:\+91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g, "phone number"], [/(?<!\d)\d{4}\s\d{4}\s\d{4}(?!\d)/g, "12-digit ID number"], [/\b(UHID|IP No|OP No|MRD|hospital number)\W*[A-Z0-9\/-]*\d[A-Z0-9\/-]*/gi, "patient number"], [/\b(reg(?:ister|istration)?\.?\s*(?:no|number)|USN|roll\s*no)\W*[A-Z0-9]*\d[A-Z0-9]*/gi, "student register number"], [/\b(aadhaa?r|PAN)\W*(?:no\W*)?[A-Z0-9]*\d[A-Z0-9]*/gi, "government ID"]];
// Running text only: leaves out letterhead, headings and reference lines, so they do not end up in the description.
export function bodyText(lines) {
  const z = lines.map((l) => l.size || 1).sort((a, b) => a - b), mid = z[Math.floor(z.length / 2)] || 1;
  return lines.map((l) => { const t = l.text.trim(), short = t.length < 90 && !/[.;,]$/.test(t);
    return t == t.toUpperCase() || /^(ref|no|date|to|from|sub|subject|signature|place)\b.{0,60}$/i.test(t) || (short && ((l.size || 1) > mid * 1.25 || (HEADER.test(t) && t.split(" ").length < 12))) ? "\n" : t; }).join(" ").replace(/\s*\n\s*/g, "\n");
}
export const findPII = (t) => PII.filter(([r]) => { r.lastIndex = 0; return r.test(t); }).map((x) => x[1]);
const hide = (t) => PII.reduce((s, [r]) => s.replace(r, "").replace(/\s+/g, " "), t).trim();
export const sentences = (x) => x.split("\n").flatMap((t) => (t.replace(/\s+/g, " ").replace(/\b(Dr|Mr|Mrs|Ms|Prof|Smt|Sri|Shri)\.\s*/g, "$1 ").replace(/\b(No|Rs|St|Ltd)\.\s/g, "$1 ").match(/[A-Z][^.!?]{35,260}[.!?](?=\s|$)/g) || [])).filter((s) => !/^(To|Dear|Respected|Ref|Subject|Thank|Yours|Page)\b/.test(s) && !findPII(s).length && !/\b(Dr|Mr|Mrs|Ms|Prof|Smt|Sri|Shri)\b/.test(s) && (s.match(/[A-Za-z]/g) || []).length / s.length > 0.7).slice(0, 30);

/* ---------- matching ---------- */
const STOP = /^(the|and|for|with|from|are|was|were|has|have|that|this|which|their|into|its|year|during|number|institution|university)$/;
export const stem = (w) => w.replace(/(ing|ies|es|s|ed)$/, "");
export const tokens = (t) => (t.toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => !STOP.test(w)).map(stem);
export const chunks = (t) => { const w = t.split(/\s+/), o = []; for (let i = 0; i < w.length && o.length < 5; i += 140) o.push(w.slice(i, i + 170).join(" ")); return o; };
export function rank(text, vecs, ix) {
  const f = {}; tokens(text).forEach((w) => (f[w] = (f[w] || 0) + 1));
  const lx = ix.words.map((d) => d.reduce((a, w) => a + (f[w] ? (ix.idf[w] || 0) * (f[w] / (f[w] + 1.2)) : 0), 0) / Math.sqrt(d.length)), mx = Math.max(...lx) || 1;
  return ix.codes.map((m, j) => { const o = j * ix.dim, v = vecs.map((e) => { let s = 0; for (let i = 0; i < ix.dim; i++) s += e[i] * ix.vec[o + i]; return s * ix.scale; });
    const sem = 0.6 * Math.max(...v) + 0.4 * v.reduce((a, b) => a + b, 0) / v.length;
    return { m, sem, score: sem + 0.3 * lx[j] / mx, words: ix.words[j].filter((w) => f[w] && ix.idf[w] > 2).sort((a, b) => ix.idf[b] - ix.idf[a]).slice(0, 5) }; }).sort((a, b) => b.score - a.score);
}
export function unpack(j) { const b = atob(j.vec), v = new Int8Array(b.length); for (let i = 0; i < b.length; i++) v[i] = b.charCodeAt(i) << 24 >> 24; return { ...j, vec: v }; }
// Bands checked against labelled AQAR passages: see README.
export const confidence = (r) => { const gap = r[0].score - r[1].score; return r[0].sem < 0.22 ? "low" : gap > 0.12 ? "high" : gap > 0.04 ? "medium" : "low"; };

/* ---------- libraries, loaded only when first used ---------- */
let pdfP, ocrP, modelP;
const once = (get, set, make) => get() || (set(make().catch((e) => { set(null); throw e; })), get());
const pdfLib = () => once(() => pdfP, (v) => (pdfP = v), async () => { const l = await import(PDFJS + "pdf.min.mjs"); l.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.mjs"; return l; });
const ocr = (say) => once(() => ocrP, (v) => (ocrP = v), async () => { const T = (await import(OCR)).default; return T.createWorker("eng", 1, { logger: (m) => { if (m.status == "recognizing text") say("Reading the scan, " + Math.round(m.progress * 100) + "%"); } }); });
// The model is stored in 8 parts, joined here and kept in the browser's cache after the first use.
const MODEL_PARTS = 8, MODEL_BYTES = 22972370, MODEL_CACHE = "iqac-ai-v1";
async function modelFile(base, say) {
  const key = base + "model/all-MiniLM-L6-v2/onnx/model_quantized.onnx"; let store = null;
  try { store = await caches.open(MODEL_CACHE); const hit = await store.match(key); if (hit) { const b = await hit.arrayBuffer(); if (b.byteLength == MODEL_BYTES) return b; } } catch (e) { store = null; }
  const out = new Uint8Array(MODEL_BYTES); let got = 0;
  const part = async (n, tries = 2) => { const r = await fetch(key.replace("model_quantized.onnx", `part-${n}.bin`)); if (!r.ok) { if (tries) return part(n, tries - 1); throw new Error("model part " + n); } return new Uint8Array(await r.arrayBuffer()); };
  const all = []; for (let i = 0; i < MODEL_PARTS; i += 3) for (const b of await Promise.all([1, 2, 3].map((k) => i + k).filter((n) => n <= MODEL_PARTS).map((n) => part(n)).map((p) => p.then((b) => { got += b.length; say("Getting the AI ready, " + Math.round(got / MODEL_BYTES * 100) + "% (first time only)"); return b; })))) all.push(b);
  let o = 0; for (const b of all) { out.set(b, o); o += b.length; }
  if (o != MODEL_BYTES) throw new Error("model size");
  try { if (store) await store.put(key, new Response(out)); } catch (e) {}
  return out.buffer;
}
const model = (say) => once(() => modelP, (v) => (modelP = v), async () => {
  const base = new URL("./", import.meta.url).href;
  const [{ pipeline, env }, bytes, ix] = await Promise.all([import(TRANSFORMERS), modelFile(base, say), fetch(base + "index.json").then((r) => { if (!r.ok) throw new Error("index"); return r.json(); })]);
  env.allowRemoteModels = false; env.allowLocalModels = true; env.localModelPath = base + "model/"; env.backends.onnx.wasm.numThreads = 1;
  env.useBrowserCache = false; env.useCustomCache = true; env.customCache = { match: async (k) => /model_quantized\.onnx$/.test(String(k)) ? new Response(bytes, { headers: { "Content-Length": String(bytes.byteLength) } }) : undefined, put: async () => {} };
  const ex = await pipeline("feature-extraction", "all-MiniLM-L6-v2", { dtype: "q8", device: "wasm" });
  return { ix: unpack(ix), bx: unpack(ix.binary), embed: async (xs) => { const o = []; for (const x of xs) o.push((await ex(x, { pooling: "mean", normalize: true })).data.slice()); return o; } };
});

async function pdfText(file, say) {
  const { getDocument } = await pdfLib(); let doc;
  try { doc = await getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise; } catch (e) { throw Object.assign(new Error(), { user: e && e.name == "PasswordException" ? "This PDF is password-protected, so it cannot be read." : "This PDF is damaged and cannot be read." }); }
  const n = doc.numPages, lines = [];
  for (let p = 1; p <= Math.min(n, MAX_PAGES); p++) { const c = await (await doc.getPage(p)).getTextContent(); let cur = null;
    for (const it of c.items) { if (!it.str) { if (it.hasEOL) cur = null; continue; } const y = it.transform[5], size = Math.hypot(it.transform[2], it.transform[3]);
      if (cur && Math.abs(cur.y - y) < 3) { cur.text += (/\s$/.test(cur.text) || /^\s/.test(it.str) || it.transform[4] - cur.x < 1 ? "" : " ") + it.str; cur.size = Math.max(cur.size, it.str.trim() ? size : 0); } else if (it.str.trim()) { cur = { text: it.str, y, size }; lines.push(cur); }
      if (cur) cur.x = it.transform[4] + it.width; if (it.hasEOL) cur = null; } }
  let scanned = false;
  if (lines.map((l) => l.text).join("").replace(/\s/g, "").length < 60) { scanned = true; lines.length = 0;
    for (let p = 1; p <= Math.min(n, OCR_PAGES); p++) { say(`Reading scanned page ${p} of ${Math.min(n, OCR_PAGES)}`); const pg = await doc.getPage(p), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: Math.min(3, 2200 / Math.max(v0.width, v0.height)) }), cv = document.createElement("canvas"); cv.width = v.width; cv.height = v.height; await pg.render({ canvasContext: cv.getContext("2d"), viewport: v }).promise; lines.push(...await ocrLines(cv, say)); cv.width = 0; } }
  const read = Math.min(n, scanned ? OCR_PAGES : MAX_PAGES); await doc.destroy(); return { lines, scanned, pages: n, read };
}
async function ocrLines(img, say) { const w = await ocr(say), { data } = await w.recognize(img, {}, { text: true, blocks: true });
  const ls = (data.lines && data.lines.length ? data.lines : (data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines))); const k = ls.length ? 24 / Math.max(...ls.map((l) => l.bbox.y1 - l.bbox.y0)) : 1;
  return ls.length ? ls.filter((l) => l.confidence > 35).map((l) => ({ text: l.text.trim(), size: (l.bbox.y1 - l.bbox.y0) * k })) : data.text.split("\n").filter((t) => t.trim()).map((text) => ({ text })); }

export async function readDocument(file, today, say = () => {}) {
  const pdf = file.type == "application/pdf" || /\.pdf$/i.test(file.name);
  say(pdf ? "Reading the PDF" : "Reading the photo");
  const d = pdf ? await pdfText(file, say) : { lines: await ocrLines(file, say), scanned: true, pages: 1, read: 1 };
  const text = d.lines.map((l) => l.text).join("\n"), words = text.match(/[a-z]{3,}/gi) || [], warnings = [];
  if (words.length < 8) throw Object.assign(new Error(), { user: "No readable English text was found in this document. Try a clearer scan, or fill in the form by hand." });
  if (d.read < d.pages) warnings.push(`Only the first ${d.read} of ${d.pages} pages were read.`);
  if (d.scanned) warnings.push("This is a scan or photo, so some words may have been misread.");
  say("Getting the AI ready"); const { ix, bx, embed } = await model(say); say("Matching with the NAAC metrics");
  const t = pickTitle(d.lines, file.name), vecs = await embed([t.title + ". " + chunks(text)[0], ...chunks(text).slice(1)]), r = rank(t.title + " " + text, vecs, ix), rb = rank(t.title + " " + text, vecs, bx);
  if (t.guess) warnings.push("No clear title was found, so the file name was used.");
  const dates = findDates(text, today); const distinct = new Set(dates.map((x) => x.v)).size;
  if (!dates.length) warnings.push("No date was found in the document."); else if (distinct > 1 && dates[0].s < 2) warnings.push("Several dates were found. Check which one is the activity date.");
  let desc = ""; const ss = sentences(bodyText(d.lines));
  if (ss.length) { const sv = await embed(ss.slice(0, 16)), dot = (a) => a.reduce((s, x, i) => s + x * vecs[0][i], 0), top = sv.map((v, i) => [dot(v), i]).sort((a, b) => b[0] - a[0]).slice(0, 2).map((x) => x[1]).sort((a, b) => a - b); desc = top.map((i) => ss[i]).join(" ").slice(0, 500); }
  const pii = findPII(text); if (!/sign(ed|ature)|sd\/-|seal|principal|head of|hod\b|coordinator|registrar/i.test(text)) warnings.push("No signature line was found in the text. Check that the document is signed.");
  return { title: t.title, activity_date: dates.length ? dates[0].v : "", description: desc, top: r.slice(0, 3).map(({ m, words }) => ({ m, words })), confidence: confidence(r), bins: rb.slice(0, 3).map(({ m, words }) => ({ m, words })), binConf: confidence(rb), personal: pii, warnings, text: text.slice(0, 20000) };
}
