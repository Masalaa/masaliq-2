import { useState, type FormEvent } from 'react';
import { SITE_CONTENT } from '../content/siteContent';

export function Sections() {
  const [formNotice, setFormNotice] = useState<string>('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormNotice(SITE_CONTENT.contact.form.previewConfirmation);
  };

  return (
    <>
      <section id="products" className="content-section section-products">
        <div className="container">
          <p className="section-eyebrow">{SITE_CONTENT.products.eyebrow}</p>
          <h2 className="section-heading" id="products-heading" tabIndex={-1}>
            {SITE_CONTENT.products.heading}
          </h2>
          <p className="section-intro">{SITE_CONTENT.products.intro}</p>
          <p className="placeholder-banner">{SITE_CONTENT.products.placeholderNotice}</p>

          <ul className="product-grid" role="list">
            {SITE_CONTENT.products.items.map((product) => (
              <li
                key={product.id}
                className="product-card"
                style={{ '--spice-accent': product.accentColor } as React.CSSProperties}
              >
                <div className="product-card__bar" aria-hidden="true" />
                <h3 className="product-card__title">{product.name}</h3>
                <p className="product-card__tagline">{product.packTagline}</p>
                <p className="product-card__desc">{product.description}</p>
                <p className="product-card__meta">{product.placeholderMeta}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="about" className="content-section section-about">
        <div className="container about-layout">
          <div className="about-copy">
            <p className="section-eyebrow">{SITE_CONTENT.about.eyebrow}</p>
            <h2 className="section-heading">{SITE_CONTENT.about.heading}</h2>
            {SITE_CONTENT.about.paragraphs.map((text, idx) => (
              <p key={idx} className="section-body">
                {text}
              </p>
            ))}
          </div>

          <dl className="about-highlights">
            {SITE_CONTENT.about.highlights.map((item) => (
              <div key={item.label} className="highlight-row">
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="contact" className="content-section section-contact">
        <div className="container contact-layout">
          <div className="contact-info">
            <p className="section-eyebrow">{SITE_CONTENT.contact.eyebrow}</p>
            <h2 className="section-heading">{SITE_CONTENT.contact.heading}</h2>
            <p className="section-intro">{SITE_CONTENT.contact.intro}</p>

            <dl className="contact-list">
              {SITE_CONTENT.contact.details.map((detail) => (
                <div key={detail.label} className="contact-row">
                  <dt>{detail.label}</dt>
                  <dd>{detail.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <form className="contact-form" onSubmit={handleSubmit}>
            <h3 className="contact-form__heading">
              {SITE_CONTENT.contact.form.heading}
            </h3>
            <p className="contact-form__note" id="contact-form-note">
              {SITE_CONTENT.contact.form.note}
            </p>

            <div className="form-field">
              <label htmlFor="contact-name">
                {SITE_CONTENT.contact.form.nameLabel}
              </label>
              <input
                id="contact-name"
                name="name"
                type="text"
                autoComplete="name"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="contact-email">
                {SITE_CONTENT.contact.form.emailLabel}
              </label>
              <input
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="contact-message">
                {SITE_CONTENT.contact.form.messageLabel}
              </label>
              <textarea
                id="contact-message"
                name="message"
                rows={4}
                aria-describedby="contact-form-note"
                required
              />
            </div>

            <button type="submit" className="btn-primary">
              {SITE_CONTENT.contact.form.submitLabel}
            </button>

            {formNotice && (
              <p className="form-status" role="status" aria-live="polite">
                {formNotice}
              </p>
            )}
          </form>
        </div>
      </section>

      <footer className="site-footer">
        <div className="container site-footer__inner">
          <span className="site-footer__brand">{SITE_CONTENT.brand.name}</span>
          <p className="site-footer__note">{SITE_CONTENT.footer.note}</p>
        </div>
      </footer>
    </>
  );
}
