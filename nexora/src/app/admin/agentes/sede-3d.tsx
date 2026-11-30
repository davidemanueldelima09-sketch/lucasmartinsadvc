"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { cn } from "@/lib/utils/cn";

export type AgentRow = { id: string; name: string; estado: string; tarefa: string | null; ultimo: string | null; atualizado_em: string };

type Rule = { days: "daily" | number[]; monthday?: number; h: number; m: number };
const AGENTS: { id: string; emoji: string; short: string; role: string; color: number; rule: Rule }[] = [
  { id: "ceo", emoji: "🧭", short: "Diretor", role: "Lê os números e distribui as tarefas", color: 0xc9a24a, rule: { days: "daily", h: 7, m: 47 } },
  { id: "mkt", emoji: "📣", short: "Marketing", role: "Feed, stories e Reels", color: 0xe0735a, rule: { days: [1], h: 8, m: 23 } },
  { id: "eng", emoji: "🛠️", short: "Engenharia", role: "Implementa, testa e publica", color: 0x4f8fe0, rule: { days: "daily", h: 1, m: 17 } },
  { id: "qa", emoji: "🧪", short: "Qualidade", role: "Testes, produção e alertas", color: 0x3bb0b8, rule: { days: "daily", h: 4, m: 41 } },
  { id: "cs", emoji: "🤝", short: "Sucesso", role: "Contatos, testes e pagamentos", color: 0xd77aa6, rule: { days: "daily", h: 9, m: 13 } },
  { id: "sales", emoji: "💼", short: "Vendas", role: "Prospecção e mensagens prontas", color: 0xe39a3b, rule: { days: [2, 4], h: 15, m: 37 } },
  { id: "fin", emoji: "💰", short: "Financeiro", role: "MRR, cobranças e repasses", color: 0x5aa64a, rule: { days: [1], h: 17, m: 29 } },
  { id: "seo", emoji: "✍️", short: "Conteúdo", role: "Dicas de gestão e artigos", color: 0x8d74d9, rule: { days: [3], h: 15, m: 7 } },
  { id: "ux", emoji: "🎨", short: "Design", role: "Usa o sistema como cliente", color: 0xc15bd1, rule: { days: [4], h: 2, m: 37 } },
  { id: "legal", emoji: "⚖️", short: "Jurídico", role: "Termos, privacidade e riscos", color: 0x8a97a8, rule: { days: "daily", monthday: 1, h: 16, m: 19 } },
];
const WD = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const TZ = -3 * 3600e3, DAY = 864e5, FRESH = 3 * 3600e3;
const pad = (n: number) => String(n).padStart(2, "0");

function nextRun(r: Rule) {
  const now = Date.now() + TZ, d0 = Math.floor(now / DAY) * DAY;
  for (let i = 0; i < 40; i++) {
    const ds = d0 + i * DAY, d = new Date(ds);
    const ok = r.monthday ? d.getUTCDate() === r.monthday : r.days === "daily" || r.days.includes(d.getUTCDay());
    const s = ds + (r.h * 60 + r.m) * 6e4;
    if (ok && s > now) {
      const diff = i, hm = `${pad(r.h)}:${pad(r.m)}`;
      return diff === 0 ? `hoje ${hm}` : diff === 1 ? `amanhã ${hm}` : `${WD[d.getUTCDay()]} ${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)} ${hm}`;
    }
  }
  return "—";
}
function ruleText(r: Rule) {
  const hm = `${pad(r.h)}:${pad(r.m)}`;
  if (r.monthday) return `dia 1º de cada mês, ${hm}`;
  if (r.days === "daily") return `todo dia, ${hm}`;
  const n: Record<number, string> = { 1: "segundas", 2: "terças", 3: "quartas", 4: "quintas" };
  return `${r.days.map((x) => n[x]).join(" e ")}, ${hm}`;
}
function ago(iso: string) {
  const m = Math.round((Date.now() - Date.parse(iso)) / 6e4);
  if (m < 1) return "agora";
  if (m < 60) return `há ${m} min`;
  const h = Math.round(m / 60);
  return h < 48 ? `há ${h} h` : `há ${Math.round(h / 24)} dias`;
}
const isWorking = (s?: AgentRow) => !!s && s.estado === "trabalhando" && Date.now() - Date.parse(s.atualizado_em) < FRESH;

type Mode = "live" | "work" | "sleep";

export function Sede3D({ status, log }: { status: AgentRow[]; log: { agent_id: string; texto: string; created_at: string }[] }) {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  const tagsRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("live");
  const [selected, setSelected] = useState<string | null>(null);
  const byId = useMemo(() => new Map(status.map((s) => [s.id, s])), [status]);
  const working = useMemo(
    () => AGENTS.map((a) => (mode === "work" ? true : mode === "sleep" ? false : isWorking(byId.get(a.id)))),
    [mode, byId],
  );
  const workingRef = useRef(working);
  const selectRef = useRef<(id: string | null) => void>(() => {});
  useEffect(() => { workingRef.current = working; }, [working]);

  // Atualiza os dados do servidor a cada 30 s
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 30_000);
    return () => clearInterval(t);
  }, [router]);

  useEffect(() => {
    const stage = stageRef.current, tagsEl = tagsRef.current;
    if (!stage || !tagsEl) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    stage.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const BG_DAY = new THREE.Color(0x243546), BG_NIGHT = new THREE.Color(0x060b13);
    const bg = BG_DAY.clone();
    scene.background = bg;
    scene.fog = new THREE.Fog(0x243546, 60, 120);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
    const HOME = new THREE.Vector3(-2, 31, 40);
    camera.position.copy(HOME);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minDistance = 8;
    controls.maxDistance = 80;

    const hemi = new THREE.HemisphereLight(0xfff3e0, 0x2a3340, 0.75 * Math.PI);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffe7c4, 1.3 * Math.PI);
    sun.position.set(-18, 30, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 22, bottom: -22, near: 1, far: 90 });
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const M = (c: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.1, ...o });
    const brass = M(0xc9a25a, { metalness: 0.85, roughness: 0.28 });
    const ivory = M(0xf1ece2, { roughness: 0.45 });
    const walnut = M(0x5b3b28, { roughness: 0.55 });
    const graphite = M(0x2a3038, { roughness: 0.6, metalness: 0.3 });
    const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      draw(c.getContext("2d")!);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };

    // Piso de mármore
    const marble = canvasTex(512, 512, (g) => {
      g.fillStyle = "#e7e1d6"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 40; i++) {
        g.strokeStyle = `rgba(150,140,125,${0.05 + Math.random() * 0.08})`; g.lineWidth = 0.5 + Math.random() * 1.5; g.beginPath();
        let x = Math.random() * 512, y = Math.random() * 512; g.moveTo(x, y);
        for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 160; y += (Math.random() - 0.5) * 160; g.lineTo(x, y); }
        g.stroke();
      }
      g.strokeStyle = "rgba(120,110,95,.35)"; g.lineWidth = 2; g.strokeRect(0, 0, 512, 512);
    });
    marble.wrapS = marble.wrapT = THREE.RepeatWrapping; marble.repeat.set(11, 7.5);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(44, 0.5, 30), M(0xffffff, { map: marble, roughness: 0.22, metalness: 0.05 }));
    floor.position.y = -0.25; floor.receiveShadow = true; scene.add(floor);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(46, 0.4, 32), graphite); plinth.position.y = -0.55; scene.add(plinth);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M(0x141c24, { roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.76; ground.receiveShadow = true; scene.add(ground);

    // Paredes de vidro e caixilhos de latão
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x9fc4d6, transparent: true, opacity: 0.14, roughness: 0.05, metalness: 0.1 });
    const glassWall = (len: number, axis: "x" | "z", fx: number, fz: number) => {
      const H = 6;
      const w = new THREE.Mesh(new THREE.BoxGeometry(axis === "x" ? len : 0.08, H, axis === "x" ? 0.08 : len), glass);
      w.position.set(fx, H / 2, fz); scene.add(w);
      const n = Math.round(len / 4);
      for (let i = 0; i <= n; i++) { const p = -len / 2 + (i * len) / n; if (axis === "x") box(0.14, H, 0.14, brass, fx + p, H / 2, fz); else box(0.14, H, 0.14, brass, fx, H / 2, fz + p); }
      if (axis === "x") box(len, 0.16, 0.18, brass, fx, H, fz); else box(0.18, 0.16, len, brass, fx, H, fz);
    };
    glassWall(44, "x", 0, -15); glassWall(30, "z", -22, 0);

    // Letreiro
    const signTex = canvasTex(1024, 200, (g) => {
      g.fillStyle = "#10161d"; g.fillRect(0, 0, 1024, 200);
      const gr = g.createLinearGradient(0, 40, 0, 160); gr.addColorStop(0, "#f3d9a1"); gr.addColorStop(1, "#b8893f");
      g.fillStyle = gr; g.font = "700 120px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "40px";
      g.fillText("NEXORA", 532, 104);
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.7), new THREE.MeshStandardMaterial({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.7, roughness: 0.4 }));
    sign.position.set(0, 8.2, -15.05); scene.add(sign);
    box(14.4, 3, 0.2, graphite, 0, 8.2, -15.2); box(0.2, 2.2, 0.2, brass, -5, 6.6, -15.1); box(0.2, 2.2, 0.2, brass, 5, 6.6, -15.1);
    [-12, 0, 12].forEach((x) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 6, 20), ivory); c.position.set(x, 3, -14.5); c.castShadow = true; scene.add(c); });

    const rug = (w: number, d: number, c: number, x: number, z: number) => { const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), M(c, { roughness: 0.95 })); r.position.set(x, 0.02, z); r.receiveShadow = true; scene.add(r); };
    rug(17, 22, 0x2f4a4f, -11.5, 0.5); rug(9, 24, 0x3b3552, 16.5, 0); rug(6, 26, 0x3a3a3a, 4.5, 0);
    const floorLabel = (txt: string, x: number, z: number) => {
      const t = canvasTex(512, 96, (g) => { g.fillStyle = "#d9bb80"; g.font = "600 46px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 256, 50); });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.1), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z); scene.add(m);
    };
    floorLabel("ESCRITÓRIO", -11.5, 13); floorLabel("FÁBRICA", 4.5, 13.6); floorLabel("DESCANSO", 16.5, 13);

    // Mesas e camas
    const seats: THREE.Vector3[] = [], beds: THREE.Vector3[] = [];
    const screens: { face: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>; lamp: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial> }[] = [];
    AGENTS.forEach((a, i) => {
      const x = -19 + (i % 5) * 3.75, z = Math.floor(i / 5) ? 4 : -5;
      const d = new THREE.Group(); d.position.set(x, 0, z); scene.add(d);
      box(2.6, 0.1, 1.3, walnut, 0, 1.05, 0, d); box(0.08, 1, 1.2, brass, -1.22, 0.5, 0, d); box(0.08, 1, 1.2, brass, 1.22, 0.5, 0, d);
      box(0.12, 0.4, 0.12, graphite, 0, 1.3, -0.38, d);
      box(1.5, 0.85, 0.06, graphite, 0, 1.85, -0.4, d);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.74), new THREE.MeshStandardMaterial({ color: 0x0b0f14, emissive: a.color, emissiveIntensity: 0.05 }));
      face.position.set(0, 1.85, -0.365); d.add(face);
      box(0.7, 0.03, 0.25, graphite, 0, 1.12, 0.15, d);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfff2d6, emissive: 0xffd79a, emissiveIntensity: 0 }));
      lamp.position.set(0.95, 1.55, -0.2); d.add(lamp); box(0.04, 0.45, 0.04, brass, 0.95, 1.3, -0.2, d);
      box(0.8, 0.1, 0.8, graphite, 0, 0.62, 1.05, d); box(0.8, 0.8, 0.1, graphite, 0, 1.05, 1.43, d); box(0.08, 0.6, 0.08, brass, 0, 0.3, 1.05, d);
      screens.push({ face, lamp });
      seats.push(new THREE.Vector3(x, 0.12, z + 1.05));
      const bx = 13.8 + (i % 2) * 5.2, bz = -10 + Math.floor(i / 2) * 5;
      const b = new THREE.Group(); b.position.set(bx, 0, bz); scene.add(b);
      box(1.7, 0.35, 2.8, walnut, 0, 0.3, 0, b); box(1.55, 0.22, 2.6, ivory, 0, 0.58, 0, b);
      box(1.2, 0.18, 0.5, M(0xe8e2f4), 0, 0.76, 1.0, b); box(1.6, 0.06, 1.5, M(a.color, { roughness: 0.8 }), 0, 0.7, -0.45, b);
      box(1.7, 1.2, 0.12, walnut, 0, 0.75, 1.42, b);
      beds.push(new THREE.Vector3(bx, 0.72, bz - 0.88));
    });
    const lounge = new THREE.PointLight(0xa497f2, 0.8, 22, 0); lounge.position.set(16.5, 5, 0); scene.add(lounge);

    // Fábrica
    box(1.8, 0.7, 24, graphite, 4.5, 0.35, 0); box(1.5, 0.04, 23.6, M(0x15191e, { roughness: 0.9 }), 4.5, 0.72, 0);
    box(0.1, 0.25, 24, brass, 3.6, 0.8, 0); box(0.1, 0.25, 24, brass, 5.4, 0.8, 0);
    box(3, 2.4, 2.4, ivory, 4.5, 1.2, -12); box(3, 2.4, 2.4, ivory, 4.5, 1.2, 12);
    const cubeMat = new THREE.MeshStandardMaterial({ color: 0xd2ae6d, metalness: 0.7, roughness: 0.3, emissive: 0xd2ae6d, emissiveIntensity: 0.15 });
    const cubes = Array.from({ length: 9 }, (_, i) => { const c = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), cubeMat); c.position.set(4.5, 1.05, -10 + i * 2.4); c.castShadow = true; scene.add(c); return c; });
    const arm = new THREE.Group(); arm.position.set(7.2, 0, 0); scene.add(arm);
    const abase = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.75, 0.5, 24), graphite); abase.position.y = 0.25; arm.add(abase);
    const turret = new THREE.Group(); turret.position.y = 0.5; arm.add(turret);
    const seg1 = new THREE.Group(); turret.add(seg1); box(0.35, 2.4, 0.35, M(0xe36d3f, { roughness: 0.4 }), 0, 1.2, 0, seg1);
    const elbow = new THREE.Group(); elbow.position.y = 2.4; seg1.add(elbow); box(0.3, 1.9, 0.3, M(0xe36d3f, { roughness: 0.4 }), 0, 0.95, 0, elbow);
    const claw = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), brass); claw.position.y = 1.95; elbow.add(claw);
    let factorySpeed = 0;

    // Agentes
    type P = { g: THREE.Group; head: THREE.Mesh; visor: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>; aL: THREE.Group; aR: THREE.Group; state: boolean | null; t: number; from: { p: THREE.Vector3; rx: number }; to: { p: THREE.Vector3; rx: number }; phase: number; zTimer: number };
    const people: P[] = AGENTS.map((a, i) => {
      const g = new THREE.Group(); scene.add(g);
      const body = M(a.color, { roughness: 0.35, metalness: 0.25 }), shell = M(0xf3efe8, { roughness: 0.35 });
      const parts: THREE.Mesh[] = [];
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.38, 0.85, 24), body); torso.position.y = 0.82; parts.push(torso);
      const hips = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), body); hips.position.y = 0.4; parts.push(hips);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 28, 20), shell); head.position.y = 1.5; parts.push(head);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.06), new THREE.MeshStandardMaterial({ color: 0x0b0f14, emissive: a.color, emissiveIntensity: 1 })); visor.position.set(0, 1.52, -0.28); parts.push(visor);
      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.45, 10), shell); legL.position.set(-0.15, 0.12, 0); parts.push(legL);
      const legR = legL.clone(); legR.position.x = 0.15; parts.push(legR);
      parts.forEach((m) => { m.castShadow = true; g.add(m); });
      const armPivot = (s: number) => { const p = new THREE.Group(); p.position.set(s * 0.43, 1.16, 0); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.55, 10), shell); m.position.y = -0.27; m.castShadow = true; p.add(m); g.add(p); return p; };
      const pose = { p: beds[i].clone(), rx: Math.PI / 2 };
      g.position.copy(pose.p); g.rotation.x = pose.rx;
      return { g, head, visor, aL: armPivot(-1), aR: armPivot(1), state: null, t: 1, from: pose, to: pose, phase: i * 0.7, zTimer: Math.random() * 1.5 };
    });
    const setState = (p: P, i: number, w: boolean) => {
      if (p.state === w) return;
      const first = p.state === null;
      p.state = w;
      const to = w ? { p: seats[i].clone(), rx: 0 } : { p: beds[i].clone(), rx: Math.PI / 2 };
      if (first) { p.g.position.copy(to.p); p.g.rotation.set(to.rx, 0, 0); p.from = p.to = to; p.t = 1; return; }
      p.from = { p: p.g.position.clone(), rx: p.g.rotation.x }; p.to = to; p.t = 0;
    };

    // Zzz
    const zTex = canvasTex(128, 128, (g) => { g.fillStyle = "#d9d2ff"; g.font = "700 92px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Z", 64, 70); });
    const zs: { s: THREE.Sprite; life: number; x0: number; dx: number }[] = [];
    const spawnZ = (pos: THREE.Vector3) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false })); s.position.copy(pos); s.scale.setScalar(0.35); scene.add(s); zs.push({ s, life: 0, x0: pos.x, dx: (Math.random() - 0.5) * 0.6 }); };

    // Etiquetas HTML
    const tags = AGENTS.map((a) => {
      const t = document.createElement("button");
      t.type = "button";
      t.className = "nx-tag";
      t.textContent = `${a.emoji} ${a.short}`;
      t.onclick = () => selectRef.current(a.id);
      tagsEl.appendChild(t);
      return t;
    });

    let camGoal: { target: THREE.Vector3; pos: THREE.Vector3 } | null = null;
    selectRef.current = (id) => {
      setSelected((cur) => {
        const next = cur === id ? null : id;
        const i = AGENTS.findIndex((a) => a.id === next);
        if (i >= 0) { const p = people[i].g.position; camGoal = { target: new THREE.Vector3(p.x, 1, p.z), pos: new THREE.Vector3(p.x + 6, 9, p.z + 11) }; }
        else camGoal = { target: new THREE.Vector3(0, 0, 0), pos: HOME.clone() };
        return next;
      });
    };
    controls.addEventListener("start", () => { camGoal = null; });

    const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    const ro = new ResizeObserver(resize); ro.observe(stage); resize();

    const clock = new THREE.Clock();
    const v = new THREE.Vector3();
    let night = 1, raf = 0;
    const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const tick = () => {
      const dt = Math.min(clock.getDelta(), 0.05), T = clock.elapsedTime, sp = reduce ? 0.3 : 1;
      const w = workingRef.current, count = w.filter(Boolean).length;
      people.forEach((p, i) => setState(p, i, w[i]));
      night += ((count ? 0 : 1) - night) * Math.min(1, dt * 1.5);
      bg.copy(BG_DAY).lerp(BG_NIGHT, night); (scene.fog as THREE.Fog).color.copy(bg);
      hemi.intensity = (0.75 - 0.5 * night) * Math.PI; sun.intensity = (1.3 - 1.0 * night) * Math.PI; lounge.intensity = 0.6 + 1.2 * night;
      factorySpeed += ((count ? 1 : 0) - factorySpeed) * Math.min(1, dt * 1.2);
      cubes.forEach((c) => { c.position.z += dt * 2.2 * factorySpeed * sp; if (c.position.z > 10.8) c.position.z -= 21.6; });
      turret.rotation.y = Math.PI + Math.sin(T * 1.1) * 0.9 * factorySpeed; seg1.rotation.z = 0.45 + Math.sin(T * 1.7) * 0.2 * factorySpeed; elbow.rotation.z = 1.5 + Math.cos(T * 1.7) * 0.35 * factorySpeed;
      cubeMat.emissiveIntensity = 0.1 + 0.5 * factorySpeed;
      people.forEach((p, i) => {
        if (p.t < 1) {
          p.t = Math.min(1, p.t + dt / 2.6); const e = ease(p.t);
          p.g.position.lerpVectors(p.from.p, p.to.p, e); p.g.position.y += Math.sin(Math.PI * e) * 2.2;
          p.g.rotation.x = p.from.rx + (p.to.rx - p.from.rx) * Math.min(1, e * 1.4);
          p.g.rotation.y = Math.sin(Math.PI * e) * (p.to.p.x > p.from.p.x ? -Math.PI / 2 : Math.PI / 2);
        }
        const on = !!p.state, sc = screens[i];
        if (on && p.t >= 1) {
          p.aL.rotation.x = 1.25 + Math.sin(T * 14 * sp + p.phase) * 0.12; p.aR.rotation.x = 1.25 + Math.sin(T * 14 * sp + p.phase + 1.6) * 0.12;
          p.g.position.y = seats[i].y + Math.abs(Math.sin(T * 2 + p.phase)) * 0.02;
        } else if (!on) {
          p.aL.rotation.x = p.aR.rotation.x = 0;
          if (p.t >= 1) {
            p.g.position.y = beds[i].y + Math.sin(T * 1.2 + p.phase) * 0.025;
            p.zTimer -= dt * sp;
            if (p.zTimer <= 0) { p.zTimer = 1.4 + Math.random() * 0.6; p.head.getWorldPosition(v); v.y += 0.45; spawnZ(v); }
          }
        }
        p.visor.material.emissiveIntensity += ((on ? 1.4 : 0.08) - p.visor.material.emissiveIntensity) * Math.min(1, dt * 3);
        sc.face.material.emissiveIntensity += ((on ? 1.1 + 0.15 * Math.sin(T * 3 + p.phase) : 0.04) - sc.face.material.emissiveIntensity) * Math.min(1, dt * 3);
        sc.lamp.material.emissiveIntensity += ((on ? 1.2 : 0) - sc.lamp.material.emissiveIntensity) * Math.min(1, dt * 3);
      });
      for (let k = zs.length - 1; k >= 0; k--) {
        const z = zs[k]; z.life += dt * sp; const L = z.life / 2.6;
        z.s.position.y += dt * 0.5 * sp; z.s.position.x = z.x0 + Math.sin(L * 5) * 0.15 + z.dx * L; z.s.scale.setScalar(0.3 + L * 0.35);
        z.s.material.opacity = L < 0.15 ? L / 0.15 : Math.max(0, 1 - (L - 0.15) / 0.85);
        if (L >= 1) { scene.remove(z.s); z.s.material.dispose(); zs.splice(k, 1); }
      }
      if (camGoal) { controls.target.lerp(camGoal.target, Math.min(1, dt * 2.5)); camera.position.lerp(camGoal.pos, Math.min(1, dt * 2.5)); if (camera.position.distanceTo(camGoal.pos) < 0.2) camGoal = null; }
      controls.update(); renderer.render(scene, camera);
      const W = stage.clientWidth, H = stage.clientHeight;
      people.forEach((p, i) => {
        p.head.getWorldPosition(v); v.y += 0.55; v.project(camera); const t = tags[i];
        if (v.z > 1) { t.style.display = "none"; return; }
        t.style.display = ""; t.style.left = `${((v.x + 1) / 2) * W}px`; t.style.top = `${((1 - v.y) / 2) * H}px`;
        t.dataset.on = p.state ? "1" : "0";
      });
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
      tags.forEach((t) => t.remove());
      scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const mat = m.material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose()); });
      renderer.dispose(); renderer.domElement.remove();
    };
  }, []);

  const count = working.filter(Boolean).length;

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
      <div className="relative h-[62vh] min-h-[420px] overflow-hidden rounded-xl border border-border bg-[#0a1118]">
        <div ref={stageRef} className="absolute inset-0 [&>canvas]:block [&>canvas]:size-full [&>canvas]:touch-none" />
        <div ref={tagsRef} className="pointer-events-none absolute inset-0 overflow-hidden [&_.nx-tag]:pointer-events-auto [&_.nx-tag]:absolute [&_.nx-tag]:-translate-x-1/2 [&_.nx-tag]:-translate-y-full [&_.nx-tag]:whitespace-nowrap [&_.nx-tag]:rounded-full [&_.nx-tag]:border [&_.nx-tag]:border-[#d2ae6d]/30 [&_.nx-tag]:bg-[#0d151d]/85 [&_.nx-tag]:px-2.5 [&_.nx-tag]:py-0.5 [&_.nx-tag]:text-[12px] [&_.nx-tag]:text-[#efe9dd] [&_.nx-tag[data-on='1']]:border-[#7fd8a8]" />
        <div className="absolute left-3 top-3 flex rounded-full border border-[#d2ae6d]/30 bg-[#0d151d]/85 p-1" role="group" aria-label="O que mostrar">
          {([["live", "Ao vivo"], ["work", "Todos trabalhando"], ["sleep", "Todos dormindo"]] as const).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)}
              className={cn("rounded-full px-3 py-1.5 text-[12.5px] font-medium text-[#9ca6ae]", mode === k && "bg-[#d2ae6d] text-[#1b1408]")}>{label}</button>
          ))}
        </div>
        <p className="absolute bottom-3 left-3 rounded-full bg-[#0d151d]/85 px-3 py-1 text-[12px] text-[#9ca6ae]">Arraste para girar · role para aproximar · clique num agente</p>
      </div>

      <aside className="rounded-xl border border-border bg-surface" aria-label="Equipe">
        <div className="flex items-baseline justify-between border-b border-border px-4 py-3">
          <h2 className="text-[14px] font-semibold">Equipe de agentes</h2>
          <span className="text-[12px] text-muted">{count} trabalhando · {AGENTS.length - count} descansando</span>
        </div>
        <ul className="max-h-[56vh] divide-y divide-border overflow-y-auto">
          {AGENTS.map((a, i) => {
            const s = byId.get(a.id), on = working[i], open = selected === a.id;
            const recent = log.filter((l) => l.agent_id === a.id).slice(0, 3);
            return (
              <li key={a.id}>
                <button type="button" onClick={() => selectRef.current(a.id)} className={cn("grid w-full grid-cols-[24px_1fr_auto] items-center gap-x-2.5 px-4 py-2.5 text-left hover:bg-surface-2/60", open && "bg-surface-2")}>
                  <span className="text-[17px]" aria-hidden>{a.emoji}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-medium">{s?.name ?? a.short}</span>
                    <span className="block truncate text-[12px] text-muted">{on && s?.tarefa && mode === "live" ? `Agora: ${s.tarefa}` : a.role}</span>
                  </span>
                  <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-semibold", on ? "border-success text-success" : "border-border-strong text-muted")}>{on ? "Trabalhando" : "Descansando"}</span>
                </button>
                {open && (
                  <div className="space-y-1 px-4 pb-3 pl-[50px] text-[12.5px]">
                    <p><span className="text-muted">Turno:</span> {ruleText(a.rule)} · <span className="text-muted">próximo:</span> {nextRun(a.rule)}</p>
                    {s?.ultimo ? <p><span className="text-muted">Último trabalho ({ago(s.atualizado_em)}):</span> {s.ultimo}</p> : <p className="text-muted">Ainda não registrou trabalho.</p>}
                    {recent.length > 0 && (
                      <ul className="mt-1 space-y-0.5 text-muted">
                        {recent.map((l) => <li key={l.created_at}>· {l.texto} <span className="opacity-70">({ago(l.created_at)})</span></li>)}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}
