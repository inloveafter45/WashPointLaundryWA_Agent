import { useState } from 'react';
import {
  BUSINESS_INFO,
  NEW_YEAR_OFFERS,
  OFFER_CAVEATS,
  SERVICE_RATES,
  type NewYearOffer,
  type ServiceRateItem,
} from '../lib/washpoint';

const CATEGORIES: Array<'All' | ServiceRateItem['category']> = [
  'All',
  'Wash & Fold',
  'Ironing',
  'Dry Cleaning',
  'Home & Shoe Care',
];

const OFFER_FILTERS: Array<'All' | 'Free Pickup Included' | NewYearOffer['category']> = [
  'All',
  'Free Pickup Included',
  'Dry Ironing',
  'Steam Ironing',
  'Wash & Dry Ironing',
  'Wash & Steam Ironing',
  'Laundry by KG',
];

interface RateCardSectionProps {
  onScheduleWithOffer: (offer: string) => void;
}

export function RateCardSection({ onScheduleWithOffer }: RateCardSectionProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | ServiceRateItem['category']>('All');
  const [offerFilter, setOfferFilter] =
    useState<'All' | 'Free Pickup Included' | NewYearOffer['category']>('All');

  const filteredRates =
    activeCategory === 'All'
      ? SERVICE_RATES
      : SERVICE_RATES.filter((item) => item.category === activeCategory);

  const filteredOffers =
    offerFilter === 'All'
      ? NEW_YEAR_OFFERS
      : offerFilter === 'Free Pickup Included'
        ? NEW_YEAR_OFFERS.filter((o) => o.freePickupIncluded)
        : NEW_YEAR_OFFERS.filter((o) => o.category === offerFilter);

  return (
    <>
      <section
        id="rates"
        className="mx-auto max-w-[1200px] border-t border-border-hairline px-6 py-16 md:px-10 md:py-20"
      >
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-ink-muted">
              Standard Price List · All prices in INR
            </p>
            <h2 className="mt-1.5 text-3xl font-medium tracking-tight text-ink md:text-4xl">
              Services &amp; rates
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter laundry services"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-surface-muted p-1"
          >
            {CATEGORIES.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(category)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(20,33,38,0.06)]'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 overflow-x-auto rounded-2xl border border-border-hairline bg-surface">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border-hairline bg-surface-muted/50 text-xs font-medium text-ink-muted">
                <th className="px-6 py-3.5 font-medium">Service</th>
                <th className="px-4 py-3.5 font-medium">Category</th>
                <th className="px-4 py-3.5 font-medium">Turnaround</th>
                <th className="px-6 py-3.5 text-right font-medium">Starting Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline text-sm">
              {filteredRates.map((item) => (
                <tr key={item.id} className="transition-colors hover:bg-canvas/60">
                  <td className="px-6 py-4">
                    <div className="font-medium text-ink">{item.name}</div>
                    <div className="mt-0.5 text-xs text-ink-muted">{item.note}</div>
                  </td>
                  <td className="px-4 py-4 text-xs text-ink-secondary whitespace-nowrap">
                    {item.category}
                  </td>
                  <td className="px-4 py-4 font-mono text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                    {item.turnaround}
                  </td>
                  <td className="px-6 py-4 text-right whitespace-nowrap">
                    <span className="font-mono text-sm font-medium text-ink tabular-nums">
                      {item.priceLabel}
                    </span>
                    <span className="ml-1.5 text-xs text-ink-muted">{item.unit}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-ink-muted">
          Express delivery is available within 24 hours at 50% extra of the bill amount. For delicate stains or unlisted garments, our laundry expert will inspect the item once it is received at the store and confirm the exact treatment and cost with you before processing.
        </p>
      </section>

      <section
        id="offers"
        className="mx-auto max-w-[1200px] border-t border-border-hairline px-6 py-16 md:px-10 md:py-20"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-accent-warm">
              New Year Monthly Offers · {BUSINESS_INFO.offerValidity}
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-medium tracking-tight text-ink md:text-4xl [text-wrap:balance]">
              10 monthly plans for regular laundry &amp; ironing
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter New Year offers"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-surface-muted p-1"
          >
            {OFFER_FILTERS.map((filter) => {
              const isActive = offerFilter === filter;
              return (
                <button
                  key={filter}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setOfferFilter(filter)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(20,33,38,0.06)]'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 overflow-x-auto rounded-2xl border border-border-hairline bg-surface">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border-hairline bg-surface-muted/50 text-xs font-medium text-ink-muted">
                <th className="px-5 py-3.5 font-medium">Offer</th>
                <th className="px-4 py-3.5 font-medium">Monthly Allowance</th>
                <th className="px-4 py-3.5 font-medium">Pickup &amp; Delivery</th>
                <th className="px-4 py-3.5 text-right font-medium">Monthly Price</th>
                <th className="px-5 py-3.5 text-right font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline text-sm">
              {filteredOffers.map((offer) => {
                const offerLabel = `Offer #${offer.number}: ${offer.service} – ${offer.allowance} (${offer.monthlyPriceLabel}/mo)`;
                return (
                  <tr key={offer.number} className="transition-colors hover:bg-canvas/60">
                    <td className="px-5 py-4">
                      <div className="font-medium text-ink">
                        <span className="mr-2 font-mono text-xs text-ink-muted tabular-nums">
                          #{offer.number}
                        </span>
                        {offer.service}
                      </div>
                      <div className="mt-0.5 text-xs text-ink-muted">
                        Eligible: {offer.eligibleGarments}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-xs text-ink-secondary whitespace-nowrap">
                      <div>{offer.allowance}</div>
                      <div className="mt-0.5 font-medium text-brand">{offer.valueNote}</div>
                    </td>
                    <td className="px-4 py-4 text-xs text-ink-secondary whitespace-nowrap">
                      {offer.freePickupIncluded
                        ? 'Free pickup & delivery'
                        : 'Not included (+₹299/mo optional)'}
                    </td>
                    <td className="px-4 py-4 text-right whitespace-nowrap">
                      <span className="font-mono text-sm font-medium text-ink tabular-nums">
                        {offer.monthlyPriceLabel}
                      </span>
                      <span className="ml-1 text-xs text-ink-muted">/mo</span>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onScheduleWithOffer(offerLabel)}
                        className="inline-flex h-8 items-center rounded-md border border-border-hairline bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-brand hover:text-brand whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Select Plan
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-6 rounded-xl border border-border-hairline bg-surface p-5 md:p-6">
          <h3 className="text-xs font-medium tracking-wide text-ink-muted">
            Offer terms &amp; garment caveats
          </h3>
          <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-ink-secondary">
            {OFFER_CAVEATS.map((caveat) => (
              <li key={caveat}>· {caveat}</li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
