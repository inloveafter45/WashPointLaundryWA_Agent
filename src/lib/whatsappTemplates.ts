import {
  BUSINESS_INFO,
  NEW_YEAR_OFFERS,
  OFFER_CAVEATS,
  SERVICE_RATES,
  type LaundryOrder,
  type LeadRecord,
  type OrderQueryLog,
  type PickupBooking,
} from './washpoint.ts';

export function formatWhatsAppPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const target = formatWhatsAppPhone(phone);
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}

export function buildRateCardMessage(customerName?: string): string {
  const greeting = customerName?.trim()
    ? `Namaste ${customerName.trim()}!`
    : 'Namaste!';

  const ratesText = SERVICE_RATES.map(
    (item) => `• ${item.name}: ${item.priceLabel} ${item.unit}`,
  ).join('\n');

  const offersText = NEW_YEAR_OFFERS.map(
    (offer) =>
      `${offer.number}) ${offer.service} (${offer.allowance}) – ${offer.monthlyPriceLabel}/mo [${offer.valueNote}]`,
  ).join('\n');

  return [
    `${greeting} Thank you for contacting ${BUSINESS_INFO.name}.`,
    `📍 ${BUSINESS_INFO.location}`,
    `🕒 Shop: ${BUSINESS_INFO.hours} (${BUSINESS_INFO.closedDay})`,
    `🚚 Pickup/Delivery: ${BUSINESS_INFO.pickupHours}`,
    '',
    '*Rate Card:*',
    ratesText,
    '',
    '*New Year Monthly Offers:*',
    offersText,
    '',
    `Note: ${OFFER_CAVEATS[0]}`,
    'Other garments charged as per actual rate card.',
    '',
    'Reply to schedule a pickup!',
  ].join('\n');
}

export function buildPickupConfirmationMessage(pickup: PickupBooking): string {
  const lines = [
    `Namaste ${pickup.customerName},`,
    `Your pickup with *${BUSINESS_INFO.name}* is scheduled.`,
    '',
    `Booking Ref: ${pickup.bookingRef}`,
    `Date: ${pickup.pickupDate}`,
    `Window: ${pickup.pickupTimeSlot}`,
    `Address: ${pickup.address}`,
    `Items/Service: ${pickup.servicesSummary}`,
  ];
  if (pickup.offerApplied) {
    lines.push(`Plan/Offer: ${pickup.offerApplied}`);
  }
  lines.push(
    '',
    'Our pickup boy will call you 15 minutes before arriving.',
    `📍 ${BUSINESS_INFO.location}`,
  );
  return lines.join('\n');
}

export function buildOrderStatusMessage(order: LaundryOrder): string {
  return [
    `Namaste ${order.customerName},`,
    `Here is your order update from *${BUSINESS_INFO.name}*:`,
    '',
    `Order No: ${order.orderNumber}`,
    `Items: ${order.itemsSummary}`,
    `Current Status: *${order.status}*`,
    `Bill Amount: ₹${order.amountInr}`,
    `Expected Delivery: ${order.expectedDelivery}`,
    '',
    'Thank you for choosing Wash Point Laundry.',
  ].join('\n');
}

export function buildLeadFollowUpMessage(lead: LeadRecord): string {
  if (lead.sendWhatsAppRateCard) {
    return buildRateCardMessage(lead.customerName);
  }
  return [
    `Namaste ${lead.customerName},`,
    `Thank you for reaching out to *${BUSINESS_INFO.name}* regarding ${lead.serviceInterest}.`,
    `We are at ${BUSINESS_INFO.location} (${BUSINESS_INFO.hours}, ${BUSINESS_INFO.closedDay}).`,
    'Please reply here whenever you would like to schedule a pickup.',
  ].join('\n');
}

export function buildQueryFollowUpMessage(query: OrderQueryLog): string {
  return [
    `Namaste ${query.customerName},`,
    `This is regarding your request at *${BUSINESS_INFO.name}*${query.orderNumber ? ` for order ${query.orderNumber}` : ''}.`,
    'Our store manager is checking this right away and will share a complete update shortly.',
    `📍 ${BUSINESS_INFO.location}`,
  ].join('\n');
}
