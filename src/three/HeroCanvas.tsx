import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Css3DFallback } from '../components/Css3DFallback';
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
  const haloMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const ringMatARef = useRef<THREE.MeshStandardMaterial | null>(null);
  const ringMatBRef = useRef<THREE.MeshStandardMaterial | null>(null);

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
    renderer.toneMappingExposure = 1.24;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const width = container.clientWidth || 540;
    const height = container.clientHeight || 420;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
    camera.position.set(0.55, 0.55, 4.65);

    renderer.setSize(width, height);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.25;
    controls.minPolarAngle = Math.PI * 0.2;
    controls.maxPolarAngle = Math.PI * 0.78;

    // Studio Lighting Rig
    const ambient = new THREE.AmbientLight('#ffffff', 0.95);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#ffffff', 2.6);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(colors.primary, 6.2, 18);
    rimLight.position.set(-3.8, 2.2, 2.6);
    scene.add(rimLight);
    rimLightRef.current = rimLight;

    const fillLight = new THREE.PointLight(colors.secondary, 4.8, 18);
    fillLight.position.set(3.8, -1.8, 2.8);
    scene.add(fillLight);
    fillLightRef.current = fillLight;

    // Pedestal & Holographic Stage
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const pedestalGeo = new THREE.CylinderGeometry(1.55, 1.78, 0.16, 48);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      metalness: 0.78,
      roughness: 0.24,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -1.42;
    stageGroup.add(pedestal);

    const haloGeo = new THREE.TorusGeometry(1.62, 0.028, 16, 80);
    const haloMat = new THREE.MeshStandardMaterial({
      color: colors.primary,
      emissive: colors.primary,
      emissiveIntensity: 1.3,
      metalness: 0.3,
      roughness: 0.2,
    });
    haloMatRef.current = haloMat;
    const pedestalHalo = new THREE.Mesh(haloGeo, haloMat);
    pedestalHalo.rotation.x = Math.PI / 2;
    pedestalHalo.position.y = -1.33;
    stageGroup.add(pedestalHalo);

    const polarFloor = new THREE.PolarGridHelper(2.55, 12, 4, 48, '#38bdf8', '#334155');
    polarFloor.position.y = -1.52;
    (polarFloor.material as THREE.Material).transparent = true;
    (polarFloor.material as THREE.Material).opacity = 0.36;
    stageGroup.add(polarFloor);

    // Dual counter-rotating holographic orbital rings
    const ringGeoA = new THREE.TorusGeometry(1.98, 0.016, 16, 96);
    const ringMatA = new THREE.MeshStandardMaterial({
      color: colors.primary,
      emissive: colors.primary,
      emissiveIntensity: 0.75,
      metalness: 0.8,
      roughness: 0.2,
      transparent: true,
      opacity: 0.65,
    });
    ringMatARef.current = ringMatA;
    const orbitalRingA = new THREE.Mesh(ringGeoA, ringMatA);
    orbitalRingA.rotation.x = Math.PI * 0.4;
    orbitalRingA.rotation.y = 0.28;
    stageGroup.add(orbitalRingA);

    const ringGeoB = new THREE.TorusGeometry(2.22, 0.012, 16, 96);
    const ringMatB = new THREE.MeshStandardMaterial({
      color: colors.secondary,
      emissive: colors.secondary,
      emissiveIntensity: 0.7,
      metalness: 0.8,
      roughness: 0.2,
      transparent: true,
      opacity: 0.5,
    });
    ringMatBRef.current = ringMatB;
    const orbitalRingB = new THREE.Mesh(ringGeoB, ringMatB);
    orbitalRingB.rotation.x = -Math.PI * 0.36;
    orbitalRingB.rotation.y = -0.35;
    stageGroup.add(orbitalRingB);

    // Floating holographic particles
    const particleCount = 130;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 1.9 + Math.random() * 1.9;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.85;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: '#a5b4fc',
      size: 0.055,
      transparent: true,
      opacity: 0.78,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    stageGroup.add(particles);

    const assembly = buildProductModel(modelType, colors);
    assembly.group.scale.setScalar(1.36);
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
        assemblyRef.current.group.position.y = 0.08 + Math.sin(elapsed * 1.5) * 0.09;
      }
      orbitalRingA.rotation.z = elapsed * 0.35;
      orbitalRingB.rotation.z = -elapsed * 0.28;
      particles.rotation.y = elapsed * 0.11 + pointerX * 0.16;
      particles.rotation.x = pointerY * 0.08;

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
      pedestalGeo.dispose();
      pedestalMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      polarFloor.geometry.dispose();
      (polarFloor.material as THREE.Material).dispose();
      ringGeoA.dispose();
      ringMatA.dispose();
      ringGeoB.dispose();
      ringMatB.dispose();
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

  // Hot-swap hero 3D model and holographic ring colors when user switches category pill
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (assemblyRef.current) {
      scene.remove(assemblyRef.current.group);
      disposeObject3D(assemblyRef.current.group);
    }

    const next = buildProductModel(modelType, colors);
    next.group.scale.setScalar(1.36);
    scene.add(next.group);
    assemblyRef.current = next;

    rimLightRef.current?.color.set(colors.primary);
    fillLightRef.current?.color.set(colors.secondary);
    if (haloMatRef.current) {
      haloMatRef.current.color.set(colors.primary);
      haloMatRef.current.emissive.set(colors.primary);
    }
    if (ringMatARef.current) {
      ringMatARef.current.color.set(colors.primary);
      ringMatARef.current.emissive.set(colors.primary);
    }
    if (ringMatBRef.current) {
      ringMatBRef.current.color.set(colors.secondary);
      ringMatBRef.current.emissive.set(colors.secondary);
    }
  }, [modelType, colors]);

  if (webglUnavailable) {
    return (
      <Css3DFallback
        primary={colors.primary}
        secondary={colors.secondary}
        label="Interactive 3D Stage"
      />
    );
  }

  return <div ref={containerRef} className="hero-webgl-canvas" aria-label="Interactive 3D Hero Showcase" />;
};
