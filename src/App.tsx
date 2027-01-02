import { useCallback, useState } from 'react';
import { PhoneCall } from 'lucide-react';
import { PriyaVoicePanel } from './components/PriyaVoicePanel';
import { RateCardSection } from './components/RateCardSection';
import { PickupModal } from './components/PickupModal';
import { useLivePriya } from './hooks/useLivePriya';
import { BUSINESS_INFO, SERVICE_AREAS, type DeskSnapshot } from './lib/washpoint';

const LOGO_URL = '/assets/aistudio/Icon_Wash_Point_v0_bd62bd16.png';
const HERO_MAIN_URL = '/src/assets/images/hero_indian_laundry_main_1798887605692.jpg';
const HERO_DOORSTEP_URL = '/src/assets/images/hero_indian_saree_care_1798887606104.jpg';
const HERO_STEAM_URL = '/src/assets/images/hero_indian_steam_press_1798887607156.jpg';

export default function App() {
  const [pickupModalOpen, setPickupModalOpen] = useState(false);
  const [modalOffer, setModalOffer] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 4000);
  }, []);

  const handleDeskUpdate = useCallback((_nextSnapshot: DeskSnapshot) => {
    // Live backend updates are persisted automatically for store staff.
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

  const markImageFailed = (key: string) => {
    setFailedImages((prev) => ({ ...prev, [key]: true }));
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Top Bar: strict 3-zone contract with prominent logo & shop name */}
      <header className="sticky top-0 z-40 border-b border-border-hairline bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex h-20 max-w-[1200px] items-center justify-between gap-8 px-6 md:px-10">
          <a
            href="#top"
            className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
          >
            {!logoFailed && (
              <img
                src={LOGO_URL}
                alt="Wash Point Laundry logo"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="h-11 w-11 shrink-0 rounded-full object-cover md:h-12 md:w-12"
              />
            )}
            <span className="font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl md:text-[26px]">
              Wash Point Laundry
            </span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 text-sm font-medium text-ink-secondary md:flex"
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
          </nav>

          <button
            type="button"
            onClick={() => openPickupModal()}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-brand px-5 text-sm font-medium text-white transition-colors hover:bg-brand-hover whitespace-nowrap shrink-0 cursor-pointer"
          >
            Book Pickup
          </button>
        </div>
      </header>

      <main id="top">
        {/* Redesigned Catchy Hero Section with authentic Indian laundry imagery */}
        <section className="mx-auto max-w-[1200px] px-6 pt-10 pb-10 md:px-10 md:pt-14 md:pb-12">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-5">
              <p className="text-xs font-medium tracking-wide text-accent-warm">
                New Year Plans live · {BUSINESS_INFO.offerValidity}
              </p>
              <h1 className="mt-3 font-display text-[clamp(2.5rem,4.6vw,3.9rem)] font-medium leading-[1.06] tracking-tight text-ink [text-wrap:balance]">
                Crisp kurtas, fresh shirts. Zero laundry stress.
              </h1>
              <p className="mt-5 max-w-[44ch] text-base leading-relaxed text-ink-secondary">
                Everyday Wash &amp; Fold, gentle steam ironing, festive sarees, and sneaker care — handled with neighborhood warmth. Speak directly with Priya or schedule a doorstep pickup in seconds.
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
                  href="#offers"
                  className="text-sm font-medium text-ink underline-offset-4 transition-colors hover:text-brand hover:underline whitespace-nowrap shrink-0"
                >
                  See monthly plans
                </a>
              </div>
            </div>

            <div className="flex flex-col gap-3.5 lg:col-span-7">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border-hairline bg-surface-muted">
                {failedImages.main ? (
                  <div className="flex h-full w-full items-center justify-center p-10 text-center text-sm text-ink-muted">
                    Wash Point Laundry
                  </div>
                ) : (
                  <img
                    src={HERO_MAIN_URL}
                    alt="Smiling Indian laundry staff folding crisp white shirts, colorful cotton kurtas, and silk sarees inside Wash Point Laundry"
                    referrerPolicy="no-referrer"
                    onError={() => markImageFailed('main')}
                    className="h-full w-full object-cover object-center"
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#101c21]/85 via-[#101c21]/40 to-transparent p-5 pt-14 text-white">
                  <p className="text-sm font-medium leading-snug sm:text-base">
                    {BUSINESS_INFO.newYearOfferLine} · {BUSINESS_INFO.newYearOfferSecondary}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-border-hairline bg-surface-muted">
                  {failedImages.doorstep ? (
                    <div className="flex h-full w-full items-center justify-center p-4 text-center text-xs text-ink-muted">
                      Doorstep Pickup &amp; Delivery
                    </div>
                  ) : (
                    <img
                      src={HERO_DOORSTEP_URL}
                      alt="Smiling Indian woman receiving freshly pressed laundry at her apartment doorway from an Indian delivery executive"
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed('doorstep')}
                      className="h-full w-full object-cover object-top"
                    />
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#101c21]/80 via-[#101c21]/25 to-transparent px-3.5 py-2.5 text-white">
                    <span className="text-xs font-medium">Doorstep pickup &amp; delivery</span>
                  </div>
                </div>

                <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-border-hairline bg-surface-muted">
                  {failedImages.steam ? (
                    <div className="flex h-full w-full items-center justify-center p-4 text-center text-xs text-ink-muted">
                      Gentle Steam Ironing
                    </div>
                  ) : (
                    <img
                      src={HERO_STEAM_URL}
                      alt="Smiling Indian garment care specialist steam-ironing a crisp white cotton kurta"
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed('steam')}
                      className="h-full w-full object-cover object-top"
                    />
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#101c21]/80 via-[#101c21]/25 to-transparent px-3.5 py-2.5 text-white">
                    <span className="text-xs font-medium">Steam press &amp; fabric care</span>
                  </div>
                </div>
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
      </main>

      {/* Footer with Shop Address & Timings */}
      <footer className="border-t border-border-hairline bg-surface">
        <div className="mx-auto max-w-[1200px] px-6 py-12 md:px-10">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-3">
                {!logoFailed && (
                  <img
                    src={LOGO_URL}
                    alt="Wash Point Laundry logo"
                    referrerPolicy="no-referrer"
                    className="h-9 w-9 shrink-0 rounded-full object-cover"
                  />
                )}
                <div className="font-display text-xl font-semibold text-ink">
                  Wash Point Laundry
                </div>
              </div>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-secondary">
                {BUSINESS_INFO.location}
              </p>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-ink-muted">
                Serving {SERVICE_AREAS.join(' · ')} and nearby areas.
              </p>
            </div>

            <div className="md:col-span-4">
              <h3 className="text-xs font-medium tracking-wide text-ink-muted">
                Shop &amp; Pickup Timings
              </h3>
              <dl className="mt-3 space-y-2 text-sm text-ink-secondary">
                <div>
                  <dt className="inline font-medium text-ink">Shop: </dt>
                  <dd className="inline">
                    {BUSINESS_INFO.hours} ({BUSINESS_INFO.closedDay})
                  </dd>
                </div>
                <div>
                  <dt className="inline font-medium text-ink">Pickup &amp; Delivery: </dt>
                  <dd className="inline">{BUSINESS_INFO.pickupHours}</dd>
                </div>
              </dl>
            </div>

            <div className="md:col-span-3 md:text-right">
              <h3 className="text-xs font-medium tracking-wide text-ink-muted">
                Quick Links
              </h3>
              <nav className="mt-3 flex flex-col gap-2 text-sm text-ink-secondary md:items-end">
                <a href="#voice-desk" className="hover:text-ink">
                  Talk to Priya
                </a>
                <a href="#rates" className="hover:text-ink">
                  Rate Card
                </a>
                <a href="#offers" className="hover:text-ink">
                  New Year Offers
                </a>
              </nav>
            </div>
          </div>
          <p className="mt-10 border-t border-border-hairline pt-6 text-xs text-ink-muted">
            © 2026 Wash Point Laundry.
          </p>
        </div>
      </footer>

      <PickupModal
        open={pickupModalOpen}
        initialOffer={modalOffer}
        onClose={() => setPickupModalOpen(false)}
        onBooked={(ref) => {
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
