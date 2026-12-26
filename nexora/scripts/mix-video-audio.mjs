// Mixa narração (no tempo de cada cena) + trilha (com "ducking" sob a voz) e junta ao vídeo.
// Uso: node scripts/mix-video-audio.mjs <pasta-audios> <video-sem-som.mp4> <saida.mp4>
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const [dir, video, out] = process.argv.slice(2);
const TL = JSON.parse(readFileSync(new URL("../src/components/studio/timeline.json", import.meta.url)));
const total = TL.total;
const voices = TL.sections.filter((s) => s.audio);

const inputs = ["-i", video, "-i", join(dir, "music.mp3"), "-i", join(dir, "music.mp3")];
voices.forEach((s) => inputs.push("-i", join(dir, s.audio)));

const f = [];
// trilha: 120 s + continuação suave (cruzamento de 4 s) até cobrir o vídeo
f.push(`[1:a]atrim=0:120,asetpts=PTS-STARTPTS[m1]`);
f.push(`[2:a]atrim=20:80,asetpts=PTS-STARTPTS[m2]`);
f.push(`[m1][m2]acrossfade=d=4:c1=tri:c2=tri[mfull]`);
f.push(`[mfull]atrim=0:${total},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=1.5,afade=t=out:st=${(total - 3.5).toFixed(2)}:d=3.5,volume=0.32[music]`);
// narração: cada fala no seu instante
voices.forEach((s, i) => f.push(`[${i + 3}:a]aresample=48000,adelay=${Math.round(s.voiceAt * 1000)}|${Math.round(s.voiceAt * 1000)},apad=whole_dur=${total}[v${i}]`));
f.push(`${voices.map((_, i) => `[v${i}]`).join("")}amix=inputs=${voices.length}:normalize=0:dropout_transition=0,volume=1.6[voice]`);
f.push(`[voice]asplit=2[voiceA][voiceSC]`);
// ducking: a música abaixa quando há fala
f.push(`[music][voiceSC]sidechaincompress=threshold=0.02:ratio=8:attack=40:release=400:makeup=1[ducked]`);
f.push(`[ducked][voiceA]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[aout]`);

execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", f.join(";"), "-map", "0:v", "-map", "[aout]",
  "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", out], { stdio: "inherit" });
console.log("pronto:", out);
