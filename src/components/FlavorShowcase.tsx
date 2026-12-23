import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import * as THREE from 'three';

import { FLAVORS, type FlavorConfig } from '../content/flavorsData';
import { FlavorDetailDrawer } from './FlavorDetailDrawer';
import { IngredientMedia } from './SpiceArtwork';
import '../styles/flavorShowcase.css';

const DESKTOP_QUERY = '(min-width: 768px)';
const AUTOPLAY_DELAY_MS = 2800;

interface SpiceMeshEntry {
  mesh: THREE.Mesh;
  side: 'left' | 'right';
  label: string;
  baseX: number;
  baseY: number;
  baseZ: number;
  mobileX: number;
  mobileY: number;
  rotZ: number;
  scale: number;
  mobileScale: number;
  phase: number;
}

interface PouchEntry {
  index: number;
  flavor: FlavorConfig;
  root: THREE.Group;
  pouchBody: THREE.Group;
  frontMat: THREE.MeshStandardMaterial;
  hitMesh: THREE.Mesh;
  mistMesh: THREE.Mesh;
  mistMat: THREE.MeshBasicMaterial;
  spicesGroup: THREE.Group;
  spices: SpiceMeshEntry[];
  explodeState: { value: number };
}

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia(DESKTOP_QUERY).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia(DESKTOP_QUERY);
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

/** Build a curved 3D stand-up foil pouch geometry with subtle belly puff and pinched top seal. */
function createPouchGeometry(width: number, height: number): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 18, 26);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = x / (width * 0.5);
    const v = (y + height * 0.5) / height;

    const verticalEnvelope =
      v > 0.84 ? 0.0 : Math.sin(Math.min(1, v / 0.84) * Math.PI) * 0.85 + (1 - v) * 0.25;
    const horizEnvelope = Math.cos(u * Math.PI * 0.5);
    const z = verticalEnvelope * horizEnvelope * 0.16;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function circularOffset(index: number, activeFloat: number, total: number): number {
  let diff = (index - activeFloat) % total;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export function FlavorShowcase() {
  const isDesktop = useIsDesktop();
  const trackRef = useRef<HTMLElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const labelsOverlayRef = useRef<HTMLDivElement | null>(null);
  const linesSvgRef = useRef<SVGSVGElement | null>(null);

  const [activeFlavorIdx, setActiveFlavorIdx] = useState(0);
  const [isExploded, setIsExploded] = useState(false);
  const [inView, setInView] = useState(false);
  const [drawerFlavor, setDrawerFlavor] = useState<FlavorConfig | null>(null);

  const activeFlavor = FLAVORS[activeFlavorIdx];

  const isDesktopRef = useRef(isDesktop);
  isDesktopRef.current = isDesktop;
  const activeIdxRef = useRef(activeFlavorIdx);
  activeIdxRef.current = activeFlavorIdx;
  const hoveredRef = useRef(false);
  const inViewRef = useRef(false);

  const ringApiRef = useRef<{
    goToIndex: (idx: number) => void;
    setMobileBurst: (idx: number) => void;
  } | null>(null);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Track visibility of the 2x sticky curtain section
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    if (reducedMotion) {
      inViewRef.current = true;
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          inViewRef.current = entry.isIntersecting;
          if (entry.isIntersecting) setInView(true);
        }
      },
      { threshold: 0.02, rootMargin: '120px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  // Main Three.js 3D interactive showcase stage (no click-to-open drawer)
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className = 'three-showcase-canvas';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 40);
    camera.position.set(0, 0.12, 7.6);

    const hemi = new THREE.HemisphereLight(0xfff5dc, 0x16221b, 1.4);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d4, 2.2);
    keyLight.position.set(4.5, 5.2, 6.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd4af37, 2.6);
    rimLight.position.set(-4.8, 3.0, -3.5);
    scene.add(rimLight);

    const backLight = new THREE.PointLight(
      new THREE.Color(FLAVORS[0].glowColor),
      15,
      15,
      1.6,
    );
    backLight.position.set(0, 0.1, -1.6);
    scene.add(backLight);

    const loader = new THREE.TextureLoader();
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const disposableTextures: THREE.Texture[] = [];
    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];

    // Slightly bigger sculptural stand-up pouches
    const pouchW = 2.18;
    const pouchH = 3.02;
    const pouchGeo = createPouchGeometry(pouchW, pouchH);
    const hitGeo = new THREE.PlaneGeometry(pouchW * 0.94, pouchH * 0.96);
    const mistGeo = new THREE.PlaneGeometry(5.6, 4.4);
    const spiceGeo = new THREE.PlaneGeometry(1, 1);
    disposableGeometries.push(pouchGeo, hitGeo, mistGeo, spiceGeo);

    const entries: PouchEntry[] = FLAVORS.map((flavor, index) => {
      const root = new THREE.Group();
      const pouchBody = new THREE.Group();
      root.add(pouchBody);

      // Dedicated real spice-mist / powder burst layer directly behind the center pouch (renderOrder 0)
      const mistTex = loader.load(flavor.powderImage);
      mistTex.colorSpace = THREE.SRGBColorSpace;
      disposableTextures.push(mistTex);

      const mistMat = new THREE.MeshBasicMaterial({
        map: mistTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      disposableMaterials.push(mistMat);

      const mistMesh = new THREE.Mesh(mistGeo, mistMat);
      mistMesh.position.set(0, -0.04, -0.58);
      mistMesh.scale.setScalar(0.5);
      mistMesh.renderOrder = 0;
      mistMesh.visible = false;
      root.add(mistMesh);

      // Real studio MASALIQ stand-up pouch texture (alphaTest low so dimmed side pouches stay silky visible!)
      const frontTex = loader.load(flavor.pouchImage);
      frontTex.colorSpace = THREE.SRGBColorSpace;
      frontTex.anisotropy = maxAniso;
      disposableTextures.push(frontTex);

      const frontMat = new THREE.MeshStandardMaterial({
        map: frontTex,
        transparent: true,
        alphaTest: 0.03,
        roughness: 0.42,
        metalness: 0.08,
        side: THREE.DoubleSide,
      });
      disposableMaterials.push(frontMat);

      const frontMesh = new THREE.Mesh(pouchGeo, frontMat);
      frontMesh.renderOrder = 2;
      pouchBody.add(frontMesh);

      // Raycast hit plane for hover + clicking side pouches to center
      const hitMat = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      disposableMaterials.push(hitMat);
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.z = 0.04;
      hitMesh.userData = { pouchIndex: index };
      pouchBody.add(hitMesh);

      // Borderless real floating spice cutouts (renderOrder 3 — floating in front of mist)
      const spicesGroup = new THREE.Group();
      root.add(spicesGroup);

      const spices: SpiceMeshEntry[] = flavor.ingredients.map((ing, sIdx) => {
        const tex = loader.load(ing.image, (loaded) => {
          const img = loaded.image as HTMLImageElement;
          if (img && img.width && img.height) {
            const aspect = img.width / img.height;
            const size = 1.06;
            const w = aspect >= 1 ? size : size * aspect;
            const h = aspect >= 1 ? size / aspect : size;
            mesh.userData.baseW = w;
            mesh.userData.baseH = h;
          }
        });
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAniso;
        disposableTextures.push(tex);

        const sMat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        disposableMaterials.push(sMat);

        const mesh = new THREE.Mesh(spiceGeo, sMat);
        mesh.userData = { baseW: 1.0, baseH: 1.0 };
        mesh.position.set(0, 0, -0.24);
        mesh.scale.set(0.01, 0.01, 1);
        mesh.renderOrder = 3;
        spicesGroup.add(mesh);

        const baseX = ing.x * 0.0108;
        const baseY = -ing.y * 0.0104;
        const baseZ = sIdx % 2 === 0 ? 0.3 : -0.06;
        const mobileX = ing.mobileX * 0.0128;
        const mobileY = -ing.mobileY * 0.0126;

        return {
          mesh,
          side: ing.side,
          label: ing.label,
          baseX,
          baseY,
          baseZ,
          mobileX,
          mobileY,
          rotZ: THREE.MathUtils.degToRad(-ing.rotate * 0.85),
          scale: ing.scale,
          mobileScale: ing.mobileScale * 1.05,
          phase: index * 1.9 + sIdx * 1.35,
        };
      });

      scene.add(root);

      return {
        index,
        flavor,
        root,
        pouchBody,
        frontMat,
        hitMesh,
        mistMesh,
        mistMat,
        spicesGroup,
        spices,
        explodeState: { value: 0 },
      };
    });

    const hitMeshes = entries.map((e) => e.hitMesh);
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(99, 99);
    const pointerSmooth = new THREE.Vector2(0, 0);
    let lastClientX: number | null = null;
    let lastClientY: number | null = null;
    const tmpProj = new THREE.Vector3();
    const targetGlow = new THREE.Color(FLAVORS[0].glowColor);

    const ring = { value: 0 };
    let targetRingIdx = 0;

    const triggerExplode = (entry: PouchEntry, expand: boolean) => {
      gsap.killTweensOf(entry.explodeState);
      gsap.to(entry.explodeState, {
        value: expand ? 1 : 0,
        duration: reducedMotion ? 0 : expand ? 0.56 : 0.35,
        ease: expand ? 'back.out(1.65)' : 'power2.inOut',
        overwrite: true,
      });
    };

    let autoplayTimer: number | null = null;
    const startAutoplay = () => {
      if (autoplayTimer !== null) {
        window.clearInterval(autoplayTimer);
      }
      autoplayTimer = window.setInterval(() => {
        if (
          !isDesktopRef.current ||
          reducedMotion ||
          hoveredRef.current ||
          !inViewRef.current
        ) {
          return;
        }
        // Only auto-advance once Page 2 is actually visible on screen (not while still on Page 1!)
        const hostRect = host.getBoundingClientRect();
        if (hostRect.top > window.innerHeight * 0.45 || hostRect.bottom < window.innerHeight * 0.55) {
          return;
        }
        goToIndex(activeIdxRef.current + 1, false);
      }, AUTOPLAY_DELAY_MS);
    };

    let isRotating = false;
    const goToIndex = (nextIdx: number, manual = true) => {
      const total = FLAVORS.length;
      const normalized = ((nextIdx % total) + total) % total;
      const prevIdx = activeIdxRef.current;

      if (manual) {
        startAutoplay();
      }

      if (isDesktopRef.current && prevIdx !== normalized) {
        triggerExplode(entries[prevIdx], false);
        hoveredRef.current = false;
        setIsExploded(false);
        isRotating = !reducedMotion;
      }

      let delta = normalized - (ring.value % total);
      if (delta > total / 2) delta -= total;
      if (delta < -total / 2) delta += total;
      targetRingIdx = ring.value + delta;

      gsap.killTweensOf(ring);
      gsap.to(ring, {
        value: targetRingIdx,
        duration: reducedMotion ? 0 : 0.78,
        ease: 'power3.inOut',
        onComplete: () => {
          isRotating = false;
        },
      });

      targetGlow.set(FLAVORS[normalized].glowColor);
      activeIdxRef.current = normalized;
      setActiveFlavorIdx(normalized);

      if (!isDesktopRef.current) {
        entries.forEach((e, i) => triggerExplode(e, i === normalized));
      }
    };

    const setMobileBurst = (idx: number) => {
      entries.forEach((e, i) => {
        if (i === idx) {
          e.explodeState.value = 0;
          triggerExplode(e, true);
        } else {
          triggerExplode(e, false);
        }
      });
    };

    ringApiRef.current = { goToIndex, setMobileBurst };

    if (!isDesktopRef.current) {
      triggerExplode(entries[0], true);
      setIsExploded(true);
    }

    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      if (isDesktopRef.current) {
        camera.fov = w < 1080 ? 39 : 34;
        camera.position.set(0, 0.06, w < 1080 ? 8.8 : 8.1);
      } else {
        camera.fov = 40;
        camera.position.set(0, 0.04, 8.9);
      }
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    let dragStartX: number | null = null;
    let dragMoved = false;

    const updatePointerFromClient = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        pointerNdc.set(99, 99);
        return;
      }
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const setHoverState = (activeHit: boolean) => {
      if (activeHit === hoveredRef.current) return;
      hoveredRef.current = activeHit;
      setIsExploded(activeHit);
      triggerExplode(entries[activeIdxRef.current], activeHit);
    };

    const checkRaycastHover = () => {
      if (!isDesktopRef.current || lastClientX === null || lastClientY === null) {
        return;
      }
      updatePointerFromClient(lastClientX, lastClientY);
      if (Math.abs(pointerNdc.x) > 1.05 || Math.abs(pointerNdc.y) > 1.05) {
        setHoverState(false);
        return;
      }
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      let hitIdx = -1;
      for (const h of hits) {
        const idx = h.object.userData.pouchIndex as number;
        if (idx === activeIdxRef.current) {
          hitIdx = idx;
          break;
        }
        if (hitIdx === -1) hitIdx = idx;
      }
      renderer.domElement.style.cursor =
        hitIdx !== -1 && hitIdx !== activeIdxRef.current ? 'pointer' : 'default';
      const isActiveSettled =
        !isRotating && Math.abs(entries[activeIdxRef.current].root.position.x) < 0.28;
      setHoverState(isActiveSettled && hitIdx === activeIdxRef.current);
    };

    const onPointerMove = (e: PointerEvent) => {
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      updatePointerFromClient(e.clientX, e.clientY);
      if (dragStartX !== null && Math.abs(e.clientX - dragStartX) > 22) {
        dragMoved = true;
      }
      checkRaycastHover();
    };

    const onPointerLeave = () => {
      lastClientX = null;
      lastClientY = null;
      pointerNdc.set(99, 99);
      dragStartX = null;
      if (!isDesktopRef.current) return;
      setHoverState(false);
    };

    const onPointerDown = (e: PointerEvent) => {
      dragStartX = e.clientX;
      dragMoved = false;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (dragStartX !== null && dragMoved && isDesktopRef.current) {
        const dx = e.clientX - dragStartX;
        if (Math.abs(dx) > 40) {
          goToIndex(activeIdxRef.current + (dx < 0 ? 1 : -1));
          dragStartX = null;
          dragMoved = false;
          return;
        }
      }
      dragStartX = null;

      // Prioritize side pouch clicks reliably so clicking any beside-center packet brings it to center
      if (!isDesktopRef.current) return;
      updatePointerFromClient(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const sideHit = hits.find(
          (h) => (h.object.userData.pouchIndex as number) !== activeIdxRef.current,
        );
        const topIdx = hits[0].object.userData.pouchIndex as number;
        if (topIdx !== activeIdxRef.current) {
          goToIndex(topIdx, true);
        } else if (sideHit && hits.length > 1) {
          goToIndex(sideHit.object.userData.pouchIndex as number, true);
        }
      }
    };

    const dom = renderer.domElement;
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointerup', onPointerUp);

    // Ensure render loop is active while section enters view
    const rect0 = host.getBoundingClientRect();
    if (rect0.bottom > -120 && rect0.top < window.innerHeight + 120) {
      inViewRef.current = true;
    }

    startAutoplay();

    // Outward elbow leader lines & crisp borderless ivory labels (NEVER crossing center pouch!)
    const updateOverlay = (activeEntry: PouchEntry, w: number, h: number) => {
      const overlay = labelsOverlayRef.current;
      const svg = linesSvgRef.current;
      if (!overlay || !svg) return;

      const labelEls = overlay.querySelectorAll<HTMLElement>('.three-label');
      const pathEls = svg.querySelectorAll<SVGPathElement>('.three-leader');
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);

      const eVal = Math.max(0, Math.min(1.25, activeEntry.explodeState.value));
      const lineOpacity = THREE.MathUtils.clamp((eVal - 0.2) / 0.52, 0, 0.78);
      const labelOpacity = THREE.MathUtils.clamp((eVal - 0.24) / 0.48, 0, 1);

      const desktop = isDesktopRef.current;
      activeEntry.spices.forEach((sp, i) => {
        const labelEl = labelEls[i];
        const pathEl = pathEls[i];
        if (!labelEl || !pathEl) return;

        // Projected center of the floating spice
        tmpProj.copy(sp.mesh.position);
        activeEntry.spicesGroup.localToWorld(tmpProj);
        tmpProj.project(camera);
        const sx = (tmpProj.x * 0.5 + 0.5) * w;
        const sy = (-tmpProj.y * 0.5 + 0.5) * h;

        if (desktop) {
          // Short outward line from OUTER rim of spice -> outward elbow -> plain ivory text
          const dir = sp.side === 'left' ? -1 : 1;
          const xStart = sx + dir * 46;
          const yElbow = sy + (sp.baseY > 0.35 ? -18 : sp.baseY < -0.35 ? 18 : 0);
          const xMid = sx + dir * 78;
          const xEnd = sx + dir * 104;

          pathEl.setAttribute(
            'd',
            `M ${xStart.toFixed(1)} ${sy.toFixed(1)} L ${xMid.toFixed(1)} ${yElbow.toFixed(1)} L ${xEnd.toFixed(1)} ${yElbow.toFixed(1)}`,
          );
          pathEl.style.opacity = String(lineOpacity);

          const labelX = xEnd + dir * 10;
          labelEl.style.transform = `translate3d(${labelX.toFixed(1)}px, ${yElbow.toFixed(1)}px, 0) translate(${
            sp.side === 'left' ? '-100%' : '0%'
          }, -50%)`;
        } else {
          // Place middle mobile labels directly below their spice so all 6 stay cleanly spaced
          const isMid = Math.abs(sp.mobileY) < 0.28;
          const isUpper = sp.mobileY > 0;
          const dir = sp.side === 'left' ? -1 : 1;
          if (isMid) {
            const yStart = sy + 24;
            const yEnd = sy + 38;
            pathEl.setAttribute(
              'd',
              `M ${sx.toFixed(1)} ${yStart.toFixed(1)} L ${sx.toFixed(1)} ${yEnd.toFixed(1)}`,
            );
            labelEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${(yEnd + 3).toFixed(1)}px, 0) translate(-50%, 0%)`;
          } else {
            const yStart = sy + (isUpper ? -26 : 26);
            const yEnd = sy + (isUpper ? -44 : 44);
            const xEnd = sx + dir * 6;
            pathEl.setAttribute(
              'd',
              `M ${sx.toFixed(1)} ${yStart.toFixed(1)} L ${xEnd.toFixed(1)} ${yEnd.toFixed(1)}`,
            );
            labelEl.style.transform = `translate3d(${xEnd.toFixed(1)}px, ${(yEnd + (isUpper ? -4 : 4)).toFixed(1)}px, 0) translate(-50%, ${
              isUpper ? '-100%' : '0%'
            })`;
          }
          pathEl.style.opacity = String(lineOpacity);
        }

        labelEl.style.opacity = String(labelOpacity);
      });
    };

    const timer = new THREE.Timer();
    timer.connect(document);

    const animate = () => {
      if (!inViewRef.current) return;
      timer.update();
      const elapsed = timer.getElapsed();
      const dt = Math.min(0.05, timer.getDelta() || 0.016);

      const targetPx = Math.abs(pointerNdc.x) <= 1 ? pointerNdc.x : 0;
      const targetPy = Math.abs(pointerNdc.y) <= 1 ? pointerNdc.y : 0;
      pointerSmooth.x += (targetPx - pointerSmooth.x) * Math.min(1, dt * 6);
      pointerSmooth.y += (targetPy - pointerSmooth.y) * Math.min(1, dt * 6);

      backLight.color.lerp(targetGlow, Math.min(1, dt * 4.5));
      const desiredIntensity = hoveredRef.current ? 24 : 14;
      backLight.intensity += (desiredIntensity - backLight.intensity) * Math.min(1, dt * 6);

      const desktop = isDesktopRef.current;
      const activeIndex = activeIdxRef.current;

      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const offset = circularOffset(i, ring.value, entries.length);
        const absOff = Math.abs(offset);
        const isActive = i === activeIndex;

        if (desktop) {
          // Gently push side pouches outward on hover for breathing room around exploded spices
          const pushDir = offset === 0 ? 0 : offset < 0 ? -1 : 1;
          const hoverPush = hoveredRef.current && !isActive ? pushDir * 1.18 : 0;
          const arcX = offset * 2.75 + hoverPush;
          const arcZ = -absOff * 1.5 + (isActive ? 0.45 : 0);
          const scaleBase = THREE.MathUtils.lerp(1.22, 0.8, Math.min(1, absOff));
          const lift = isActive && hoveredRef.current ? 0.14 : 0;
          const floatY = reducedMotion ? 0 : Math.sin(elapsed * 1.35 + i * 1.2) * 0.032;

          entry.root.visible = true;
          entry.root.position.x += (arcX - entry.root.position.x) * Math.min(1, dt * 7);
          entry.root.position.y = floatY + lift;
          entry.root.position.z = arcZ;

          const hoverTiltY = isActive ? pointerSmooth.x * 0.2 : 0;
          const hoverTiltX = isActive ? -pointerSmooth.y * 0.1 : 0;
          const targetRotY = -offset * 0.28 + hoverTiltY;
          entry.pouchBody.rotation.y += (targetRotY - entry.pouchBody.rotation.y) * Math.min(1, dt * 8);
          entry.pouchBody.rotation.x += (hoverTiltX - entry.pouchBody.rotation.x) * Math.min(1, dt * 8);
          const activeBoost = isActive && hoveredRef.current ? 1.06 : 1.0;
          entry.pouchBody.scale.setScalar(scaleBase * activeBoost);

          // Dim side pouches softly to 0.25 on hover (still visible behind, matching reference!)
          const targetOpacity = isActive
            ? 1.0
            : hoveredRef.current
              ? 0.25
              : THREE.MathUtils.clamp(0.78 - absOff * 0.12, 0.46, 0.78);
          entry.frontMat.opacity += (targetOpacity - entry.frontMat.opacity) * Math.min(1, dt * 8);
          entry.frontMat.depthWrite = isActive;
        } else {
          entry.root.visible = isActive;
          if (!isActive) continue;
          const floatY = reducedMotion ? 0 : Math.sin(elapsed * 1.4) * 0.04;
          entry.root.position.set(0, floatY + 0.08, 0.4);
          entry.pouchBody.rotation.y = reducedMotion ? 0 : Math.sin(elapsed * 0.8) * 0.12;
          entry.pouchBody.rotation.x = reducedMotion ? 0 : Math.cos(elapsed * 0.6) * 0.04;
          entry.pouchBody.scale.setScalar(1.04);
          entry.frontMat.opacity = 1.0;
          entry.frontMat.depthWrite = true;
        }

        // Powder mist burst directly behind the active center pouch
        const eVal = entry.explodeState.value;
        const eClamped = THREE.MathUtils.clamp(eVal, 0, 1);
        if (isActive && eClamped > 0.008) {
          entry.mistMesh.visible = true;
          const mScale = THREE.MathUtils.lerp(0.48, desktop ? 1.24 : 0.92, eClamped);
          entry.mistMesh.scale.setScalar(mScale);
          entry.mistMesh.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 0.35) * 0.04;
          entry.mistMat.opacity = eClamped * 0.9;
        } else {
          entry.mistMesh.visible = false;
          entry.mistMat.opacity = 0;
        }

        // Borderless real floating spice cutouts with gentle weightless idle float
        for (const sp of entry.spices) {
          const mat = sp.mesh.material as THREE.MeshBasicMaterial;
          const baseW = (sp.mesh.userData.baseW as number) || 1.0;
          const baseH = (sp.mesh.userData.baseH as number) || 1.0;

          if (eClamped < 0.005) {
            sp.mesh.visible = false;
            mat.opacity = 0;
            continue;
          }

          sp.mesh.visible = true;
          const driftX = reducedMotion ? 0 : Math.sin(elapsed * 1.4 + sp.phase) * 0.045 * eClamped;
          const driftY = reducedMotion ? 0 : Math.cos(elapsed * 1.25 + sp.phase) * 0.065 * eClamped;
          const targetX = desktop ? sp.baseX : sp.mobileX;
          const targetY = desktop ? sp.baseY : sp.mobileY;
          const targetScale = desktop ? sp.scale * 1.24 : sp.mobileScale;

          sp.mesh.position.set(
            targetX * eVal + driftX,
            targetY * eVal + driftY,
            THREE.MathUtils.lerp(-0.32, sp.baseZ, eClamped),
          );
          sp.mesh.rotation.z =
            sp.rotZ * eVal + (reducedMotion ? 0 : Math.sin(elapsed * 0.9 + sp.phase) * 0.045);
          sp.mesh.rotation.y = desktop ? -pointerSmooth.x * 0.16 * eClamped : 0;
          const s = THREE.MathUtils.lerp(0.2, targetScale, Math.max(0, eVal));
          sp.mesh.scale.set(baseW * s, baseH * s, 1);
          mat.opacity = THREE.MathUtils.clamp(eClamped * 1.2, 0, 1);
        }
      }

      // Ensure stationary pointer hovering the center pouch always triggers explode (even after scroll/switch)
      if (desktop && inViewRef.current) {
        checkRaycastHover();
      }

      renderer.render(scene, camera);
      updateOverlay(entries[activeIndex], host.clientWidth, host.clientHeight);
    };

    renderer.setAnimationLoop(animate);

    return () => {
      if (autoplayTimer !== null) window.clearInterval(autoplayTimer);
      renderer.setAnimationLoop(null);
      timer.dispose();
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointerup', onPointerUp);
      if (dom.parentNode === host) host.removeChild(dom);

      disposableGeometries.forEach((g) => g.dispose());
      disposableMaterials.forEach((m) => m.dispose());
      disposableTextures.forEach((t) => t.dispose());
      renderer.dispose();
      ringApiRef.current = null;
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (!isDesktop) {
      setIsExploded(true);
      ringApiRef.current?.setMobileBurst(activeIdxRef.current);
    } else {
      hoveredRef.current = false;
      setIsExploded(false);
    }
  }, [isDesktop]);

  const handleSelectFlavor = useCallback((idx: number) => {
    ringApiRef.current?.goToIndex(idx);
  }, []);

  return (
    /* 300vh sticky curtain track: slides over pinned Page 1 (100vh), then locks for 2x scroll (200vh) before Page 3 slides over */
    <section
      ref={trackRef}
      className="flavor-showcase-track"
      aria-labelledby="products-heading"
    >
      <div id="products" className="flavor-showcase-anchor" aria-hidden="true" />
      <div
        className={`flavor-showcase${inView ? ' is-in-view' : ''}${isExploded ? ' is-exploded' : ''}`}
        style={
          {
            '--active-glow': activeFlavor.glowColor,
            '--active-accent': activeFlavor.accentColor,
          } as React.CSSProperties
        }
      >
        <div className="flavor-showcase__ambient" aria-hidden="true" />
        <div className="flavor-showcase__ambient-core" aria-hidden="true" />

        <div className="flavor-showcase__inner">
          <header className="flavor-showcase__header">
            <p className="flavor-showcase__eyebrow">Signature Collection</p>
            <h2 id="products-heading" className="flavor-showcase__heading" tabIndex={-1}>
              Five Iconic Flavours
            </h2>
            <div className="flavor-showcase__active-meta" aria-live="polite">
              <span className="flavor-showcase__active-name">{activeFlavor.name}</span>
              <span className="flavor-showcase__active-sep" aria-hidden="true">&mdash;</span>
              <span className="flavor-showcase__active-tagline">{activeFlavor.tagline}</span>
            </div>
            <p className="flavor-showcase__hint">
              {isDesktop
                ? 'Hover the center 3D pouch to reveal botanicals'
                : 'Tap any flavour below to reveal its botanicals'}
            </p>
          </header>

          <div className="three-stage-wrap">
            <div
              ref={canvasHostRef}
              className="three-stage-host"
              role="img"
              aria-label={`Interactive 3D showcase featuring MASALIQ ${activeFlavor.name} pouch and real botanical ingredients`}
            />

            {/* Short outward gold dotted SVG elbow lines (never cross center pouch) */}
            <svg ref={linesSvgRef} className="three-leaders-svg" aria-hidden="true">
              {activeFlavor.ingredients.map((ing) => (
                <path key={ing.id} className="three-leader" />
              ))}
            </svg>

            {/* Clean borderless horizontal ivory labels */}
            <div ref={labelsOverlayRef} className="three-labels-overlay" aria-hidden="true">
              {activeFlavor.ingredients.map((ing) => (
                <span key={ing.id} className="three-label">
                  {ing.label}
                </span>
              ))}
            </div>
          </div>

          {isDesktop ? (
            <div className="flavor-index" role="tablist" aria-label="Select spice flavour">
              {FLAVORS.map((flavor, idx) => {
                const active = idx === activeFlavorIdx;
                return (
                  <button
                    key={flavor.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`flavor-index__btn${active ? ' is-active' : ''}`}
                    onClick={() => handleSelectFlavor(idx)}
                  >
                    <span
                      className="flavor-index__dot"
                      style={{ backgroundColor: flavor.glowColor }}
                      aria-hidden="true"
                    />
                    <span>{flavor.shortName}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flavor-selector" role="tablist" aria-label="Choose a MASALIQ flavour">
              {FLAVORS.map((flavor, idx) => {
                const active = idx === activeFlavorIdx;
                return (
                  <button
                    key={flavor.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`flavor-selector__btn${active ? ' is-active' : ''}`}
                    style={{ '--btn-glow': flavor.glowColor } as React.CSSProperties}
                    onClick={() => handleSelectFlavor(idx)}
                  >
                    <span className="flavor-selector__thumb" aria-hidden="true">
                      <IngredientMedia
                        src={flavor.ingredients[0].image}
                        label={flavor.shortName}
                        icon={flavor.ingredients[0].icon}
                      />
                    </span>
                    <span className="flavor-selector__name">{flavor.shortName}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flavor-showcase__profile-row">
            <button
              type="button"
              className="flavor-showcase__profile-btn"
              onClick={() => setDrawerFlavor(activeFlavor)}
            >
              View Botanical Profile &rarr;
            </button>
          </div>
        </div>
      </div>

      <FlavorDetailDrawer
        flavor={drawerFlavor}
        onClose={() => setDrawerFlavor(null)}
      />
    </section>
  );
}
