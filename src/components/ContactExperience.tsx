import { useState, type FormEvent } from 'react';

type ContactMode = 'support' | 'wholesale';

const FAQS = [
  {
    q: 'How fast do orders ship across the United States?',
    a: 'All orders are packed within 1–2 business days and shipped nationwide across the US via tracked ground delivery. Orders of $45 or more qualify for Free US Shipping.',
  },
  {
    q: 'What is the shelf life of MASALIQ spices?',
    a: 'Sealed in light-blocking matte pouches with zip locks, our small-batch spices retain peak aroma and vibrancy for up to 18 months when stored in a cool, dry pantry.',
  },
  {
    q: 'Are your spices allergen-free and free of fillers?',
    a: 'Every MASALIQ pouch contains 100% pure whole or stone-ground spices — zero artificial colours, anti-caking agents, starches, or added salt. Packed in a dedicated spice facility free of common tree nuts and gluten.',
  },
] as const;

export function ContactExperience() {
  const [mode, setMode] = useState<ContactMode>('support');
  const [submitted, setSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState<number>(0);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    e.currentTarget.reset();
  };

  return (
    <div className="contact-page">
      <section className="contact-hero">
        <div className="page-container">
          <p className="page-eyebrow">Support &amp; Partnerships</p>
          <h1 className="page-title">Let’s Talk Flavour</h1>
          <p className="contact-hero__lead">
            Whether you’re cooking at home, stocking a specialty market, or sourcing small-batch Kerala spices for a culinary kitchen — we’d love to hear from you.
          </p>

          <div className="mode-toggle" role="tablist" aria-label="Inquiry type">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'support'}
              className={`mode-toggle__btn${mode === 'support' ? ' is-active' : ''}`}
              onClick={() => {
                setMode('support');
                setSubmitted(false);
              }}
            >
              Customer Support
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'wholesale'}
              className={`mode-toggle__btn${mode === 'wholesale' ? ' is-active' : ''}`}
              onClick={() => {
                setMode('wholesale');
                setSubmitted(false);
              }}
            >
              US Wholesale &amp; Chefs
            </button>
          </div>
        </div>
      </section>

      <section className="contact-main">
        <div className="page-container contact-grid">
          <div className="contact-cards">
            <div className="info-card">
              <p className="info-card__label">Email</p>
              <p className="info-card__value">hello@masaliqspices.com</p>
            </div>
            <div className="info-card">
              <p className="info-card__label">Hours</p>
              <p className="info-card__value">Mon&ndash;Fri, 9:00 AM &ndash; 6:00 PM EST</p>
            </div>
            <div className="info-card">
              <p className="info-card__label">Shipping</p>
              <p className="info-card__value">Nationwide US Shipping (Free on $45+)</p>
            </div>
            <div className="info-card">
              <p className="info-card__label">
                {mode === 'wholesale' ? 'Trade Program' : 'Origin'}
              </p>
              <p className="info-card__value">
                {mode === 'wholesale'
                  ? 'Custom bulk bags & retail displays for US grocers, cafés, and chefs.'
                  : 'Small-batch roasted in Kerala & sealed fresh for US kitchens.'}
              </p>
            </div>
          </div>

          <form className="inquiry-card" onSubmit={handleSubmit}>
            <h2 className="inquiry-card__title">
              {mode === 'wholesale'
                ? 'Request Wholesale Pricing'
                : 'Send Us a Message'}
            </h2>
            <p className="inquiry-card__sub">
              {mode === 'wholesale'
                ? 'Tell us about your store or restaurant and our trade desk will reply within one business day.'
                : 'Questions about an order, recipe pairing, or gift box? Drop us a note below.'}
            </p>

            <div className="form-field">
              <label htmlFor="c-name">Full name</label>
              <input id="c-name" name="name" type="text" required autoComplete="name" />
            </div>

            <div className="form-field">
              <label htmlFor="c-email">Email address</label>
              <input id="c-email" name="email" type="email" required autoComplete="email" />
            </div>

            {mode === 'wholesale' && (
              <div className="form-field">
                <label htmlFor="c-business">Restaurant or store name</label>
                <input id="c-business" name="business" type="text" required />
              </div>
            )}

            <div className="form-field">
              <label htmlFor="c-message">Message</label>
              <textarea id="c-message" name="message" rows={4} required />
            </div>

            <button type="submit" className="btn-gold btn-gold--full">
              {mode === 'wholesale' ? 'Submit Wholesale Inquiry' : 'Send Inquiry'}
            </button>

            {submitted && (
              <p className="inquiry-toast" role="status" aria-live="polite">
                Thank you &mdash; your{' '}
                {mode === 'wholesale' ? 'wholesale ' : ''}inquiry has been received. Our team will respond within one business day.
              </p>
            )}
          </form>
        </div>
      </section>

      <section className="faq-section ivory-band">
        <div className="page-container faq-wrap">
          <p className="page-eyebrow page-eyebrow--dark">Good to Know</p>
          <h2 className="section-title-serif section-title-serif--dark">
            Frequently Asked Questions
          </h2>

          <div className="faq-list">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className={`faq-item${isOpen ? ' is-open' : ''}`}>
                  <button
                    type="button"
                    className="faq-item__trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <span className="faq-item__icon" aria-hidden="true">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && <p className="faq-item__answer">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
