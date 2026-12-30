import { useCallback, useEffect, useRef, useState } from 'react';
import type { DeskSnapshot } from '../lib/washpoint';

export type CallState = 'idle' | 'connecting' | 'connected' | 'error';

export interface TranscriptItem {
  id: string;
  role: 'caller' | 'priya' | 'tool';
  text: string;
  timestamp: string;
  toolName?: string;
}

function formatTimeNow(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function floatTo16BitPcmBase64(input: Float32Array): string {
  const buffer = new ArrayBuffer(input.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < input.length; i++) {
    const sample = Math.max(-1, Math.min(1, input[i]));
    view.setInt16(i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64PcmToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const out = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    out[i] = view.getInt16(i * 2, true) / 0x8000;
  }
  return out;
}

function computeRms(data: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    sum += data[i] * data[i];
  }
  return Math.min(1, Math.sqrt(sum / Math.max(1, data.length)) * 3.5);
}

export function useLivePriya(onDeskUpdate: (snapshot: DeskSnapshot) => void) {
  const [callState, setCallState] = useState<CallState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<string>('Kore');
  const [transcript, setTranscript] = useState<TranscriptItem[]>([]);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [isPriyaSpeaking, setIsPriyaSpeaking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);
  const isMutedRef = useRef<boolean>(false);
  const onDeskUpdateRef = useRef(onDeskUpdate);
  const timerRef = useRef<number | null>(null);
  const speakingDecayRef = useRef<number | null>(null);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    onDeskUpdateRef.current = onDeskUpdate;
  }, [onDeskUpdate]);

  const stopPlayback = useCallback(() => {
    for (const source of activeSourcesRef.current) {
      try {
        source.stop();
      } catch {
        // Already stopped
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    setIsPriyaSpeaking(false);
  }, []);

  const cleanupResources = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (speakingDecayRef.current !== null) {
      window.clearTimeout(speakingDecayRef.current);
      speakingDecayRef.current = null;
    }
    stopPlayback();

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    }
    setAudioLevel(0);
    setIsPriyaSpeaking(false);
  }, [stopPlayback]);

  const appendTranscriptText = useCallback((role: 'caller' | 'priya', chunk: string) => {
    if (!chunk) return;
    setTranscript((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === role) {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...last,
          text: `${last.text}${chunk}`,
        };
        return updated;
      }
      return [
        ...prev,
        {
          id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role,
          text: chunk,
          timestamp: formatTimeNow(),
        },
      ];
    });
  }, []);

  const appendToolNote = useCallback((toolName: string, summary: string) => {
    setTranscript((prev) => [
      ...prev,
      {
        id: `tool-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'tool',
        toolName,
        text: summary,
        timestamp: formatTimeNow(),
      },
    ]);
  }, []);

  const playAudioChunk = useCallback((base64Audio: string) => {
    const outputCtx = outputCtxRef.current;
    if (!outputCtx) return;
    if (outputCtx.state === 'suspended') {
      outputCtx.resume().catch(() => {});
    }

    const pcm = base64PcmToFloat32(base64Audio);
    if (pcm.length === 0) return;

    const buffer = outputCtx.createBuffer(1, pcm.length, 24000);
    buffer.getChannelData(0).set(pcm);

    const source = outputCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(outputCtx.destination);

    const startTime = Math.max(outputCtx.currentTime, nextStartTimeRef.current);
    source.start(startTime);
    nextStartTimeRef.current = startTime + buffer.duration;

    activeSourcesRef.current.add(source);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        setIsPriyaSpeaking(false);
      }
    };

    setIsPriyaSpeaking(true);
    setAudioLevel(Math.max(0.25, computeRms(pcm)));
    if (speakingDecayRef.current !== null) {
      window.clearTimeout(speakingDecayRef.current);
    }
    speakingDecayRef.current = window.setTimeout(() => {
      if (activeSourcesRef.current.size === 0) {
        setIsPriyaSpeaking(false);
        setAudioLevel(0);
      }
    }, Math.ceil(buffer.duration * 1000) + 180);
  }, []);

  const startCall = useCallback(async () => {
    if (callState === 'connecting' || callState === 'connected') return;

    cleanupResources();
    setErrorMessage(null);
    setTranscript([]);
    setDurationSeconds(0);
    setIsMuted(false);
    isMutedRef.current = false;
    setCallState('connecting');

    let micStream: MediaStream;
    try {
      micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch {
      setCallState('error');
      setErrorMessage('Microphone access is needed to speak with Priya. Please allow microphone permission and try again.');
      return;
    }

    streamRef.current = micStream;

    const inputCtx = new AudioContext({ sampleRate: 16000 });
    const outputCtx = new AudioContext({ sampleRate: 24000 });
    inputCtxRef.current = inputCtx;
    outputCtxRef.current = outputCtx;

    await Promise.all([
      inputCtx.resume().catch(() => {}),
      outputCtx.resume().catch(() => {}),
    ]);

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/api/live?voice=${encodeURIComponent(selectedVoice)}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      const source = inputCtx.createMediaStreamSource(micStream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      source.connect(processor);
      processor.connect(inputCtx.destination);

      processor.onaudioprocess = (event) => {
        if (ws.readyState !== WebSocket.OPEN) return;
        const channelData = event.inputBuffer.getChannelData(0);
        if (isMutedRef.current) return;

        const level = computeRms(channelData);
        if (activeSourcesRef.current.size === 0) {
          setAudioLevel(level);
        }

        const base64 = floatTo16BitPcmBase64(channelData);
        ws.send(JSON.stringify({ audio: base64 }));
      };
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as {
          type?: string;
          audio?: string;
          text?: string;
          tool?: string;
          summary?: string;
          message?: string;
          snapshot?: DeskSnapshot;
        };

        if (msg.type === 'ready') {
          setCallState('connected');
          if (timerRef.current === null) {
            timerRef.current = window.setInterval(() => {
              setDurationSeconds((s) => s + 1);
            }, 1000);
          }
          return;
        }

        if (msg.type === 'audio' && msg.audio) {
          playAudioChunk(msg.audio);
          return;
        }

        if (msg.type === 'input_transcript' && msg.text) {
          appendTranscriptText('caller', msg.text);
          return;
        }

        if (msg.type === 'output_transcript' && msg.text) {
          appendTranscriptText('priya', msg.text);
          return;
        }

        if (msg.type === 'interrupted') {
          stopPlayback();
          return;
        }

        if (msg.type === 'tool_event' && msg.summary) {
          appendToolNote(msg.tool || 'action', msg.summary);
          return;
        }

        if (msg.type === 'desk_update' && msg.snapshot) {
          onDeskUpdateRef.current(msg.snapshot);
          return;
        }

        if (msg.type === 'error' && msg.message) {
          setErrorMessage(msg.message);
          setCallState('error');
          cleanupResources();
          return;
        }

        if (msg.type === 'closed') {
          cleanupResources();
          setCallState('idle');
        }
      } catch {
        // Ignore invalid frame
      }
    };

    ws.onerror = () => {
      setErrorMessage('Could not connect to the voice service. Please try again.');
      setCallState('error');
      cleanupResources();
    };

    ws.onclose = () => {
      setCallState((prev) => (prev === 'error' ? 'error' : 'idle'));
      cleanupResources();
    };
  }, [
    appendToolNote,
    appendTranscriptText,
    callState,
    cleanupResources,
    playAudioChunk,
    selectedVoice,
    stopPlayback,
  ]);

  const endCall = useCallback(() => {
    cleanupResources();
    setCallState('idle');
    setErrorMessage(null);
  }, [cleanupResources]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const sendTextMessage = useCallback((text: string) => {
    const clean = text.trim();
    if (!clean) return;
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ text: clean }));
      setTranscript((prev) => [
        ...prev,
        {
          id: `caller-text-${Date.now()}`,
          role: 'caller',
          text: clean,
          timestamp: formatTimeNow(),
        },
      ]);
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, [cleanupResources]);

  return {
    callState,
    errorMessage,
    isMuted,
    selectedVoice,
    setSelectedVoice,
    transcript,
    durationSeconds,
    isPriyaSpeaking,
    audioLevel,
    startCall,
    endCall,
    toggleMute,
    sendTextMessage,
    clearTranscript: () => setTranscript([]),
  };
}
