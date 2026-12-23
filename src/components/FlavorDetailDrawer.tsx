import { useEffect } from 'react';
import type { FlavorConfig } from '../content/flavorsData';
import { addToCart } from '../lib/cartStore';

interface FlavorDetailDrawerProps {
  flavor: FlavorConfig | null;
  onClose: () => void;
}

function RatingRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="rating-row">
      <div className="rating-row__meta">
        <span>{label}</span>
        <span>{value} / 5</span>
      </div>
      <div className="rating-row__track" aria-hidden="true">
        <div
          className="rating-row__fill"
          style={{ width: `${(value / 5) * 100}%` }}
        />
      </div>
    </div>
  );
}

export function FlavorDetailDrawer({ flavor, onClose }: FlavorDetailDrawerProps) {
  useEffect(() => {
    if (!flavor) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flavor, onClose]);

  const isOpen = flavor !== null;

  const handleAdd = () => {
    if (!flavor) return;
    addToCart({
      id: flavor.id,
      name: flavor.name,
      variant: flavor.weight,
      price: flavor.price,
      image: flavor.pouchImage,
    });
    onClose();
  };

  return (
    <div
      className={`drawer-root${isOpen ? ' is-open' : ''}`}
      aria-hidden={!isOpen}
      inert={!isOpen ? true : undefined}
    >
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside
        className="drawer-panel detail-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={flavor ? `${flavor.name} details` : 'Spice details'}
        style={
          flavor
            ? ({ '--detail-glow': flavor.glowColor } as React.CSSProperties)
            : undefined
        }
      >
        {flavor && (
          <>
            <header className="drawer-panel__head">
              <div>
                <p className="drawer-panel__eyebrow">{flavor.packBadge}</p>
                <h2 className="drawer-panel__title">{flavor.name}</h2>
              </div>
              <button
                type="button"
                className="drawer-close"
                aria-label="Close quick view"
                onClick={onClose}
              >
                &times;
              </button>
            </header>

            <div className="detail-drawer__body">
              <div className="detail-drawer__visual">
                <div className="detail-drawer__glow" aria-hidden="true" />
                <img src={flavor.pouchImage} alt={`MASALIQ ${flavor.name} pouch`} />
              </div>

              <div className="detail-drawer__price-row">
                <span className="detail-drawer__price">
                  ${flavor.price.toFixed(2)}
                </span>
                <span className="detail-drawer__weight">{flavor.weight}</span>
              </div>

              <p className="detail-drawer__origin">Origin: {flavor.origin}</p>
              <p className="detail-drawer__story">{flavor.story}</p>

              <div className="detail-drawer__ratings">
                <RatingRow label="Heat" value={flavor.notes.heat} />
                <RatingRow label="Aroma" value={flavor.notes.aroma} />
                <RatingRow label="Earthiness" value={flavor.notes.earthiness} />
              </div>

              <div className="detail-drawer__ingredients">
                <p className="detail-drawer__subhead">Key Botanicals</p>
                <div className="detail-drawer__chips">
                  {flavor.ingredients.map((ing) => (
                    <span key={ing.id} className="detail-chip">
                      {ing.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <footer className="detail-drawer__foot">
              <button
                type="button"
                className="btn-gold btn-gold--full"
                onClick={handleAdd}
              >
                Add to Bag &mdash; ${flavor.price.toFixed(2)}
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
