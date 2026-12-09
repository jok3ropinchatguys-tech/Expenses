"use client";

import type * as ThreeNS from "three";
import { ThreeStage, type StageApi, type StageHandle } from "./ThreeStage";
import { SyllabusTower } from "./SyllabusTower";
import { motifFor, type Motif } from "@/lib/motif";

type T = typeof ThreeNS;
const BLUES = [0x9ec0f0, 0x5b8fdc, 0x2f6cc4, 0x1557b0, 0x10243e];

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
  g.translate(size / 2, size / 2);
  g.rotate(rotate);
  g.translate(-size / 2, -size / 2);
  if (text === "₹") drawRupee(g, size, fg);
  else {
    g.fillStyle = fg;
    g.font = `800 ${text.length > 2 ? size * 0.34 : size * 0.62}px Manrope Variable, Inter Variable, Arial, sans-serif`;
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

type Builder = (THREE: T, scene: ThreeNS.Scene, reduced: boolean) => (t: number) => void;

const builders: Record<Exclude<Motif, "stack">, Builder> = {
  tally: (THREE, scene) => {
    const books = new THREE.Group();
    [[0, 0, 0xdfeafb], [0.05, 0.42, 0x5b8fdc], [-0.04, 0.84, 0x1557b0]].forEach(([dx, y, c], i) => {
      const b = new THREE.Group();
      b.add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, 1.9), mat(THREE, c as number)));
      const pages = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.26, 1.8), mat(THREE, 0xffffff, { roughness: 0.9, clearcoat: 0 }));
      pages.position.x = 0.05;
      b.add(pages);
      b.position.set(dx as number, y as number, 0);
      b.rotation.y = i * 0.12 - 0.1;
      books.add(b);
    });
    books.position.y = -0.8;
    scene.add(books);
    const c = coin(THREE, "₹");
    scene.add(c);
    return (t) => {
      c.position.set(0, 1.35 + Math.sin(t * 1.3) * 0.15, 0);
      c.rotation.y = t * 1.4;
      books.rotation.y = Math.sin(t * 0.5) * 0.25;
    };
  },
  gst: (THREE, scene) => {
    const big = coin(THREE, "%", 1.15);
    scene.add(big);
    const tags = [0, 1, 2].map((i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.08), new THREE.MeshPhysicalMaterial({ map: glyph(THREE, "GST", i === 1 ? "#10243e" : "#2f6cc4"), roughness: 0.4 }));
      scene.add(m);
      return m;
    });
    return (t) => {
      big.rotation.y = Math.sin(t * 0.8) * 0.9;
      big.position.y = Math.sin(t * 1.1) * 0.1;
      tags.forEach((m, i) => {
        const a = t * 0.8 + (i * Math.PI * 2) / 3;
        m.position.set(Math.cos(a) * 2.1, Math.sin(a * 1.3) * 0.5 + 0.2, Math.sin(a) * 2.1);
        m.lookAt(0, 0.2, 0);
      });
    };
  },
  "income-tax": (THREE, scene) => {
    const doc = new THREE.Group();
    doc.add(new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.7, 0.1), mat(THREE, 0xffffff, { roughness: 0.7 })));
    for (let i = 0; i < 6; i++) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(i % 3 === 2 ? 0.9 : 1.5, 0.08, 0.04), mat(THREE, i === 0 ? 0x10243e : 0x9ec0f0));
      l.position.set(i % 3 === 2 ? -0.3 : 0, 0.85 - i * 0.28, 0.07);
      doc.add(l);
    }
    const stamp = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.06), new THREE.MeshPhysicalMaterial({ map: glyph(THREE, "ITR", "#1557b0"), roughness: 0.4 }));
    stamp.position.set(0.45, -0.85, 0.09);
    doc.add(stamp);
    scene.add(doc);
    const c = coin(THREE, "₹", 0.5);
    scene.add(c);
    return (t) => {
      doc.rotation.y = Math.sin(t * 0.7) * 0.5 - 0.25;
      doc.position.y = Math.sin(t * 1.0) * 0.08;
      c.position.set(1.7, 0.9 + Math.sin(t * 1.5) * 0.2, 0.8);
      c.rotation.y = t * 1.6;
    };
  },
  tds: (THREE, scene) => {
    const stack = new THREE.Group();
    const coins = Array.from({ length: 6 }, (_, i) => {
      const c = coin(THREE, "₹", 0.9);
      c.position.y = -1.1 + i * 0.2;
      stack.add(c);
      return c;
    });
    scene.add(stack);
    return (t) => {
      coins.forEach((c, i) => {
        const lift = i >= 4 ? (Math.sin(t * 1.1) * 0.5 + 0.5) * (i - 3) * 0.6 : 0;
        c.position.y = -1.1 + i * 0.2 + lift;
        c.position.x = i >= 4 ? lift * 0.9 : 0;
        c.rotation.z = i >= 4 ? lift * 0.4 : 0;
      });
      stack.rotation.y = t * 0.5;
    };
  },
  payroll: (THREE, scene) => {
    const people = [-1.6, 0, 1.6].map((x, i) => {
      const g = new THREE.Group();
      const col = [0x2f6cc4, 0x10243e, 0x5b8fdc][i];
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.7, 8, 20), mat(THREE, col));
      body.position.y = -0.2;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 28, 20), mat(THREE, 0xdfeafb));
      head.position.y = 0.75;
      const c = coin(THREE, "₹", 0.36);
      c.position.y = 1.55;
      g.add(body, head, c);
      g.position.x = x;
      scene.add(g);
      return { g, c };
    });
    return (t) =>
      people.forEach(({ g, c }, i) => {
        g.position.y = Math.abs(Math.sin(t * 1.2 + i * 0.9)) * 0.25 - 0.5;
        c.rotation.y = t * 1.8 + i;
        g.rotation.y = Math.sin(t * 0.6 + i) * 0.3;
      });
  },
  office: (THREE, scene) => {
    const tiles = ["W", "X", "P"].map((l, i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.22), [mat(THREE, 0x10243e), mat(THREE, 0x10243e), mat(THREE, 0x10243e), mat(THREE, 0x10243e), new THREE.MeshPhysicalMaterial({ map: glyph(THREE, l, ["#2f6cc4", "#1557b0", "#10243e"][i]), roughness: 0.35, clearcoat: 0.7 }), mat(THREE, 0x10243e)]);
      scene.add(m);
      return m;
    });
    return (t) =>
      tiles.forEach((m, i) => {
        m.position.set((i - 1) * 1.75, Math.sin(t * 1.1 + i * 0.8) * 0.18 - 0.1, -Math.abs(i - 1) * 0.5);
        m.rotation.y = (1 - i) * 0.35 + Math.sin(t * 0.7 + i) * 0.12;
      });
  },
  excel: (THREE, scene) => {
    const n = 5;
    const cells: ThreeNS.Mesh[] = [];
    const slab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 4.4), mat(THREE, 0xdfeafb));
    slab.position.y = -1.3;
    scene.add(slab);
    for (let x = 0; x < n; x++)
      for (let z = 0; z < n; z++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1, 0.62), mat(THREE, BLUES[(x + z) % 5]));
        m.position.set((x - 2) * 0.82, -1.2, (z - 2) * 0.82);
        scene.add(m);
        cells.push(m);
      }
    return (t) =>
      cells.forEach((m, i) => {
        const x = i % n, z = Math.floor(i / n);
        const h = 0.4 + (Math.sin(t * 1.2 + x * 0.9 + z * 0.7) * 0.5 + 0.5) * 1.9;
        m.scale.y = h;
        m.position.y = -1.2 + h / 2;
      });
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
    camera.position.set(0, 1.2, 8.6);
    camera.lookAt(0, 0, 0);
    return {
      resize: (a) => (camera.position.z = a < 1 ? 10.5 : 8.6),
      update: (t, ptr) => {
        tick(reduced ? 1.2 : t);
        root.rotation.y += ((reduced ? 0.25 : ptr.x * 0.7) - root.rotation.y) * 0.06;
        root.rotation.x += ((reduced ? 0 : ptr.y * 0.3) - root.rotation.x) * 0.06;
      },
    };
  };
}

const LABEL: Record<Motif, string> = {
  tally: "3D animation: a stack of accounting ledgers with a spinning rupee coin",
  gst: "3D animation: a percent coin with GST tags orbiting it",
  "income-tax": "3D animation: an income tax return document with a rupee coin",
  tds: "3D animation: a stack of rupee coins with the top coins being deducted",
  payroll: "3D animation: three employees, each with a rupee coin for salary",
  office: "3D animation: three floating document tiles for Word, Excel and PowerPoint",
  excel: "3D animation: a spreadsheet grid whose cells rise and fall like a chart",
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
