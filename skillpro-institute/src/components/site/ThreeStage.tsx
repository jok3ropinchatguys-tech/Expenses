"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type * as ThreeNS from "three";

export interface StageApi {
  scene: ThreeNS.Scene;
  camera: ThreeNS.PerspectiveCamera;
  reduced: boolean;
}
export interface StageHandle {
  /** Called every frame with time in seconds and the pointer offset (-0.5..0.5). */
  update: (t: number, ptr: { x: number; y: number }) => void;
  /** Called on resize with the canvas aspect ratio. */
  resize?: (aspect: number) => void;
}

/**
 * Shared host for decorative WebGL scenes. Lazy-loads three.js, pauses off-screen, renders a
 * single still frame for reduced-motion visitors and shows `fallback` when WebGL is missing.
 */
export function ThreeStage({
  build,
  label,
  className = "",
  fallback,
}: {
  build: (THREE: typeof ThreeNS, api: StageApi) => StageHandle;
  label: string;
  className?: string;
  fallback?: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const buildRef = useRef(build);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const probe = document.createElement("canvas");
      if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return setFailed(true);
      const THREE = await import("three");
      if (disposed) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.domElement.setAttribute("aria-hidden", "true");
      renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      const handle = buildRef.current(THREE, { scene, camera, reduced });

      const ptr = { x: 0, y: 0 };
      const onMove = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        ptr.x = (e.clientX - r.left) / r.width - 0.5;
        ptr.y = (e.clientY - r.top) / r.height - 0.5;
      };
      if (!reduced) window.addEventListener("pointermove", onMove);

      const resize = () => {
        const w = el.clientWidth || 1;
        const h = el.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        handle.resize?.(w / h);
        camera.updateProjectionMatrix();
        handle.update(reduced ? 99 : 0, ptr);
        renderer.render(scene, camera);
      };
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      let raf = 0;
      let visible = true;
      const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
      io.observe(el);
      const t0 = performance.now();
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        if (!visible) return;
        handle.update((now - t0) / 1000, ptr);
        renderer.render(scene, camera);
      };
      if (!reduced) raf = requestAnimationFrame(frame);

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("pointermove", onMove);
        ro.disconnect();
        io.disconnect();
        scene.traverse((o) => {
          const m = o as ThreeNS.Mesh;
          m.geometry?.dispose();
          const mat = m.material as ThreeNS.Material | ThreeNS.Material[] | undefined;
          (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
        });
        renderer.dispose();
        renderer.domElement.remove();
      };
    })().catch(() => setFailed(true));

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div className={`relative ${className}`} role="img" aria-label={label}>
      <div ref={host} className="absolute inset-0" />
      {failed && fallback}
    </div>
  );
}
