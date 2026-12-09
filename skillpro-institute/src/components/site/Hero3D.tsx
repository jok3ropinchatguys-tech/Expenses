"use client";

import { ThreeStage, type StageApi, type StageHandle } from "./ThreeStage";
import type * as ThreeNS from "three";

/** The Skill Pro mark rebuilt in 3D: a tube-modelled cloud, rising bars and a growth arrow. */
function buildLogo(THREE: typeof ThreeNS, { scene, camera, reduced }: StageApi): StageHandle {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xaec6ec, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(4, 7, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x7fb0ff, 1.4);
  rim.position.set(-6, 2, -4);
  scene.add(rim);

  const logo = new THREE.Group();
  scene.add(logo);

  // Cloud outline (closed spline traced from the logo's silhouette)
  const cloudPts = [
    [-2.55, -1.25], [-3.05, -0.55], [-2.8, 0.25], [-2.05, 0.85], [-1.35, 0.95], [-1.0, 1.65],
    [-0.25, 2.15], [0.75, 2.0], [1.35, 1.4], [2.1, 1.3], [2.9, 0.7], [3.1, -0.1], [2.75, -0.9],
    [2.3, -1.25], [0, -1.3],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const cloudCurve = new THREE.CatmullRomCurve3(cloudPts, true, "centripetal");
  const cloud = new THREE.Mesh(
    new THREE.TubeGeometry(cloudCurve, 220, 0.2, 18, true),
    new THREE.MeshPhysicalMaterial({ color: 0x1b5fc2, roughness: 0.28, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.15 }),
  );
  logo.add(cloud);

  // A soft "glass" back panel inside the cloud gives the shape depth
  const shape = new THREE.Shape(cloudCurve.getPoints(120).map((p) => new THREE.Vector2(p.x, p.y)));
  const panel = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }),
    new THREE.MeshPhysicalMaterial({ color: 0xdfeafb, transparent: true, opacity: 0.55, roughness: 0.2, transmission: 0.2 }),
  );
  panel.position.z = -0.35;
  logo.add(panel);

  // Bars
  const barH = [0.55, 0.95, 1.45, 2.0];
  const barCol = [0x5b8fdc, 0x2f6cc4, 0x1557b0, 0x10243e];
  const bars = barH.map((h, i) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 1, 0.52),
      new THREE.MeshPhysicalMaterial({ color: barCol[i], roughness: 0.35, clearcoat: 0.6 }),
    );
    m.position.x = -1.5 + i * 0.85;
    logo.add(m);
    return { m, h };
  });
  const baseY = -0.95;

  // Growth arrow: breaks out of the cloud, top right
  const arrowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.2, -0.35, 0.55), new THREE.Vector3(-0.9, 0.45, 0.55),
    new THREE.Vector3(0.6, 0.95, 0.55), new THREE.Vector3(2.5, 2.3, 0.55),
  ]);
  const arrowMat = new THREE.MeshPhysicalMaterial({ color: 0x2f80ed, roughness: 0.25, clearcoat: 1, emissive: 0x1557b0, emissiveIntensity: 0.25 });
  logo.add(new THREE.Mesh(new THREE.TubeGeometry(arrowCurve, 60, 0.11, 14, false), arrowMat));
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.75, 24), arrowMat);
  head.position.copy(arrowCurve.getPoint(1));
  head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), arrowCurve.getTangent(1).normalize());
  logo.add(head);

  // Soft ground disc
  const disc = new THREE.Mesh(new THREE.CircleGeometry(3.6, 64), new THREE.MeshBasicMaterial({ color: 0x1557b0, transparent: true, opacity: 0.08 }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = -1.9;
  scene.add(disc);

  camera.position.set(0, 0.4, 13.5);
  camera.lookAt(0, 0.2, 0);

  return {
    resize: (aspect) => {
      camera.position.z = aspect < 1.1 ? 17 : 13.5;
    },
    update: (t, ptr) => {
      bars.forEach((b, i) => {
        const p = reduced ? 1 : Math.min(Math.max((t - 0.2 - 0.18 * i) / 0.9, 0), 1);
        const e = 1 - Math.pow(1 - p, 3);
        b.m.scale.y = Math.max(b.h * e, 0.001);
        b.m.position.y = baseY + b.m.scale.y / 2;
      });
      const sway = reduced ? 0.35 : Math.sin(t * 0.6) * 0.32 + ptr.x * 0.9;
      logo.rotation.y += (sway - logo.rotation.y) * 0.06;
      logo.rotation.x += ((reduced ? 0 : ptr.y * 0.35) - logo.rotation.x) * 0.06;
      logo.position.y = reduced ? 0 : Math.sin(t * 0.9) * 0.12;
    },
  };
}

export function Hero3D() {
  return (
    <ThreeStage
      build={buildLogo}
      label="Skill Pro logo in 3D: a cloud containing four rising bars and an upward arrow"
      className="aspect-[4/3] w-full bg-[radial-gradient(ellipse_at_50%_40%,#ffffff_0%,#f2f7fd_70%)] lg:aspect-auto lg:h-full lg:min-h-[26rem]"
      fallback={
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${process.env.NEXT_PUBLIC_STATIC_PREVIEW === "1" ? process.env.NEXT_PUBLIC_BASE_PATH ?? "" : ""}/brand/logo-mark.png`} alt="" className="absolute inset-0 m-auto h-1/2 w-auto" />
      }
    />
  );
}
