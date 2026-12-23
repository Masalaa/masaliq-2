import { useEffect, useState, type FormEvent } from 'react';
import { submitEnquiry, type TradeEnquiryResult } from '../utils/submitEnquiry';

const SPICE_OPTIONS = [
  'Garam Masala',
  'Turmeric Powder',
  'Chilli Powder',
  'Coriander Powder',
  'Cardamom',
] as const;

const FORMAT_OPTIONS = [
  'Whole / Raw',
  'Cold-Ground Powder',
  'Custom Blend / Private Label',
] as const;

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Select Spices & Specs',
    desc: 'Choose whole raw botanicals or cold-ground powders, target volume, and US destination.',
  },
  {
    num: '02',
    title: 'Tailored Quote & Samples',
    desc: 'Receive custom landed US pricing, lab spec sheets (COA), and evaluation samples within 24 hours.',
  },
  {
    num: '03',
    title: 'Milled to Order & Shipped',
    desc: 'Once confirmed, your lot is freshly milled in Kerala, packed to spec, and shipped directly to the US.',
  },
] as const;

interface SubmittedSummary {
  result: TradeEnquiryResult;
  spices: string[];
  formats: string[];
  company: string;
}

export function TradeEnquirySection() {
  const [selectedSpices, setSelectedSpices] = useState<string[]>(['Garam Masala']);
  const [selectedFormats, setSelectedFormats] = useState<string[]>(['Cold-Ground Powder']);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [summary, setSummary] = useState<SubmittedSummary | null>(null);

  // Listen for "Enquire About This Spice" events from Screen 2's FlavorDetailDrawer
  useEffect(() => {
    const onPreselect = (e: Event) => {
      const spiceName = (e as CustomEvent<string>).detail;
      if (!spiceName) return;
      setSummary(null);
      setSelectedSpices((prev) =>
        prev.includes(spiceName) ? prev : [...prev, spiceName],
      );
    };
    window.addEventListener('masaliq:enquire-spice', onPreselect);
    return () => window.removeEventListener('masaliq:enquire-spice', onPreselect);
  }, []);

  const toggleSpice = (spice: string) => {
    setSelectedSpices((prev) =>
      prev.includes(spice) ? prev.filter((s) => s !== spice) : [...prev, spice],
    );
  };

  const toggleFormat = (fmt: string) => {
    setSelectedFormats((prev) =>
      prev.includes(fmt) ? prev.filter((f) => f !== fmt) : [...prev, fmt],
    );
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');
    const form = e.currentTarget;
    const data = new FormData(form);

    const name = String(data.get('name') ?? '').trim();
    const company = String(data.get('company') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const quantity = String(data.get('quantity') ?? '').trim();
    const destination = String(data.get('destination') ?? '').trim();
    const message = String(data.get('message') ?? '').trim();

    setSubmitting(true);
    const result = await submitEnquiry({
      name,
      company,
      email,
      spices: selectedSpices,
      formats: selectedFormats,
      quantity,
      destination,
      message,
      timestamp: new Date().toISOString(),
    });
    setSubmitting(false);

    if (!result.ok) {
      setErrorMsg(result.error ?? 'Unable to submit enquiry right now.');
      return;
    }

    setSummary({
      result,
      spices: [...selectedSpices],
      formats: [...selectedFormats],
      company,
    });
    form.reset();
  };

  return (
    <section
      id="enquire"
      className="enquire-section"
      aria-labelledby="enquire-heading"
    >
      <div className="trade-container">
        {/* Top Strip: How Trade Orders Work */}
        <ol className="trade-workflow" aria-label="How trade orders work">
          {WORKFLOW_STEPS.map((step) => (
            <li key={step.num} className="trade-workflow__step">
              <span className="trade-workflow__num">{step.num}</span>
              <h3 className="trade-workflow__title">{step.title}</h3>
              <p className="trade-workflow__desc">{step.desc}</p>
            </li>
          ))}
        </ol>

        {/* Centered Narrow Editorial Enquiry Column */}
        <div className="enquire-wrap">
          <header className="enquire-header">
            <p className="trade-eyebrow">Start a Conversation</p>
            <h2 id="enquire-heading" className="trade-heading">
              Enquire to Order
            </h2>
          </header>

          {summary ? (
            <div className="enquire-confirm" role="status" aria-live="polite">
              <p className="enquire-confirm__eyebrow">Enquiry Received</p>
              <h3 className="enquire-confirm__title">
                Reference {summary.result.referenceId}
              </h3>
              <p className="enquire-confirm__body">
                Our Kerala export desk will respond within 24 hours with your quote and sample options.
              </p>

              <dl className="enquire-confirm__grid">
                <div>
                  <dt>Company / Brand</dt>
                  <dd>{summary.company}</dd>
                </div>
                <div>
                  <dt>Selected Spices</dt>
                  <dd>
                    {summary.spices.length > 0
                      ? summary.spices.join(', ')
                      : 'All signature spices'}
                  </dd>
                </div>
                <div>
                  <dt>Format</dt>
                  <dd>
                    {summary.formats.length > 0
                      ? summary.formats.join(', ')
                      : 'To be discussed'}
                  </dd>
                </div>
                <div>
                  <dt>Direct Export Desk</dt>
                  <dd>
                    <a href="mailto:export@masaliqspices.com">
                      export@masaliqspices.com
                    </a>
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                className="btn-outline-gold"
                onClick={() => setSummary(null)}
              >
                Submit Another Enquiry
              </button>
            </div>
          ) : (
            <form className="enquire-form" onSubmit={handleSubmit}>
              {/* Spice Selector Pills (Multi-Select) */}
              <div className="enquire-pill-group">
                <p className="enquire-group-label">Select Spices</p>
                <div className="enquire-pills" role="group" aria-label="Select spices">
                  {SPICE_OPTIONS.map((spice) => {
                    const active = selectedSpices.includes(spice);
                    return (
                      <button
                        key={spice}
                        type="button"
                        aria-pressed={active}
                        className={`enquire-pill${active ? ' is-active' : ''}`}
                        onClick={() => toggleSpice(spice)}
                      >
                        {spice}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Format Selector Pills (Multi-Select) */}
              <div className="enquire-pill-group">
                <p className="enquire-group-label">Preferred Format</p>
                <div className="enquire-pills" role="group" aria-label="Preferred format">
                  {FORMAT_OPTIONS.map((fmt) => {
                    const active = selectedFormats.includes(fmt);
                    return (
                      <button
                        key={fmt}
                        type="button"
                        aria-pressed={active}
                        className={`enquire-pill${active ? ' is-active' : ''}`}
                        onClick={() => toggleFormat(fmt)}
                      >
                        {fmt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hairline Underline Inputs */}
              <div className="enquire-fields">
                <div className="u-field">
                  <label htmlFor="enq-name">Full Name *</label>
                  <input id="enq-name" name="name" type="text" required autoComplete="name" />
                </div>

                <div className="u-field">
                  <label htmlFor="enq-company">Company / Brand Name *</label>
                  <input id="enq-company" name="company" type="text" required autoComplete="organization" />
                </div>

                <div className="u-field">
                  <label htmlFor="enq-email">Work Email *</label>
                  <input id="enq-email" name="email" type="email" required autoComplete="email" />
                </div>

                <div className="u-field">
                  <label htmlFor="enq-qty">Estimated Quantity / Volume</label>
                  <input
                    id="enq-qty"
                    name="quantity"
                    type="text"
                    placeholder="e.g., 50 kg trial lot, 500 kg, 1 FCL"
                  />
                </div>

                <div className="u-field u-field--full">
                  <label htmlFor="enq-dest">US Destination / Port</label>
                  <input
                    id="enq-dest"
                    name="destination"
                    type="text"
                    placeholder="e.g., New York, NJ, Los Angeles"
                  />
                </div>

                <div className="u-field u-field--full">
                  <label htmlFor="enq-msg">Custom Specs or Message</label>
                  <textarea
                    id="enq-msg"
                    name="message"
                    rows={3}
                    placeholder="Mesh size, packaging preference, or target timeline"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="enquire-error" role="alert">
                  {errorMsg}
                </p>
              )}

              <div className="enquire-submit-row">
                <button type="submit" className="btn-gold" disabled={submitting}>
                  {submitting ? 'Sending Enquiry…' : 'Enquire to Order →'}
                </button>
                <p className="enquire-fallback">
                  Or email{' '}
                  <a href="mailto:export@masaliqspices.com">
                    export@masaliqspices.com
                  </a>
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
