import * as THREE from 'three';
import { ModelType, ProductColors, ShadingMode } from '../types/store';

export interface ProceduralAssembly {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

function makeRoundedPlate(width: number, height: number, radius: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.03,
    bevelThickness: 0.03,
  });
  geo.center();
  return geo;
}

function createMaterials(colors: ProductColors) {
  const primary = new THREE.Color(colors.primary);
  const secondary = new THREE.Color(colors.secondary);
  const accent = new THREE.Color(colors.accent);

  const glass = new THREE.MeshPhysicalMaterial({
    color: primary.clone().lerp(new THREE.Color('#ffffff'), 0.35),
    metalness: 0.1,
    roughness: 0.12,
    transmission: 0.55,
    thickness: 0.5,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.88,
  });

  const metalPrimary = new THREE.MeshStandardMaterial({
    color: primary,
    metalness: 0.65,
    roughness: 0.24,
  });

  const metalSecondary = new THREE.MeshStandardMaterial({
    color: secondary,
    metalness: 0.72,
    roughness: 0.2,
  });

  const darkSlate = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#131726'),
    metalness: 0.45,
    roughness: 0.38,
  });

  const glowAccent = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: primary,
    emissiveIntensity: 0.85,
    metalness: 0.2,
    roughness: 0.25,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e2e8f0'),
    metalness: 0.92,
    roughness: 0.14,
  });

  return { glass, metalPrimary, metalSecondary, darkSlate, glowAccent, chrome };
}

function tagOriginalMaterials(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.userData.originalMaterial = obj.material;
    }
  });
}

export function buildProductModel(modelType: ModelType, colors: ProductColors): ProceduralAssembly {
  const group = new THREE.Group();
  const mats = createMaterials(colors);
  const animatedParts: Array<{ obj: THREE.Object3D; fn: (t: number) => void }> = [];

  switch (modelType) {
    case 'spatial-ui': {
      // Layered frosted glass UI cards + floating pills + orbital accent
      const backCard = new THREE.Mesh(makeRoundedPlate(2.1, 1.45, 0.16, 0.06), mats.darkSlate);
      backCard.position.set(-0.1, 0, -0.22);
      group.add(backCard);

      const midCard = new THREE.Mesh(makeRoundedPlate(1.9, 1.28, 0.14, 0.05), mats.glass);
      midCard.position.set(0.05, 0.06, 0.1);
      group.add(midCard);

      const headerPill = new THREE.Mesh(makeRoundedPlate(1.1, 0.22, 0.09, 0.04), mats.glowAccent);
      headerPill.position.set(-0.22, 0.36, 0.28);
      group.add(headerPill);

      const avatarSphere = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 24), mats.metalSecondary);
      avatarSphere.position.set(0.62, 0.36, 0.28);
      group.add(avatarSphere);

      for (let i = 0; i < 3; i++) {
        const tile = new THREE.Mesh(makeRoundedPlate(0.48, 0.54, 0.09, 0.05), i === 1 ? mats.metalPrimary : mats.chrome);
        tile.position.set(-0.55 + i * 0.56, -0.18, 0.24 + i * 0.05);
        group.add(tile);
        animatedParts.push({
          obj: tile,
          fn: (t) => {
            tile.position.z = 0.24 + i * 0.05 + Math.sin(t * 2.1 + i * 1.1) * 0.045;
          },
        });
      }

      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.02, 16, 64), mats.metalSecondary);
      ring.rotation.x = Math.PI * 0.38;
      ring.rotation.y = -0.3;
      group.add(ring);
      animatedParts.push({
        obj: ring,
        fn: (t) => {
          ring.rotation.z = t * 0.5;
        },
      });
      break;
    }

    case 'dashboard-monolith': {
      // Isometric telemetry slab with animated bar-chart prisms
      const slab = new THREE.Mesh(makeRoundedPlate(2.15, 1.5, 0.14, 0.14), mats.darkSlate);
      slab.rotation.x = -0.35;
      group.add(slab);

      const frame = new THREE.Mesh(makeRoundedPlate(1.96, 1.3, 0.1, 0.03), mats.glass);
      frame.position.set(0, 0.04, 0.12);
      frame.rotation.x = -0.35;
      group.add(frame);

      const barHeights = [0.45, 0.82, 0.62, 1.05, 0.74];
      barHeights.forEach((h, idx) => {
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, h, 0.2),
          idx % 2 === 0 ? mats.metalPrimary : mats.glowAccent
        );
        bar.position.set(-0.56 + idx * 0.28, -0.1 + h * 0.25, 0.28);
        bar.rotation.x = -0.35;
        group.add(bar);
        animatedParts.push({
          obj: bar,
          fn: (t) => {
            const s = 0.85 + Math.sin(t * 2.4 + idx * 0.9) * 0.22;
            bar.scale.y = s;
          },
        });
      });

      const kpiChip = new THREE.Mesh(makeRoundedPlate(0.65, 0.34, 0.08, 0.05), mats.metalSecondary);
      kpiChip.position.set(0.62, 0.58, 0.44);
      group.add(kpiChip);
      animatedParts.push({
        obj: kpiChip,
        fn: (t) => {
          kpiChip.position.y = 0.58 + Math.sin(t * 2.0) * 0.06;
        },
      });
      break;
    }

    case 'webgl-torus': {
      // Sculpted torus knot + calibrated wireframe gimbal rings + shader satellites
      const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.68, 0.21, 128, 24), mats.metalPrimary);
      group.add(knot);
      animatedParts.push({
        obj: knot,
        fn: (t) => {
          knot.rotation.x = t * 0.45;
          knot.rotation.y = t * 0.6;
        },
      });

      const gimbalA = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.024, 16, 72), mats.glowAccent);
      gimbalA.rotation.x = Math.PI / 3;
      group.add(gimbalA);
      animatedParts.push({
        obj: gimbalA,
        fn: (t) => {
          gimbalA.rotation.y = t * 0.65;
        },
      });

      const gimbalB = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.018, 16, 72), mats.chrome);
      gimbalB.rotation.y = Math.PI / 4;
      group.add(gimbalB);
      animatedParts.push({
        obj: gimbalB,
        fn: (t) => {
          gimbalB.rotation.x = -t * 0.4;
        },
      });

      for (let i = 0; i < 4; i++) {
        const sat = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mats.metalSecondary);
        const angle = (i / 4) * Math.PI * 2;
        sat.position.set(Math.cos(angle) * 1.25, Math.sin(angle) * 0.65, Math.sin(angle) * 0.8);
        group.add(sat);
        animatedParts.push({
          obj: sat,
          fn: (t) => {
            const a = angle + t * 0.9;
            sat.position.set(Math.cos(a) * 1.25, Math.sin(a * 1.4) * 0.55, Math.sin(a) * 1.1);
            sat.rotation.y = t * 2;
          },
        });
      }
      break;
    }

    case 'curriculum-stack': {
      // Tiered floating curriculum discs with glowing central core prism
      const tiers = [1.15, 0.92, 0.7];
      tiers.forEach((radius, idx) => {
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(radius, radius, 0.14, 36),
          idx === 1 ? mats.glass : idx === 0 ? mats.darkSlate : mats.metalPrimary
        );
        disc.position.y = -0.45 + idx * 0.38;
        group.add(disc);
        animatedParts.push({
          obj: disc,
          fn: (t) => {
            disc.position.y = -0.45 + idx * 0.38 + Math.sin(t * 2 + idx) * 0.05;
            disc.rotation.y = t * (idx % 2 === 0 ? 0.35 : -0.45);
          },
        });
      });

      const corePrism = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mats.glowAccent);
      corePrism.position.y = 0.72;
      group.add(corePrism);
      animatedParts.push({
        obj: corePrism,
        fn: (t) => {
          corePrism.rotation.y = t * 1.1;
          corePrism.position.y = 0.74 + Math.sin(t * 2.5) * 0.08;
        },
      });
      break;
    }

    case 'agency-viewport': {
      // Widescreen curved 3D browser frame + floating hero icosahedron
      const bezel = new THREE.Mesh(makeRoundedPlate(2.35, 1.48, 0.14, 0.1), mats.darkSlate);
      group.add(bezel);

      const viewport = new THREE.Mesh(makeRoundedPlate(2.14, 1.24, 0.08, 0.04), mats.glass);
      viewport.position.z = 0.07;
      group.add(viewport);

      const topBar = new THREE.Mesh(makeRoundedPlate(1.9, 0.14, 0.05, 0.04), mats.chrome);
      topBar.position.set(0, 0.48, 0.14);
      group.add(topBar);

      const heroShape = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), mats.metalPrimary);
      heroShape.position.set(0.45, -0.06, 0.36);
      group.add(heroShape);
      animatedParts.push({
        obj: heroShape,
        fn: (t) => {
          heroShape.rotation.x = t * 0.5;
          heroShape.rotation.y = t * 0.8;
        },
      });

      const textBlockA = new THREE.Mesh(makeRoundedPlate(0.75, 0.16, 0.05, 0.04), mats.glowAccent);
      textBlockA.position.set(-0.48, 0.06, 0.22);
      group.add(textBlockA);

      const textBlockB = new THREE.Mesh(makeRoundedPlate(0.58, 0.12, 0.04, 0.04), mats.metalSecondary);
      textBlockB.position.set(-0.56, -0.18, 0.22);
      group.add(textBlockB);
      break;
    }

    case 'device-duo': {
      // Synchronized desktop + mobile glass device frames
      const desktop = new THREE.Mesh(makeRoundedPlate(1.85, 1.25, 0.12, 0.08), mats.darkSlate);
      desktop.position.set(-0.22, 0.08, -0.1);
      desktop.rotation.y = 0.18;
      group.add(desktop);

      const desktopScreen = new THREE.Mesh(makeRoundedPlate(1.68, 1.08, 0.08, 0.03), mats.glass);
      desktopScreen.position.set(-0.2, 0.08, -0.02);
      desktopScreen.rotation.y = 0.18;
      group.add(desktopScreen);

      const mobile = new THREE.Mesh(makeRoundedPlate(0.68, 1.22, 0.12, 0.09), mats.metalPrimary);
      mobile.position.set(0.68, -0.12, 0.36);
      mobile.rotation.y = -0.25;
      group.add(mobile);
      animatedParts.push({
        obj: mobile,
        fn: (t) => {
          mobile.position.y = -0.12 + Math.sin(t * 2.2) * 0.07;
        },
      });

      const mobileScreen = new THREE.Mesh(makeRoundedPlate(0.56, 1.06, 0.08, 0.04), mats.glowAccent);
      mobileScreen.position.set(0.65, -0.12, 0.42);
      mobileScreen.rotation.y = -0.25;
      group.add(mobileScreen);
      animatedParts.push({
        obj: mobileScreen,
        fn: (t) => {
          mobileScreen.position.y = -0.12 + Math.sin(t * 2.2) * 0.07;
        },
      });
      break;
    }

    case 'obsidian-crystal': {
      // Faceted crystal cluster surrounded by orbiting PBR shader spheres
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.78, 0), mats.glass);
      crystal.scale.set(0.9, 1.28, 0.9);
      group.add(crystal);

      const innerCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), mats.glowAccent);
      group.add(innerCore);

      animatedParts.push({
        obj: crystal,
        fn: (t) => {
          crystal.rotation.y = t * 0.45;
          innerCore.rotation.y = -t * 0.85;
          innerCore.rotation.x = t * 0.5;
        },
      });

      const orbitMats = [mats.chrome, mats.metalPrimary, mats.metalSecondary, mats.darkSlate];
      orbitMats.forEach((m, i) => {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 28, 28), m);
        const phase = (i / orbitMats.length) * Math.PI * 2;
        group.add(orb);
        animatedParts.push({
          obj: orb,
          fn: (t) => {
            const a = phase + t * 0.7;
            orb.position.set(Math.cos(a) * 1.18, Math.sin(a * 1.6) * 0.36, Math.sin(a) * 1.18);
          },
        });
      });
      break;
    }

    case 'cyber-hardware': {
      // Sleek industrial compute/synth module with tactile dial & torus halo
      const chassis = new THREE.Mesh(makeRoundedPlate(1.78, 1.34, 0.22, 0.34), mats.darkSlate);
      chassis.rotation.x = -0.28;
      group.add(chassis);

      const dialBase = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.24, 36), mats.chrome);
      dialBase.rotation.x = Math.PI / 2 - 0.28;
      dialBase.position.set(-0.34, 0.02, 0.24);
      group.add(dialBase);

      const dialRing = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.032, 16, 48), mats.glowAccent);
      dialRing.rotation.x = -0.28;
      dialRing.position.set(-0.34, 0.05, 0.32);
      group.add(dialRing);

      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const pad = new THREE.Mesh(
            makeRoundedPlate(0.32, 0.32, 0.06, 0.1),
            (r + c) % 2 === 0 ? mats.metalPrimary : mats.metalSecondary
          );
          pad.rotation.x = -0.28;
          pad.position.set(0.28 + c * 0.4, -0.18 + r * 0.4, 0.24);
          group.add(pad);
          animatedParts.push({
            obj: pad,
            fn: (t) => {
              pad.position.z = 0.24 + Math.max(0, Math.sin(t * 3 + r + c * 1.5)) * 0.06;
            },
          });
        }
      }
      break;
    }
  }

  tagOriginalMaterials(group);

  return {
    group,
    update: (elapsed: number) => {
      for (const part of animatedParts) {
        part.fn(elapsed);
      }
    },
  };
}

const clayMaterial = new THREE.MeshStandardMaterial({
  color: new THREE.Color('#cbd5e1'),
  roughness: 0.72,
  metalness: 0.08,
});

const wireframeMaterial = new THREE.MeshBasicMaterial({
  color: new THREE.Color('#6366f1'),
  wireframe: true,
});

export function applyShadingMode(group: THREE.Group, mode: ShadingMode) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (mode === 'studio' && obj.userData.originalMaterial) {
        obj.material = obj.userData.originalMaterial;
      } else if (mode === 'clay') {
        obj.material = clayMaterial;
      } else if (mode === 'wireframe') {
        obj.material = wireframeMaterial;
      }
    }
  });
}

export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const orig = obj.userData.originalMaterial as THREE.Material | undefined;
      if (orig) {
        orig.dispose();
      } else if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else if (obj.material && obj.material !== clayMaterial && obj.material !== wireframeMaterial) {
        obj.material.dispose();
      }
    }
  });
}
