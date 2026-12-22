// Generates premium 16:9 course thumbnails (one image per course, no collages) from official logos.
// Usage: node scripts/gen-course-thumbs.js   (needs playwright + python3 PIL for webp)
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const root = path.resolve(__dirname, "..");
const L = (f) => "file://" + path.join(root, "public/logos", f);
const img = (f, h = 120) => `<img src="${L(f)}" style="height:${h}px;width:auto">`;
const tds = `<div class="lock col"><img src="${L("tds-traces.png")}" style="width:420px;height:auto"><span class="cap" style="color:#1a1f2b">TDS Centralized Processing Cell · TRACES</span></div>`;
const gst = `<div class="lock"><img src="${L("emblem-india.svg")}" style="height:150px"><div class="lt"><b>Goods and<br>Services Tax</b><span>Government of India</span></div></div>`;
const it = `<div class="lock col"><img src="${L("income-tax-india.svg")}" style="width:400px;height:auto"><span class="cap" style="color:#1a1f2b">Income Tax Department · Government of India</span></div>`;
const office = `<div class="row">${img("word.svg", 120)}${img("excel.svg", 120)}${img("powerpoint.svg", 120)}</div>`;
const word = (t, s) => `<div class="wm"><b>${t}</b>${s ? `<span>${s}</span>` : ""}</div>`;
const tile = (inner, dark) => `<div class="tile${dark ? " d" : ""}">${inner}</div>`;
const T = {
  tally: tile(img("tally.svg", 46)),
  gst: tile(`<div class="lock" style="gap:10px"><img src="${L("emblem-india.svg")}" style="height:64px"><div class="lt" style="font-size:19px"><b>Goods and<br>Services Tax</b></div></div>`, true),
  it: tile(`<img src="${L("income-tax-india.svg")}" style="width:190px">`),
  tds: tile(`<img src="${L("tds-traces.png")}" style="width:210px">`),
  pay: tile(`<div class="tl big">Payroll</div>`),
  word: tile(img("word.svg", 64)), excel: tile(img("excel.svg", 64)), ppt: tile(img("powerpoint.svg", 64)),
};
const tiles = (cols, h, ...x) => `<div class="tiles" style="grid-template-columns:repeat(${cols},1fr);--h:${h}px">${x.join("")}</div>`;
const COURSES = [
  { slug: "tally-prime", kicker: "Accounting", title: "Tally Prime", panel: "light", art: img("tally.svg", 100) },
  { slug: "gst", kicker: "Taxation", title: "Goods and Services Tax", panel: "dark", art: gst },
  { slug: "income-tax", kicker: "Taxation", title: "Income Tax", panel: "light", art: it },
  { slug: "tds", kicker: "Taxation", title: "Tax Deducted at Source", panel: "light", art: tds },
  { slug: "payroll", kicker: "Accounting & HR", title: "Payroll", panel: "light", art: word("Payroll", "Salary · Compliance") },
  { slug: "microsoft-office", kicker: "Office skills", title: "Microsoft Office", panel: "light", art: office },
  { slug: "advanced-excel-fastrack", kicker: "Office skills", title: "Advanced Excel", panel: "light", art: img("excel.svg", 170) },
  { slug: "python-full-stack-development", kicker: "Programming", title: "Python Full Stack Development", panel: "light", art: img("python.svg", 170) },
  { slug: "java-full-stack-development", kicker: "Programming", title: "Java Full Stack Development", panel: "light", art: img("java.svg", 170) },
  { slug: "spoken-english", kicker: "Communication", title: "Spoken English", panel: "light", art: word("Spoken English", "Speak with confidence") },
  { slug: "tally-gst", kicker: "Combined program", title: "Tally Prime + GST", panel: "light", panel2: true, art: tiles(1,170,T.tally,T.gst) },
  { slug: "tally-gst-income-tax", kicker: "Combined program", title: "Tally Prime + GST + Income Tax", panel: "light", panel2: true, art: tiles(2,150,T.tally,T.gst,T.it) },
  { slug: "tally-gst-income-tax-tds", kicker: "Combined program", title: "Tally Prime + GST + Income Tax + TDS", panel: "light", panel2: true, art: tiles(2,150,T.tally,T.gst,T.it,T.tds) },
  { slug: "corporate-accounting-masterclass", kicker: "Combined program", title: "Corporate Accounting Masterclass", panel: "light", panel2: true, art: tiles(2,104,T.tally,T.gst,T.it,T.tds,T.pay) },
  { slug: "executive-office-automation", kicker: "Combined program", title: "Executive Office Automation", panel: "light", panel2: true, art: tiles(3,170,T.word,T.excel,T.ppt) },
];
const html = (c) => `<!doctype html><meta charset=utf-8><style>
*{box-sizing:border-box;margin:0}body{width:1280px;height:720px;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;color:#fff;overflow:hidden;
background:radial-gradient(900px 600px at 85% 10%,rgba(212,180,131,.20) 0%,transparent 60%),radial-gradient(700px 500px at 0% 100%,rgba(212,180,131,.08) 0%,transparent 60%),linear-gradient(135deg,#1a1f2b,#0b0e14);position:relative}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:64px 64px;mask-image:linear-gradient(120deg,transparent 30%,#000 100%)}
.ring{position:absolute;right:-180px;bottom:-220px;width:700px;height:700px;border-radius:50%;border:2px solid rgba(212,180,131,.4)}
.ring.b{right:-120px;bottom:-160px;width:560px;height:560px;border-color:rgba(255,255,255,.12)}
.left{position:absolute;left:70px;top:0;bottom:0;width:560px;display:flex;flex-direction:column;justify-content:center}
.k{display:inline-block;align-self:flex-start;background:linear-gradient(135deg,#f1dcb0,#c9a46a);color:#14110a;font-weight:800;font-size:22px;letter-spacing:.14em;text-transform:uppercase;padding:10px 20px;border-radius:999px}
h1{font-size:${c.title.length > 30 ? 56 : 76}px;line-height:1.06;font-weight:800;margin-top:34px;letter-spacing:-.02em}
.bar{width:110px;height:8px;background:#d4b483;border-radius:8px;margin-top:34px}
.chips{display:flex;gap:12px;margin-top:30px;flex-wrap:wrap}.chips span{border:2px solid rgba(255,255,255,.35);border-radius:999px;padding:8px 20px;font-size:24px;font-weight:600}
.brand{position:absolute;left:84px;bottom:44px;font-size:22px;font-weight:700;letter-spacing:.08em;opacity:.85}
.panel{position:absolute;right:84px;top:130px;width:500px;height:460px;border-radius:40px;display:flex;align-items:center;justify-content:center;padding:36px;
box-shadow:0 40px 80px rgba(0,0,0,.4),0 0 0 1px rgba(255,255,255,.12)}
.panel.light{background:#fff;color:#1a1f2b}.panel.dark{background:linear-gradient(160deg,#242b3a,#141822);border:2px solid rgba(255,255,255,.2)}
.row{display:flex;gap:26px;align-items:center}.lock{display:flex;align-items:center;gap:22px}.lock.col{flex-direction:column;gap:30px;text-align:center}
.lt{display:flex;flex-direction:column;font-size:34px;line-height:1.15}.lt span{font-size:20px;font-weight:500;margin-top:12px;opacity:.85}.cap{font-size:21px;opacity:.85;max-width:360px}
.wm{text-align:center}.wm b{display:block;font-size:64px;line-height:1.05;font-weight:800;color:#1a1f2b;letter-spacing:-.02em}.wm span{display:block;margin-top:18px;font-size:26px;font-weight:600;color:#9c7a44}
.panel.wide{width:560px;right:60px;padding:28px}.tiles{display:grid;gap:14px;width:100%}.tiles[style*="repeat(2"]>.tile:last-child:nth-child(odd){grid-column:1/-1}
.tile{background:#f6f3ec;border:2px solid #e6dcc6;border-radius:22px;height:var(--h);display:flex;align-items:center;justify-content:center;padding:14px;color:#1a1f2b}.tile.d{background:linear-gradient(160deg,#242b3a,#141822);border-color:#12408a;color:#fff}
.tl{font-size:30px;font-weight:800;margin-top:6px;color:#1a1f2b}.tl.big{font-size:40px;margin:0}
.tag{position:absolute;right:84px;top:76px;font-size:20px;font-weight:600;opacity:.9}
</style><div class=grid></div><div class="ring"></div><div class="ring b"></div>
<div class=left><span class=k>${c.kicker}</span><h1>${c.title}</h1><div class=bar></div>
${c.plus ? `<div class=chips>${["Tally Prime", ...c.plus].map((x) => `<span>${x}</span>`).join("")}</div>` : ""}</div>
<div class="panel ${c.panel}${c.panel2 ? " wide" : ""}">${c.art}</div>
<div class=brand>SKILL PRO · INSTITUTE OF TECHNOLOGY</div>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const out = process.argv[2] || path.join(root, "public/course-photos");
  fs.mkdirSync(out, { recursive: true });
  for (const c of COURSES) {
    const f = path.join(out, c.slug + ".html");
    fs.writeFileSync(f, html(c));
    await p.goto("file://" + f); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(out, c.slug + ".png") });
    fs.unlinkSync(f);
  }
  await b.close();
  require("child_process").execSync(`python3 -c "
import glob,os
from PIL import Image
for f in glob.glob('${out}/*.png'):
    Image.open(f).convert('RGB').save(f[:-4]+'.webp','WEBP',quality=88); os.remove(f)"`);
})();
