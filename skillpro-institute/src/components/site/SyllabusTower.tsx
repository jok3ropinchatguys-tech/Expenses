"use client";

import { ThreeStage, type StageApi, type StageHandle } from "./ThreeStage";
import type * as ThreeNS from "three";

/** One slab per syllabus module, stacked and slightly twisted. Reflects the real module count. */
function buildTower(count: number) {
  return (THREE: typeof ThreeNS, { scene, camera, reduced }: StageApi): StageHandle => {
    scene.add(new THREE.HemisphereLight(0xffffff, 0xaec6ec, 1.7));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(5, 9, 6);
    scene.add(key);

    const n = Math.max(1, Math.min(count, 10));
    const tower = new THREE.Group();
    scene.add(tower);
    const lo = new THREE.Color(0x9ec0f0);
    const hi = new THREE.Color(0x1557b0);
    const slabs = Array.from({ length: n }, (_, i) => {
      const c = lo.clone().lerp(hi, n === 1 ? 1 : i / (n - 1));
      if (i === n - 1) c.set(0x10243e);
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.34, 2.6), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.4, clearcoat: 0.5 }));
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 })));
      m.rotation.y = i * 0.13;
      tower.add(m);
      return m;
    });
    const step = 0.62;
    const total = n * step;
    tower.position.y = -total / 2 + 0.3;
    camera.position.set(4.4, total * 0.5 + 2.2, 5.9);
    camera.lookAt(0, 0, 0);

    return {
      update: (t, ptr) => {
        slabs.forEach((m, i) => {
          const p = reduced ? 1 : Math.min(Math.max((t - 0.12 * i) / 0.7, 0), 1);
          const e = 1 - Math.pow(1 - p, 3);
          m.position.y = i * step + (1 - e) * 3;
          m.scale.setScalar(0.4 + 0.6 * e);
          m.visible = e > 0.01;
        });
        const spin = reduced ? 0.3 : t * 0.25 + ptr.x * 1.2;
        tower.rotation.y += (spin - tower.rotation.y) * 0.08;
      },
    };
  };
}

export function SyllabusTower({ modules, title }: { modules: number; title: string }) {
  return (
    <ThreeStage
      build={buildTower(modules)}
      label={`3D stack of ${modules} slab${modules === 1 ? "" : "s"}, one for each part of the ${title} syllabus`}
      className="mb-6 aspect-[5/4] w-full border border-rule bg-[radial-gradient(ellipse_at_50%_35%,#ffffff_0%,#f2f7fd_75%)]"
    />
  );
}
