import { getAudioStream } from "./audio";

const TYPES = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"];

// Records the arena canvas + game audio. Returns { stop: () => Promise<{ blob, ext }> }.
export const startRecording = (canvas) => {
  const stream = canvas.captureStream(60);
  getAudioStream().getAudioTracks().forEach((t) => stream.addTrack(t));
  const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t)) || "";
  const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 });
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((resolve) => {
    rec.onstop = () => resolve({ blob: new Blob(chunks, { type: rec.mimeType }), ext: rec.mimeType.includes("mp4") ? "mp4" : "webm" });
  });
  rec.start(250);
  return {
    stop: () => {
      rec.stop();
      stream.getTracks().forEach((t) => t.stop());
      return done;
    },
  };
};

export const downloadBlob = (blob, ext) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `palline-arena-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.${ext}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};
