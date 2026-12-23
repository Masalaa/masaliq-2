import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FlowOrbs3D } from './FlowOrbs3D';

gsap.registerPlugin(ScrollTrigger);

interface FlowStep {
  num: string;
  title: string;
  desc: string;
}

const FLOW_STEPS: FlowStep[] = [
  {
    num: '01',
    title: 'Sourcing',
    desc: 'Direct single-origin harvest from partner estates in Idukki, Wayanad, and Malabar.',
  },
  {
    num: '02',
    title: 'Cleaning',
    desc: 'Precision destoning, optical sorting, and gentle sun-curing to preserve whole aroma.',
  },
  {
    num: '03',
    title: 'Grinding',
    desc: 'Small-batch cold-milling that locks in volatile essential oils and natural color.',
  },
  {
    num: '04',
    title: 'Lab Testing',
    desc: 'Batch-level purity, moisture, and essential-oil verification with full Certificate of Analysis.',
  },
  {
    num: '05',
    title: 'Packing',
    desc: 'Nitrogen-flushed barrier pouches or multi-wall export bags sealed immediately after milling.',
  },
  {
    num: '06',
    title: 'Shipping',
    desc: 'Consolidated air or sea freight directly from Cochin to your US port or warehouse.',
  },
];

const CURVE_D =
  'M100 20 C 172 130, 28 240, 100 350 C 172 460, 28 570, 100 680 C 172 790, 28 900, 100 1010 C 150 1090, 118 1140, 100 1185';

export function SpiceFlowSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const chainRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const cometRef = useRef<SVGCircleElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const chain = chainRef.current;
    const pathEl = pathRef.current;
    const cometEl = cometRef.current;
    if (!section || !chain) return;

    const stepEls = Array.from(chain.querySelectorAll<HTMLElement>('.flow-step'));
    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      stepEls.forEach((el) => {
        el.classList.add('is-revealed', 'is-completed');
      });
      if (stepEls[0]) stepEls[0].classList.add('is-current');
      return;
    }

    // Initially ONLY Stage 01 is visible; Stages 02-06 (icon AND text!) start completely hidden
    // until the golden flowing comet reaches each stage's orb in the MIDDLE of the viewport!
    const setStageVisibility = (activeIdx: number) => {
      stepEls.forEach((el, idx) => {
        const revealed = idx <= activeIdx;
        const isCurrent = idx === activeIdx;
        el.classList.toggle('is-revealed', revealed);
        el.classList.toggle('is-completed', revealed);
        el.classList.toggle('is-current', isCurrent);
      });
      if (pillRef.current) {
        const st = FLOW_STEPS[activeIdx];
        pillRef.current.textContent = `Stage ${st.num} — ${st.title}`;
      }
    };
    setStageVisibility(0);

    const ctx = gsap.context(() => {
      let totalLen = 0;
      if (pathEl) {
        totalLen = pathEl.getTotalLength();
        gsap.set(pathEl, { strokeDasharray: totalLen, strokeDashoffset: totalLen });
      }

      // Trigger ratios measured cleanly from each orb's Y position inside the SVG curve
      let thresholds = FLOW_STEPS.map((_, i) => i / (FLOW_STEPS.length - 1));
      const computeThresholds = () => {
        const cRect = chain.getBoundingClientRect();
        const ch = Math.max(1, cRect.height);
        thresholds = stepEls.map((el, i) => {
          if (i === 0) return 0;
          const orb = el.querySelector('.flow-orb') ?? el;
          const oRect = orb.getBoundingClientRect();
          const relY = (oRect.top + oRect.height * 0.5 - cRect.top) / ch;
          return Math.max(0.05, Math.min(0.98, relY));
        });
      };
      computeThresholds();
      window.addEventListener('resize', computeThresholds);

      let lastActive = 0;
      // Scrubs right down the EXACT vertical MIDDLE of the viewport (52%)!
      ScrollTrigger.create({
        trigger: chain,
        start: 'top 52%',
        end: 'bottom 52%',
        scrub: 0.45,
        onUpdate: (self) => {
          const p = self.progress;
          if (pathEl && totalLen > 0) {
            pathEl.style.strokeDashoffset = (totalLen * (1 - p)).toFixed(1);
            if (cometEl) {
              const pt = pathEl.getPointAtLength(totalLen * p);
              cometEl.setAttribute('cx', pt.x.toFixed(1));
              cometEl.setAttribute('cy', pt.y.toFixed(1));
              cometEl.style.opacity = p > 0.008 && p < 0.996 ? '1' : '0';
            }
          }

          // Reveal each stage strictly when the flowing line TOUCHES its circular icon!
          let activeIdx = 0;
          for (let i = 0; i < thresholds.length; i++) {
            if (p + 0.015 >= thresholds[i]) {
              activeIdx = i;
            }
          }
          if (activeIdx !== lastActive) {
            lastActive = activeIdx;
            setStageVisibility(activeIdx);
          }
        },
      });

      return () => {
        window.removeEventListener('resize', computeThresholds);
      };
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="process"
      ref={sectionRef}
      className="flow-section"
      aria-labelledby="process-heading"
    >
      <div className="trade-container">
        <header className="flow-header">
          <p className="trade-eyebrow trade-eyebrow--dark">
            Quality &amp; Export Process
          </p>
          <h2 id="process-heading" className="trade-heading trade-heading--dark">
            The Spice Flow
          </h2>
          <p className="flow-stage-pill" aria-live="polite">
            <span className="flow-stage-pill__dot" aria-hidden="true" />
            <span ref={pillRef}>Stage 01 &mdash; Sourcing</span>
          </p>
        </header>

        <div ref={chainRef} className="flow-chain">
          <svg
            className="flow-curve-svg"
            viewBox="0 0 200 1200"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path className="flow-curve-guide" d={CURVE_D} />
            <path ref={pathRef} className="flow-curve-gold" d={CURVE_D} />
            <circle
              ref={cometRef}
              className="flow-curve-comet"
              cx="100"
              cy="20"
              r="7"
              style={{ opacity: 0 }}
            />
          </svg>

          <ol className="flow-steps">
            {FLOW_STEPS.map((step, idx) => {
              const isLeft = idx % 2 === 0;
              return (
                <li
                  key={step.num}
                  className={`flow-step ${isLeft ? 'is-left' : 'is-right'}${
                    idx === 0 ? ' is-revealed is-current is-completed' : ''
                  }`}
                  data-step={step.num}
                >
                  <div className="flow-step__card">
                    <span className="flow-step__num">{step.num}</span>
                    <h3 className="flow-step__title">{step.title}</h3>
                    <p className="flow-step__desc">{step.desc}</p>
                  </div>

                  {/* Black Circular Obsidian Container (revealed strictly when touched by flow!) */}
                  <div className="flow-orb" aria-hidden="true">
                    <span className="flow-orb__aura" />
                    <span className="flow-orb__core" />
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Single Shared Three.js WebGL Stage Rendering All 6 Realistic 3D Gold Models */}
          <FlowOrbs3D chainRef={chainRef} />
        </div>
      </div>
    </section>
  );
}
