import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface FlowOrbs3DProps {
  /** Container wrapping .flow-orb elements */
  chainRef: React.RefObject<HTMLDivElement | null>;
}

/** Build 6 compact sculpted 3D brushed-gold & obsidian spice-journey models */
function createStageModel(
  index: number,
  goldMat: THREE.MeshStandardMaterial,
  darkMat: THREE.MeshStandardMaterial,
  glowMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new THREE.Group();

  switch (index) {
    case 0: {
      // 01 Sourcing — sculpted 3D cardamom pod + botanical leaf pair
      const podGeo = new THREE.CapsuleGeometry(0.18, 0.34, 8, 16);
      const pod = new THREE.Mesh(podGeo, goldMat);
      pod.rotation.z = -0.35;
      pod.scale.set(0.95, 1.0, 0.72);
      g.add(pod);

      const leafGeo = new THREE.SphereGeometry(0.24, 16, 12);
      const leaf = new THREE.Mesh(leafGeo, glowMat);
      leaf.scale.set(0.55, 1.35, 0.14);
      leaf.position.set(0.22, -0.02, -0.06);
      leaf.rotation.z = -0.75;
      g.add(leaf);
      break;
    }
    case 1: {
      // 02 Cleaning — polished trio of whole spice seeds
      const seedGeo = new THREE.SphereGeometry(0.17, 18, 14);
      const positions: [number, number, number, number][] = [
        [-0.22, -0.1, 0.05, 1.0],
        [0.2, -0.12, -0.04, 0.92],
        [0.0, 0.2, 0.02, 1.08],
      ];
      for (const [x, y, z, s] of positions) {
        const m = new THREE.Mesh(seedGeo, s > 1 ? glowMat : goldMat);
        m.position.set(x, y, z);
        m.scale.set(s, s * 1.15, s * 0.85);
        g.add(m);
      }
      break;
    }
    case 2: {
      // 03 Grinding — real 3D mortar bowl + angled golden pestle
      const pts = [
        new THREE.Vector2(0.0, -0.26),
        new THREE.Vector2(0.22, -0.26),
        new THREE.Vector2(0.32, -0.12),
        new THREE.Vector2(0.38, 0.1),
        new THREE.Vector2(0.34, 0.12),
        new THREE.Vector2(0.28, -0.08),
        new THREE.Vector2(0.0, -0.12),
      ];
      const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), darkMat);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.032, 10, 28), goldMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.1;
      const pestle = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.38, 8, 12), glowMat);
      pestle.position.set(0.13, 0.16, 0.02);
      pestle.rotation.z = -0.52;
      g.add(bowl, rim, pestle);
      break;
    }
    case 3: {
      // 04 Lab Testing — sculpted conical Erlenmeyer flask with luminous core
      const flaskPts = [
        new THREE.Vector2(0.0, -0.3),
        new THREE.Vector2(0.3, -0.3),
        new THREE.Vector2(0.32, -0.24),
        new THREE.Vector2(0.11, 0.14),
        new THREE.Vector2(0.11, 0.34),
        new THREE.Vector2(0.15, 0.36),
        new THREE.Vector2(0.09, 0.36),
        new THREE.Vector2(0.09, 0.12),
        new THREE.Vector2(0.26, -0.24),
        new THREE.Vector2(0.0, -0.24),
      ];
      const flask = new THREE.Mesh(new THREE.LatheGeometry(flaskPts, 28), goldMat);
      const liquid = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.28, 24),
        glowMat,
      );
      liquid.position.y = -0.12;
      g.add(flask, liquid);
      break;
    }
    case 4: {
      // 05 Packing — curved 3D stand-up spice pouch with gold top seal
      const bodyGeo = new THREE.BoxGeometry(0.46, 0.62, 0.18, 4, 4, 2);
      const pos = bodyGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const topPinch = Math.max(0.22, 1 - Math.max(0, (y - 0.1) / 0.22) * 0.72);
        pos.setZ(i, pos.getZ(i) * topPinch);
      }
      bodyGeo.computeVertexNormals();
      const pouch = new THREE.Mesh(bodyGeo, darkMat);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.06), glowMat);
      band.position.y = 0.23;
      const seal = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.2), goldMat);
      seal.position.y = -0.04;
      g.add(pouch, band, seal);
      break;
    }
    case 5:
    default: {
      // 06 Shipping — golden global export meridian rings + core
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), glowMat);
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.028, 10, 36), goldMat);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.024, 10, 36), goldMat);
      r2.rotation.y = Math.PI / 2;
      const r3 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 10, 36), glowMat);
      r3.rotation.x = Math.PI / 2;
      g.add(core, r1, r2, r3);
      break;
    }
  }

  return g;
}

/**
 * Single lightweight Three.js WebGL overlay rendering all 6 real rotating 3D models
 * directly centered inside each .flow-orb circular container (1 WebGL context total).
 */
export function FlowOrbs3D({ chainRef }: FlowOrbs3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const chain = chainRef.current;
    const canvas = canvasRef.current;
    if (!chain || !canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
    camera.position.z = 5;

    const hemi = new THREE.HemisphereLight(0xfff4d6, 0x1a201b, 1.8);
    const key = new THREE.DirectionalLight(0xffeec2, 2.8);
    key.position.set(3, 4, 5);
    const rim = new THREE.DirectionalLight(0xd4af37, 2.4);
    rim.position.set(-4, -2, 2);
    scene.add(hemi, key, rim);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.85,
      roughness: 0.24,
      emissive: 0x5c420c,
      emissiveIntensity: 0.25,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xf6de97,
      metalness: 0.65,
      roughness: 0.2,
      emissive: 0xd4af37,
      emissiveIntensity: 0.55,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x2a332d,
      metalness: 0.55,
      roughness: 0.34,
      emissive: 0x1d1709,
      emissiveIntensity: 0.18,
    });

    const models = [0, 1, 2, 3, 4, 5].map((i) => {
      const m = createStageModel(i, goldMat, darkMat, glowMat);
      scene.add(m);
      return m;
    });

    let cw = 1;
    let ch = 1;
    const resize = () => {
      cw = Math.max(1, chain.clientWidth);
      ch = Math.max(1, chain.clientHeight);
      renderer.setSize(cw, ch, false);
      camera.left = -cw / 2;
      camera.right = cw / 2;
      camera.top = ch / 2;
      camera.bottom = -ch / 2;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(chain);

    let inView = false;
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
      },
      { rootMargin: '120px 0px' },
    );
    io.observe(chain);

    const timer = new THREE.Timer();
    timer.connect(document);

    const animate = () => {
      if (!inView) return;
      timer.update();
      const t = timer.getElapsed();
      const chainRect = chain.getBoundingClientRect();
      const orbs = chain.querySelectorAll<HTMLElement>('.flow-orb');

      models.forEach((model, i) => {
        const orb = orbs[i];
        const step = orb?.closest('.flow-step');
        if (!orb || !step) {
          model.visible = false;
          return;
        }
        const isRevealed = step.classList.contains('is-revealed');
        const isCurrent = step.classList.contains('is-current');
        if (!isRevealed) {
          model.visible = false;
          return;
        }
        model.visible = true;

        const r = orb.getBoundingClientRect();
        const cx = r.left - chainRect.left + r.width * 0.5 - cw * 0.5;
        const cy = ch * 0.5 - (r.top - chainRect.top + r.height * 0.5);
        model.position.set(cx, cy, 0);

        const targetScale = r.width * (isCurrent ? 0.94 : 0.8);
        model.scale.setScalar(
          THREE.MathUtils.lerp(model.scale.x || targetScale, targetScale, 0.16),
        );
        model.rotation.y = t * (isCurrent ? 1.15 : 0.55) + i * 0.9;
        model.rotation.x = 0.22 + Math.sin(t * 0.8 + i) * 0.14;
      });

      renderer.render(scene, camera);
    };

    renderer.setAnimationLoop(animate);

    return () => {
      renderer.setAnimationLoop(null);
      timer.dispose();
      ro.disconnect();
      io.disconnect();
      goldMat.dispose();
      glowMat.dispose();
      darkMat.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      renderer.dispose();
    };
  }, [chainRef]);

  return <canvas ref={canvasRef} className="flow-orbs-3d" aria-hidden="true" />;
}
