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
      // 01 Sourcing — sculpted 3D cardamom pod + twin botanical leaves
      const podGeo = new THREE.CapsuleGeometry(0.2, 0.38, 10, 18);
      const pod = new THREE.Mesh(podGeo, goldMat);
      pod.rotation.z = -0.32;
      pod.scale.set(1.0, 1.02, 0.78);
      g.add(pod);

      const leafGeo = new THREE.SphereGeometry(0.26, 18, 14);
      const leafR = new THREE.Mesh(leafGeo, glowMat);
      leafR.scale.set(0.54, 1.38, 0.16);
      leafR.position.set(0.24, -0.02, -0.06);
      leafR.rotation.z = -0.78;

      const leafL = new THREE.Mesh(leafGeo, goldMat);
      leafL.scale.set(0.42, 1.05, 0.14);
      leafL.position.set(-0.22, -0.08, -0.05);
      leafL.rotation.z = 0.7;
      g.add(leafR, leafL);
      break;
    }
    case 1: {
      // 02 Cleaning — polished trio of spice seeds inside a golden optical sorting ring
      const seedGeo = new THREE.SphereGeometry(0.185, 20, 16);
      const positions: [number, number, number, number][] = [
        [-0.2, -0.1, 0.06, 1.02],
        [0.2, -0.11, -0.04, 0.94],
        [0.0, 0.19, 0.03, 1.08],
      ];
      for (const [x, y, z, s] of positions) {
        const m = new THREE.Mesh(seedGeo, s > 1.04 ? glowMat : goldMat);
        m.position.set(x, y, z);
        m.scale.set(s, s * 1.14, s * 0.88);
        g.add(m);
      }
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.024, 10, 36), glowMat);
      halo.rotation.x = 0.55;
      halo.rotation.y = -0.35;
      g.add(halo);
      break;
    }
    case 2: {
      // 03 Grinding — bold sculpted bronze-obsidian mortar bowl + golden pestle
      const pts = [
        new THREE.Vector2(0.0, -0.28),
        new THREE.Vector2(0.25, -0.28),
        new THREE.Vector2(0.37, -0.12),
        new THREE.Vector2(0.42, 0.1),
        new THREE.Vector2(0.37, 0.12),
        new THREE.Vector2(0.3, -0.08),
        new THREE.Vector2(0.0, -0.12),
      ];
      const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), darkMat);
      const foot = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 10, 28), goldMat);
      foot.rotation.x = Math.PI / 2;
      foot.position.y = -0.27;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 12, 32), goldMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.1;
      const pestle = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.42, 10, 14), glowMat);
      pestle.position.set(0.14, 0.2, 0.02);
      pestle.rotation.z = -0.52;
      g.add(bowl, foot, rim, pestle);
      break;
    }
    case 3: {
      // 04 Lab Testing — sculpted conical Erlenmeyer flask with glowing amber extract
      const flaskPts = [
        new THREE.Vector2(0.0, -0.32),
        new THREE.Vector2(0.34, -0.32),
        new THREE.Vector2(0.36, -0.24),
        new THREE.Vector2(0.13, 0.16),
        new THREE.Vector2(0.13, 0.36),
        new THREE.Vector2(0.18, 0.39),
        new THREE.Vector2(0.1, 0.39),
        new THREE.Vector2(0.1, 0.14),
        new THREE.Vector2(0.29, -0.24),
        new THREE.Vector2(0.0, -0.24),
      ];
      const flask = new THREE.Mesh(new THREE.LatheGeometry(flaskPts, 32), goldMat);
      const liquid = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 0.3, 28),
        glowMat,
      );
      liquid.position.y = -0.14;
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 12), glowMat);
      drop.position.set(0, 0.48, 0);
      g.add(flask, liquid, drop);
      break;
    }
    case 4: {
      // 05 Packing — curved 3D stand-up spice pouch with satin-gold top seal & crest
      const bodyGeo = new THREE.BoxGeometry(0.52, 0.68, 0.21, 5, 5, 2);
      const pos = bodyGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const topPinch = Math.max(0.22, 1 - Math.max(0, (y - 0.11) / 0.24) * 0.72);
        pos.setZ(i, pos.getZ(i) * topPinch);
      }
      bodyGeo.computeVertexNormals();
      const pouch = new THREE.Mesh(bodyGeo, darkMat);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.08), glowMat);
      band.position.y = 0.25;
      const label = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.23), goldMat);
      label.position.y = -0.04;
      g.add(pouch, band, label);
      break;
    }
    case 5:
    default: {
      // 06 Shipping — golden global export meridian rings + luminous core
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), glowMat);
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.034, 12, 40), goldMat);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.03, 12, 40), goldMat);
      r2.rotation.y = Math.PI / 2;
      const r3 = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.026, 12, 40), glowMat);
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
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000);
    camera.position.z = 400;

    const hemi = new THREE.HemisphereLight(0xfff4d6, 0x1a201b, 1.8);
    const key = new THREE.DirectionalLight(0xffeec2, 2.8);
    key.position.set(3, 4, 5);
    const rim = new THREE.DirectionalLight(0xd4af37, 2.4);
    rim.position.set(-4, -2, 2);
    scene.add(hemi, key, rim);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd49c24,
      metalness: 0.86,
      roughness: 0.2,
      emissive: 0x7d570c,
      emissiveIntensity: 0.34,
      side: THREE.DoubleSide,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xffe184,
      metalness: 0.68,
      roughness: 0.16,
      emissive: 0xd49c24,
      emissiveIntensity: 0.56,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x2e2a1f,
      metalness: 0.64,
      roughness: 0.26,
      emissive: 0x3b2c0d,
      emissiveIntensity: 0.28,
      side: THREE.DoubleSide,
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

        // Use un-transformed layout width so CSS scale-in never locks the 3D icon small
        const baseSize = orb.offsetWidth || 92;
        const targetScale = baseSize * (isCurrent ? 0.92 : 0.78);
        const curScale = model.scale.x || targetScale * 0.7;
        model.scale.setScalar(THREE.MathUtils.lerp(curScale, targetScale, 0.22));
        model.rotation.y = t * (isCurrent ? 1.1 : 0.5) + i * 0.9;
        model.rotation.x = 0.22 + Math.sin(t * 0.8 + i) * 0.08;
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
