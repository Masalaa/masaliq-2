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
      'MASALIQ brings the warmth of Kerala’s spice gardens directly to modern kitchens across the United States.',
      'Each small-batch blend and whole spice is crafted for vibrant colour, rich aroma, and clean flavour — sealed fresh for everyday cooking and gourmet tables alike.',
    ],
    highlights: [
      {
        label: 'Origin',
        value: 'Kerala, India',
      },
      {
        label: 'Availability',
        value: 'Ships Nationwide Across the US',
      },
      {
        label: 'Collection',
        value: 'Five Signature Small-Batch Spices',
      },
    ],
  },
  contact: {
    eyebrow: 'Get in Touch',
    heading: 'Contact',
    intro:
      'Wholesale inquiries, culinary partnerships, or questions about our small-batch Kerala harvests — we’d love to hear from you.',
    details: [
      {
        label: 'Email',
        value: 'hello@masaliqspices.com',
      },
      {
        label: 'Phone',
        value: '+1 (555) 234-8910',
      },
      {
        label: 'Location',
        value: 'Small-Batch Roasted in Kerala • Distributed Across the US',
      },
      {
        label: 'Hours',
        value: 'Mon – Fri, 9:00 AM – 6:00 PM EST',
      },
    ],
    form: {
      heading: 'Inquiry Form',
      note: 'Send us a message and our team will respond within one business day.',
      nameLabel: 'Full name',
      emailLabel: 'Email address',
      messageLabel: 'Message',
      submitLabel: 'Send inquiry',
      previewConfirmation:
        'Thank you — your inquiry has been received.',
    },
  },
  footer: {
    note: '© 2026 MASALIQ Spices. All rights reserved. Small-batch Indian spices.',
  },
} as const;
