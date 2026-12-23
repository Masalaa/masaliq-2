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
      // 01 Sourcing — sculpted botanical harvest sprout: curved stem + 2 veined pointed leaves
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.02, -0.38, 0),
        new THREE.Vector3(0.02, -0.1, 0.02),
        new THREE.Vector3(-0.01, 0.16, 0),
        new THREE.Vector3(0.04, 0.34, -0.02),
      ]);
      const stem = new THREE.Mesh(
        new THREE.TubeGeometry(stemCurve, 20, 0.028, 10, false),
        goldMat,
      );
      g.add(stem);

      const makeLeaf = (len: number, wid: number, mat: THREE.MeshStandardMaterial) => {
        const s = new THREE.Shape();
        s.moveTo(0, 0);
        s.quadraticCurveTo(wid, len * 0.38, 0, len);
        s.quadraticCurveTo(-wid, len * 0.38, 0, 0);
        const leafGeo = new THREE.ExtrudeGeometry(s, {
          depth: 0.024,
          bevelEnabled: true,
          bevelSegments: 3,
          steps: 1,
          bevelSize: 0.016,
          bevelThickness: 0.018,
          curveSegments: 16,
        });
        leafGeo.center();
        const grp = new THREE.Group();
        const blade = new THREE.Mesh(leafGeo, mat);
        // Subtle raised center vein so light catches the leaf cleanly
        const vein = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.018, len * 0.84, 8),
          glowMat,
        );
        vein.position.set(0, -len * 0.03, 0.024);
        grp.add(blade, vein);
        return grp;
      };

      const mainLeaf = makeLeaf(0.46, 0.19, glowMat);
      mainLeaf.position.set(0.18, 0.14, 0.02);
      mainLeaf.rotation.z = -0.68;
      mainLeaf.rotation.y = 0.25;

      const sideLeaf = makeLeaf(0.36, 0.15, goldMat);
      sideLeaf.position.set(-0.16, -0.04, -0.01);
      sideLeaf.rotation.z = 0.78;
      sideLeaf.rotation.y = -0.22;

      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), glowMat);
      bud.position.set(0.04, 0.36, -0.02);
      bud.scale.set(0.85, 1.3, 0.85);

      const base = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 20), goldMat);
      base.rotation.x = Math.PI / 2;
      base.position.set(-0.02, -0.37, 0);

      g.add(mainLeaf, sideLeaf, bud, base);
      break;
    }
    case 1: {
      // 02 Cleaning — classic golden spice sieve/sifter pan with mesh screen & clean sparkles
      const sieve = new THREE.Group();
      sieve.rotation.x = 0.58;
      sieve.rotation.z = -0.18;

      const rimWall = new THREE.Mesh(
        new THREE.CylinderGeometry(0.33, 0.31, 0.12, 32, 1, true),
        darkMat,
      );
      const topLip = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.032, 12, 36), goldMat);
      topLip.rotation.x = Math.PI / 2;
      topLip.position.y = 0.06;

      const botLip = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.024, 10, 32), goldMat);
      botLip.rotation.x = Math.PI / 2;
      botLip.position.y = -0.06;

      // Crisscross golden mesh wires inside the sifter screen
      for (const offset of [-0.15, 0, 0.15]) {
        const halfLen = Math.sqrt(Math.max(0.01, 0.3 * 0.3 - offset * offset)) * 2;
        const w1 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, halfLen, 6), glowMat);
        w1.rotation.z = Math.PI / 2;
        w1.position.set(0, -0.035, offset);

        const w2 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, halfLen, 6), glowMat);
        w2.rotation.x = Math.PI / 2;
        w2.position.set(offset, -0.035, 0);

        sieve.add(w1, w2);
      }

      // Ergonomic handle attached to rim
      const handleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.1, 10), goldMat);
      handleCollar.rotation.z = Math.PI / 2;
      handleCollar.position.set(0.36, 0.02, 0);

      const handleGrip = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.2, 8, 12), darkMat);
      handleGrip.rotation.z = Math.PI / 2;
      handleGrip.position.set(0.5, 0.02, 0);

      const handleCap = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), glowMat);
      handleCap.position.set(0.62, 0.02, 0);

      sieve.add(rimWall, topLip, botLip, handleCollar, handleGrip, handleCap);
      sieve.position.set(-0.08, -0.04, 0);

      // Cleanliness 4-point sparkle stars floating above the sifter
      const makeSparkle = (scale: number) => {
        const sp = new THREE.Group();
        const v = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), glowMat);
        v.scale.set(0.32, 1.35, 0.32);
        const h = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), glowMat);
        h.scale.set(1.35, 0.32, 0.32);
        sp.add(v, h);
        sp.scale.setScalar(scale);
        return sp;
      };
      const sp1 = makeSparkle(1.0);
      sp1.position.set(-0.14, 0.3, 0.12);
      const sp2 = makeSparkle(0.66);
      sp2.position.set(0.14, 0.24, 0.14);

      g.add(sieve, sp1, sp2);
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
      // 05 Packing — contoured sealed stand-up export pouch with crimped top seal & gold trim
      const bodyGeo = new THREE.BoxGeometry(0.54, 0.7, 0.24, 14, 16, 4);
      const pos = bodyGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const nx = Math.abs(x) / 0.27; // 0 center .. 1 side seam
        const ny = (y + 0.35) / 0.7;   // 0 base .. 1 top edge

        // Pinch side seams smoothly and flatten the top heat-seal header strip
        const edgeRound = Math.max(0.16, 1 - Math.pow(nx, 2.1) * 0.82);
        let zScale = edgeRound;
        let xScale = 1.0;

        if (ny > 0.78) {
          // Flat pinched top heat-seal lip
          const tTop = Math.min(1, (ny - 0.78) / 0.14);
          zScale = THREE.MathUtils.lerp(zScale * 0.62, 0.16, tTop);
          xScale = 1.0 + tTop * 0.04;
        } else if (ny < 0.24) {
          // Slightly flared flat-bottom stand-up gusset
          const tBot = 1 - ny / 0.24;
          zScale = edgeRound * (0.9 + tBot * 0.28);
          xScale = 1.0 + tBot * 0.06;
        } else {
          // Gentle filled pillow curve across pouch belly
          const belly = Math.sin(((ny - 0.24) / 0.54) * Math.PI);
          zScale = edgeRound * (0.78 + belly * 0.38);
        }

        pos.setX(i, x * xScale);
        pos.setZ(i, z * zScale);
      }
      bodyGeo.computeVertexNormals();
      const pouch = new THREE.Mesh(bodyGeo, darkMat);
      g.add(pouch);

      // Horizontal satin-gold heat-seal strip + vertical crimp ribs across header
      const sealStrip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.056), glowMat);
      sealStrip.position.y = 0.29;
      g.add(sealStrip);

      for (const rx of [-0.21, -0.105, 0, 0.105, 0.21]) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.1, 0.062), goldMat);
        rib.position.set(rx, 0.28, 0);
        g.add(rib);
      }

      // Gold trim border & subtle lotus diamond emblem on front (+z) and back (-z)
      for (const dir of [1, -1]) {
        const zFace = dir * 0.128;
        const barTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.018, 0.012), goldMat);
        barTop.position.set(0, 0.12, zFace * 0.92);
        const barBot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.018, 0.012), goldMat);
        barBot.position.set(0, -0.2, zFace * 0.95);
        const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), glowMat);
        crest.scale.set(0.85, 1.1, 0.35);
        crest.position.set(0, -0.04, zFace);
        g.add(barTop, barBot, crest);
      }
      break;
    }
    case 5:
    default: {
      // 06 Shipping — sculpted 3D ocean cargo vessel with containers, bridge & wave line
      const ship = new THREE.Group();

      // Hull side profile extruded & beveled for a crisp freight-vessel silhouette
      const hullShape = new THREE.Shape();
      hullShape.moveTo(-0.42, -0.14);
      hullShape.lineTo(0.32, -0.14);
      hullShape.lineTo(0.48, 0.04);   // flared bow
      hullShape.lineTo(0.28, 0.04);
      hullShape.lineTo(-0.42, 0.02);
      hullShape.closePath();

      const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.024,
        bevelSize: 0.016,
        bevelSegments: 2,
      });
      hullGeo.translate(0, 0, -0.12);
      const hull = new THREE.Mesh(hullGeo, darkMat);

      // Satin-gold waterline rail band hugging the hull sides
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.026, 0.285), goldMat);
      rail.position.set(-0.02, -0.02, 0);

      // Raised bridge deckhouse + smokestack funnel near stern
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.2), goldMat);
      cabin.position.set(-0.26, 0.13, 0);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.21), darkMat);
      visor.position.set(-0.21, 0.18, 0);
      const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.13, 12), glowMat);
      funnel.position.set(-0.32, 0.28, 0);
      funnel.rotation.z = 0.16;

      // Stacked export shipping containers along deck
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.19), glowMat);
      c1.position.set(-0.03, 0.09, 0);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.19), goldMat);
      c2.position.set(0.16, 0.09, 0);
      const c3 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.19), glowMat);
      c3.position.set(0.04, 0.2, 0);

      // Subtle curved golden sea wave crest beneath the keel
      const waveCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.46, -0.22, 0.04),
        new THREE.Vector3(-0.22, -0.18, 0.04),
        new THREE.Vector3(0.0, -0.24, 0.04),
        new THREE.Vector3(0.24, -0.18, 0.04),
        new THREE.Vector3(0.46, -0.22, 0.04),
      ]);
      const wave = new THREE.Mesh(
        new THREE.TubeGeometry(waveCurve, 24, 0.018, 8, false),
        glowMat,
      );

      ship.add(hull, rail, cabin, visor, funnel, c1, c2, c3, wave);
      ship.position.y = 0.02;
      g.add(ship);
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
