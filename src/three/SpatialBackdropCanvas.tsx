import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface SpatialBackdropCanvasProps {
  theme: 'dark' | 'light';
}

interface FloatingMeshEntry {
  mesh: THREE.Mesh;
  baseY: number;
  baseX: number;
  speed: number;
  phase: number;
  rotSpeedX: number;
  rotSpeedY: number;
}

export const SpatialBackdropCanvas: React.FC<SpatialBackdropCanvasProps> = ({ theme }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const gridMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const horizonGridRef = useRef<THREE.GridHelper | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(theme === 'dark' ? '#05070e' : '#eef2ff', 0.036);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      80
    );
    camera.position.set(0, 1.4, 9.5);

    const ambient = new THREE.AmbientLight('#ffffff', 0.85);
    scene.add(ambient);

    const keyLight = new THREE.PointLight('#6366f1', 12, 42);
    keyLight.position.set(-6, 6, 8);
    scene.add(keyLight);

    const cyanLight = new THREE.PointLight('#06b6d4', 10, 42);
    cyanLight.position.set(7, -2, 6);
    scene.add(cyanLight);

    // 1. Sweeping 3D Neon Wireframe Terrain Horizon
    const terrainGeo = new THREE.PlaneGeometry(58, 48, 34, 28);
    terrainGeo.rotateX(-Math.PI / 2);
    const terrainPos = terrainGeo.attributes.position as THREE.BufferAttribute;
    const baseYArr = new Float32Array(terrainPos.count);
    for (let i = 0; i < terrainPos.count; i++) {
      const x = terrainPos.getX(i);
      const z = terrainPos.getZ(i);
      const wave =
        Math.sin(x * 0.25) * 0.55 + Math.cos(z * 0.28) * 0.45 + Math.sin((x + z) * 0.16) * 0.35;
      terrainPos.setY(i, wave);
      baseYArr[i] = wave;
    }
    terrainGeo.computeVertexNormals();

    const gridMat = new THREE.MeshBasicMaterial({
      color: '#6366f1',
      wireframe: true,
      transparent: true,
      opacity: theme === 'dark' ? 0.24 : 0.16,
    });
    gridMatRef.current = gridMat;

    const terrainMesh = new THREE.Mesh(terrainGeo, gridMat);
    terrainMesh.position.set(0, -4.4, -12);
    scene.add(terrainMesh);

    // Crisp architectural reference grid slightly below terrain
    const horizonGrid = new THREE.GridHelper(64, 38, '#22d3ee', '#312e81');
    horizonGrid.position.set(0, -5.1, -12);
    const hgMats = Array.isArray(horizonGrid.material)
      ? horizonGrid.material
      : [horizonGrid.material];
    hgMats.forEach((m) => {
      m.transparent = true;
      m.opacity = theme === 'dark' ? 0.22 : 0.12;
    });
    scene.add(horizonGrid);
    horizonGridRef.current = horizonGrid;

    // 2. Floating Translucent 3D Geometric Shapes
    const shapesGroup = new THREE.Group();
    scene.add(shapesGroup);

    const glassMatA = new THREE.MeshPhysicalMaterial({
      color: '#818cf8',
      metalness: 0.2,
      roughness: 0.16,
      transmission: 0.5,
      transparent: true,
      opacity: 0.55,
      clearcoat: 1,
    });

    const glassMatB = new THREE.MeshPhysicalMaterial({
      color: '#22d3ee',
      metalness: 0.25,
      roughness: 0.18,
      transmission: 0.45,
      transparent: true,
      opacity: 0.5,
      clearcoat: 1,
    });

    const wireAccentMat = new THREE.MeshBasicMaterial({
      color: '#a5b4fc',
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });

    const geometries: THREE.BufferGeometry[] = [
      new THREE.IcosahedronGeometry(1.15, 0),
      new THREE.TorusGeometry(1.05, 0.16, 16, 48),
      new THREE.OctahedronGeometry(0.95, 0),
      new THREE.TorusKnotGeometry(0.75, 0.16, 72, 14),
    ];

    const placements = [
      { x: -6.8, y: 3.1, z: -6.5, geo: 0, mat: glassMatA, scale: 1.05 },
      { x: 6.9, y: 2.6, z: -7.5, geo: 1, mat: glassMatB, scale: 1.15 },
      { x: -4.8, y: -1.6, z: -4.8, geo: 2, mat: wireAccentMat, scale: 0.9 },
      { x: 5.4, y: -1.8, z: -5.5, geo: 3, mat: glassMatA, scale: 0.85 },
      { x: -8.6, y: 0.4, z: -12.0, geo: 1, mat: wireAccentMat, scale: 1.5 },
      { x: 8.8, y: 0.2, z: -13.5, geo: 0, mat: glassMatB, scale: 1.45 },
      { x: 0.6, y: 4.5, z: -14.0, geo: 2, mat: glassMatA, scale: 1.35 },
      { x: -2.6, y: -3.2, z: -9.5, geo: 0, mat: wireAccentMat, scale: 0.95 },
    ];

    const floatingMeshes: FloatingMeshEntry[] = placements.map((cfg, idx) => {
      const mesh = new THREE.Mesh(geometries[cfg.geo], cfg.mat);
      mesh.position.set(cfg.x, cfg.y, cfg.z);
      mesh.scale.setScalar(cfg.scale);
      shapesGroup.add(mesh);
      return {
        mesh,
        baseY: cfg.y,
        baseX: cfg.x,
        speed: 0.55 + (idx % 4) * 0.18,
        phase: idx * 1.3,
        rotSpeedX: 0.14 + (idx % 3) * 0.08,
        rotSpeedY: 0.2 + (idx % 2) * 0.1,
      };
    });

    // 3. Depth Particle Starfield
    const starCount = 240;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 38;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 24;
      starPos[i * 3 + 2] = -Math.random() * 28 + 2;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#a5b4fc',
      size: 0.075,
      transparent: true,
      opacity: 0.72,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    let targetPointerX = 0;
    let targetPointerY = 0;
    let currentPointerX = 0;
    let currentPointerY = 0;
    let targetScroll = window.scrollY || 0;
    let currentScroll = targetScroll;

    const onPointerMove = (e: PointerEvent) => {
      targetPointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetPointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        const t = e.touches[0];
        targetPointerX = (t.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        targetPointerY = (t.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      }
    };

    const onScroll = () => {
      targetScroll = window.scrollY || 0;
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    const start = performance.now();
    let rafId = 0;
    const animate = () => {
      const elapsed = (performance.now() - start) / 1000;

      currentPointerX += (targetPointerX - currentPointerX) * 0.05;
      currentPointerY += (targetPointerY - currentPointerY) * 0.05;
      currentScroll += (targetScroll - currentScroll) * 0.07;

      const scrollFactor = Math.min(2.5, currentScroll / 700);

      // Animate horizon wave gently
      for (let i = 0; i < terrainPos.count; i++) {
        const x = terrainPos.getX(i);
        const z = terrainPos.getZ(i);
        terrainPos.setY(
          i,
          baseYArr[i] + Math.sin(elapsed * 0.9 + x * 0.25 + z * 0.2) * 0.22
        );
      }
      terrainPos.needsUpdate = true;

      // Scroll & pointer camera parallax
      camera.position.x = currentPointerX * 1.15;
      camera.position.y = 1.4 - scrollFactor * 1.1 - currentPointerY * 0.55;
      camera.position.z = 9.5 - scrollFactor * 1.8;
      camera.lookAt(currentPointerX * 0.25, -scrollFactor * 0.65, -8);

      for (const item of floatingMeshes) {
        item.mesh.position.y =
          item.baseY + Math.sin(elapsed * item.speed + item.phase) * 0.45 + scrollFactor * 0.9;
        item.mesh.rotation.x = elapsed * item.rotSpeedX;
        item.mesh.rotation.y = elapsed * item.rotSpeedY;
      }

      stars.rotation.y = elapsed * 0.018 + currentPointerX * 0.05;
      stars.position.y = scrollFactor * 1.4;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);

      terrainGeo.dispose();
      gridMat.dispose();
      horizonGrid.geometry.dispose();
      hgMats.forEach((m) => m.dispose());
      geometries.forEach((g) => g.dispose());
      glassMatA.dispose();
      glassMatB.dispose();
      wireAccentMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
      gridMatRef.current = null;
      horizonGridRef.current = null;
    };
  }, []);

  // Update fog & grid opacity cleanly when theme toggles
  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.fog = new THREE.FogExp2(theme === 'dark' ? '#05070e' : '#eef2ff', 0.036);
    }
    if (gridMatRef.current) {
      gridMatRef.current.opacity = theme === 'dark' ? 0.24 : 0.14;
    }
    if (horizonGridRef.current) {
      const mats = Array.isArray(horizonGridRef.current.material)
        ? horizonGridRef.current.material
        : [horizonGridRef.current.material];
      mats.forEach((m) => {
        m.opacity = theme === 'dark' ? 0.22 : 0.1;
      });
    }
  }, [theme]);

  if (webglUnavailable) {
    return (
      <div className="spatial-backdrop spatial-backdrop--css" aria-hidden="true">
        <div className="css3d-horizon-grid" />
      </div>
    );
  }

  return <div ref={containerRef} className="spatial-backdrop" aria-hidden="true" />;
};
