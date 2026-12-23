import { useState } from 'react';
import { FLAVORS, SIGNATURE_BOX, type FlavorConfig } from '../content/flavorsData';
import { addToCart } from '../lib/cartStore';
import { FlavorDetailDrawer } from './FlavorDetailDrawer';

type FilterKey = 'all' | 'single-origin' | 'signature-blend';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All Spices' },
  { key: 'single-origin', label: 'Single-Origin' },
  { key: 'signature-blend', label: 'Signature Blends' },
];

function RatingDots({ value, max = 5 }: { value: number; max?: number }) {
  return (
    <span className="spice-dots" aria-hidden="true">
      {Array.from({ length: max }).map((_, i) => (
        <span key={i} className={`spice-dot${i < value ? ' is-on' : ''}`} />
      ))}
    </span>
  );
}

export function ProductsCatalog() {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [purchaseMode, setPurchaseMode] = useState<'onetime' | 'subscribe'>('onetime');
  const [quickViewFlavor, setQuickViewFlavor] = useState<FlavorConfig | null>(null);

  const boxPrice =
    purchaseMode === 'subscribe'
      ? SIGNATURE_BOX.subscribePrice
      : SIGNATURE_BOX.oneTimePrice;

  const visibleFlavors =
    filter === 'all' ? FLAVORS : FLAVORS.filter((f) => f.category === filter);

  const handleAddBox = () => {
    addToCart({
      id: `${SIGNATURE_BOX.id}-${purchaseMode}`,
      name: SIGNATURE_BOX.name,
      variant:
        purchaseMode === 'subscribe'
          ? 'Subscribe & Save 15% (Monthly)'
          : 'One-Time Purchase',
      price: boxPrice,
      image: SIGNATURE_BOX.image,
    });
  };

  const handleAddSingle = (flavor: FlavorConfig) => {
    addToCart({
      id: flavor.id,
      name: flavor.name,
      variant: flavor.weight,
      price: flavor.price,
      image: flavor.pouchImage,
    });
  };

  return (
    <div className="products-page">
      {/* Hero: The 5-Spice Signature Tasting Box */}
      <section id="signature-box" className="box-hero">
        <div className="page-container box-hero__grid">
          <div className="box-hero__media">
            <div className="box-hero__glow" aria-hidden="true" />
            <div className="box-hero__fan">
              {FLAVORS.map((f, idx) => (
                <img
                  key={f.id}
                  src={f.pouchImage}
                  alt={`MASALIQ ${f.name} pouch`}
                  className={`box-hero__pouch box-hero__pouch--${idx}`}
                />
              ))}
            </div>
          </div>

          <div className="box-hero__content">
            <p className="page-eyebrow">Curated Tasting Set</p>
            <h1 className="page-title">{SIGNATURE_BOX.name}</h1>
            <p className="box-hero__desc">{SIGNATURE_BOX.description}</p>
            <p className="box-hero__meta">
              {SIGNATURE_BOX.weight} &bull;{' '}
              <span className="gold-text">Free US Shipping on Orders $45+</span>
            </p>

            {/* One-Time vs Subscribe & Save Toggle */}
            <div className="purchase-toggle" role="radiogroup" aria-label="Purchase option">
              <button
                type="button"
                role="radio"
                aria-checked={purchaseMode === 'onetime'}
                className={`purchase-option${purchaseMode === 'onetime' ? ' is-selected' : ''}`}
                onClick={() => setPurchaseMode('onetime')}
              >
                <span className="purchase-option__label">One-Time Purchase</span>
                <span className="purchase-option__price">
                  ${SIGNATURE_BOX.oneTimePrice.toFixed(2)}
                </span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={purchaseMode === 'subscribe'}
                className={`purchase-option${purchaseMode === 'subscribe' ? ' is-selected' : ''}`}
                onClick={() => setPurchaseMode('subscribe')}
              >
                <span className="purchase-option__label">
                  Subscribe &amp; Save 15%
                </span>
                <span className="purchase-option__price">
                  ${SIGNATURE_BOX.subscribePrice.toFixed(2)}
                </span>
              </button>
            </div>

            <div className="box-hero__actions">
              <button type="button" className="btn-gold" onClick={handleAddBox}>
                Add Signature Box &mdash; ${boxPrice.toFixed(2)}
              </button>
              <p className="box-hero__guarantee">
                Small-batch roasted in Kerala &bull; Ships nationwide across the US
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Filterable Individual Spices Grid */}
      <section className="catalog-section">
        <div className="page-container">
          <div className="catalog-head">
            <div>
              <p className="page-eyebrow">Individual Pouches</p>
              <h2 className="section-title-serif">Build Your Pantry</h2>
            </div>

            <div className="filter-pills" role="tablist" aria-label="Filter spices">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.key}
                  className={`filter-pill${filter === f.key ? ' is-active' : ''}`}
                  onClick={() => setFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="shop-grid">
            {visibleFlavors.map((flavor) => (
              <article
                key={flavor.id}
                className="shop-card"
                style={{ '--card-glow': flavor.glowColor } as React.CSSProperties}
              >
                <div className="shop-card__media">
                  <div className="shop-card__glow" aria-hidden="true" />
                  <img
                    src={flavor.pouchImage}
                    alt={`MASALIQ ${flavor.name} pouch`}
                    loading="lazy"
                  />
                  <span className="shop-card__badge">
                    {flavor.category === 'signature-blend'
                      ? 'Signature Blend'
                      : 'Single-Origin'}
                  </span>
                </div>

                <div className="shop-card__body">
                  <div className="shop-card__top">
                    <h3 className="shop-card__title">{flavor.name}</h3>
                    <span className="shop-card__price">
                      ${flavor.price.toFixed(2)}
                    </span>
                  </div>
                  <p className="shop-card__tagline">
                    {flavor.tagline} &bull; {flavor.weight}
                  </p>

                  <div className="shop-card__meters">
                    <div className="shop-meter">
                      <span>Heat</span>
                      <RatingDots value={flavor.notes.heat} />
                    </div>
                    <div className="shop-meter">
                      <span>Aroma</span>
                      <RatingDots value={flavor.notes.aroma} />
                    </div>
                  </div>

                  <div className="shop-card__actions">
                    <button
                      type="button"
                      className="btn-gold shop-card__add"
                      onClick={() => handleAddSingle(flavor)}
                    >
                      Add to Bag
                    </button>
                    <button
                      type="button"
                      className="btn-outline-gold"
                      onClick={() => setQuickViewFlavor(flavor)}
                    >
                      Quick View
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <FlavorDetailDrawer
        flavor={quickViewFlavor}
        onClose={() => setQuickViewFlavor(null)}
      />
    </div>
  );
}
