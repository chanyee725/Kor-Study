let voice: SpeechSynthesisVoice | null = null;

function pickVoice() {
  if (!("speechSynthesis" in window)) return null;
  const voices = speechSynthesis.getVoices();
  voice = voices.find((v) => v.lang.replace("_", "-").toLowerCase() === "ko-kr") ?? voices.find((v) => v.lang.toLowerCase().startsWith("ko")) ?? null;
  return voice;
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  speechSynthesis.addEventListener?.("voiceschanged", pickVoice);
}

/** Speak Korean text with the browser's ko-KR voice. */
export function speakKo(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ko-KR";
  u.rate = 0.85;
  const v = voice ?? pickVoice();
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
