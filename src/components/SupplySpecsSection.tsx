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
    glow: '#D49A2A',
    caption: 'Export Grade-A Whole Harvest · Single-Origin Kerala Lots',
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
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLSpanElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [activeIdx, setActiveIdx] = useState<number>(0);

  // Smooth GSAP crossfade between the 5 crystal-sharp native-res visual stages
  useEffect(() => {
    layerRefs.current.forEach((el, idx) => {
      if (!el) return;
      if (idx === activeIdx) {
        gsap.to(el, {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 0.58,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      } else {
        gsap.to(el, {
          opacity: 0,
          scale: 0.96,
          y: idx < activeIdx ? -16 : 16,
          duration: 0.42,
          ease: 'power2.inOut',
          overwrite: 'auto',
        });
      }
    });
  }, [activeIdx]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const mm = gsap.matchMedia();

    // Pure CSS sticky curtain track: Screen 4 stays fixed while scrolling 01 -> 05,
    // and Screen 5 (warm cream) slides smoothly UP DIRECTLY OVER IT!
    mm.add('(min-width: 900px)', () => {
      const st = ScrollTrigger.create({
        trigger: track,
        start: 'top top',
        end: () => `+=${Math.max(1, track.offsetHeight - window.innerHeight * 2)}`,
        scrub: 0.6,
        onUpdate: (self) => {
          const p = self.progress;
          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleY(${Math.max(0.08, p)})`;
          }
          if (stageRef.current) {
            const rot = -1.2 + p * 2.4;
            stageRef.current.style.transform = `rotate(${rot.toFixed(3)}deg)`;
          }
          const idx = Math.min(SPECS.length - 1, Math.floor(p * SPECS.length));
          setActiveIdx((prev) => (prev === idx ? prev : idx));
        },
      });
      return () => st.kill();
    });

    return () => mm.revert();
  }, []);

  const handleSelectSpec = (idx: number) => {
    setActiveIdx(idx);
    const track = trackRef.current;
    if (track && window.innerWidth >= 900) {
      const rect = track.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight * 2);
      const targetProgress = (idx + 0.45) / SPECS.length;
      window.scrollTo({
        top: top + scrollable * targetProgress,
        behavior: 'smooth',
      });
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
    <div ref={trackRef} id="supply" className="supply-track">
      <section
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
            {/* Left: Illuminated Spec Rail (NO boxy cards) */}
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

            {/* Right: 5 Crystal-Sharp Supersampled Native Studio Visuals */}
            <div className="supply-visual">
              <div className="supply-visual__glow" aria-hidden="true" />
              <div ref={stageRef} className="supply-stage">
                {/* 01 FORMATS — 1440x1440 studio macro plate */}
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

                {/* 02 GRADES — crisp 1024x1024 obsidian macro plate */}
                <div
                  ref={(el) => { layerRefs.current[1] = el; }}
                  className="supply-layer"
                  aria-hidden={activeIdx !== 1}
                >
                  <div className="supply-visual__mask">
                    <img
                      src="/images/supply-02-grades.webp"
                      alt="Export Grade-A whole star anise, Ceylon cinnamon, green cardamom pods, and vibrant golden turmeric and crimson chilli"
                      loading="eager"
                    />
                  </div>
                </div>

                {/* 03 PACK SIZES — crisp 1024x1024 studio trio with floor reflection */}
                <div
                  ref={(el) => { layerRefs.current[2] = el; }}
                  className="supply-layer"
                  aria-hidden={activeIdx !== 2}
                >
                  <div className="supply-visual__mask">
                    <img
                      src="/images/supply-03-packs.webp"
                      alt="Retail, foodservice, and export stand-up pouch sizes on obsidian slate"
                      loading="eager"
                    />
                  </div>
                </div>

                {/* 04 MINIMUM ORDER — crisp 1024x1024 5-pouch lot lineup */}
                <div
                  ref={(el) => { layerRefs.current[3] = el; }}
                  className="supply-layer"
                  aria-hidden={activeIdx !== 3}
                >
                  <div className="supply-visual__mask">
                    <img
                      src="/images/supply-04-lots.webp"
                      alt="Complete five-spice lot lineup from trial lots to full container loads"
                      loading="eager"
                    />
                  </div>
                </div>

                {/* 05 PRIVATE LABELLING — crisp 1024x1024 hero pouch with emerald-gold lighting */}
                <div
                  ref={(el) => { layerRefs.current[4] = el; }}
                  className="supply-layer"
                  aria-hidden={activeIdx !== 4}
                >
                  <div className="supply-visual__mask">
                    <img
                      src="/images/supply-05-label.webp"
                      alt="Custom private-label matte stand-up spice pouch on obsidian slate"
                      loading="eager"
                    />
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
    </div>
  );
}
