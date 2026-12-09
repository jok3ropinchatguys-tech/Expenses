"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Hero 3D scene: five rising bars and an upward arrow — the same idea as the Skill Pro logo mark.
 * Loaded lazily after first paint. Falls back to a static SVG when WebGL is unavailable, and
 * renders a single still frame when the visitor prefers reduced motion.
 */
export function Hero3D() {
  const host = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const probe = document.createElement("canvas");
      if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return setFallback(true);
      const THREE = await import("three");
      if (disposed) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      el.appendChild(renderer.domElement);
      renderer.domElement.setAttribute("aria-hidden", "true");
      renderer.domElement.style.cssText = "display:block;width:100%;height:100%";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      camera.position.set(7.2, 5.6, 9.2);
      camera.lookAt(0, 1.4, 0);

      scene.add(new THREE.HemisphereLight(0xffffff, 0xb9cdee, 1.55));
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(5, 9, 6);
      scene.add(key);

      const group = new THREE.Group();
      scene.add(group);

      // Base plate with a fine ledger grid
      const plate = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.16, 5), new THREE.MeshStandardMaterial({ color: 0xf2f7fd, roughness: 0.9 }));
      plate.position.y = -0.08;
      group.add(plate);
      const grid = new THREE.GridHelper(8, 16, 0xdce5f0, 0xdce5f0);
      grid.scale.z = 0.62;
      grid.position.y = 0.005;
      group.add(grid);

      const heights = [1.0, 1.6, 2.3, 3.1, 4.0];
      const colors = [0x6f9ee0, 0x4a82d4, 0x2f6cc4, 0x1557b0, 0x10243e];
      const bars: { mesh: import("three").Mesh; h: number }[] = [];
      heights.forEach((h, i) => {
        const mat = new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.42, metalness: 0.08 });
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1, 1.05), mat);
        bar.position.x = -3.2 + i * 1.6;
        bar.scale.y = reduced ? h : 0.001;
        bar.position.y = (reduced ? h : 0.001) / 2;
        group.add(bar);
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(bar.geometry), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }));
        bar.add(edges);
        bars.push({ mesh: bar, h });
      });

      // Rising arrow above the bars
      const pts = [new THREE.Vector3(-3.4, 1.9, 0.9), new THREE.Vector3(-1.4, 2.9, 0.9), new THREE.Vector3(0.4, 3.7, 0.9), new THREE.Vector3(3.2, 5.3, 0.9)];
      const curve = new THREE.CatmullRomCurve3(pts);
      const arrowMat = new THREE.MeshStandardMaterial({ color: 0x2f80ed, roughness: 0.35 });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.07, 10, false), arrowMat);
      group.add(tube);
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 20), arrowMat);
      head.position.copy(pts[3]);
      head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangent(1).normalize());
      group.add(head);

      let tx = 0;
      let ty = 0;
      const onMove = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        tx = ((e.clientX - r.left) / r.width - 0.5) * 0.5;
        ty = ((e.clientY - r.top) / r.height - 0.5) * 0.18;
      };
      if (!reduced) window.addEventListener("pointermove", onMove);

      const resize = () => {
        const { clientWidth: w, clientHeight: h } = el;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.position.set(7.2, 5.6, 9.2).multiplyScalar(w / h < 1.1 ? 1.25 : 1);
        camera.lookAt(0, 1.6, 0);
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      };
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      let raf = 0;
      let visible = true;
      const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
      io.observe(el);
      const start = performance.now();
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        if (!visible) return;
        const t = (now - start) / 1000;
        bars.forEach((b, i) => {
          const p = Math.min(Math.max((t - 0.15 * i) / 0.9, 0), 1);
          const e = 1 - Math.pow(1 - p, 3);
          b.mesh.scale.y = Math.max(b.h * e, 0.001);
          b.mesh.position.y = b.mesh.scale.y / 2;
        });
        group.rotation.y += ((-0.42 + tx) - group.rotation.y) * 0.05;
        group.rotation.x += (ty - group.rotation.x) * 0.05;
        group.position.y = Math.sin(t * 0.9) * 0.06;
        renderer.render(scene, camera);
      };
      if (!reduced) raf = requestAnimationFrame(frame);
      else group.rotation.y = -0.42;
      if (reduced) renderer.render(scene, camera);

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("pointermove", onMove);
        ro.disconnect();
        io.disconnect();
        scene.traverse((o) => {
          const m = o as import("three").Mesh;
          m.geometry?.dispose();
          const mat = m.material as import("three").Material | import("three").Material[] | undefined;
          (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
        });
        renderer.dispose();
        renderer.domElement.remove();
      };
    })().catch(() => setFallback(true));

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div className="relative aspect-[4/3] w-full bg-surface lg:aspect-auto lg:h-full lg:min-h-[26rem]" role="img" aria-label="Illustration: five rising bars with an upward arrow, representing growing skills">
      <div ref={host} className="absolute inset-0" />
      {fallback && (
        <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" aria-hidden="true">
          {[60, 100, 140, 190, 240].map((h, i) => (
            <rect key={i} x={50 + i * 62} y={270 - h} width={44} height={h} fill={["#6f9ee0", "#4a82d4", "#2f6cc4", "#1557b0", "#10243e"][i]} />
          ))}
          <path d="M50 150 L330 40" stroke="#2f80ed" strokeWidth="5" fill="none" />
        </svg>
      )}
    </div>
  );
}
