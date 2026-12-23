import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface FlowStep {
  num: string;
  title: string;
  desc: string;
  icon: 'leaf' | 'seeds' | 'mortar' | 'flask' | 'pack' | 'ship';
}

const FLOW_STEPS: FlowStep[] = [
  {
    num: '01',
    title: 'Sourcing',
    desc: 'Direct single-origin harvest from partner estates in Idukki, Wayanad, and Malabar.',
    icon: 'leaf',
  },
  {
    num: '02',
    title: 'Cleaning',
    desc: 'Precision destoning, optical sorting, and gentle sun-curing to preserve whole aroma.',
    icon: 'seeds',
  },
  {
    num: '03',
    title: 'Grinding',
    desc: 'Small-batch cold-milling that locks in volatile essential oils and natural color.',
    icon: 'mortar',
  },
  {
    num: '04',
    title: 'Lab Testing',
    desc: 'Batch-level purity, moisture, and essential-oil verification with full Certificate of Analysis.',
    icon: 'flask',
  },
  {
    num: '05',
    title: 'Packing',
    desc: 'Nitrogen-flushed barrier pouches or multi-wall export bags sealed immediately after milling.',
    icon: 'pack',
  },
  {
    num: '06',
    title: 'Shipping',
    desc: 'Consolidated air or sea freight directly from Cochin to your US port or warehouse.',
    icon: 'ship',
  },
];

const CURVE_D =
  'M100 20 C 172 130, 28 240, 100 350 C 172 460, 28 570, 100 680 C 172 790, 28 900, 100 1010 C 150 1090, 118 1140, 100 1185';

function OrbIcon({ icon }: { icon: FlowStep['icon'] }) {
  switch (icon) {
    case 'leaf':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 19c2-7 8-13 15-14-1 7-7 13-15 14Z" />
          <path d="M5 19c3-4 7-7 11-9" />
        </svg>
      );
    case 'seeds':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="9" cy="11" rx="3" ry="5" transform="rotate(-24 9 11)" />
          <ellipse cx="15.5" cy="13.5" rx="3" ry="5" transform="rotate(24 15.5 13.5)" />
        </svg>
      );
    case 'mortar':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14l-1.5 6a3 3 0 0 1-2.9 2.2H9.4A3 3 0 0 1 6.5 18L5 12Z" />
          <path d="m14 12 4-7" />
        </svg>
      );
    case 'flask':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9.5 4h5M10.5 4v5.5L5.8 18a1.5 1.5 0 0 0 1.3 2.2h9.8a1.5 1.5 0 0 0 1.3-2.2l-4.7-8.5V4" />
          <path d="M8 15h8" />
        </svg>
      );
    case 'pack':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6.5 4h11l1.2 15.2a1.6 1.6 0 0 1-1.6 1.8H6.9a1.6 1.6 0 0 1-1.6-1.8L6.5 4Z" />
          <path d="M6.2 8h11.6" />
        </svg>
      );
    case 'ship':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 15.5 12 18l8-2.5-2-6.5H6l-2 6.5Z" />
          <path d="M9 9V5.5h6V9" />
          <path d="M3 19.5c2 1 4 1 6 0s4-1 6 0 4 1 6 0" />
        </svg>
      );
  }
}

export function SpiceFlowSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const cometRef = useRef<SVGCircleElement | null>(null);
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [maxReached, setMaxReached] = useState<number>(0);

  useEffect(() => {
    const section = sectionRef.current;
    const pathEl = pathRef.current;
    const cometEl = cometRef.current;
    if (!section) return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setActiveIdx(FLOW_STEPS.length - 1);
      setMaxReached(FLOW_STEPS.length - 1);
      return;
    }

    const ctx = gsap.context(() => {
      // Continuous scrubbed golden flow line + luminous comet head tracking progress
      if (pathEl) {
        const len = pathEl.getTotalLength();
        gsap.set(pathEl, { strokeDasharray: len, strokeDashoffset: len });

        ScrollTrigger.create({
          trigger: '.flow-chain',
          start: 'top 68%',
          end: 'bottom 60%',
          scrub: 0.6,
          onUpdate: (self) => {
            const p = self.progress;
            gsap.set(pathEl, { strokeDashoffset: len * (1 - p) });

            if (cometEl) {
              const pt = pathEl.getPointAtLength(len * p);
              cometEl.setAttribute('cx', pt.x.toFixed(1));
              cometEl.setAttribute('cy', pt.y.toFixed(1));
              cometEl.setAttribute('opacity', p > 0.01 && p < 0.995 ? '1' : '0');
            }
          },
        });
      }

      // Smooth landing effect on each stage + highlight the CURRENT active number as you scroll
      const stepEls = gsap.utils.toArray<HTMLElement>('.flow-step');
      stepEls.forEach((stepEl, idx) => {
        // Initial subtle tucked state for smooth upward landing
        gsap.fromTo(
          stepEl,
          { y: 42, opacity: 0.25 },
          {
            y: 0,
            opacity: 1,
            duration: 0.72,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: stepEl,
              start: 'top 80%',
              once: true,
            },
          },
        );

        // Live active-stage glow tracker (highlights whichever step is passing center viewport)
        ScrollTrigger.create({
          trigger: stepEl,
          start: 'top 62%',
          end: 'bottom 38%',
          onEnter: () => {
            setActiveIdx(idx);
            setMaxReached((prev) => Math.max(prev, idx));
          },
          onEnterBack: () => {
            setActiveIdx(idx);
          },
        });
      });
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
            Stage {FLOW_STEPS[activeIdx].num} &mdash; {FLOW_STEPS[activeIdx].title}
          </p>
        </header>

        <div className="flow-chain">
          {/* Central Flowing Golden S-Curve Path + Luminous Moving Comet Head */}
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
              opacity="0"
            />
          </svg>

          <ol className="flow-steps">
            {FLOW_STEPS.map((step, idx) => {
              const isLeft = idx % 2 === 0;
              const isCurrent = idx === activeIdx;
              const isLit = idx <= maxReached || isCurrent;
              return (
                <li
                  key={step.num}
                  className={`flow-step ${isLeft ? 'is-left' : 'is-right'}${
                    isLit ? ' is-lit' : ''
                  }${isCurrent ? ' is-current' : ''}`}
                  data-step={step.num}
                >
                  <div className="flow-step__card">
                    <span className="flow-step__num">{step.num}</span>
                    <h3 className="flow-step__title">{step.title}</h3>
                    <p className="flow-step__desc">{step.desc}</p>
                  </div>

                  {/* Compact Glowing Obsidian Glass Orb */}
                  <div className="flow-orb" aria-hidden="true">
                    <span className="flow-orb__aura" />
                    <span className="flow-orb__sparks">
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="flow-orb__core">
                      <OrbIcon icon={step.icon} />
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
