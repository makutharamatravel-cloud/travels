export const css = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Source+Sans+3:ital,wght@0,400;0,600;0,700;1,400&display=swap');
:root {
  --ink: #2c2824;
  --gold: #9a7b4f;
  --gold-soft: #f3eadb;
  --paper: #f7f3ec;
  --line: #e4d9c8;
  --muted: #6f675f;
  --warn: #8a4b2f;
  --ok: #2f5d45;
}
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  font-family: "Source Sans 3", "Segoe UI", sans-serif;
  color: var(--ink);
  font-size: 10.5pt;
  line-height: 1.55;
  background: white;
}
@page {
  size: A4;
  margin: 16mm 14mm 16mm 14mm;
  @top-left {
    content: "MAKUTHARAMA TRAVEL";
    font-family: "Source Sans 3", sans-serif;
    font-size: 8pt;
    letter-spacing: 0.16em;
    color: #9a7b4f;
  }
  @top-right {
    content: "INTERNAL GUIDE  ·  2026";
    font-family: "Source Sans 3", sans-serif;
    font-size: 8pt;
    letter-spacing: 0.08em;
    color: #8a8178;
  }
  @bottom-left {
    content: "Makutharama Puppet Studio  ·  Jakarta";
    font-family: "Source Sans 3", sans-serif;
    font-size: 8pt;
    color: #8a8178;
  }
  @bottom-right {
    content: counter(page);
    font-family: "Cormorant Garamond", Georgia, serif;
    font-size: 12pt;
    color: #9a7b4f;
  }
}
@page:first { margin: 0; @top-left { content: none; } @top-right { content: none; } @bottom-left { content: none; } @bottom-right { content: none; } }
@page cover { margin: 0; @top-left { content: none; } @top-right { content: none; } @bottom-left { content: none; } @bottom-right { content: none; } }
.cover {
  page: cover;
  position: relative;
  width: 210mm;
  height: 297mm;
  overflow: hidden;
  color: #f7f3ec;
  background: #2c2824 center 68% / cover no-repeat;
  page-break-after: always;
}
.cover::before {
  content: "";
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(18,14,12,0.9) 0%, rgba(18,14,12,0.72) 46%, rgba(18,14,12,0.84) 100%);
}
.cover-inner { position: absolute; inset: 0; padding: 22mm 18mm 18mm; display: flex; flex-direction: column; justify-content: flex-start; }
.cover h1 { margin-top: auto; }
.eyebrow {
  letter-spacing: 0.28em;
  font-size: 9pt;
  text-transform: uppercase;
  color: #e6d3b0;
}
.cover h1 {
  font-family: "Cormorant Garamond", Georgia, serif;
  font-weight: 500;
  font-size: 40pt;
  line-height: 0.96;
  margin: auto 0 4mm;
  max-width: 165mm;
  color: #f7f3ec;
}
.cover .sub, .cover .eyebrow, .cover .meta { color: #f3eadb; }
.cover .rule { width: 28mm; height: 1px; background: #c4a574; margin: 4mm 0; }
.cover .sub { font-size: 13pt; max-width: 140mm; color: #f3eadb; }
.cover .meta { margin-top: 10mm; display: flex; justify-content: space-between; gap: 8mm; font-size: 9pt; letter-spacing: 0.08em; text-transform: uppercase; color: #e6d3b0; }
h1, h2, h3, h4 { font-family: "Cormorant Garamond", Georgia, serif; font-weight: 600; line-height: 1.15; color: var(--ink); }
h2 { font-size: 22pt; margin: 0 0 3mm; page-break-after: avoid; }
h3 { font-size: 15pt; margin: 6mm 0 2mm; page-break-after: avoid; }
h4 { font-size: 12.5pt; margin: 4mm 0 1.5mm; page-break-after: avoid; }
p { margin: 0 0 3mm; }
a { color: var(--ink); text-decoration: none; }
.chapter { page-break-before: always; }
.kicker { font-size: 8.5pt; letter-spacing: 0.22em; text-transform: uppercase; color: var(--gold); margin: 0 0 2mm; }
.lede { font-size: 12pt; line-height: 1.45; }
ul, ol { margin: 0 0 3.5mm; padding-left: 5mm; }
li { margin: 0 0 1.2mm; }
table { width: 100%; border-collapse: collapse; margin: 2mm 0 4mm; table-layout: fixed; page-break-inside: auto; }
th, td { border: 0.3pt solid var(--line); padding: 1.6mm 1.8mm; vertical-align: top; text-align: left; word-wrap: break-word; overflow-wrap: anywhere; }
th { background: var(--ink); color: var(--paper); font-weight: 600; font-size: 8pt; letter-spacing: 0.04em; }
tr { page-break-inside: avoid; }
tbody tr:nth-child(even) td { background: #fbf8f3; }
.small td, .small th { font-size: 8pt; line-height: 1.35; }
figure { margin: 3mm 0 5mm; page-break-inside: avoid; }
figure img { width: 100%; height: auto; border: 0.4pt solid var(--line); border-radius: 1.5mm; display: block; }
figcaption { margin-top: 1.6mm; font-size: 8.5pt; color: var(--muted); }
figcaption strong { color: var(--gold); font-weight: 700; letter-spacing: 0.04em; }
.callout { border-left: 2.5pt solid var(--gold); background: var(--gold-soft); padding: 3mm 4mm; margin: 3mm 0 4mm; page-break-inside: avoid; }
.callout.warn { border-left-color: var(--warn); background: #f8efe8; }
.callout strong.lbl { display: block; font-size: 8pt; letter-spacing: 0.14em; text-transform: uppercase; margin-bottom: 1mm; }
.flow { display: flex; flex-direction: column; gap: 1.5mm; margin: 3mm 0 4mm; }
.flow .box { border: 0.6pt solid var(--gold); background: white; padding: 2.2mm 3mm; text-align: center; }
.flow .arrow { text-align: center; color: var(--gold); font-size: 12pt; line-height: 1; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; }
.card { border: 0.4pt solid var(--line); padding: 3mm; background: #fff; page-break-inside: avoid; margin: 0 0 3mm; }
.card h4 { margin-top: 0; }
.muted { color: var(--muted); }
.toc a { display: flex; gap: 4mm; border-bottom: 0.3pt dotted var(--line); padding: 1.6mm 0; }
.toc a::after { content: target-counter(attr(href url), page); margin-left: auto; color: var(--gold); font-variant-numeric: tabular-nums; }
.toc .num { color: var(--gold); width: 12mm; }
dl.gloss dt { font-weight: 700; margin-top: 2mm; }
dl.gloss dd { margin: 0 0 1mm 0; color: var(--muted); }
.keep { page-break-inside: avoid; }
`;
