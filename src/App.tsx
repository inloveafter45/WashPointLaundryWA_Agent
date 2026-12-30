import { useCallback, useEffect, useState } from 'react';
import { PhoneCall } from 'lucide-react';
import { PriyaVoicePanel } from './components/PriyaVoicePanel';
import { RateCardSection } from './components/RateCardSection';
import { StoreDeskSection } from './components/StoreDeskSection';
import { PickupModal } from './components/PickupModal';
import { useLivePriya } from './hooks/useLivePriya';
import { BUSINESS_INFO, SERVICE_AREAS, type DeskSnapshot } from './lib/washpoint';

const HERO_IMAGE_URL = '/src/assets/images/hero_laundry_atelier_1798461751002.jpg';

const EMPTY_SNAPSHOT: DeskSnapshot = {
  orders: [],
  pickups: [],
  leads: [],
  queries: [],
};

export default function App() {
  const [snapshot, setSnapshot] = useState<DeskSnapshot>(EMPTY_SNAPSHOT);
  const [deskLoading, setDeskLoading] = useState(true);
  const [pickupModalOpen, setPickupModalOpen] = useState(false);
  const [modalOffer, setModalOffer] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);
  const [heroImageFailed, setHeroImageFailed] = useState(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 4000);
  }, []);

  const refreshDesk = useCallback(async () => {
    try {
      const res = await fetch('/api/desk');
      if (res.ok) {
        const data = (await res.json()) as DeskSnapshot;
        setSnapshot(data);
      }
    } finally {
      setDeskLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshDesk();
  }, [refreshDesk]);

  const handleDeskUpdate = useCallback((nextSnapshot: DeskSnapshot) => {
    setSnapshot(nextSnapshot);
  }, []);

  const priya = useLivePriya(handleDeskUpdate);

  const openPickupModal = (offer?: string) => {
    setModalOffer(offer);
    setPickupModalOpen(true);
  };

  const handleCallCta = () => {
    document.getElementById('voice-desk')?.scrollIntoView({ behavior: 'smooth' });
    if (priya.callState === 'idle' || priya.callState === 'error') {
      priya.startCall();
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Top Bar: strict 3-zone contract */}
      <header className="sticky top-0 z-40 border-b border-border-hairline bg-canvas/92 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-6 md:px-10">
          <a
            href="#top"
            className="font-display text-lg font-medium tracking-tight text-ink whitespace-nowrap shrink-0"
          >
            Wash Point Laundry
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm text-ink-secondary md:flex"
          >
            <a
              href="#voice-desk"
              className="transition-colors hover:text-ink whitespace-nowrap shrink-0"
            >
              Talk to Priya
            </a>
            <a
              href="#rates"
              className="transition-colors hover:text-ink whitespace-nowrap shrink-0"
            >
              Rates
            </a>
            <a
              href="#offers"
              className="transition-colors hover:text-ink whitespace-nowrap shrink-0"
            >
              Offers
            </a>
            <a
              href="#desk"
              className="transition-colors hover:text-ink whitespace-nowrap shrink-0"
            >
              Store Desk
            </a>
          </nav>

          <button
            type="button"
            onClick={() => openPickupModal()}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-brand px-4 text-xs font-medium text-white transition-colors hover:bg-brand-hover whitespace-nowrap shrink-0 cursor-pointer"
          >
            Book Pickup
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="mx-auto max-w-[1200px] px-6 pt-12 pb-10 md:px-10 md:pt-16 md:pb-12">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-medium tracking-wide text-ink-muted">
                Shop {BUSINESS_INFO.hours} · Pickup {BUSINESS_INFO.pickupHours} · {BUSINESS_INFO.closedDay}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {BUSINESS_INFO.location}
              </p>
              <h1 className="mt-4 font-display text-[clamp(2.35rem,4.4vw,3.75rem)] font-medium leading-[1.08] tracking-tight text-ink [text-wrap:balance]">
                Neighborhood garment care, a warm call away.
              </h1>
              <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-ink-secondary">
                Speak directly with Priya for Wash &amp; Fold rates, dry cleaning timelines, order status updates, and doorstep pickups across Waghbil and Thane West.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleCallCta}
                  className="inline-flex h-12 items-center gap-2.5 rounded-lg bg-brand px-6 text-sm font-medium text-white transition-colors hover:bg-brand-hover whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <PhoneCall className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {priya.callState === 'connected' ? 'Return to Live Call' : 'Call Priya Live'}
                  </span>
                </button>
                <a
                  href="#rates"
                  className="text-sm font-medium text-ink underline-offset-4 transition-colors hover:text-brand hover:underline whitespace-nowrap shrink-0"
                >
                  Browse rate card
                </a>
              </div>
            </div>

            <div className="relative min-h-[300px] overflow-hidden rounded-2xl border border-border-hairline bg-surface-muted lg:col-span-6 lg:min-h-[420px]">
              {heroImageFailed ? (
                <div className="flex h-full w-full items-center justify-center p-10 text-center text-sm text-ink-muted">
                  Wash Point Laundry · {BUSINESS_INFO.location}
                </div>
              ) : (
                <img
                  src={HERO_IMAGE_URL}
                  alt="Sunlit interior of Wash Point Laundry with neatly folded white and blue cotton shirts on oak shelves"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImageFailed(true)}
                  className="h-full w-full object-cover"
                />
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#101c21]/85 via-[#101c21]/45 to-transparent p-6 pt-16 text-white">
                <p className="text-xs font-medium text-white/80">
                  New Year Special · {BUSINESS_INFO.offerValidity}
                </p>
                <p className="mt-1 text-sm font-medium leading-snug">
                  {BUSINESS_INFO.newYearOfferLine} · {BUSINESS_INFO.newYearOfferSecondary}
                </p>
              </div>
            </div>
          </div>

          {/* 4-column info strip */}
          <div className="mt-12 grid grid-cols-2 divide-border-hairline border-y border-border-hairline sm:grid-cols-4 sm:divide-x">
            <div className="py-5 pr-4 sm:px-5 sm:first:pl-0">
              <div className="font-mono text-sm font-medium text-ink tabular-nums">
                24–48 hrs
              </div>
              <div className="mt-0.5 text-xs text-ink-muted">Regular laundry turnaround</div>
            </div>
            <div className="py-5 pl-4 sm:px-5">
              <div className="font-mono text-sm font-medium text-ink tabular-nums">
                Free above ₹299
              </div>
              <div className="mt-0.5 text-xs text-ink-muted">Doorstep pickup &amp; delivery</div>
            </div>
            <div className="py-5 pr-4 sm:px-5">
              <div className="font-mono text-sm font-medium text-ink tabular-nums">
                3–5 days
              </div>
              <div className="mt-0.5 text-xs text-ink-muted">Dry cleaning, rugs &amp; curtains</div>
            </div>
            <div className="py-5 pl-4 sm:px-5 sm:last:pr-0">
              <div className="font-mono text-sm font-medium text-ink tabular-nums">
                +50% Express
              </div>
              <div className="mt-0.5 text-xs text-ink-muted">Delivery within 24 hours</div>
            </div>
          </div>
        </section>

        {/* Live Voice Console */}
        <PriyaVoicePanel
          callState={priya.callState}
          errorMessage={priya.errorMessage}
          isMuted={priya.isMuted}
          selectedVoice={priya.selectedVoice}
          onVoiceChange={priya.setSelectedVoice}
          transcript={priya.transcript}
          durationSeconds={priya.durationSeconds}
          isPriyaSpeaking={priya.isPriyaSpeaking}
          audioLevel={priya.audioLevel}
          onStartCall={priya.startCall}
          onEndCall={priya.endCall}
          onToggleMute={priya.toggleMute}
          onSendText={priya.sendTextMessage}
          onClearTranscript={priya.clearTranscript}
        />

        {/* Rates & New Year Offers */}
        <RateCardSection onScheduleWithOffer={(offer) => openPickupModal(offer)} />

        {/* Operational Store Desk */}
        <StoreDeskSection
          snapshot={snapshot}
          loading={deskLoading}
          onRefresh={refreshDesk}
          onOpenPickupModal={() => openPickupModal()}
          onNotify={showToast}
        />
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-border-hairline bg-surface">
        <div className="mx-auto max-w-[1200px] px-6 py-12 md:px-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div>
              <div className="font-display text-lg font-medium text-ink">
                Wash Point Laundry
              </div>
              <p className="mt-1.5 text-sm text-ink-secondary">
                {BUSINESS_INFO.location} · Shop {BUSINESS_INFO.hours} · Pickup/Delivery {BUSINESS_INFO.pickupHours} ({BUSINESS_INFO.closedDay})
              </p>
              <p className="mt-2 max-w-xl text-xs leading-relaxed text-ink-muted">
                Serving {SERVICE_AREAS.join(' · ')} and nearby areas.
              </p>
            </div>
            <div className="flex flex-wrap gap-6 text-xs text-ink-secondary">
              <a href="#voice-desk" className="hover:text-ink">
                Talk to Priya
              </a>
              <a href="#rates" className="hover:text-ink">
                Rate Card
              </a>
              <a href="#offers" className="hover:text-ink">
                New Year Offers
              </a>
              <a href="#desk" className="hover:text-ink">
                Store Desk
              </a>
            </div>
          </div>
          <p className="mt-8 border-t border-border-hairline pt-6 text-xs text-ink-muted">
            © 2026 Wash Point Laundry.
          </p>
        </div>
      </footer>

      <PickupModal
        open={pickupModalOpen}
        initialOffer={modalOffer}
        onClose={() => setPickupModalOpen(false)}
        onBooked={async (ref) => {
          await refreshDesk();
          showToast(`Pickup ${ref} scheduled. Our pickup boy will call 15 minutes before arriving.`);
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-ink px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
