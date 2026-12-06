import type { Cue } from "./types";

// Browser text-to-speech narration. Pitch / rate differ per character so the
// narrator and the three characters are easy to tell apart.
const STYLE: Record<Cue["who"], { pitch: number; rate: number; voiceIdx: number }> = {
  narrator: { pitch: 1.0, rate: 1.0, voiceIdx: 0 },
  bystander: { pitch: 1.25, rate: 1.08, voiceIdx: 1 },
  swimmer: { pitch: 1.5, rate: 1.05, voiceIdx: 1 },
  lifeguard: { pitch: 0.75, rate: 1.05, voiceIdx: 0 },
  dispatcher: { pitch: 0.9, rate: 1.0, voiceIdx: 0 },
};

let cachedVoices: SpeechSynthesisVoice[] = [];
let speakTimer: number | null = null;

function refreshVoices() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const v = window.speechSynthesis.getVoices();
  if (v.length) cachedVoices = v;
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  refreshVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", refreshVoices);
}

function pickVoices(): SpeechSynthesisVoice[] {
  if (!cachedVoices.length) refreshVoices();
  const all = cachedVoices.length ? cachedVoices : window.speechSynthesis.getVoices();
  const en = all.filter((v) => v.lang.toLowerCase().startsWith("en"));
  const pref = [...en].sort((a, b) => {
    const score = (v: SpeechSynthesisVoice) =>
      (v.lang.toLowerCase() === "en-in" ? 3 : 0) +
      (/natural|google|samantha|aria|jenny/i.test(v.name) ? 2 : 0) +
      (v.localService ? 0 : 1);
    return score(b) - score(a);
  });
  return pref.length ? pref : all;
}

/** Call synchronously inside a user tap/click to unlock mobile speechSynthesis. */
export function unlockSpeech() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    const synth = window.speechSynthesis;
    refreshVoices();
    if (synth.paused) synth.resume();
    if (!synth.speaking && !synth.pending) {
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0;
      u.rate = 10;
      synth.speak(u);
    }
  } catch {
    /* ignore */
  }
}

export function speak(cue: Cue) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  if (synth.paused) synth.resume();
  if (speakTimer !== null) {
    window.clearTimeout(speakTimer);
    speakTimer = null;
  }

  const u = new SpeechSynthesisUtterance(cue.text);
  const st = STYLE[cue.who];
  const voices = pickVoices();
  if (voices.length) u.voice = voices[Math.min(st.voiceIdx, voices.length - 1)];
  u.lang = u.voice?.lang ?? "en-US";
  u.pitch = st.pitch;
  u.rate = st.rate;
  u.volume = 1;

  // On Android Chrome, calling cancel() + speak() in the same tick can drop the new utterance.
  if (synth.speaking || synth.pending) {
    synth.cancel();
    speakTimer = window.setTimeout(() => {
      speakTimer = null;
      synth.speak(u);
    }, 55);
  } else {
    synth.speak(u);
  }
}

export function stopSpeech() {
  if (speakTimer !== null) {
    window.clearTimeout(speakTimer);
    speakTimer = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}
