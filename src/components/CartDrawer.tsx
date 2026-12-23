import { useEffect, useState } from 'react';
import {
  FREE_SHIPPING_THRESHOLD,
  clearCart,
  removeFromCart,
  updateCartQty,
  useCart,
  useCartDrawerOpen,
} from '../lib/cartStore';

export function CartDrawer() {
  const { items, itemCount, subtotal } = useCart();
  const [isOpen, setIsOpen] = useCartDrawerOpen();
  const [checkoutDone, setCheckoutDone] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setCheckoutDone(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, setIsOpen]);

  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  const handleCheckout = () => {
    setCheckoutDone(true);
    clearCart();
  };

  return (
    <div
      className={`drawer-root${isOpen ? ' is-open' : ''}`}
      aria-hidden={!isOpen}
      inert={!isOpen ? true : undefined}
    >
      <div
        className="drawer-backdrop"
        onClick={() => setIsOpen(false)}
        aria-hidden="true"
      />
      <aside
        className="drawer-panel cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping bag"
      >
        <header className="drawer-panel__head">
          <div>
            <p className="drawer-panel__eyebrow">Your Bag</p>
            <h2 className="drawer-panel__title">
              MASALIQ Selection ({itemCount})
            </h2>
          </div>
          <button
            type="button"
            className="drawer-close"
            aria-label="Close shopping bag"
            onClick={() => setIsOpen(false)}
          >
            &times;
          </button>
        </header>

        {/* Free US Shipping Progress Bar ($45 threshold) */}
        <div className="cart-shipping">
          <p className="cart-shipping__text">
            {remaining > 0 ? (
              <>
                Add <strong>${remaining.toFixed(2)}</strong> more for{' '}
                <strong>Free US Shipping</strong>
              </>
            ) : (
              <>
                Unlocked: <strong>Free US Shipping</strong> on your order
              </>
            )}
          </p>
          <div className="cart-shipping__track" aria-hidden="true">
            <div
              className="cart-shipping__fill"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="cart-drawer__body">
          {checkoutDone ? (
            <div className="cart-empty cart-checkout-done" role="status">
              <p className="cart-empty__title">Order Preview Confirmed</p>
              <p className="cart-empty__sub">
                Thank you for exploring MASALIQ. Checkout integration will connect here at launch.
              </p>
              <button
                type="button"
                className="btn-gold"
                onClick={() => setIsOpen(false)}
              >
                Continue Browsing
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="cart-empty">
              <p className="cart-empty__title">Your bag is currently empty</p>
              <p className="cart-empty__sub">
                Explore our five small-batch Kerala spices or start with The 5-Spice Signature Box.
              </p>
              <a
                href="/products#signature-box"
                className="btn-gold"
                onClick={() => setIsOpen(false)}
              >
                Shop Signature Box
              </a>
            </div>
          ) : (
            <ul className="cart-list">
              {items.map((item) => (
                <li key={item.id} className="cart-item">
                  <div className="cart-item__thumb">
                    <img src={item.image} alt={item.name} />
                  </div>
                  <div className="cart-item__info">
                    <div className="cart-item__top">
                      <h3 className="cart-item__name">{item.name}</h3>
                      <span className="cart-item__price">
                        ${(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                    <p className="cart-item__variant">{item.variant}</p>
                    <div className="cart-item__actions">
                      <div className="qty-stepper" aria-label={`Quantity for ${item.name}`}>
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => updateCartQty(item.id, -1)}
                        >
                          &minus;
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => updateCartQty(item.id, 1)}
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        className="cart-item__remove"
                        onClick={() => removeFromCart(item.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && !checkoutDone && (
          <footer className="cart-drawer__foot">
            <div className="cart-subtotal">
              <span>Subtotal</span>
              <strong>${subtotal.toFixed(2)}</strong>
            </div>
            <p className="cart-subtotal__note">
              {remaining === 0
                ? 'Free US shipping applied. Taxes calculated at checkout.'
                : 'Flat $5.95 US shipping (free over $45).'}
            </p>
            <button
              type="button"
              className="btn-gold btn-gold--full"
              onClick={handleCheckout}
            >
              Proceed to Checkout Preview
            </button>
          </footer>
        )}
      </aside>
    </div>
  );
}
