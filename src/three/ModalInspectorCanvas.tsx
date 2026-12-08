import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { LightingPreset, ModelType, ProductColors, ShadingMode } from '../types/store';
import {
  applyShadingMode,
  buildProductModel,
  disposeObject3D,
  ProceduralAssembly,
} from './proceduralModels';

interface ModalInspectorCanvasProps {
  modelType: ModelType;
  colors: ProductColors;
  shadingMode: ShadingMode;
  lightingPreset: LightingPreset;
  autoRotate: boolean;
  resetSignal: number;
}

export const ModalInspectorCanvas: React.FC<ModalInspectorCanvasProps> = ({
  modelType,
  colors,
  shadingMode,
  lightingPreset,
  autoRotate,
  resetSignal,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const assemblyRef = useRef<ProceduralAssembly | null>(null);
  const rimLightRef = useRef<THREE.PointLight | null>(null);
  const fillLightRef = useRef<THREE.PointLight | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);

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
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const width = container.clientWidth || 440;
    const height = container.clientHeight || 380;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0.35, 0.4, 4.7);
    cameraRef.current = camera;
    renderer.setSize(width, height);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.8;
    controls.maxDistance = 7.4;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.4;
    controlsRef.current = controls;

    const ambient = new THREE.AmbientLight('#ffffff', 0.85);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#ffffff', 2.4);
    keyLight.position.set(4, 5.5, 4.5);
    scene.add(keyLight);
    keyLightRef.current = keyLight;

    const rimLight = new THREE.PointLight(colors.primary, 5.0, 15);
    rimLight.position.set(-3.5, 2, 2.5);
    scene.add(rimLight);
    rimLightRef.current = rimLight;

    const fillLight = new THREE.PointLight(colors.secondary, 3.8, 15);
    fillLight.position.set(3.5, -2, 2.5);
    scene.add(fillLight);
    fillLightRef.current = fillLight;

    // Subtle turntable ring
    const baseGrid = new THREE.PolarGridHelper(1.85, 12, 4, 48, '#475569', '#334155');
    baseGrid.position.y = -1.28;
    (baseGrid.material as THREE.Material).transparent = true;
    (baseGrid.material as THREE.Material).opacity = 0.35;
    scene.add(baseGrid);

    const assembly = buildProductModel(modelType, colors);
    assembly.group.scale.setScalar(1.12);
    applyShadingMode(assembly.group, shadingMode);
    scene.add(assembly.group);
    assemblyRef.current = assembly;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(220, entry.contentRect.width);
        const h = Math.max(220, entry.contentRect.height);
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
      }
      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      if (assemblyRef.current) {
        disposeObject3D(assemblyRef.current.group);
      }
      baseGrid.geometry.dispose();
      (baseGrid.material as THREE.Material).dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      controlsRef.current = null;
      cameraRef.current = null;
      assemblyRef.current = null;
    };
  }, [modelType, colors]);

  useEffect(() => {
    if (assemblyRef.current) {
      applyShadingMode(assemblyRef.current.group, shadingMode);
    }
  }, [shadingMode]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    if (!rimLightRef.current || !fillLightRef.current || !keyLightRef.current) return;
    if (lightingPreset === 'studio') {
      keyLightRef.current.color.set('#ffffff');
      keyLightRef.current.intensity = 2.4;
      rimLightRef.current.color.set(colors.primary);
      fillLightRef.current.color.set(colors.secondary);
    } else if (lightingPreset === 'cyber') {
      keyLightRef.current.color.set('#c4b5fd');
      keyLightRef.current.intensity = 1.9;
      rimLightRef.current.color.set('#ec4899');
      fillLightRef.current.color.set('#06b6d4');
    } else if (lightingPreset === 'sunset') {
      keyLightRef.current.color.set('#fde68a');
      keyLightRef.current.intensity = 2.3;
      rimLightRef.current.color.set('#f97316');
      fillLightRef.current.color.set('#6366f1');
    }
  }, [lightingPreset, colors]);

  useEffect(() => {
    if (resetSignal === 0) return;
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(0.35, 0.4, 4.7);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  }, [resetSignal]);

  if (webglUnavailable) {
    return (
      <div className="webgl-fallback">
        <div
          className="webgl-fallback-orb"
          style={{
            background: `radial-gradient(circle at 30% 30%, ${colors.accent}, ${colors.primary} 55%, ${colors.secondary})`,
          }}
        />
        <span>3D Studio Preview</span>
      </div>
    );
  }

  return <div ref={containerRef} className="modal-webgl-canvas" aria-label="Interactive 3D Product Inspector" />;
};
