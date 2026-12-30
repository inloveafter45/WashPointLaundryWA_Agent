import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Send,
  Volume2,
} from 'lucide-react';
import { PRIYA_VOICE_OPTIONS } from '../lib/washpoint';
import type { CallState, TranscriptItem } from '../hooks/useLivePriya';

const PRIYA_AVATAR_URL = '/src/assets/images/priya_avatar_1798461750256.jpg';

const QUICK_PROMPTS = [
  'What are your Laundry by KG rates?',
  'Tell me about your monthly New Year offers',
  'Check order WP-1042',
  'I want to book a pickup in Waghbil',
  'Does Offer #5 include free pickup?',
];

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface PriyaVoicePanelProps {
  callState: CallState;
  errorMessage: string | null;
  isMuted: boolean;
  selectedVoice: string;
  onVoiceChange: (voice: string) => void;
  transcript: TranscriptItem[];
  durationSeconds: number;
  isPriyaSpeaking: boolean;
  audioLevel: number;
  onStartCall: () => void;
  onEndCall: () => void;
  onToggleMute: () => void;
  onSendText: (text: string) => void;
  onClearTranscript: () => void;
}

export function PriyaVoicePanel({
  callState,
  errorMessage,
  isMuted,
  selectedVoice,
  onVoiceChange,
  transcript,
  durationSeconds,
  isPriyaSpeaking,
  audioLevel,
  onStartCall,
  onEndCall,
  onToggleMute,
  onSendText,
  onClearTranscript,
}: PriyaVoicePanelProps) {
  const [textDraft, setTextDraft] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  const handleSubmitText = (e: FormEvent) => {
    e.preventDefault();
    if (!textDraft.trim() || callState !== 'connected') return;
    onSendText(textDraft);
    setTextDraft('');
  };

  const bars = [0.45, 0.72, 1, 0.85, 0.55, 0.9, 0.65, 0.4, 0.78, 0.6];

  const statusLabel =
    callState === 'connecting'
      ? 'Connecting to Priya...'
      : callState === 'connected'
        ? isPriyaSpeaking
          ? 'Priya is speaking'
          : isMuted
            ? 'Microphone muted'
            : 'Listening'
        : callState === 'error'
          ? 'Call interrupted'
          : 'Ready for your call';

  return (
    <section
      id="voice-desk"
      className="mx-auto max-w-[1200px] px-6 py-16 md:px-10 md:py-20"
    >
      <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-ink-muted">
            Voice Care Desk · English, Hindi &amp; Marathi
          </p>
          <h2 className="mt-1.5 text-3xl font-medium tracking-tight text-ink md:text-4xl">
            Speak directly with Priya
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-ink-secondary">
          Ask about garment rates, check an order status, or schedule a doorstep pickup over a live voice call.
        </p>
      </div>

      <div className="grid grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-border-hairline bg-surface lg:grid-cols-12">
        {/* Left: Call Controls & Priya Profile */}
        <div className="flex flex-col justify-between border-b border-border-hairline p-6 md:p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div>
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-border-hairline bg-surface-muted">
                {avatarFailed ? (
                  <div className="flex h-full w-full items-center justify-center bg-brand-soft text-2xl font-display font-medium text-brand">
                    P
                  </div>
                ) : (
                  <img
                    src={PRIYA_AVATAR_URL}
                    alt="Priya, Customer Care Executive at Wash Point Laundry"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="h-full w-full object-cover object-top"
                  />
                )}
              </div>

              <div className="min-w-0">
                <h3 className="font-display text-2xl font-medium text-ink">Priya</h3>
                <p className="mt-0.5 text-sm text-ink-secondary">
                  Customer Care Executive
                </p>
                <div className="mt-1.5 flex items-center gap-2 text-xs text-ink-muted">
                  <span>{statusLabel}</span>
                  {callState === 'connected' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-ink">
                        {formatDuration(durationSeconds)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Live Audio Waveform */}
            <div
              className="mt-8 flex h-20 items-center justify-center gap-1.5 rounded-xl bg-surface-muted px-6"
              aria-label={isPriyaSpeaking ? 'Audio output active' : 'Voice level meter'}
            >
              {bars.map((weight, index) => {
                const activeScale =
                  callState === 'connected'
                    ? Math.max(0.22, Math.min(1, audioLevel * 1.45 * weight + (isPriyaSpeaking ? 0.25 : 0.08)))
                    : 0.16;
                return (
                  <span
                    key={index}
                    className={`w-1.5 rounded-full transition-all duration-150 ${
                      callState === 'connected'
                        ? isPriyaSpeaking
                          ? 'bg-brand'
                          : isMuted
                            ? 'bg-ink-muted/35'
                            : 'bg-brand/70'
                        : 'bg-border-hairline'
                    }`}
                    style={{
                      height: `${Math.round(activeScale * 48)}px`,
                    }}
                  />
                );
              })}
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-800"
              >
                {errorMessage}
              </div>
            )}

            {/* Voice Selection */}
            <div className="mt-6">
              <label
                htmlFor="priya-voice-select"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-secondary"
              >
                <Volume2 className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                <span>Voice tone</span>
              </label>
              <select
                id="priya-voice-select"
                value={selectedVoice}
                disabled={callState === 'connected' || callState === 'connecting'}
                onChange={(e) => onVoiceChange(e.target.value)}
                className="h-10 w-full rounded-lg border border-border-hairline bg-surface px-3 text-sm text-ink transition-colors focus-visible:border-brand focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted"
              >
                {PRIYA_VOICE_OPTIONS.map((voice) => (
                  <option key={voice.id} value={voice.id}>
                    {voice.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Primary Call Controls */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {callState === 'idle' || callState === 'error' ? (
              <button
                type="button"
                onClick={onStartCall}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-brand px-6 text-sm font-medium text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                <span>Start Call with Priya</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onToggleMute}
                  disabled={callState !== 'connected'}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-lg border border-border-hairline bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-muted disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isMuted ? (
                    <>
                      <MicOff className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      <span>Unmute</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4 text-brand" aria-hidden="true" />
                      <span>Mute Mic</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onEndCall}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-[#9E2A2B] px-5 text-sm font-medium text-white transition-colors hover:bg-[#822122] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <PhoneOff className="h-4 w-4" aria-hidden="true" />
                  <span>End Call</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right: Live Transcript & Quick Prompts */}
        <div className="flex flex-col lg:col-span-7">
          <div className="flex items-center justify-between border-b border-border-hairline px-6 py-3.5">
            <span className="text-xs font-medium text-ink-secondary">
              Call transcript &amp; actions
            </span>
            {transcript.length > 0 && (
              <button
                type="button"
                onClick={onClearTranscript}
                className="text-xs text-ink-muted transition-colors hover:text-ink whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear transcript
              </button>
            )}
          </div>

          <div className="flex min-h-[290px] max-h-[380px] flex-1 flex-col gap-3 overflow-y-auto px-6 py-5">
            {transcript.length === 0 ? (
              <div className="flex h-full flex-col justify-center">
                <p className="text-sm font-medium text-ink">
                  Start the call to speak naturally with Priya.
                </p>
                <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-secondary">
                  She can quote Wash Point Laundry rates, share our New Year offers, look up existing order statuses like <span className="font-mono text-ink">WP-1042</span>, schedule a pickup, or save a WhatsApp callback.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {QUICK_PROMPTS.map((prompt) => (
                    <span
                      key={prompt}
                      className="rounded-md bg-surface-muted px-2.5 py-1.5 text-xs text-ink-secondary"
                    >
                      “{prompt}”
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {transcript.map((item) => {
                  if (item.role === 'tool') {
                    return (
                      <div
                        key={item.id}
                        className="flex items-start gap-2 rounded-lg bg-brand-soft/75 px-3.5 py-2.5 text-xs text-brand"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <span className="font-medium">{item.text}</span>
                          <span className="ml-2 font-mono text-[11px] text-ink-muted tabular-nums">
                            {item.timestamp}
                          </span>
                        </div>
                      </div>
                    );
                  }

                  const isCaller = item.role === 'caller';
                  return (
                    <div
                      key={item.id}
                      className={`flex flex-col ${isCaller ? 'items-end' : 'items-start'}`}
                    >
                      <div className="mb-1 flex items-center gap-1.5 text-[11px] text-ink-muted">
                        <span>{isCaller ? 'You' : 'Priya'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{item.timestamp}</span>
                      </div>
                      <p
                        className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                          isCaller
                            ? 'bg-brand text-white'
                            : 'bg-surface-muted text-ink'
                        }`}
                      >
                        {item.text}
                      </p>
                    </div>
                  );
                })}
                <div ref={transcriptEndRef} />
              </>
            )}
          </div>

          {/* Typed message fallback during an active call */}
          <form
            onSubmit={handleSubmitText}
            className="border-t border-border-hairline px-6 py-4"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                disabled={callState !== 'connected'}
                placeholder={
                  callState === 'connected'
                    ? 'Or type a message to Priya mid-call (e.g., address or phone number)...'
                    : 'Connect the call above to speak or type to Priya'
                }
                className="h-10 flex-1 rounded-lg border border-border-hairline bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted focus-visible:border-brand focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-surface-muted"
              />
              <button
                type="submit"
                disabled={callState !== 'connected' || !textDraft.trim()}
                aria-label="Send message to Priya"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-brand px-4 text-sm font-medium text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Send</span>
              </button>
            </div>
            {callState === 'connected' && (
              <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1">
                {QUICK_PROMPTS.slice(0, 3).map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSendText(prompt)}
                    className="text-xs text-ink-secondary underline-offset-2 transition-colors hover:text-brand hover:underline cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
