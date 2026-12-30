import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BUSINESS_INFO, NEW_YEAR_OFFERS, PICKUP_TIME_SLOTS, SERVICE_AREAS } from '../lib/washpoint';

interface PickupModalProps {
  open: boolean;
  initialOffer?: string;
  onClose: () => void;
  onBooked: (bookingRef: string) => void;
}

export function PickupModal({ open, initialOffer, onClose, onBooked }: PickupModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState<string>(SERVICE_AREAS[0]);
  const [pickupDate, setPickupDate] = useState('2026-12-29');
  const [pickupTimeSlot, setPickupTimeSlot] = useState<string>(PICKUP_TIME_SLOTS[0]);
  const [servicesSummary, setServicesSummary] = useState('');
  const [offerApplied, setOfferApplied] = useState(initialOffer || 'None');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setOfferApplied(initialOffer || 'None');
      setError(null);
    }
  }, [open, initialOffer]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanPhone = phone.replace(/\D/g, '');
    if (customerName.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (cleanPhone.length < 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (address.trim().length < 5) {
      setError('Please enter your flat/building name and landmark.');
      return;
    }
    if (!pickupDate) {
      setError('Please select a pickup date.');
      return;
    }
    const pickedDay = new Date(`${pickupDate}T00:00:00`).getDay();
    if (pickedDay === 1) {
      setError('We are closed on Mondays. Please choose any day from Tuesday to Sunday.');
      return;
    }
    if (!servicesSummary.trim()) {
      setError('Please describe the approximate items or service needed.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/pickups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          phone: phone.trim(),
          address: `${address.trim()}, ${area}, Thane West`,
          pickupDate,
          pickupTimeSlot,
          servicesSummary: servicesSummary.trim(),
          offerApplied: offerApplied === 'None' ? undefined : offerApplied,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not schedule pickup. Please try again.');
        setSubmitting(false);
        return;
      }
      setCustomerName('');
      setPhone('');
      setAddress('');
      setServicesSummary('');
      onBooked(data.bookingRef || 'Scheduled');
      onClose();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#142126]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pickup-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-border-hairline bg-surface p-6 md:p-8 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="pickup-modal-title" className="font-display text-2xl font-medium text-ink">
              Schedule a Pickup
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Free pickup &amp; delivery on orders above ₹{BUSINESS_INFO.freePickupMin}. Our pickup boy will call 15 minutes before arriving.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pickup form"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pk-name" className="mb-1 block text-xs font-medium text-ink-secondary">
                Customer Name
              </label>
              <input
                id="pk-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g., Priya Sharma"
                className="h-10 w-full rounded-lg border border-border-hairline bg-surface px-3 text-sm text-ink focus-visible:border-brand focus-visible:outline-none"
              />
            </div>
            <div>
              <label htmlFor="pk-phone" className="mb-1 block text-xs font-medium text-ink-secondary">
                Phone Number
              </label>
              <input
                id="pk-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g., 98204 11234"
                className="h-10 w-full rounded-lg border border-border-hairline bg-surface px-3 text-sm text-ink tabular-nums focus-visible:border-brand focus-visible:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="pk-address" className="mb-1 block text-xs font-medium text-ink-secondary">
                Flat / Building &amp; Landmark
              </label>
              <input
                id="pk-address"
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g., A-402, Vijay Nagari Annex"
                className="h-10 w-full rounded-lg border border-border-hairline bg-surface px-3 text-sm text-ink focus-visible:border-brand focus-visible:outline-none"
              />
            </div>
            <div>
              <label htmlFor="pk-area" className="mb-1 block text-xs font-medium text-ink-secondary">
                Locality
              </label>
              <select
                id="pk-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="h-10 w-full rounded-lg border border-border-hairline bg-surface px-2.5 text-sm text-ink focus-visible:border-brand focus-visible:outline-none"
              >
                {SERVICE_AREAS.map((locality) => (
                  <option key={locality} value={locality}>
                    {locality}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pk-date" className="mb-1 block text-xs font-medium text-ink-secondary">
                Preferred Date (Closed Mondays)
              </label>
              <input
                id="pk-date"
                type="date"
                required
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                className="h-10 w-full rounded-lg border border-border-hairline bg-surface px-3 text-sm text-ink tabular-nums focus-visible:border-brand focus-visible:outline-none"
              />
            </div>
            <div>
              <label htmlFor="pk-slot" className="mb-1 block text-xs font-medium text-ink-secondary">
                Pickup Window
              </label>
              <input
                id="pk-slot"
                type="text"
                readOnly
                value={`${pickupTimeSlot} (Tue–Sun)`}
                className="h-10 w-full rounded-lg border border-border-hairline bg-surface-muted px-3 text-sm text-ink-secondary"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pk-items" className="mb-1 block text-xs font-medium text-ink-secondary">
              Approximate Services / Items
            </label>
            <input
              id="pk-items"
              type="text"
              required
              value={servicesSummary}
              onChange={(e) => setServicesSummary(e.target.value)}
              placeholder="e.g., About 5 kg wash & fold, 2 pairs of shoes"
              className="h-10 w-full rounded-lg border border-border-hairline bg-surface px-3 text-sm text-ink focus-visible:border-brand focus-visible:outline-none"
            />
          </div>

          <div>
            <label htmlFor="pk-offer" className="mb-1 block text-xs font-medium text-ink-secondary">
              New Year Special Offer
            </label>
            <select
              id="pk-offer"
              value={offerApplied}
              onChange={(e) => setOfferApplied(e.target.value)}
              className="h-10 w-full rounded-lg border border-border-hairline bg-surface px-2.5 text-sm text-ink focus-visible:border-brand focus-visible:outline-none"
            >
              <option value="None">No monthly offer (standard rate card)</option>
              {NEW_YEAR_OFFERS.map((offer) => {
                const label = `Offer #${offer.number}: ${offer.service} – ${offer.allowance} (${offer.monthlyPriceLabel}/mo)`;
                return (
                  <option key={offer.number} value={label}>
                    #{offer.number} {offer.service} · {offer.allowance} · {offer.monthlyPriceLabel}/mo
                    {offer.freePickupIncluded ? '' : ' (+₹299 pickup)'}
                  </option>
                );
              })}
            </select>
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-border-hairline bg-surface px-4 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 rounded-lg bg-brand px-5 text-sm font-medium text-white transition-colors hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Scheduling...' : 'Confirm Pickup'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
