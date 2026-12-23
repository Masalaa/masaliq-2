import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const ORIGINS = [
  { region: 'Idukki', spice: 'Green Cardamom' },
  { region: 'Wayanad', spice: 'Alleppey Turmeric & Black Pepper' },
  { region: 'Guntur & Byadgi', spice: 'Whole & Ground Red Chillies' },
  { region: 'Malabar', spice: 'Garam Masala Botanicals' },
  { region: 'Rajasthan & Kerala', spice: 'Aromatic Coriander' },
] as const;

export function KeralaToUsSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const estateImgRef = useRef<HTMLImageElement | null>(null);
  const basketCardRef = useRef<HTMLDivElement | null>(null);
  const textColRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      // Background estate image glides slower than scroll inside its masked frame
      if (estateImgRef.current) {
        gsap.fromTo(
          estateImgRef.current,
          { yPercent: -10 },
          {
            yPercent: 10,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1,
            },
          },
        );
      }

      // Foreground basket inset moves distinctly faster upward for tactile 3D depth
      if (basketCardRef.current) {
        gsap.fromTo(
          basketCardRef.current,
          { yPercent: 18 },
          {
            yPercent: -22,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1,
            },
          },
        );
      }

      // Right-column editorial copy glides subtly upward against the visuals
      if (textColRef.current) {
        gsap.fromTo(
          textColRef.current,
          { y: 36 },
          {
            y: -18,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1,
            },
          },
        );
      }

      // Staggered opacity/lift entrance on the origin sourcing rows
      gsap.from('.origin-row', {
        y: 22,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.origin-list',
          start: 'top 82%',
          once: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  const handleEnquireClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById('enquire');
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="kerala-to-us"
      ref={sectionRef}
      className="kerala-section"
      aria-labelledby="kerala-heading"
    >
      <div className="trade-container kerala-grid">
        {/* Left: Layered Depth Parallax Visuals */}
        <div className="kerala-visuals">
          <div className="kerala-estate-frame">
            <img
              ref={estateImgRef}
              src="/images/kerala-estate.webp"
              alt="High-altitude Kerala spice estate at sunrise with harvesters"
              className="kerala-estate-img"
              loading="lazy"
            />
          </div>

          <div ref={basketCardRef} className="kerala-basket-card">
            <img
              src="/images/kerala-basket.webp"
              alt="Handwoven basket holding cinnamon, whole red chillies, raw turmeric root, black pepper, and green cardamom"
              loading="lazy"
            />
          </div>
        </div>

        {/* Right: Editorial Copy */}
        <div ref={textColRef} className="kerala-copy">
          <p className="trade-eyebrow trade-eyebrow--dark">Kerala to the US</p>
          <h2 id="kerala-heading" className="trade-heading trade-heading--dark">
            Single-Origin Spices, Direct From the Source
          </h2>
          <p className="kerala-intro">
            MASALIQ partners directly with high-altitude Kerala estates to supply freshly harvested, cold-ground Indian spices tailored for US culinary brands, foodservice, and specialty importers. Every lot moves straight from harvest ridge to sealed export pouch without middlemen or stale warehouse storage.
          </p>

          <dl className="origin-list">
            {ORIGINS.map((item) => (
              <div key={item.region} className="origin-row">
                <dt>{item.region}</dt>
                <dd>{item.spice}</dd>
              </div>
            ))}
          </dl>

          <a
            href="#enquire"
            className="btn-obsidian"
            onClick={handleEnquireClick}
          >
            Enquire to Order &rarr;
          </a>
        </div>
      </div>
    </section>
  );
}
