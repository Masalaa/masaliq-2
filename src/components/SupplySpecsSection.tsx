import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface SpecItem {
  num: string;
  label: string;
  description: string;
  glow: string;
  caption: string;
}

const SPECS: SpecItem[] = [
  {
    num: '01',
    label: 'FORMATS',
    description:
      'Whole raw botanicals, crushed flakes, or cold-ground powders milled to custom US mesh sizes.',
    glow: '#C98A2E',
    caption: 'Whole Botanicals · Crushed Flakes · Cold-Ground Powders',
  },
  {
    num: '02',
    label: 'GRADES',
    description:
      'Export Grade-A lots selected for high essential-oil content, vibrant natural color, and verified purity.',
    glow: '#E8A317',
    caption: 'Idukki Green Cardamom · Alleppey Turmeric · Malabar Pepper',
  },
  {
    num: '03',
    label: 'PACK SIZES',
    description:
      'US retail-ready stand-up pouches, foodservice packs, and 10 kg / 25 kg multi-wall export bags.',
    glow: '#B5281C',
    caption: 'Retail Pouches · Foodservice Packs · 10 kg / 25 kg Export Bags',
  },
  {
    num: '04',
    label: 'MINIMUM ORDER',
    description:
      'Flexible trial lots for testing through full container loads (LCL & FCL) with direct port delivery.',
    glow: '#A88446',
    caption: 'Flexible Trial Lots · LCL · Full Container (FCL)',
  },
  {
    num: '05',
    label: 'PRIVATE LABELLING',
    description:
      'Custom signature blending, contract packing, and bespoke US retail packaging under your brand.',
    glow: '#2E7D4F',
    caption: 'Custom Blending · Contract Packing · Your Brand Identity',
  },
];

export function SupplySpecsSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const progressBarRef = useRef<HTMLSpanElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [activeIdx, setActiveIdx] = useState<number>(0);

  // Smooth GSAP crossfade whenever active spec changes (01 <-> 05)
  useEffect(() => {
    layerRefs.current.forEach((el, idx) => {
      if (!el) return;
      if (idx === activeIdx) {
        gsap.to(el, {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 0.62,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      } else {
        gsap.to(el, {
          opacity: 0,
          scale: 0.94,
          y: idx < activeIdx ? -20 : 20,
          duration: 0.45,
          ease: 'power2.inOut',
          overwrite: 'auto',
        });
      }
    });
  }, [activeIdx]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const mm = gsap.matchMedia();

    // Desktop >= 900px: pinned showcase scrubbing through 01 -> 05
    mm.add('(min-width: 900px)', () => {
      const st = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: '+=240%',
        pin: true,
        scrub: 0.75,
        anticipatePin: 1,
        onUpdate: (self) => {
          const p = self.progress;
          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleY(${Math.max(0.08, p)})`;
          }
          if (stageRef.current) {
            const rot = -1.6 + p * 3.2;
            stageRef.current.style.transform = `rotate(${rot.toFixed(3)}deg)`;
          }
          const idx = Math.min(SPECS.length - 1, Math.floor(p * SPECS.length));
          setActiveIdx((prev) => (prev === idx ? prev : idx));
        },
      });
      triggerRef.current = st;

      return () => {
        triggerRef.current = null;
        st.kill();
      };
    });

    // Mobile < 900px: subtle unpinned lift on stage
    mm.add('(max-width: 899px)', () => {
      if (!stageRef.current) return;
      gsap.fromTo(
        stageRef.current,
        { yPercent: -5 },
        {
          yPercent: 5,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8,
          },
        },
      );
    });

    return () => mm.revert();
  }, []);

  const handleSelectSpec = (idx: number) => {
    setActiveIdx(idx);
    const st = triggerRef.current;
    if (st && window.innerWidth >= 900) {
      const targetProgress = (idx + 0.5) / SPECS.length;
      const y = st.start + (st.end - st.start) * targetProgress;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const activeSpec = SPECS[activeIdx];

  const handleEnquireClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById('enquire');
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="supply"
      ref={sectionRef}
      className="supply-section"
      aria-labelledby="supply-heading"
      style={{ '--supply-glow': activeSpec.glow } as React.CSSProperties}
    >
      <div className="trade-container supply-inner">
        <header className="supply-header">
          <p className="trade-eyebrow">Direct India-to-US Supply</p>
          <h2 id="supply-heading" className="trade-heading">
            Tailored Supply Specifications
          </h2>
        </header>

        <div className="supply-grid">
          {/* Left: Vertical Illuminated Spec Rail (NO boxy cards) */}
          <div className="supply-rail-col">
            <div className="supply-rail">
              <div className="supply-rail__track" aria-hidden="true">
                <span ref={progressBarRef} className="supply-rail__progress" />
              </div>

              <ol className="supply-list">
                {SPECS.map((spec, idx) => {
                  const isActive = idx === activeIdx;
                  return (
                    <li
                      key={spec.num}
                      className={`supply-item${isActive ? ' is-active' : ''}`}
                    >
                      <button
                        type="button"
                        className="supply-item__btn"
                        aria-expanded={isActive}
                        onClick={() => handleSelectSpec(idx)}
                      >
                        <span className="supply-item__num">{spec.num}</span>
                        <span className="supply-item__label">{spec.label}</span>
                      </button>
                      <div className="supply-item__desc-wrap">
                        <p className="supply-item__desc">{spec.description}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <a
              href="#enquire"
              className="supply-spec-link"
              onClick={handleEnquireClick}
            >
              Enquire for Spec Sheet &rarr;
            </a>
          </div>

          {/* Right: 5 Unique Crossfading Obsidian Visuals Synced to Step 01 -> 05 */}
          <div className="supply-visual">
            <div className="supply-visual__glow" aria-hidden="true" />
            <div ref={stageRef} className="supply-stage">
              {/* 01 FORMATS — whole & cold-ground macro plate */}
              <div
                ref={(el) => { layerRefs.current[0] = el; }}
                className="supply-layer is-visible"
                aria-hidden={activeIdx !== 0}
              >
                <div className="supply-visual__mask">
                  <img
                    src="/images/supply-spices-dark.webp"
                    alt="Whole cinnamon, star anise, and cardamom with cold-ground turmeric, chilli, and garam masala powders"
                    loading="eager"
                  />
                </div>
              </div>

              {/* 02 GRADES — Export Grade-A botanicals collage */}
              <div
                ref={(el) => { layerRefs.current[1] = el; }}
                className="supply-layer"
                aria-hidden={activeIdx !== 1}
              >
                <div className="supply-collage supply-collage--grades">
                  <img className="sc-item sc-g-mist" src="/spices/turmeric/powder.webp" alt="" />
                  <img className="sc-item sc-g-turmeric" src="/spices/turmeric/spice-1.webp" alt="Raw Alleppey turmeric root" />
                  <img className="sc-item sc-g-cardamom" src="/spices/cardamom/spice-1.webp" alt="Idukki green cardamom pods" />
                  <img className="sc-item sc-g-chilli" src="/spices/chilli/spice-1.webp" alt="Whole dried red chillies" />
                  <img className="sc-item sc-g-anise" src="/spices/garam-masala/spice-2.webp" alt="Whole star anise" />
                  <img className="sc-item sc-g-pepper" src="/spices/garam-masala/spice-4.webp" alt="Malabar black peppercorns" />
                </div>
              </div>

              {/* 03 PACK SIZES — tiered retail, foodservice & export trio */}
              <div
                ref={(el) => { layerRefs.current[2] = el; }}
                className="supply-layer"
                aria-hidden={activeIdx !== 2}
              >
                <div className="supply-collage supply-collage--packs">
                  <img className="sc-item sc-p-mist" src="/spices/chilli/powder.webp" alt="" />
                  <div className="sc-pack sc-pack--sm">
                    <img src="/spices/chilli/pouch.webp" alt="Retail stand-up pouch" />
                    <span>Retail &middot; 100g</span>
                  </div>
                  <div className="sc-pack sc-pack--md">
                    <img src="/spices/garam-masala/pouch.webp" alt="Foodservice pack" />
                    <span>Foodservice &middot; 1 kg</span>
                  </div>
                  <div className="sc-pack sc-pack--lg">
                    <img src="/spices/turmeric/pouch.webp" alt="Export multi-wall bag" />
                    <span>Export &middot; 25 kg</span>
                  </div>
                </div>
              </div>

              {/* 04 MINIMUM ORDER — 5-spice complete lot fan */}
              <div
                ref={(el) => { layerRefs.current[3] = el; }}
                className="supply-layer"
                aria-hidden={activeIdx !== 3}
              >
                <div className="supply-collage supply-collage--lots">
                  <img className="sc-item sc-l-mist" src="/spices/coriander/powder.webp" alt="" />
                  <img className="sc-fan sc-fan--0" src="/spices/coriander/pouch.webp" alt="Coriander Powder lot" />
                  <img className="sc-fan sc-fan--1" src="/spices/turmeric/pouch.webp" alt="Turmeric Powder lot" />
                  <img className="sc-fan sc-fan--2" src="/spices/garam-masala/pouch.webp" alt="Garam Masala lot" />
                  <img className="sc-fan sc-fan--3" src="/spices/chilli/pouch.webp" alt="Chilli Powder lot" />
                  <img className="sc-fan sc-fan--4" src="/spices/cardamom/pouch.webp" alt="Cardamom lot" />
                </div>
              </div>

              {/* 05 PRIVATE LABELLING — signature pouch + botanical mist halo */}
              <div
                ref={(el) => { layerRefs.current[4] = el; }}
                className="supply-layer"
                aria-hidden={activeIdx !== 4}
              >
                <div className="supply-collage supply-collage--label">
                  <img className="sc-item sc-pl-mist" src="/spices/cardamom/powder.webp" alt="" />
                  <img className="sc-pl-pouch" src="/spices/cardamom/pouch.webp" alt="Custom branded stand-up pouch" />
                  <img className="sc-item sc-pl-cinnamon" src="/spices/garam-masala/spice-1.webp" alt="" />
                  <img className="sc-item sc-pl-cloves" src="/spices/garam-masala/spice-3.webp" alt="" />
                  <img className="sc-item sc-pl-pods" src="/spices/cardamom/spice-1.webp" alt="" />
                </div>
              </div>
            </div>

            <p className="supply-visual__caption" aria-live="polite">
              <span className="supply-visual__cap-num">{activeSpec.num}</span>
              <span>{activeSpec.caption}</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
