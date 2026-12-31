// GeekFon avatar v1 (Sean, 2026-12-31: "being able to create their own avatars ...
// like in the video games where they choose the eyes, they choose the hair").
// A layered SVG bust in flat, hard-cel GeekFon style: one flat fill, one shade
// shape, one dark line weight. Every part is chosen by id from the lists below,
// so a saved config is only ids and palette keys: anything unknown falls back to
// the default, and nothing a member saves is ever drawn as raw markup.
// New outfits (Humble Cabbage, later) are new entries in OUTFITS.

export const SKIN = { s1: "#FFE3CF", s2: "#F7CFAE", s3: "#E9B48C", s4: "#CF9467", s5: "#A86F45", s6: "#8A5634", s7: "#653C22", s8: "#47291A" } as const;
export const HAIR_COLOR = { black: "#1E1B22", brown: "#5B3A24", chestnut: "#8A4B2A", blonde: "#E8C26A", white: "#EDEDF2", red: "#C8342F", pink: "#F27CB7", blue: "#3D7BE0", green: "#3FB57A", purple: "#8A5CE0" } as const;
export const EYE_COLOR = { brown: "#6B3F22", hazel: "#8F7B2E", green: "#2F8F5B", blue: "#2E6FD1", gray: "#7C8794", violet: "#8A4FD6" } as const;
export const OUTFIT_COLOR = { ink: "#1C1C22", yellow: "#ECE22D", pink: "#E91E8C", teal: "#1FB5A8", red: "#D93A3A", white: "#F2F2F5" } as const;
export const BG = { yellow: "#ECE22D", pink: "#E91E8C", teal: "#1FB5A8", violet: "#7A5CF0", ink: "#24242C", sky: "#9FD3FF" } as const;

export const FACES = ["oval", "round", "sharp"] as const;
export const EYES = ["anime", "sharp", "sleepy", "round", "happy"] as const;
export const BROWS = ["soft", "bold", "raised", "angry"] as const;
export const MOUTHS = ["smile", "grin", "calm", "smirk", "open"] as const;
export const HAIRS = ["spiky", "bob", "long", "buzz", "curly", "ponytail", "sweep", "buns"] as const;
export const OUTFITS = ["hoodie", "bomber", "kimono", "leather", "tee", "track"] as const;
export const EXTRAS = ["none", "glasses", "headphones", "earrings"] as const;

export type AvatarConfig = {
  skin: keyof typeof SKIN; face: (typeof FACES)[number];
  eyes: (typeof EYES)[number]; eyeColor: keyof typeof EYE_COLOR;
  brows: (typeof BROWS)[number]; mouth: (typeof MOUTHS)[number];
  hair: (typeof HAIRS)[number]; hairColor: keyof typeof HAIR_COLOR;
  outfit: (typeof OUTFITS)[number]; outfitColor: keyof typeof OUTFIT_COLOR;
  extra: (typeof EXTRAS)[number]; bg: keyof typeof BG;
};

export const DEFAULT_AVATAR: AvatarConfig = {
  skin: "s3", face: "oval", eyes: "anime", eyeColor: "brown", brows: "soft", mouth: "smile",
  hair: "spiky", hairColor: "black", outfit: "hoodie", outfitColor: "ink", extra: "none", bg: "yellow",
};

const pick = <T extends string>(v: unknown, list: readonly T[], d: T): T => (typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : d);
const key = <O extends Record<string, string>>(v: unknown, o: O, d: keyof O): keyof O => (typeof v === "string" && v in o ? (v as keyof O) : d);

// Anything read back from storage goes through here first.
export function cleanAvatar(raw: unknown): AvatarConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_AVATAR;
  return {
    skin: key(r.skin, SKIN, d.skin), face: pick(r.face, FACES, d.face),
    eyes: pick(r.eyes, EYES, d.eyes), eyeColor: key(r.eyeColor, EYE_COLOR, d.eyeColor),
    brows: pick(r.brows, BROWS, d.brows), mouth: pick(r.mouth, MOUTHS, d.mouth),
    hair: pick(r.hair, HAIRS, d.hair), hairColor: key(r.hairColor, HAIR_COLOR, d.hairColor),
    outfit: pick(r.outfit, OUTFITS, d.outfit), outfitColor: key(r.outfitColor, OUTFIT_COLOR, d.outfitColor),
    extra: pick(r.extra, EXTRAS, d.extra), bg: key(r.bg, BG, d.bg),
  };
}

export function randomAvatar(): AvatarConfig {
  const any = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
  return cleanAvatar({
    skin: any(Object.keys(SKIN)), face: any(FACES), eyes: any(EYES), eyeColor: any(Object.keys(EYE_COLOR)),
    brows: any(BROWS), mouth: any(MOUTHS), hair: any(HAIRS), hairColor: any(Object.keys(HAIR_COLOR)),
    outfit: any(OUTFITS), outfitColor: any(Object.keys(OUTFIT_COLOR)), extra: any(EXTRAS), bg: any(Object.keys(BG)),
  });
}

// Darker shade of a hex color, for the one cel shadow per part.
function shade(hex: string, f = 0.78): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f))).toString(16).padStart(2, "0");
  return `#${c(16)}${c(8)}${c(0)}`;
}

const LINE = "#16141A";
const W = 2.6;

const FACE_PATH: Record<AvatarConfig["face"], string> = {
  oval: "M66 92C66 62 80 50 100 50C120 50 134 62 134 92C134 116 120 136 100 139C80 136 66 116 66 92Z",
  round: "M63 94C63 63 80 51 100 51C120 51 137 63 137 94C137 119 121 135 100 135C79 135 63 119 63 94Z",
  sharp: "M67 90C67 61 81 50 100 50C119 50 133 61 133 90L130 112L106 139H94L70 112Z",
};

// [behind the head, in front of the face]
const HAIR_PATH: Record<AvatarConfig["hair"], [string | null, string]> = {
  spiky: [null, "M62 96C55 62 70 36 100 34C132 34 148 60 138 96L134 80L128 88L124 70L114 80L108 64L98 78L90 64L84 80L74 70L70 88Z"],
  bob: ["M60 92C56 56 76 38 100 38C124 38 144 56 140 92L144 134H120L118 104H82L80 134H56Z", "M64 88C62 60 78 42 100 42C122 42 138 60 136 88C128 80 118 70 112 62C104 72 86 78 64 88Z"],
  long: ["M60 90C56 54 76 36 100 36C124 36 144 54 140 90L150 176H118L116 110H84L82 176H50Z", "M63 92C60 58 78 40 100 40C122 40 140 58 137 92L128 76C116 72 106 62 100 52C94 62 84 72 72 76Z"],
  buzz: [null, "M66 84C66 58 80 46 100 46C120 46 134 58 134 84C128 70 116 62 100 62C84 62 72 70 66 84Z"],
  curly: ["M56 96C44 84 48 66 58 60C56 44 72 32 86 36C94 26 110 26 118 36C132 32 146 44 142 60C154 68 156 86 144 96Z", "M64 86C60 70 66 58 78 56C82 48 94 46 100 52C108 46 120 48 124 56C136 58 142 70 136 86C130 76 120 72 112 74C104 68 94 68 88 74C80 72 70 76 64 86Z"],
  ponytail: ["M128 56C150 60 158 84 150 112C146 126 138 134 132 138C138 116 136 90 128 72Z", "M64 90C60 58 78 40 100 40C122 40 140 58 136 90C130 76 118 66 104 62C92 70 78 76 64 90Z"],
  sweep: [null, "M62 94C56 60 74 38 102 38C130 38 146 58 138 90C132 78 124 72 116 70C104 66 84 70 74 80C70 84 66 88 62 94Z"],
  buns: ["M64 50A15 15 0 1 1 82 42A15 15 0 0 1 64 50ZM136 50A15 15 0 1 0 118 42A15 15 0 0 0 136 50Z", "M64 90C60 58 78 42 100 42C122 42 140 58 136 90C126 80 116 74 100 72C84 74 74 80 64 90Z"],
};

function Eyes({ c }: { c: AvatarConfig }) {
  const iris = EYE_COLOR[c.eyeColor];
  const one = (x: number, flip: number) => {
    switch (c.eyes) {
      case "anime": return (
        <g key={x}>
          <ellipse cx={x} cy={99} rx={8.5} ry={10} fill="#fff" stroke={LINE} strokeWidth={1.6} />
          <ellipse cx={x} cy={100.5} rx={6} ry={8} fill={iris} />
          <ellipse cx={x} cy={102} rx={3} ry={4.2} fill={LINE} />
          <circle cx={x + 2.4 * flip} cy={96} r={2.2} fill="#fff" />
          <path d={`M${x - 10} ${93} Q${x} ${85} ${x + 10} ${93}`} fill="none" stroke={LINE} strokeWidth={3.4} strokeLinecap="round" />
        </g>);
      case "sharp": return (
        <g key={x}>
          <path d={`M${x - 10} 100Q${x} 91 ${x + 10} ${98}Q${x} 106 ${x - 10} 100Z`} fill="#fff" stroke={LINE} strokeWidth={1.6} />
          <circle cx={x} cy={99.5} r={4.6} fill={iris} />
          <circle cx={x} cy={99.5} r={2.2} fill={LINE} />
          <path d={`M${x - 11} 99Q${x} 89 ${x + 11} ${96}`} fill="none" stroke={LINE} strokeWidth={3.2} strokeLinecap="round" />
        </g>);
      case "sleepy": return (
        <g key={x}>
          <path d={`M${x - 9} 100Q${x} 108 ${x + 9} 100Z`} fill="#fff" stroke={LINE} strokeWidth={1.6} />
          <path d={`M${x - 5} 100.5Q${x} 106 ${x + 5} 100.5Z`} fill={iris} />
          <path d={`M${x - 10} 100H${x + 10}`} stroke={LINE} strokeWidth={3.2} strokeLinecap="round" />
        </g>);
      case "round": return (
        <g key={x}>
          <circle cx={x} cy={100} r={7.5} fill="#fff" stroke={LINE} strokeWidth={1.8} />
          <circle cx={x} cy={100.5} r={4.6} fill={iris} />
          <circle cx={x} cy={100.5} r={2.2} fill={LINE} />
          <circle cx={x + 1.8 * flip} cy={98} r={1.4} fill="#fff" />
        </g>);
      case "happy": return <path key={x} d={`M${x - 9} 102Q${x} 92 ${x + 9} 102`} fill="none" stroke={LINE} strokeWidth={3.2} strokeLinecap="round" />;
    }
  };
  return <>{one(84, -1)}{one(116, 1)}</>;
}

function Brows({ c }: { c: AvatarConfig }) {
  const col = shade(HAIR_COLOR[c.hairColor], 0.7);
  const d: Record<AvatarConfig["brows"], [string, string]> = {
    soft: ["M75 84Q84 80 92 83", "M108 83Q116 80 125 84"],
    bold: ["M74 85L92 81", "M108 81L126 85"],
    raised: ["M75 82Q84 75 92 80", "M108 80Q116 75 125 82"],
    angry: ["M75 80L92 86", "M108 86L125 80"],
  };
  const [l, r] = d[c.brows];
  const w = c.brows === "bold" ? 4.6 : 3.2;
  return <g fill="none" stroke={col} strokeWidth={w} strokeLinecap="round"><path d={l} /><path d={r} /></g>;
}

function Mouth({ c }: { c: AvatarConfig }) {
  switch (c.mouth) {
    case "smile": return <path d="M90 121Q100 129 110 121" fill="none" stroke={LINE} strokeWidth={2.6} strokeLinecap="round" />;
    case "grin": return <path d="M88 119Q100 133 112 119Z" fill="#fff" stroke={LINE} strokeWidth={2.4} strokeLinejoin="round" />;
    case "calm": return <path d="M93 123H107" stroke={LINE} strokeWidth={2.6} strokeLinecap="round" />;
    case "smirk": return <path d="M91 124Q102 125 110 118" fill="none" stroke={LINE} strokeWidth={2.6} strokeLinecap="round" />;
    case "open": return <g><ellipse cx={100} cy={123} rx={6} ry={5} fill="#7A2230" stroke={LINE} strokeWidth={2.2} /><path d="M96 126Q100 124 104 126" fill="none" stroke="#E46A7A" strokeWidth={2} /></g>;
  }
}

function Outfit({ c }: { c: AvatarConfig }) {
  const base = OUTFIT_COLOR[c.outfitColor];
  const dark = shade(base, 0.72);
  const trim = c.outfitColor === "white" ? "#1C1C22" : c.outfitColor === "ink" ? "#ECE22D" : "#F2F2F5";
  const torso = "M26 200C26 168 52 152 84 147H116C148 152 174 168 174 200Z";
  const shadow = "M26 200C26 180 36 166 50 159C46 172 46 186 48 200Z";
  const common = (<><path d={torso} fill={base} stroke={LINE} strokeWidth={W} /><path d={shadow} fill={dark} /></>);
  switch (c.outfit) {
    case "hoodie": return (<g>
      <path d="M70 150C70 134 84 138 100 146C116 138 130 134 130 150L122 162H78Z" fill={dark} stroke={LINE} strokeWidth={W} />
      {common}
      <path d="M80 150Q100 170 120 150" fill="none" stroke={LINE} strokeWidth={W} />
      <path d="M92 162V182M108 162V182" stroke={trim} strokeWidth={2.4} strokeLinecap="round" />
      <path d="M74 186H126V200H74Z" fill={dark} stroke={LINE} strokeWidth={2} />
    </g>);
    case "bomber": return (<g>{common}
      <path d="M84 147Q100 158 116 147L118 156Q100 166 82 156Z" fill={trim} stroke={LINE} strokeWidth={2} />
      <path d="M100 162V200" stroke={LINE} strokeWidth={2.2} />
      <path d="M36 172L48 168M164 172L152 168" stroke={trim} strokeWidth={3} strokeLinecap="round" />
    </g>);
    case "kimono": return (<g>{common}
      <path d="M84 147L112 200H96L80 160Z" fill={trim} stroke={LINE} strokeWidth={2} />
      <path d="M116 147L104 176" stroke={LINE} strokeWidth={2.2} />
      <path d="M60 190H140V200H60Z" fill={dark} stroke={LINE} strokeWidth={2} />
    </g>);
    case "leather": return (<g>{common}
      <path d="M86 148L100 176L114 148Z" fill="#F2F2F5" stroke={LINE} strokeWidth={2} />
      <path d="M84 147L70 170L92 178L100 176ZM116 147L130 170L108 178L100 176Z" fill={dark} stroke={LINE} strokeWidth={2} strokeLinejoin="round" />
      <circle cx={122} cy={186} r={2} fill={trim} /><circle cx={78} cy={186} r={2} fill={trim} />
    </g>);
    case "tee": return (<g>{common}
      <path d="M84 147Q100 162 116 147" fill="none" stroke={LINE} strokeWidth={W} />
      <path d="M92 176L100 168L108 176L100 184Z" fill={trim} stroke={LINE} strokeWidth={1.6} />
    </g>);
    case "track": return (<g>{common}
      <path d="M86 146L100 160L114 146" fill="none" stroke={trim} strokeWidth={4} />
      <path d="M100 160V200" stroke={LINE} strokeWidth={2.2} />
      <path d="M40 166L54 200M160 166L146 200" stroke={trim} strokeWidth={5} />
    </g>);
  }
}

export default function GeekAvatar({ config, size = 160, title }: { config: AvatarConfig; size?: number; title?: string }) {
  const c = cleanAvatar(config);
  const skin = SKIN[c.skin], skinDark = shade(skin, 0.84);
  const hair = HAIR_COLOR[c.hairColor], hairDark = shade(hair, 0.72);
  const [hairBack, hairFront] = HAIR_PATH[c.hair];
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={title || "GeekFon avatar"} style={{ display: "block", borderRadius: "50%" }}>
      <rect width="200" height="200" fill={BG[c.bg]} />
      <circle cx="100" cy="100" r="78" fill="#fff" opacity=".18" />
      {hairBack ? <path d={hairBack} fill={hairDark} stroke={LINE} strokeWidth={W} strokeLinejoin="round" /> : null}
      <path d="M88 124H112V152Q100 160 88 152Z" fill={skinDark} stroke={LINE} strokeWidth={W} />
      <Outfit c={c} />
      <ellipse cx="65" cy="98" rx="6" ry="10" fill={skin} stroke={LINE} strokeWidth={W} />
      <ellipse cx="135" cy="98" rx="6" ry="10" fill={skin} stroke={LINE} strokeWidth={W} />
      <path d={FACE_PATH[c.face]} fill={skin} stroke={LINE} strokeWidth={W} strokeLinejoin="round" />
      <path d="M70 108C74 126 86 136 100 138C90 132 80 122 76 104Z" fill={skinDark} opacity=".7" />
      <ellipse cx="78" cy="113" rx="6" ry="3" fill="#F08A8A" opacity=".35" />
      <ellipse cx="122" cy="113" rx="6" ry="3" fill="#F08A8A" opacity=".35" />
      <Brows c={c} />
      <Eyes c={c} />
      <path d="M100 106L97 113H101" fill="none" stroke={skinDark === skin ? LINE : shade(skin, 0.62)} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <Mouth c={c} />
      <path d={hairFront} fill={hair} stroke={LINE} strokeWidth={W} strokeLinejoin="round" />
      {c.extra === "glasses" ? (
        <g fill="none" stroke={LINE} strokeWidth={2.6}><rect x="72" y="90" width="24" height="18" rx="5" fill="#fff" fillOpacity=".15" /><rect x="104" y="90" width="24" height="18" rx="5" fill="#fff" fillOpacity=".15" /><path d="M96 98H104M72 96L64 94M128 96L136 94" /></g>
      ) : c.extra === "headphones" ? (
        <g stroke={LINE} strokeWidth={W}><path d="M58 98C56 52 76 30 100 30C124 30 144 52 142 98" fill="none" strokeWidth={6} /><path d="M58 98C56 52 76 30 100 30C124 30 144 52 142 98" fill="none" stroke={OUTFIT_COLOR.pink} strokeWidth={3} /><rect x="50" y="86" width="16" height="26" rx="6" fill={OUTFIT_COLOR.pink} /><rect x="134" y="86" width="16" height="26" rx="6" fill={OUTFIT_COLOR.pink} /></g>
      ) : c.extra === "earrings" ? (
        <g fill="#ECE22D" stroke={LINE} strokeWidth={1.6}><circle cx="64" cy="112" r="3.4" /><circle cx="136" cy="112" r="3.4" /></g>
      ) : null}
    </svg>
  );
}
