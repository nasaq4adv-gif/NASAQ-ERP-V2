import { ServiceType } from './types';

export const SERVICE_LABELS: Record<ServiceType, string> = {
  PAPER_PRINTS: 'مطبوعات ورقية',
  STICKERS: 'استكرات',
  STICKER_PRINT_CUT: 'استكر أبيض (طباعة وقص)',
  BANNER: 'بنر (طباعة بنر)',
  STANDS: 'استاندات',
  ACRYLIC: 'أكريلك (لوحات إرشادية)',
  TROPHIES: 'دروع',
  FOREX_CUBES: 'مكعبات فوريكس',
  LUMINOUS_BOXES: 'بوكسات أكريلك مضيئة',
  THREE_D_LETTERS: 'حروف بارزة',
  PAPER_CUPS: 'أكواب ورقية',
  PAPER_BOXES: 'بوكسات ورقية',
  UV_DTF: 'طباعة UV أو DTF',
  OTHER: 'خدمة أخرى'
};

export const STICKER_TYPES = [
  'استكر شفاف',
  'استكر أبيض',
  'استكر مخرم',
  'استكر ألماني',
  'استكر كوري'
];

export const STAND_TYPES = [
  'رول أب',
  'بوب أب',
  'لاما',
  'استاند X',
  'أخرى'
];

export const THREE_D_LETTER_TYPES = [
  'أكريلك زنكور',
  'استيل',
  'أكريلك فقط'
];

export const LEDGER_TYPE_LABELS = {
  salary_payment: 'صرف راتب',
  deduction: 'خصم',
  advance: 'سلفة',
  bonus: 'حافز'
};
