export interface ProductItem {
  id: string;
  name: string;
  packTagline: string;
  description: string;
  placeholderMeta: string;
  accentColor: string;
}

export interface NavItem {
  id: string;
  label: string;
  href: string;
}

export const SITE_CONTENT = {
  brand: {
    name: 'MASALIQ',
    subtitle: 'The Art of Indian Flavour',
    tagline: 'From the spice gardens of Kerala… to your kitchen',
    pageTitle: 'MASALIQ — The Art of Indian Flavour',
    metaDescription:
      'MASALIQ Indian spice blends and whole spices. Scroll through our visual showcase featuring Turmeric Powder, Chilli Powder, Garam Masala, Coriander Powder, and Cardamom.',
  },
  accessibility: {
    skipToContent: 'Skip to products',
    heroHeading: 'MASALIQ — The Art of Indian Flavour',
    canvasAriaLabel:
      'Scroll-driven showcase of five MASALIQ spice pouches—Turmeric Powder, Chilli Powder, Garam Masala, Coriander Powder, and Cardamom—revealed through a glowing golden ring, floating whole spices, embers, and mist before settling beneath the gold MASALIQ logo and tagline.',
    reducedMotionAlt:
      'Five MASALIQ spice pouches arranged behind bowls of turmeric powder, chilli powder, garam masala, whole coriander seeds, and green cardamom pods beneath the gold MASALIQ logo and tagline.',
    navAriaLabel: 'Primary',
  },
  hero: {
    scrollPrompt: 'Scroll to explore',
    reducedMotionNote:
      'Static view shown to respect your reduced-motion preference.',
  },
  nav: [
    { id: 'home', label: 'Home', href: '#home' },
    { id: 'products', label: 'Products', href: '#products' },
    { id: 'about', label: 'About', href: '#about' },
    { id: 'contact', label: 'Contact', href: '#contact' },
  ] satisfies NavItem[],
  products: {
    eyebrow: 'Collection',
    heading: 'Signature Spices',
    intro:
      '[Placeholder: Add a concise introduction to the MASALIQ range for US customers—such as grind freshness, pack sizes, and availability.]',
    placeholderNotice:
      'Placeholder catalog cards — no prices, weights, certifications, or shipping details have been added yet.',
    items: [
      {
        id: 'turmeric-powder',
        name: 'Turmeric Powder',
        packTagline: 'Pure & Natural',
        description:
          '[Placeholder: Describe origin, aroma, culinary uses, and net weight for Turmeric Powder.]',
        placeholderMeta: '[Placeholder: Pack size · Price · SKU]',
        accentColor: '#d99e26',
      },
      {
        id: 'chilli-powder',
        name: 'Chilli Powder',
        packTagline: 'Rich & Spicy',
        description:
          '[Placeholder: Describe heat level, color profile, culinary uses, and net weight for Chilli Powder.]',
        placeholderMeta: '[Placeholder: Pack size · Price · SKU]',
        accentColor: '#b83b27',
      },
      {
        id: 'garam-masala',
        name: 'Garam Masala',
        packTagline: 'Authentic Blend',
        description:
          '[Placeholder: List blend ingredients, tasting notes, culinary uses, and net weight for Garam Masala.]',
        placeholderMeta: '[Placeholder: Pack size · Price · SKU]',
        accentColor: '#a67542',
      },
      {
        id: 'coriander-powder',
        name: 'Coriander Powder',
        packTagline: 'Aromatic & Fresh',
        description:
          '[Placeholder: Describe aroma, grind texture, culinary uses, and net weight for Coriander Powder.]',
        placeholderMeta: '[Placeholder: Pack size · Price · SKU]',
        accentColor: '#a8925e',
      },
      {
        id: 'cardamom',
        name: 'Cardamom',
        packTagline: 'Premium Spices',
        description:
          '[Placeholder: Describe pod grade, aroma notes, culinary uses, and net weight for Cardamom.]',
        placeholderMeta: '[Placeholder: Pack size · Price · SKU]',
        accentColor: '#6d8a4b',
      },
    ] satisfies ProductItem[],
  },
  about: {
    eyebrow: 'Our Story',
    heading: 'About MASALIQ',
    paragraphs: [
      '[Placeholder: Share the founding story of MASALIQ and how the brand connects Kerala spice traditions with US home kitchens.]',
      '[Placeholder: Describe sourcing partnerships, milling practices, and packaging standards once verified and ready to publish.]',
    ],
    highlights: [
      {
        label: 'Origin',
        value: '[Placeholder: Add verified sourcing region(s)]',
      },
      {
        label: 'Availability',
        value: '[Placeholder: Add US retail, grocery, or online channels]',
      },
      {
        label: 'Quality Standards',
        value: '[Placeholder: Add verified testing or certification details]',
      },
    ],
  },
  contact: {
    eyebrow: 'Get in Touch',
    heading: 'Contact',
    intro:
      '[Placeholder: Add customer support, wholesale, or distribution contact instructions for US visitors.]',
    details: [
      {
        label: 'Email',
        value: '[Placeholder: hello@example.com]',
      },
      {
        label: 'Phone',
        value: '[Placeholder: +1 (000) 000-0000]',
      },
      {
        label: 'Address',
        value: '[Placeholder: Street address, City, State, ZIP]',
      },
      {
        label: 'Hours',
        value: '[Placeholder: Business hours and time zone]',
      },
    ],
    form: {
      heading: 'Inquiry Form',
      note: 'Placeholder form only — messages are not sent until connected to a form endpoint or backend.',
      nameLabel: 'Full name',
      emailLabel: 'Email address',
      messageLabel: 'Message',
      submitLabel: 'Send inquiry',
      previewConfirmation:
        'Form preview only: no message was transmitted. Connect this form to your preferred endpoint before launch.',
    },
  },
  footer: {
    note: '[Placeholder: Legal entity name, trademark notice, and privacy policy link]',
  },
} as const;
