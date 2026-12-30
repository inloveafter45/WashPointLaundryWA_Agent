import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  DeskSnapshot,
  LaundryOrder,
  LeadRecord,
  OrderQueryLog,
  OrderStatus,
  PickupBooking,
} from '../src/lib/washpoint.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'washpoint-db.json');

const SEED_DATA: DeskSnapshot = {
  orders: [
    {
      id: 'ord-1041',
      orderNumber: 'WP-1041',
      customerName: 'Ananya Deshmukh',
      phone: '9820411234',
      itemsSummary: '4 kg Wash & Fold, 2 Steam Iron kurtas',
      amountInr: 426,
      status: 'Ready for Delivery',
      receivedDate: '2026-12-26',
      expectedDelivery: '2026-12-28',
      express: false,
      notes: 'Call 15 mins before delivery at Hiranandani Estate.',
    },
    {
      id: 'ord-1042',
      orderNumber: 'WP-1042',
      customerName: 'Rohan Kulkarni',
      phone: '9867522890',
      itemsSummary: '2 Dry Clean Suits, 3 Dry Clean Shirts',
      amountInr: 1245,
      status: 'Ironing',
      receivedDate: '2026-12-25',
      expectedDelivery: '2026-12-29',
      express: false,
      notes: 'Check lapel button on navy blazer.',
    },
    {
      id: 'ord-1043',
      orderNumber: 'WP-1043',
      customerName: 'Meera Joshi',
      phone: '9920134567',
      itemsSummary: '2 pairs Shoe Cleaning',
      amountInr: 399,
      status: 'In Washing',
      receivedDate: '2026-12-27',
      expectedDelivery: '2026-12-30',
      express: false,
      notes: 'White canvas sneakers + grey running shoes.',
    },
    {
      id: 'ord-1044',
      orderNumber: 'WP-1044',
      customerName: 'Siddharth Nair',
      phone: '9819277455',
      itemsSummary: '6 kg Laundry By KG (Express)',
      amountInr: 891,
      status: 'Out for Delivery',
      receivedDate: '2026-12-27',
      expectedDelivery: '2026-12-28',
      express: true,
      notes: 'Waghbil, near Suraj Water Park.',
    },
    {
      id: 'ord-1045',
      orderNumber: 'WP-1045',
      customerName: 'Kavita Patil',
      phone: '9769044123',
      itemsSummary: '1 Paithani Saree Dry Clean, 2 Curtain Panels',
      amountInr: 1299,
      status: 'Received',
      receivedDate: '2026-12-28',
      expectedDelivery: '2027-01-01',
      express: false,
      notes: 'Confirmed quote with customer at pickup.',
    },
  ],
  pickups: [
    {
      id: 'pk-201',
      bookingRef: 'PK-201',
      customerName: 'Neha Sawant',
      phone: '9833188901',
      address: 'B-804, Rodas Enclave, Hiranandani Estate, Thane West',
      pickupDate: '2026-12-28',
      pickupTimeSlot: '9:00 AM – 9:30 AM',
      servicesSummary: 'Approx. 5 kg Wash & Fold + 1 Silk Saree Dry Clean',
      offerApplied: 'Offer #3: Steam Ironing – 50 clothes/mo (₹1,299/mo)',
      source: 'web_form',
      createdAt: '2026-12-28T03:45:00.000Z',
      status: 'Scheduled',
    },
  ],
  leads: [],
  queries: [],
};

function ensureDbFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(SEED_DATA, null, 2), 'utf8');
  }
}

function readDb(): DeskSnapshot {
  ensureDbFile();
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DeskSnapshot>;
    return {
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      pickups: Array.isArray(parsed.pickups) ? parsed.pickups : [],
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      queries: Array.isArray(parsed.queries) ? parsed.queries : [],
    };
  } catch {
    fs.writeFileSync(DB_FILE, JSON.stringify(SEED_DATA, null, 2), 'utf8');
    return structuredClone(SEED_DATA);
  }
}

function writeDb(data: DeskSnapshot): void {
  ensureDbFile();
  const tempFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '').slice(-10);
}

function makeShortRef(prefix: string): string {
  return `${prefix}-${Math.floor(100 + Math.random() * 899)}`;
}

export function getDeskSnapshot(): DeskSnapshot {
  return readDb();
}

export function lookupOrders(params: {
  orderNumber?: string;
  phone?: string;
  customerName?: string;
}): LaundryOrder[] {
  const db = readDb();
  const orderQuery = (params.orderNumber ?? '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const phoneQuery = normalizePhone(params.phone ?? '');
  const nameQuery = (params.customerName ?? '').trim().toLowerCase();

  return db.orders.filter((order) => {
    const cleanNum = order.orderNumber.toLowerCase().replace(/[^a-z0-9]/g, '');
    const cleanPhone = normalizePhone(order.phone);
    const cleanName = order.customerName.toLowerCase();

    if (orderQuery && cleanNum.includes(orderQuery)) return true;
    if (phoneQuery && phoneQuery.length >= 6 && cleanPhone.includes(phoneQuery)) return true;
    if (nameQuery && nameQuery.length >= 2 && cleanName.includes(nameQuery)) return true;
    return false;
  });
}

export function createOrder(input: {
  customerName: string;
  phone: string;
  itemsSummary: string;
  amountInr: number;
  expectedDelivery: string;
  express?: boolean;
  notes?: string;
}): LaundryOrder {
  const db = readDb();
  const nextNum = 1046 + db.orders.length;
  const order: LaundryOrder = {
    id: `ord-${crypto.randomUUID().slice(0, 8)}`,
    orderNumber: `WP-${nextNum}`,
    customerName: input.customerName.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 24),
    itemsSummary: input.itemsSummary.trim().slice(0, 260),
    amountInr: Math.max(0, Math.round(Number(input.amountInr) || 0)),
    status: 'Received',
    receivedDate: new Date().toISOString().slice(0, 10),
    expectedDelivery: input.expectedDelivery.trim().slice(0, 40),
    express: Boolean(input.express),
    notes: input.notes?.trim().slice(0, 300) || undefined,
  };
  db.orders.unshift(order);
  writeDb(db);
  return order;
}

export function updateOrderStatus(id: string, status: OrderStatus): LaundryOrder | null {
  const db = readDb();
  const target = db.orders.find((o) => o.id === id);
  if (!target) return null;
  target.status = status;
  writeDb(db);
  return target;
}

export function deleteOrder(id: string): boolean {
  const db = readDb();
  const prevLen = db.orders.length;
  db.orders = db.orders.filter((o) => o.id !== id);
  if (db.orders.length === prevLen) return false;
  writeDb(db);
  return true;
}

export function createPickup(input: {
  customerName: string;
  phone: string;
  address: string;
  pickupDate: string;
  pickupTimeSlot: string;
  servicesSummary: string;
  offerApplied?: string;
  source: 'voice_call' | 'web_form';
}): PickupBooking {
  const db = readDb();
  const booking: PickupBooking = {
    id: `pk-${crypto.randomUUID().slice(0, 8)}`,
    bookingRef: makeShortRef('PK'),
    customerName: input.customerName.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 24),
    address: input.address.trim().slice(0, 300),
    pickupDate: input.pickupDate.trim().slice(0, 60),
    pickupTimeSlot: input.pickupTimeSlot.trim().slice(0, 80),
    servicesSummary: input.servicesSummary.trim().slice(0, 300),
    offerApplied: input.offerApplied?.trim().slice(0, 140) || undefined,
    source: input.source,
    createdAt: new Date().toISOString(),
    status: 'Scheduled',
  };
  db.pickups.unshift(booking);
  writeDb(db);
  return booking;
}

export function updatePickupStatus(
  id: string,
  status: PickupBooking['status'],
): PickupBooking | null {
  const db = readDb();
  const target = db.pickups.find((p) => p.id === id);
  if (!target) return null;
  target.status = status;
  writeDb(db);
  return target;
}

export function deletePickup(id: string): boolean {
  const db = readDb();
  const prevLen = db.pickups.length;
  db.pickups = db.pickups.filter((p) => p.id !== id);
  if (db.pickups.length === prevLen) return false;
  writeDb(db);
  return true;
}

export function createLead(input: {
  customerName: string;
  phone: string;
  area?: string;
  serviceInterest: string;
  notes?: string;
  sendWhatsAppRateCard?: boolean;
  source: 'voice_call' | 'web_form';
}): LeadRecord {
  const db = readDb();
  const lead: LeadRecord = {
    id: `ld-${crypto.randomUUID().slice(0, 8)}`,
    customerName: input.customerName.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 24),
    area: input.area?.trim().slice(0, 100) || undefined,
    serviceInterest: input.serviceInterest.trim().slice(0, 220),
    notes: input.notes?.trim().slice(0, 300) || undefined,
    sendWhatsAppRateCard: Boolean(input.sendWhatsAppRateCard ?? true),
    source: input.source,
    createdAt: new Date().toISOString(),
  };
  db.leads.unshift(lead);
  writeDb(db);
  return lead;
}

export function deleteLead(id: string): boolean {
  const db = readDb();
  const prevLen = db.leads.length;
  db.leads = db.leads.filter((l) => l.id !== id);
  if (db.leads.length === prevLen) return false;
  writeDb(db);
  return true;
}

export function createOrderQuery(input: {
  customerName: string;
  phone: string;
  orderNumber?: string;
  issueType: OrderQueryLog['issueType'];
  resolvedStatus?: string;
  notes?: string;
  escalatedToManager: boolean;
}): OrderQueryLog {
  const db = readDb();
  const entry: OrderQueryLog = {
    id: `oq-${crypto.randomUUID().slice(0, 8)}`,
    customerName: input.customerName.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 24),
    orderNumber: input.orderNumber?.trim().slice(0, 40) || undefined,
    issueType: input.issueType,
    resolvedStatus: input.resolvedStatus?.trim().slice(0, 120) || undefined,
    notes: input.notes?.trim().slice(0, 320) || undefined,
    escalatedToManager: Boolean(input.escalatedToManager),
    createdAt: new Date().toISOString(),
  };
  db.queries.unshift(entry);
  writeDb(db);
  return entry;
}

export function deleteOrderQuery(id: string): boolean {
  const db = readDb();
  const prevLen = db.queries.length;
  db.queries = db.queries.filter((q) => q.id !== id);
  if (db.queries.length === prevLen) return false;
  writeDb(db);
  return true;
}
