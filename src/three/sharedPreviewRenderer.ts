import * as THREE from 'three';
import { ModelType, ProductColors } from '../types/store';
import { buildProductModel, disposeObject3D, ProceduralAssembly } from './proceduralModels';

interface CardEntry {
  id: string;
  canvas: HTMLCanvasElement;
  ctx2d: CanvasRenderingContext2D | null;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  assembly: ProceduralAssembly;
  modelType: ModelType;
  colorsKey: string;
  visible: boolean;
  hovered: boolean;
  rotY: number;
  rotX: number;
  targetRotY: number;
  targetRotX: number;
}

class SharedPreviewManager {
  private renderer: THREE.WebGLRenderer | null = null;
  private webglFailed = false;
  private entries = new Map<string, CardEntry>();
  private rafId: number | null = null;
  private startTime = performance.now();

  private ensureRenderer(): THREE.WebGLRenderer | null {
    if (this.webglFailed) return null;
    if (this.renderer) return this.renderer;

    try {
      const offscreen = document.createElement('canvas');
      const renderer = new THREE.WebGLRenderer({
        canvas: offscreen,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      this.renderer = renderer;
      return renderer;
    } catch {
      this.webglFailed = true;
      return null;
    }
  }

  private createLighting(colors: ProductColors): THREE.Group {
    const lights = new THREE.Group();
    const ambient = new THREE.AmbientLight('#ffffff', 0.85);
    lights.add(ambient);

    const keyLight = new THREE.DirectionalLight('#ffffff', 2.2);
    keyLight.position.set(3.5, 4.5, 4);
    lights.add(keyLight);

    const rimLight = new THREE.PointLight(colors.primary, 3.8, 12);
    rimLight.position.set(-3, 1.5, 2.5);
    lights.add(rimLight);

    const fillLight = new THREE.PointLight(colors.secondary, 2.6, 12);
    fillLight.position.set(3, -2, 2);
    lights.add(fillLight);

    return lights;
  }

  public register(
    id: string,
    canvas: HTMLCanvasElement,
    modelType: ModelType,
    colors: ProductColors
  ): boolean {
    if (!this.ensureRenderer()) {
      return false;
    }

    const colorsKey = `${colors.primary}|${colors.secondary}|${colors.accent}`;
    const existing = this.entries.get(id);

    if (existing) {
      existing.canvas = canvas;
      existing.ctx2d = canvas.getContext('2d');
      if (existing.modelType !== modelType || existing.colorsKey !== colorsKey) {
        existing.scene.remove(existing.assembly.group);
        disposeObject3D(existing.assembly.group);
        existing.assembly = buildProductModel(modelType, colors);
        existing.scene.add(existing.assembly.group);
        existing.modelType = modelType;
        existing.colorsKey = colorsKey;
      }
      this.renderSingle(existing, (performance.now() - this.startTime) / 1000);
      this.startLoop();
      return true;
    }

    const scene = new THREE.Scene();
    scene.add(this.createLighting(colors));
    const assembly = buildProductModel(modelType, colors);
    scene.add(assembly.group);

    const camera = new THREE.PerspectiveCamera(36, 4 / 3, 0.1, 30);
    camera.position.set(0, 0.25, 4.5);
    camera.lookAt(0, 0, 0);

    const entry: CardEntry = {
      id,
      canvas,
      ctx2d: canvas.getContext('2d'),
      scene,
      camera,
      assembly,
      modelType,
      colorsKey,
      visible: true,
      hovered: false,
      rotY: -0.25,
      rotX: 0.12,
      targetRotY: -0.25,
      targetRotX: 0.12,
    };

    this.entries.set(id, entry);
    this.renderSingle(entry, (performance.now() - this.startTime) / 1000);
    this.startLoop();
    return true;
  }

  public unregister(id: string) {
    const entry = this.entries.get(id);
    if (!entry) return;
    disposeObject3D(entry.assembly.group);
    this.entries.delete(id);
    if (this.entries.size === 0 && this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public setVisible(id: string, visible: boolean) {
    const entry = this.entries.get(id);
    if (entry) {
      entry.visible = visible;
    }
  }

  public setHovered(id: string, hovered: boolean) {
    const entry = this.entries.get(id);
    if (entry) {
      entry.hovered = hovered;
    }
  }

  public addDragDelta(id: string, dx: number, dy: number) {
    const entry = this.entries.get(id);
    if (!entry) return;
    entry.targetRotY += dx * 0.012;
    entry.targetRotX = Math.max(-0.85, Math.min(0.85, entry.targetRotX + dy * 0.01));
  }

  private drawFallback(entry: CardEntry) {
    const { canvas, ctx2d } = entry;
    if (!ctx2d) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx2d.clearRect(0, 0, w, h);
    const [primary, secondary] = entry.colorsKey.split('|');
    const grad = ctx2d.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.5, w * 0.5);
    grad.addColorStop(0, primary + '55');
    grad.addColorStop(1, secondary + '11');
    ctx2d.fillStyle = grad;
    ctx2d.fillRect(0, 0, w, h);
  }

  private renderSingle(entry: CardEntry, elapsed: number) {
    const renderer = this.ensureRenderer();
    const { canvas, ctx2d } = entry;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(240, Math.round(rect.width || 320));
    const height = Math.max(180, Math.round(rect.height || 240));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    if (!renderer || !ctx2d) {
      this.drawFallback(entry);
      return;
    }

    renderer.setSize(width, height, false);
    entry.camera.aspect = width / height;
    entry.camera.updateProjectionMatrix();

    if (!entry.hovered) {
      entry.targetRotY += 0.0045;
    }

    entry.rotY += (entry.targetRotY - entry.rotY) * 0.14;
    entry.rotX += (entry.targetRotX - entry.rotX) * 0.14;

    entry.assembly.group.rotation.y = entry.rotY;
    entry.assembly.group.rotation.x = entry.rotX;
    entry.assembly.update(elapsed);

    renderer.render(entry.scene, entry.camera);
    ctx2d.clearRect(0, 0, targetW, targetH);
    ctx2d.drawImage(renderer.domElement, 0, 0, targetW, targetH);
  }

  private startLoop() {
    if (this.rafId !== null) return;
    const tick = () => {
      const elapsed = (performance.now() - this.startTime) / 1000;
      for (const entry of this.entries.values()) {
        if (entry.visible) {
          this.renderSingle(entry, elapsed);
        }
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }
}

export const sharedPreviewRenderer = new SharedPreviewManager();
