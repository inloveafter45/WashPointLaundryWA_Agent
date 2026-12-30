export type OrderStatus =
  | 'Received'
  | 'In Washing'
  | 'Ironing'
  | 'Ready for Delivery'
  | 'Out for Delivery';

export type RecordKind = 'pickup' | 'lead' | 'order_query';

export interface LaundryOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  itemsSummary: string;
  amountInr: number;
  status: OrderStatus;
  receivedDate: string;
  expectedDelivery: string;
  express: boolean;
  notes?: string;
}

export interface PickupBooking {
  id: string;
  bookingRef: string;
  customerName: string;
  phone: string;
  address: string;
  pickupDate: string;
  pickupTimeSlot: string;
  servicesSummary: string;
  offerApplied?: string;
  source: 'voice_call' | 'web_form';
  createdAt: string;
  status: 'Scheduled' | 'Driver Assigned' | 'Picked Up' | 'Completed';
}

export interface LeadRecord {
  id: string;
  customerName: string;
  phone: string;
  area?: string;
  serviceInterest: string;
  notes?: string;
  sendWhatsAppRateCard: boolean;
  source: 'voice_call' | 'web_form';
  createdAt: string;
}

export interface OrderQueryLog {
  id: string;
  customerName: string;
  phone: string;
  orderNumber?: string;
  issueType: 'status_check' | 'delayed_order' | 'missing_item' | 'damaged_item' | 'other';
  resolvedStatus?: string;
  notes?: string;
  escalatedToManager: boolean;
  createdAt: string;
}

export interface DeskSnapshot {
  orders: LaundryOrder[];
  pickups: PickupBooking[];
  leads: LeadRecord[];
  queries: OrderQueryLog[];
}

export interface ServiceRateItem {
  id: string;
  category: 'Wash & Fold' | 'Ironing' | 'Dry Cleaning' | 'Home & Shoe Care';
  name: string;
  priceLabel: string;
  unit: string;
  turnaround: string;
  note: string;
}

export const SERVICE_AREAS = [
  'Waghbil',
  'Hiranandani Estate',
  'Kavesar',
  'Balkum',
  'Patlipada',
  'Manpada',
  'Bramhand',
] as const;

export const ORDER_STATUS_STEPS: OrderStatus[] = [
  'Received',
  'In Washing',
  'Ironing',
  'Ready for Delivery',
  'Out for Delivery',
];

export interface NewYearOffer {
  number: number;
  service: string;
  allowance: string;
  monthlyPriceInr: number;
  monthlyPriceLabel: string;
  valueNote: string;
  freePickupIncluded: boolean;
  eligibleGarments: string;
  category: 'Dry Ironing' | 'Steam Ironing' | 'Wash & Dry Ironing' | 'Wash & Steam Ironing' | 'Laundry by KG';
}

export const NEW_YEAR_OFFERS: NewYearOffer[] = [
  {
    number: 1,
    service: 'Dry Ironing',
    allowance: 'Upto 50 clothes / month',
    monthlyPriceInr: 399,
    monthlyPriceLabel: '₹399',
    valueNote: '₹8 per cloth',
    freePickupIncluded: false,
    eligibleGarments: 'Shirt, t-shirt, pant, jeans, regular kurta, pyjama, dupatta',
    category: 'Dry Ironing',
  },
  {
    number: 2,
    service: 'Dry Ironing',
    allowance: 'Upto 100 clothes / month',
    monthlyPriceInr: 749,
    monthlyPriceLabel: '₹749',
    valueNote: '₹7.5 per cloth',
    freePickupIncluded: false,
    eligibleGarments: 'Shirt, t-shirt, pant, jeans, regular kurta, pyjama, dupatta',
    category: 'Dry Ironing',
  },
  {
    number: 3,
    service: 'Steam Ironing',
    allowance: 'Upto 50 clothes / month',
    monthlyPriceInr: 1299,
    monthlyPriceLabel: '₹1,299',
    valueNote: '27% OFF on rate card',
    freePickupIncluded: true,
    eligibleGarments: 'Shirt, t-shirt, pant, jeans, regular kurta, pyjama, dupatta, saree, blouse',
    category: 'Steam Ironing',
  },
  {
    number: 4,
    service: 'Steam Ironing',
    allowance: 'Upto 100 clothes / month',
    monthlyPriceInr: 2199,
    monthlyPriceLabel: '₹2,199',
    valueNote: '38% OFF on rate card',
    freePickupIncluded: true,
    eligibleGarments: 'Shirt, t-shirt, pant, jeans, regular kurta, pyjama, dupatta, saree, blouse',
    category: 'Steam Ironing',
  },
  {
    number: 5,
    service: 'Wash & Dry Ironing',
    allowance: 'Upto 50 clothes / month',
    monthlyPriceInr: 1049,
    monthlyPriceLabel: '₹1,049',
    valueNote: '24% OFF on rate card',
    freePickupIncluded: false,
    eligibleGarments: 'Shirt, t-shirt, pant, jeans, regular kurta, pyjama, dupatta',
    category: 'Wash & Dry Ironing',
  },
  {
    number: 6,
    service: 'Wash & Dry Ironing',
    allowance: 'Upto 100 clothes / month',
    monthlyPriceInr: 1799,
    monthlyPriceLabel: '₹1,799',
    valueNote: '35% OFF on rate card',
    freePickupIncluded: false,
    eligibleGarments: 'Shirt, t-shirt, pant, jeans, regular kurta, pyjama, dupatta',
    category: 'Wash & Dry Ironing',
  },
  {
    number: 7,
    service: 'Wash & Steam Ironing',
    allowance: 'Upto 50 clothes / month',
    monthlyPriceInr: 2099,
    monthlyPriceLabel: '₹2,099',
    valueNote: '26% OFF on rate card',
    freePickupIncluded: true,
    eligibleGarments: 'Shirt, t-shirt, pant, jeans, regular kurta, pyjama, dupatta, saree, blouse',
    category: 'Wash & Steam Ironing',
  },
  {
    number: 8,
    service: 'Wash & Steam Ironing',
    allowance: 'Upto 100 clothes / month',
    monthlyPriceInr: 3499,
    monthlyPriceLabel: '₹3,499',
    valueNote: '39% OFF on rate card',
    freePickupIncluded: true,
    eligibleGarments: 'Shirt, t-shirt, pant, jeans, regular kurta, pyjama, dupatta, saree, blouse',
    category: 'Wash & Steam Ironing',
  },
  {
    number: 9,
    service: 'Laundry by KG – Wash & Fold',
    allowance: 'Upto 15 Kg / month',
    monthlyPriceInr: 1485,
    monthlyPriceLabel: '₹1,485',
    valueNote: '₹99 per KG',
    freePickupIncluded: false,
    eligibleGarments:
      'Shirt, t-shirt, pant, jeans, regular kurta, pyjama, dupatta, innerwear, socks, vest, bedsheet, pillow cover, towel',
    category: 'Laundry by KG',
  },
  {
    number: 10,
    service: 'Laundry by KG – Wash & Iron',
    allowance: 'Upto 15 Kg / month',
    monthlyPriceInr: 2385,
    monthlyPriceLabel: '₹2,385',
    valueNote: '₹159 per KG',
    freePickupIncluded: false,
    eligibleGarments:
      'Shirt, t-shirt, pant, jeans, regular kurta, pyjama, dupatta, innerwear, socks, vest, bedsheet, pillow cover, towel',
    category: 'Laundry by KG',
  },
];

export const OFFER_CAVEATS = [
  'Free Pickup/Delivery is NOT available for Offer No. 1, 2, 5, 6, 9, and 10. Optional pickup & delivery costs an extra ₹299 per month.',
  'Offer No. 1, 2, 5, and 6 apply only to: shirt, t-shirt, pant, jeans, regular kurta, pyjama, and dupatta.',
  'Offer No. 9 and 10 apply only to: shirt, t-shirt, pant, jeans, regular kurta, pyjama, dupatta, innerwear, socks, vest, bedsheet, pillow cover, and towel.',
  'Offer No. 3, 4, 7, and 8 apply only to: shirt, t-shirt, pant, jeans, regular kurta, pyjama, dupatta, saree, and blouse.',
  'Other garments included in the above offers are charged as per the actual rate card. No other offers are currently running.',
] as const;

export const BUSINESS_INFO = {
  name: 'Wash Point Laundry',
  location: 'Shop 16, Vijay Orovia, Kavesar, Waghbil Thane West 400615',
  hours: '10:00 AM to 7:00 PM',
  pickupHours: '9:00 AM to 9:30 AM (for Piramal Vaikunth society). Between 10.30 AM and 6.30 PM for other societies subject to schedule availability',
  closedDay: 'Closed Mondays',
  regularTurnaround: '24 to 48 hours',
  specialtyTurnaround: '3 to 5 days',
  expressCharge: '50% extra (24-hour delivery)',
  freePickupMin: 299,
  newYearOfferLine: '10 Monthly New Year Plans starting at ₹399/month',
  newYearOfferSecondary: 'Up to 39% off on rate card',
  offerValidity: 'Valid till January 31, 2027',
};

export const SERVICE_RATES: ServiceRateItem[] = [
  {
    id: 'dry-iron',
    category: 'Ironing',
    name: 'Dry Ironing',
    priceLabel: '₹8',
    unit: 'per piece',
    turnaround: '24–48 hrs',
    note: 'Starting rate; depends on garment type.',
  },
  {
    id: 'steam-iron',
    category: 'Ironing',
    name: 'Steam Ironing',
    priceLabel: '₹15',
    unit: 'per piece',
    turnaround: '24–48 hrs',
    note: 'Starting rate; crisp finishing for shirts, kurtas, and sarees.',
  },
  {
    id: 'wash-fold',
    category: 'Wash & Fold',
    name: 'Wash & Fold',
    priceLabel: '₹20',
    unit: 'per piece',
    turnaround: '24–48 hrs',
    note: 'Starting rate; depends on the garment.',
  },
  {
    id: 'wash-dry-iron',
    category: 'Wash & Fold',
    name: 'Wash & Dry Iron',
    priceLabel: '₹28',
    unit: 'per piece',
    turnaround: '24–48 hrs',
    note: 'Starting rate; depends on the garment.',
  },
  {
    id: 'wash-steam-iron',
    category: 'Wash & Fold',
    name: 'Wash & Steam Iron',
    priceLabel: '₹35',
    unit: 'per piece',
    turnaround: '24–48 hrs',
    note: 'Starting rate; depends on the garment.',
  },
  {
    id: 'laundry-kg',
    category: 'Wash & Fold',
    name: 'Laundry By KG',
    priceLabel: '₹99',
    unit: 'per kg',
    turnaround: '24–48 hrs',
    note: 'Minimum 3 kg load. Ideal for everyday family laundry.',
  },
  {
    id: 'dc-shirt',
    category: 'Dry Cleaning',
    name: 'Shirts (Dry Clean)',
    priceLabel: '₹149',
    unit: 'per piece',
    turnaround: '3–5 days',
    note: 'Collar care and solvent cleaning for office and dress shirts.',
  },
  {
    id: 'dc-trousers',
    category: 'Dry Cleaning',
    name: 'Trousers (Dry Clean)',
    priceLabel: '₹149',
    unit: 'per piece',
    turnaround: '3–5 days',
    note: 'Formal trousers, chinos, and wool blends.',
  },
  {
    id: 'dc-saree',
    category: 'Dry Cleaning',
    name: 'Sarees (Dry Clean)',
    priceLabel: '₹299+',
    unit: 'per piece',
    turnaround: '3–5 days',
    note: 'Silk, Paithani, embroidered, and festive sarees inspected at pickup.',
  },
  {
    id: 'dc-suit',
    category: 'Dry Cleaning',
    name: 'Suits (Dry Clean)',
    priceLabel: '₹399+',
    unit: 'per set',
    turnaround: '3–5 days',
    note: 'Two-piece and three-piece blazers and formal suits.',
  },
  {
    id: 'curtains',
    category: 'Home & Shoe Care',
    name: 'Curtains Cleaning',
    priceLabel: '₹500',
    unit: 'per panel',
    turnaround: '3–5 days',
    note: 'Starting rate; depends on panel size and fabric material.',
  },
  {
    id: 'carpets',
    category: 'Home & Shoe Care',
    name: 'Carpet Cleaning',
    priceLabel: '₹25',
    unit: 'per sq. ft.',
    turnaround: '3–5 days',
    note: 'Starting rate; depends on rug thickness and weave.',
  },
  {
    id: 'shoes',
    category: 'Home & Shoe Care',
    name: 'Shoe Cleaning',
    priceLabel: '₹399',
    unit: 'per pair',
    turnaround: '3–5 days',
    note: 'Deep cleaning for sneakers, canvas, and everyday footwear.',
  },
];

export const PRIYA_VOICE_OPTIONS = [
  { id: 'Kore', label: 'Kore (Warm & Clear)' },
  { id: 'Zephyr', label: 'Zephyr (Bright & Friendly)' },
  { id: 'Aoede', label: 'Aoede (Soft & Polite)' },
  { id: 'Leda', label: 'Leda (Youthful & Calm)' },
] as const;

export const PICKUP_TIME_SLOTS = ['9:00 AM – 9:30 AM'] as const;
