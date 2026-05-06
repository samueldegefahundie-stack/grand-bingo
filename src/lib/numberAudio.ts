import { getLetterForNumber } from "@/lib/bingo";

type AudioJob = {
  number: number;
  resolve: () => void;
};

const audioQueue: AudioJob[] = [];
let isPlaying = false;
let activeAudio: HTMLAudioElement | null = null;

function speakFallback(n: number): Promise<void> {
  if (!("speechSynthesis" in window)) return Promise.resolve();

  return new Promise((resolve) => {
    try {
      const utterance = new SpeechSynthesisUtterance(`${getLetterForNumber(n)} ${n}`);
      utterance.lang = "en-US";
      utterance.rate = 0.95;
      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();
      window.speechSynthesis.speak(utterance);
    } catch {
      resolve();
    }
  });
}

async function playNextQueuedNumber() {
  const nextJob = audioQueue.shift();

  if (!nextJob) {
    isPlaying = false;
    activeAudio = null;
    return;
  }

  isPlaying = true;
  const next = nextJob.number;
  const letter = getLetterForNumber(next);
  const audio = new Audio(`/audio/${letter}${next}.mp3`);
  activeAudio = audio;
  let settled = false;

  const finish = () => {
    if (settled) return;
    settled = true;
    if (activeAudio === audio) activeAudio = null;
    nextJob.resolve();
    void playNextQueuedNumber();
  };

  audio.preload = "auto";
  audio.onended = finish;
  audio.onerror = async () => {
    await speakFallback(next);
    finish();
  };
  audio.play().catch(async () => {
    await speakFallback(next);
    finish();
  });
}

export function playNumberAudio(n: number) {
  return new Promise<void>((resolve) => {
    audioQueue.push({ number: n, resolve });
    if (!isPlaying) void playNextQueuedNumber();
  });
}

export function clearNumberAudioQueue() {
  for (const job of audioQueue.splice(0, audioQueue.length)) {
    job.resolve();
  }
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
  }
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  activeAudio = null;
  isPlaying = false;
}