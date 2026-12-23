const ORIGINS = [
  { region: 'Idukki', spice: 'Green Cardamom' },
  { region: 'Wayanad', spice: 'Alleppey Turmeric & Black Pepper' },
  { region: 'Guntur & Byadgi', spice: 'Whole & Ground Red Chillies' },
  { region: 'Malabar', spice: 'Garam Masala Botanicals' },
  { region: 'Rajasthan & Kerala', spice: 'Aromatic Coriander' },
] as const;

export function KeralaToUsSection() {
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
      className="kerala-section"
      aria-labelledby="kerala-heading"
    >
      <div className="trade-container kerala-grid">
        {/* Left: True Stationary Fixed-Canvas Window Reveal */}
        <div className="kerala-visuals">
          <div className="kerala-estate-frame">
            {/* Fixed stationary canvas revealed purely by the scrolling clipped frame */}
            <img
              src="/images/kerala-estate.webp"
              alt="High-altitude Kerala spice estate at sunrise with harvesters"
              className="kerala-estate-canvas"
              loading="eager"
              decoding="async"
            />
          </div>

          <div className="kerala-basket-card">
            <img
              src="/images/kerala-basket.webp"
              alt="Handwoven basket holding cinnamon, whole red chillies, raw turmeric root, black pepper, and green cardamom"
              loading="lazy"
            />
          </div>
        </div>

        {/* Right: Clean Editorial Copy */}
        <div className="kerala-copy">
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
