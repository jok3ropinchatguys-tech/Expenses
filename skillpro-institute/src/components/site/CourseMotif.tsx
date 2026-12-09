"use client";

import type * as ThreeNS from "three";
import { ThreeStage, type StageApi, type StageHandle } from "./ThreeStage";
import { SyllabusTower } from "./SyllabusTower";
import { motifFor, type Motif } from "@/lib/motif";

type T = typeof ThreeNS;
const FONT = "Manrope Variable, Inter Variable, Arial, sans-serif";
const INK = "#10243e", BLUE = "#1557b0", MID = "#5b8fdc", PALE = "#dbe8fa", LINE = "#c9d8ee";

function drawRupee(g: CanvasRenderingContext2D, size: number, color: string) {
  const p = (v: number) => v * size;
  g.strokeStyle = color;
  g.lineWidth = size * 0.085;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(p(0.3), p(0.27)); g.lineTo(p(0.7), p(0.27));
  g.moveTo(p(0.3), p(0.4)); g.lineTo(p(0.7), p(0.4));
  g.moveTo(p(0.3), p(0.27)); g.lineTo(p(0.46), p(0.27));
  g.bezierCurveTo(p(0.7), p(0.27), p(0.7), p(0.56), p(0.44), p(0.56));
  g.lineTo(p(0.3), p(0.56));
  g.moveTo(p(0.36), p(0.52)); g.lineTo(p(0.62), p(0.8));
  g.stroke();
}

function glyph(THREE: T, text: string, bg = "#1557b0", fg = "#ffffff", rotate = 0, size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, size, size);
  g.save();
  if (rotate && text !== "₹") { g.translate(0, size); g.scale(1, -1); }
  g.translate(size / 2, size / 2);
  g.rotate(rotate);
  g.translate(-size / 2, -size / 2);
  if (text === "₹") drawRupee(g, size, fg);
  else {
    g.fillStyle = fg;
    let fs = size * 0.62;
    g.font = `800 ${fs}px ${FONT}`;
    const wd = g.measureText(text).width;
    if (wd > size * 0.78) { fs *= (size * 0.78) / wd; g.font = `800 ${fs}px ${FONT}`; }
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, size / 2, size / 2 + size * 0.03);
  }
  g.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (rotate) tex.wrapS = THREE.RepeatWrapping;
  if (rotate) tex.repeat.x = -1;
  return tex;
}
const mat = (THREE: T, color: number, extra: Partial<ThreeNS.MeshPhysicalMaterialParameters> = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.6, ...extra });

function coin(THREE: T, label: string, r = 0.7) {
  const side = mat(THREE, 0x1557b0, { metalness: 0.3 });
  const face = new THREE.MeshPhysicalMaterial({ map: glyph(THREE, label, "#1557b0", "#ffffff", Math.PI / 2), roughness: 0.3, clearcoat: 0.8 });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.16, 56), [side, face, face]);
  m.rotation.x = Math.PI / 2;
  const g = new THREE.Group();
  g.add(m);
  return g;
}


type G = CanvasRenderingContext2D;
function rr(g: G, x: number, y: number, w: number, h: number, r: number, fill: string) {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
  g.fillStyle = fill;
  g.fill();
}
function txt(g: G, s: string, x: number, y: number, size: number, color: string, weight = 700, align: CanvasTextAlign = "left") {
  g.font = `${weight} ${size}px ${FONT}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillText(s, x, y);
}
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** A thin card whose front face is a canvas drawing; `live` cards are repainted each frame. */
function panel(THREE: T, w: number, h: number, draw: (g: G, W: number, H: number, t: number) => void, live = false) {
  const W = 512, H = Math.round((512 * h) / w);
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const paint = (t: number) => { g.clearRect(0, 0, W, H); draw(g, W, H, t); tex.needsUpdate = true; };
  paint(0);
  const side = new THREE.MeshStandardMaterial({ color: 0xc4d4ee, roughness: 0.5 });
  const front = new THREE.MeshBasicMaterial({ map: tex });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), [side, side, side, side, front, side]);
  return { mesh, paint: live ? paint : () => {} };
}

function groundShadow(THREE: T, scene: ThreeNS.Scene, y: number, size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(16,36,62,.28)");
  gr.addColorStop(1, "rgba(16,36,62,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = y;
  scene.add(m);
}

const ease = (v: number) => v * v * (3 - 2 * v);

type Builder = (THREE: T, scene: ThreeNS.Scene, reduced: boolean) => (t: number) => void;

function voucher(g: G, W: number, H: number, kind: string, progress: number) {
  rr(g, 0, 0, W, H, 18, "#ffffff");
  rr(g, 0, 0, W, 86, 18, BLUE); g.fillStyle = BLUE; g.fillRect(0, 50, W, 36);
  txt(g, kind.toUpperCase(), 32, 44, 34, "#fff", 800);
  txt(g, "VOUCHER", W - 32, 44, 22, "#bcd3f6", 700, "right");
  txt(g, "Particulars", 32, 128, 22, "#5a6f8d", 700); txt(g, "Debit", W - 140, 128, 22, "#5a6f8d", 700, "right"); txt(g, "Credit", W - 36, 128, 22, "#5a6f8d", 700, "right");
  for (let i = 0; i < 5; i++) {
    const y = 170 + i * 58, k = clamp01(progress * 6 - i);
    g.fillStyle = LINE; g.fillRect(32, y + 28, W - 64, 2);
    rr(g, 32, y, (150 + (i % 3) * 36) * k, 16, 8, i % 2 ? MID : INK);
    rr(g, W - 190, y, 56 * k * (i % 2 ? 0 : 1), 16, 8, BLUE);
    rr(g, W - 80, y, 44 * k * (i % 2 ? 1 : 0), 16, 8, BLUE);
  }
  rr(g, 32, H - 92, W - 64, 56, 12, PALE);
  txt(g, "Debit  =  Credit", W / 2, H - 64, 26, BLUE, 800, "center");
}

const builders: Record<Exclude<Motif, "stack">, Builder> = {
  /** Fan of real Tally voucher types; the front voucher fills in line by line. */
  tally: (THREE, scene) => {
    const kinds = ["Journal", "Contra", "Receipt", "Sales", "Payment"];
    const cards = kinds.map((k, i) => {
      const live = i === kinds.length - 1;
      const pn = panel(THREE, 2.1, 2.8, (g, W, H, t) => voucher(g, W, H, k, live ? ease(clamp01((t % 7) / 4)) : 1), live);
      const pivot = new THREE.Group();
      pivot.position.set(0, -1.7, i * 0.14);
      pn.mesh.position.y = 1.4;
      pivot.add(pn.mesh);
      scene.add(pivot);
      return { pivot, pn };
    });
    const c = coin(THREE, "₹", 0.42);
    c.position.set(1.55, 1.7, 0.9);
    scene.add(c);
    groundShadow(THREE, scene, -1.75, 5);
    return (t) => {
      cards.forEach(({ pivot, pn }, i) => {
        pivot.rotation.z = (i - 2) * (0.3 + Math.sin(t * 0.5) * 0.05);
        pivot.position.y = -1.7 + Math.sin(t * 0.9 + i) * 0.04;
        pn.paint(t);
      });
      c.rotation.y = t * 1.6;
      c.position.y = 1.7 + Math.sin(t * 1.1) * 0.1;
    };
  },

  /** Goods and Services Tax flow: tax collected by the seller is paid to the government, which credits the buyer (input tax credit). */
  gst: (THREE, scene) => {
    const spots = { Seller: [-2.1, -1.0], Buyer: [2.1, -1.0], Government: [0, 1.55] } as const;
    const pts = Object.fromEntries(
      Object.entries(spots).map(([name, [x, y]]) => {
        const d = coin(THREE, name, 0.62);
        d.position.set(x, y, 0);
        scene.add(d);
        return [name, new THREE.Vector3(x, y, 0)];
      }),
    ) as Record<keyof typeof spots, ThreeNS.Vector3>;
    const mk = (a: ThreeNS.Vector3, b: ThreeNS.Vector3, bend: number) =>
      new THREE.CatmullRomCurve3([a, a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, bend, 0.6)), b]);
    const flows = [
      { curve: mk(pts.Seller, pts.Buyer, -0.5), color: 0x5b8fdc },
      { curve: mk(pts.Seller, pts.Government, 0.2), color: 0x10243e },
      { curve: mk(pts.Government, pts.Buyer, 0.2), color: 0x1557b0 },
    ];
    flows.forEach((f) => scene.add(new THREE.Mesh(new THREE.TubeGeometry(f.curve, 48, 0.025, 8), new THREE.MeshBasicMaterial({ color: 0xaac4ec }))));
    const packets = flows.flatMap((f) => [0, 1, 2].map((k) => ({ f, k, m: new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 16), mat(THREE, f.color)) })));
    packets.forEach(({ m }) => scene.add(m));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 14, 64), mat(THREE, 0x1557b0, { metalness: 0.3 }));
    const pct = coin(THREE, "%", 0.34);
    const hub = new THREE.Group();
    hub.add(ring, pct);
    hub.position.set(0, -0.35, 0);
    scene.add(hub);
    groundShadow(THREE, scene, -1.9, 5.5);
    return (t) => {
      packets.forEach(({ f, k, m }) => m.position.copy(f.curve.getPoint(((t * 0.16 + k / 3) % 1))));
      ring.rotation.x = t * 0.9; ring.rotation.y = t * 0.5;
      hub.position.y = -0.35 + Math.sin(t) * 0.06;
    };
  },

  /** An income tax return that completes itself and gets stamped, with supporting papers behind. */
  "income-tax": (THREE, scene) => {
    const rows = ["Salary", "Other income", "Deductions", "Tax payable"];
    const main = panel(THREE, 2.7, 3.5, (g, W, H, t) => {
      const cyc = (t % 9) / 9;
      rr(g, 0, 0, W, H, 20, "#fff");
      rr(g, 0, 0, W, 104, 20, BLUE); g.fillStyle = BLUE; g.fillRect(0, 60, W, 44);
      txt(g, "Income Tax Return", 36, 52, 38, "#fff", 800);
      rows.forEach((r, i) => {
        const y = 170 + i * 104, k = ease(clamp01((cyc - i * 0.15) / 0.15));
        txt(g, r, 36, y, 28, INK, 800);
        rr(g, 36, y + 28, W - 72, 14, 7, PALE);
        rr(g, 36, y + 28, (W - 72) * k, 14, 7, i === 3 ? INK : BLUE);
        g.beginPath(); g.arc(W - 56, y, 20, 0, 7); g.fillStyle = k >= 1 ? BLUE : LINE; g.fill();
        if (k >= 1) { g.strokeStyle = "#fff"; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(W - 65, y); g.lineTo(W - 58, y + 8); g.lineTo(W - 46, y - 8); g.stroke(); }
      });
      const st = ease(clamp01((cyc - 0.72) / 0.1));
      if (st > 0) {
        g.save(); g.translate(W / 2, H - 150); g.rotate(-0.2); g.globalAlpha = st; g.scale(1.6 - 0.6 * st, 1.6 - 0.6 * st);
        g.strokeStyle = BLUE; g.lineWidth = 8; g.strokeRect(-130, -42, 260, 84);
        txt(g, "FILED", 0, 2, 54, BLUE, 800, "center"); g.restore();
      }
    }, true);
    const side = (label: string) => panel(THREE, 1.8, 2.4, (g, W, H) => {
      rr(g, 0, 0, W, H, 18, "#f4f8fe"); rr(g, 0, 0, W, 84, 18, MID); g.fillStyle = MID; g.fillRect(0, 50, W, 34);
      txt(g, label, 30, 42, label.length > 10 ? 24 : 34, "#fff", 800);
      for (let i = 0; i < 6; i++) rr(g, 30, 130 + i * 52, W - 60 - (i % 3) * 70, 14, 7, LINE);
    });
    const a = side("Form 16"), b = side("Annual Information Statement");
    a.mesh.position.set(-1.9, 0.35, -0.9); a.mesh.rotation.y = 0.4;
    b.mesh.position.set(1.95, -0.25, -0.7); b.mesh.rotation.y = -0.4;
    scene.add(main.mesh, a.mesh, b.mesh);
    groundShadow(THREE, scene, -1.9, 5.5);
    return (t) => {
      main.paint(t);
      main.mesh.position.y = Math.sin(t * 0.8) * 0.06;
      a.mesh.position.y = 0.35 + Math.sin(t * 0.7 + 1) * 0.07;
      b.mesh.position.y = -0.25 + Math.sin(t * 0.6 + 2) * 0.07;
    };
  },

  /** Deduction at source: some of every payment is diverted to the government, the rest reaches the payee. */
  tds: (THREE, scene) => {
    const lab = (text: string, fill: string, color: string, w = 2.3) =>
      panel(THREE, w, 0.7, (g, W, H) => { rr(g, 0, 0, W, H, 28, fill); txt(g, text, W / 2, H / 2 + 2, 44, color, 800, "center"); });
    const X = -1.0;
    const src = lab("Payment", INK, "#fff");
    src.mesh.position.set(X, 2.0, 0);
    const payee = lab("Payee receives", "#e6effb", INK, 2.8);
    payee.mesh.position.set(X, -1.85, 0);
    const govt = lab("Government", BLUE, "#fff", 2.2);
    govt.mesh.position.set(2.0, -0.55, 0);
    const gate = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.04, 12, 64), mat(THREE, 0x1557b0));
    gate.rotation.x = Math.PI / 2; gate.position.set(X, 0.55, 0);
    const gateTxt = panel(THREE, 1.0, 0.46, (g, W, H) => { rr(g, 0, 0, W, H, 22, PALE); txt(g, "Deduct", W / 2, H / 2 + 2, 34, BLUE, 800, "center"); });
    gateTxt.mesh.position.set(X + 1.35, 0.9, 0.1);
    scene.add(src.mesh, payee.mesh, govt.mesh, gate, gateTxt.mesh);
    const N = 8;
    const coins = Array.from({ length: N }, (_, i) => { const c = coin(THREE, "₹", 0.38); scene.add(c); return { c, divert: i % 4 === 0 }; });
    groundShadow(THREE, scene, -2.2, 5.5);
    return (t) => {
      coins.forEach(({ c, divert }, i) => {
        const p = (t * 0.18 + i / N) % 1;
        let x = X, y: number;
        if (p < 0.4) y = 1.55 - (p / 0.4) * 1.0;
        else {
          const k = ease((p - 0.4) / 0.6);
          y = 0.55 + (divert ? -0.75 : -1.95) * k;
          x = divert ? X + 3.0 * k : X;
        }
        c.position.set(x, y, 0.1);
        c.rotation.y = t * 3 + i;
        c.scale.setScalar(Math.min(1, p * 12, (1 - p) * 6));
      });
      gate.rotation.z = t;
    };
  },

  /** Payslips orbiting a salary coin. */
  payroll: (THREE, scene) => {
    const slip = (accent: string) => panel(THREE, 1.5, 2.05, (g, W, H) => {
      rr(g, 0, 0, W, H, 18, "#fff"); rr(g, 0, 0, W, 74, 18, accent); g.fillStyle = accent; g.fillRect(0, 44, W, 30);
      txt(g, "Payslip", 28, 38, 32, "#fff", 800);
      [["Earnings", 0.8], ["Deductions", 0.45], ["Net pay", 0.65]].forEach(([l, f], i) => {
        const y = 130 + i * 116;
        txt(g, String(l), 28, y, 24, INK, 800);
        rr(g, 28, y + 26, W - 56, 14, 7, PALE); rr(g, 28, y + 26, (W - 56) * Number(f), 14, 7, i === 2 ? INK : accent);
      });
      ["Provident Fund", "State Insurance"].forEach((c, i) => { rr(g, 28 + i * 214, H - 90, 202, 46, 12, PALE); txt(g, c, 129 + i * 214, H - 66, 20, BLUE, 800, "center"); });
    });
    const accents = [BLUE, MID, INK];
    const slips = accents.map((a) => { const s = slip(a); scene.add(s.mesh); return s; });
    const c = coin(THREE, "₹", 0.62);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.03, 12, 80), new THREE.MeshBasicMaterial({ color: 0xaac4ec }));
    halo.rotation.x = Math.PI / 2;
    c.position.set(0, -1.15, 0.9); halo.position.copy(c.position); c.scale.setScalar(0.8); halo.scale.setScalar(0.8);
    scene.add(c, halo);
    groundShadow(THREE, scene, -1.7, 5.5);
    return (t) => {
      slips.forEach((s, k) => {
        const a = (k - 1) * 0.7 + Math.sin(t * 0.55) * 0.25;
        s.mesh.scale.setScalar(1.2);
        s.mesh.position.set(Math.sin(a) * 2.6, 0.55 + Math.sin(t * 0.9 + k) * 0.08, Math.cos(a) * 2.6 - 3);
        s.mesh.rotation.y = a;
      });
      c.rotation.y = t * 1.8;
      halo.scale.setScalar(0.8 + Math.sin(t * 2) * 0.04);
    };
  },

  /** Word, Excel and PowerPoint style windows floating in depth. */
  office: (THREE, scene) => {
    const win = (letter: string, color: string, body: (g: G, W: number, H: number) => void) =>
      panel(THREE, 2.8, 1.9, (g, W, H) => {
        rr(g, 0, 0, W, H, 18, "#fff"); rr(g, 0, 0, W, 66, 18, color); g.fillStyle = color; g.fillRect(0, 40, W, 26);
        rr(g, 22, 14, 38, 38, 8, "#ffffff33"); txt(g, letter, 41, 34, 28, "#fff", 800, "center");
        [0, 1, 2].forEach((i) => { g.beginPath(); g.arc(W - 40 - i * 26, 33, 7, 0, 7); g.fillStyle = "#ffffff88"; g.fill(); });
        body(g, W, H);
      });
    const word = win("W", BLUE, (g, W) => {
      txt(g, "Report", 36, 118, 30, INK, 800);
      for (let i = 0; i < 7; i++) rr(g, 36, 160 + i * 34, W - 72 - (i % 3 === 2 ? 150 : 0), 12, 6, LINE);
    });
    const excel = win("X", INK, (g, W, H) => {
      for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) {
        const x = 36 + c * 88, y = 96 + r * 44;
        g.fillStyle = r === 0 ? PALE : "#fff"; g.fillRect(x, y, 84, 40); g.strokeStyle = LINE; g.lineWidth = 2; g.strokeRect(x, y, 84, 40);
        if (r > 0 && c > 0) rr(g, x + 10, y + 14, 20 + ((r * 7 + c * 13) % 40), 12, 6, c === 3 ? BLUE : MID);
      }
      void H;
    });
    const ppt = win("P", MID, (g, W, H) => {
      txt(g, "Quarterly review", 36, 118, 30, INK, 800);
      [0.4, 0.62, 0.5, 0.85, 0.7].forEach((v, i) => rr(g, 48 + i * 82, H - 40 - v * 170, 56, v * 170, 6, i === 3 ? BLUE : PALE));
      void W;
    });
    const items = [
      { p: word, x: -1.35, y: 0.95, z: -1.1, ry: 0.3 },
      { p: excel, x: 0.1, y: -0.05, z: 0, ry: 0.3 },
      { p: ppt, x: 1.55, y: -1.05, z: 1.1, ry: 0.3 },
    ];
    items.forEach((i) => { i.p.mesh.position.set(i.x, i.y, i.z); i.p.mesh.rotation.y = i.ry; scene.add(i.p.mesh); });
    groundShadow(THREE, scene, -2.1, 6);
    return (t) => items.forEach((it, k) => { it.p.mesh.position.y = it.y + Math.sin(t * 0.9 + k * 1.6) * 0.09; it.p.mesh.rotation.y = it.ry + Math.sin(t * 0.5 + k) * 0.07; });
  },

  /** A spreadsheet floor whose columns rise and fall like a live chart, with a formula bar above. */
  excel: (THREE, scene) => {
    const floor = panel(THREE, 4, 4, (g, W, H) => {
      rr(g, 0, 0, W, H, 24, "#eef4fc");
      g.strokeStyle = LINE; g.lineWidth = 2;
      for (let i = 0; i <= 7; i++) { g.beginPath(); g.moveTo((i * W) / 7, 0); g.lineTo((i * W) / 7, H); g.moveTo(0, (i * H) / 7); g.lineTo(W, (i * H) / 7); g.stroke(); }
    });
    const grid = new THREE.Group();
    floor.mesh.rotation.x = -Math.PI / 2; floor.mesh.position.y = -1.35;
    grid.add(floor.mesh);
    const bars: { m: ThreeNS.Mesh; x: number; z: number }[] = [];
    const lo = new THREE.Color(0xb6cff3), hi = new THREE.Color(0x10243e);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1, 0.42), mat(THREE, 0x5b8fdc));
      const x = (i - 3) * 0.57, z = (j - 3) * 0.57;
      m.position.set(x, -1.3, z);
      grid.add(m); bars.push({ m, x, z });
    }
    grid.rotation.y = 0.7;
    const fx = panel(THREE, 3.4, 0.5, (g, W, H) => {
      rr(g, 0, 0, W, H, 22, "#fff"); rr(g, 10, 10, 66, H - 20, 14, BLUE); txt(g, "fx", 43, H / 2 + 1, 28, "#fff", 800, "center");
      txt(g, "=SUM(B2:B8)", 104, H / 2 + 2, 32, INK, 800);
    });
    fx.mesh.position.set(0, 2.05, -0.4);
    scene.add(grid, fx.mesh);
    groundShadow(THREE, scene, -1.4, 6);
    return (t) => {
      bars.forEach(({ m, x, z }) => {
        const h = 0.35 + (Math.sin(x * 1.3 + t * 1.3) + Math.sin(z * 1.5 - t * 1.1) + 2) * 0.42;
        m.scale.y = h; m.position.y = -1.35 + h / 2;
        (m.material as ThreeNS.MeshPhysicalMaterial).color.copy(lo).lerp(hi, clamp01((h - 0.35) / 1.7));
      });
      fx.mesh.position.y = 2.05 + Math.sin(t) * 0.05;
    };
  },
};

function build(motif: Exclude<Motif, "stack">) {
  return (THREE: T, { scene, camera, reduced }: StageApi): StageHandle => {
    scene.add(new THREE.HemisphereLight(0xffffff, 0xaec6ec, 1.7));
    const key = new THREE.DirectionalLight(0xffffff, 2.3);
    key.position.set(4, 8, 7);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x7fb0ff, 1.2);
    rim.position.set(-6, 2, -4);
    scene.add(rim);
    const root = new THREE.Group();
    scene.add(root);
    const tick = builders[motif](THREE, root as unknown as ThreeNS.Scene, reduced);
    camera.position.set(0, 1.4, 9.4);
    camera.lookAt(0, 0, 0);
    return {
      resize: (a) => (camera.position.z = a < 1 ? 11.5 : 9.4),
      update: (t, ptr) => {
        tick(reduced ? 1.2 : Math.max(0, t));
        root.rotation.y += ((reduced ? 0.25 : ptr.x * 0.7) - root.rotation.y) * 0.06;
        root.rotation.x += ((reduced ? 0 : ptr.y * 0.3) - root.rotation.x) * 0.06;
      },
    };
  };
}

const LABEL: Record<Motif, string> = {
  tally: "3D animation: a fan of Tally vouchers, the front one filling in line by line",
  gst: "3D animation: Goods and Services Tax flowing between seller, buyer and government",
  "income-tax": "3D animation: an income tax return completing itself and being stamped filed",
  tds: "3D animation: payments passing a gate where Tax Deducted at Source is diverted to the government",
  payroll: "3D animation: payslips orbiting a salary coin",
  office: "3D animation: Word, Excel and PowerPoint style windows floating in depth",
  excel: "3D animation: a spreadsheet floor whose columns rise and fall like a live chart",
  stack: "3D stack, one slab for each part of the syllabus",
};

export function CourseMotif({ slug, title, modules }: { slug: string; title: string; modules: number }) {
  const motif = motifFor(slug);
  if (motif === "stack") return modules > 0 ? <SyllabusTower modules={modules} title={title} /> : null;
  return (
    <ThreeStage
      key={motif}
      build={build(motif)}
      label={`${LABEL[motif]} (${title})`}
      className="mb-6 aspect-[5/4] w-full border border-rule bg-[radial-gradient(ellipse_at_50%_35%,#ffffff_0%,#f2f7fd_75%)]"
    />
  );
}
