import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ModelType, ProductColors } from '../types/store';
import { buildProductModel, disposeObject3D, ProceduralAssembly } from './proceduralModels';

interface HeroCanvasProps {
  modelType: ModelType;
  colors: ProductColors;
}

export const HeroCanvas: React.FC<HeroCanvasProps> = ({ modelType, colors }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const assemblyRef = useRef<ProceduralAssembly | null>(null);
  const rimLightRef = useRef<THREE.PointLight | null>(null);
  const fillLightRef = useRef<THREE.PointLight | null>(null);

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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const width = container.clientWidth || 540;
    const height = container.clientHeight || 460;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 50);
    camera.position.set(0.4, 0.45, 5.1);

    renderer.setSize(width, height);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.1;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.78;

    // Studio Lighting Rig
    const ambient = new THREE.AmbientLight('#ffffff', 0.9);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#ffffff', 2.4);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(colors.primary, 5.2, 16);
    rimLight.position.set(-3.8, 2.2, 2.6);
    scene.add(rimLight);
    rimLightRef.current = rimLight;

    const fillLight = new THREE.PointLight(colors.secondary, 4.0, 16);
    fillLight.position.set(3.8, -2.0, 2.8);
    scene.add(fillLight);
    fillLightRef.current = fillLight;

    // Outer calibrated studio ring + starfield particles
    const stageGroup = new THREE.Group();
    const outerRingGeo = new THREE.TorusGeometry(2.05, 0.012, 16, 96);
    const outerRingMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      metalness: 0.85,
      roughness: 0.2,
      transparent: true,
      opacity: 0.35,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = Math.PI * 0.42;
    stageGroup.add(outerRing);

    const particleCount = 110;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 2.0 + Math.random() * 1.9;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.75;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: '#a5b4fc',
      size: 0.045,
      transparent: true,
      opacity: 0.65,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    stageGroup.add(particles);
    scene.add(stageGroup);

    const assembly = buildProductModel(modelType, colors);
    assembly.group.scale.setScalar(1.22);
    scene.add(assembly.group);
    assemblyRef.current = assembly;

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(240, entry.contentRect.width);
        const h = Math.max(240, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    const start = performance.now();
    let rafId = 0;
    const animate = () => {
      const elapsed = (performance.now() - start) / 1000;
      if (assemblyRef.current) {
        assemblyRef.current.update(elapsed);
        assemblyRef.current.group.position.y = Math.sin(elapsed * 1.4) * 0.08;
      }
      stageGroup.rotation.y = elapsed * 0.09 + pointerX * 0.16;
      stageGroup.rotation.x = pointerY * 0.08;
      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      if (assemblyRef.current) {
        disposeObject3D(assemblyRef.current.group);
      }
      outerRingGeo.dispose();
      outerRingMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
      assemblyRef.current = null;
    };
  }, []);

  // Hot-swap hero 3D model when user switches featured showcase pill
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (assemblyRef.current) {
      scene.remove(assemblyRef.current.group);
      disposeObject3D(assemblyRef.current.group);
    }

    const next = buildProductModel(modelType, colors);
    next.group.scale.setScalar(1.22);
    scene.add(next.group);
    assemblyRef.current = next;

    if (rimLightRef.current) {
      rimLightRef.current.color.set(colors.primary);
    }
    if (fillLightRef.current) {
      fillLightRef.current.color.set(colors.secondary);
    }
  }, [modelType, colors]);

  if (webglUnavailable) {
    return (
      <div className="webgl-fallback" aria-label="Interactive 3D showcase preview">
        <div
          className="webgl-fallback-orb"
          style={{
            background: `radial-gradient(circle at 30% 30%, ${colors.accent}, ${colors.primary} 55%, ${colors.secondary})`,
          }}
        />
        <span>Spatial 3D Stage Ready</span>
      </div>
    );
  }

  return <div ref={containerRef} className="hero-webgl-canvas" aria-label="Interactive 3D Hero Showcase" />;
};
