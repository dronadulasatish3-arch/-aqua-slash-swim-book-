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

function pickVoices(): SpeechSynthesisVoice[] {
  const all = window.speechSynthesis.getVoices();
  const en = all.filter((v) => v.lang.toLowerCase().startsWith("en"));
  const pref = [...en].sort((a, b) => {
    const score = (v: SpeechSynthesisVoice) =>
      (v.lang.toLowerCase() === "en-in" ? 3 : 0) + (/natural|google|samantha|aria|jenny/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1);
    return score(b) - score(a);
  });
  return pref.length ? pref : all;
}

export function speak(cue: Cue) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  if (synth.paused) synth.resume();
  synth.cancel();
  const u = new SpeechSynthesisUtterance(cue.text);
  const st = STYLE[cue.who];
  const voices = pickVoices();
  if (voices.length) u.voice = voices[Math.min(st.voiceIdx, voices.length - 1)];
  u.lang = u.voice?.lang ?? "en-US";
  u.pitch = st.pitch;
  u.rate = st.rate;
  u.volume = 1;
  synth.speak(u);
}

export function stopSpeech() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}
