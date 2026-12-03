#!/usr/bin/env node
import { Resvg } from "@resvg/resvg-js";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import satori from "satori";

const args = process.argv.slice(2);
const getArg = (flag, fallback = "") => {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
};

const inputPath = getArg("--input", "summary.json");
const themeName = getArg("--theme", "ide-noir");
const paletteName = getArg("--palette", "lime");
const formatArg = getArg("--format", "9:16");
const outBase = getArg("--out", "output");

const DIMENSIONS = {
  "9:16": { width: 1080, height: 1920, slug: "stories-9x16", safeBottom: 170 },
  "4:5": { width: 1080, height: 1350, slug: "carousel-4x5", safeBottom: 70 },
  "16:9": { width: 1200, height: 675, slug: "wide-16x9", safeBottom: 36 },
};

const ACCENTS = {
  lime: { primary: "#a3e635", soft: "rgba(163, 230, 53, 0.16)", glow: "#84cc16" },
  indigo: { primary: "#818cf8", soft: "rgba(129, 140, 248, 0.18)", glow: "#6366f1" },
  coral: { primary: "#fb7185", soft: "rgba(251, 113, 133, 0.18)", glow: "#f97316" },
};

function getPalette() {
  if (themeName === "blueprint-spec") {
    return {
      isLight: true,
      bg: "#f4f6fa",
      surface: "#ffffff",
      surfaceAlt: "#e9eff8",
      border: "#1e293b",
      borderSoft: "#cbd5e1",
      text: "#0f172a",
      muted: "#475569",
      accent: "#2563eb",
      accentSoft: "rgba(37, 99, 235, 0.12)",
      accentText: "#ffffff",
    };
  }
  const ac = ACCENTS[paletteName] || ACCENTS.lime;
  return {
    isLight: false,
    bg: "#09090b",
    surface: "#121217",
    surfaceAlt: "#18181f",
    border: "#27272f",
    borderSoft: "#22222a",
    text: "#fafafa",
    muted: "#a1a1aa",
    accent: ac.primary,
    accentSoft: ac.soft,
    accentText: "#09090b",
  };
}

function h(type, style = {}, ...children) {
  const flat = children.flat().filter((c) => c !== null && c !== undefined && c !== false);
  const props = { style: { display: "flex", ...style } };
  if (flat.length === 1) props.children = flat[0];
  else if (flat.length > 1) props.children = flat;
  return { type, props };
}

function loadFonts() {
  const root = process.cwd();
  const candidatesRegular = [
    join(root, "assets", "fonts", "Inter-Regular.ttf"),
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "C:\\Windows\\Fonts\\segoeui.ttf",
    "C:\\Windows\\Fonts\\arial.ttf",
  ];
  const candidatesBold = [
    join(root, "assets", "fonts", "Inter-Bold.ttf"),
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "C:\\Windows\\Fonts\\segoeuib.ttf",
    "C:\\Windows\\Fonts\\arialbd.ttf",
  ];
  const candidatesMono = [
    join(root, "assets", "fonts", "JetBrainsMono-Regular.ttf"),
    "/System/Library/Fonts/Supplemental/Courier New.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    "C:\\Windows\\Fonts\\consola.ttf",
  ];

  const pick = (list) => list.find((p) => existsSync(p));
  const regPath = pick(candidatesRegular);
  const boldPath = pick(candidatesBold) || regPath;
  const monoPath = pick(candidatesMono) || regPath;

  if (!regPath) {
    throw new Error(
      "No se encontraron fuentes .ttf. Copia Inter-Regular.ttf e Inter-Bold.ttf en ./assets/fonts/."
    );
  }

  return [
    { name: "DevSans", data: readFileSync(regPath), weight: 400, style: "normal" },
    { name: "DevSans", data: readFileSync(boldPath), weight: 700, style: "normal" },
    { name: "DevMono", data: readFileSync(monoPath), weight: 400, style: "normal" },
  ];
}

function fmtNum(n) {
  return Number(n || 0).toLocaleString("en-US");
}

function shell(dim, pal, summary, cardTag, content) {
  const isWide = dim.width > dim.height;
  const padX = isWide ? 56 : 72;
  const padTop = isWide ? 36 : 76;

  return h(
    "div",
    {
      width: `${dim.width}px`,
      height: `${dim.height}px`,
      backgroundColor: pal.bg,
      color: pal.text,
      fontFamily: "DevSans",
      flexDirection: "column",
      justifyContent: "space-between",
      paddingLeft: `${padX}px`,
      paddingRight: `${padX}px`,
      paddingTop: `${padTop}px`,
      paddingBottom: `${dim.safeBottom}px`,
      borderTop: `8px solid ${pal.accent}`,
    },
    // Header
    h(
      "div",
      {
        width: "100%",
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
      },
      h(
        "div",
        {
          fontFamily: "DevMono",
          fontSize: isWide ? 18 : 22,
          color: pal.accent,
          backgroundColor: pal.accentSoft,
          padding: "8px 18px",
          borderRadius: 999,
          border: `1px solid ${pal.accent}`,
        },
        cardTag
      ),
      h(
        "div",
        {
          fontFamily: "DevMono",
          fontSize: isWide ? 18 : 22,
          color: pal.muted,
        },
        `@${summary.developer.username} · ${summary.year}`
      )
    ),
    // Body
    h(
      "div",
      {
        flexDirection: "column",
        justifyContent: "center",
        flexGrow: 1,
        width: "100%",
        marginTop: isWide ? 16 : 36,
        marginBottom: isWide ? 16 : 36,
      },
      content
    ),
    // Fixed Footer
    h(
      "div",
      {
        width: "100%",
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        borderTop: `1px solid ${pal.borderSoft}`,
        paddingTop: isWide ? 14 : 22,
        fontFamily: "DevMono",
        fontSize: isWide ? 15 : 19,
        color: pal.muted,
      },
      h("div", { fontWeight: 700, color: pal.text }, summary.branding.left),
      h("div", { color: pal.accent }, summary.branding.right)
    )
  );
}

function card01DevAge(dim, pal, s) {
  const isWide = dim.width > dim.height;
  const badges = s.developer.achievements.length
    ? s.developer.achievements
    : ["2026 Builder", `${s.developer.tenureYears} años en GitHub`];

  return shell(
    dim,
    pal,
    s,
    "01 / EDAD DE DEVELOPER",
    h(
      "div",
      {
        flexDirection: isWide ? "row" : "column",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100%",
        gap: isWide ? 48 : 36,
      },
      h(
        "div",
        {
          flexDirection: "column",
          alignItems: isWide ? "flex-start" : "center",
        },
        h(
          "div",
          {
            fontSize: isWide ? 24 : 32,
            color: pal.muted,
            fontFamily: "DevMono",
            marginBottom: 8,
          },
          "TU EDAD DE INGENIERÍA"
        ),
        h(
          "div",
          {
            fontSize: isWide ? 168 : 250,
            fontWeight: 700,
            lineHeight: 0.95,
            color: pal.accent,
          },
          String(s.devAge.devAge)
        )
      ),
      h(
        "div",
        {
          flexDirection: "column",
          alignItems: isWide ? "flex-start" : "center",
          maxWidth: isWide ? "600px" : "900px",
          backgroundColor: pal.surface,
          border: `2px solid ${pal.border}`,
          borderRadius: 24,
          padding: isWide ? "28px 34px" : "40px 44px",
        },
        h(
          "div",
          {
            fontSize: isWide ? 34 : 46,
            fontWeight: 700,
            color: pal.text,
            marginBottom: 14,
          },
          s.devAge.title
        ),
        h(
          "div",
          {
            fontSize: isWide ? 20 : 28,
            color: pal.muted,
            lineHeight: 1.4,
            marginBottom: 24,
          },
          s.devAge.tagline
        ),
        h(
          "div",
          {
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 10,
          },
          ...badges.slice(0, 5).map((b) =>
            h(
              "div",
              {
                fontFamily: "DevMono",
                fontSize: isWide ? 15 : 20,
                backgroundColor: pal.surfaceAlt,
                border: `1px solid ${pal.border}`,
                borderRadius: 10,
                padding: "8px 14px",
                color: pal.text,
              },
              `★ ${b}`
            )
          )
        )
      )
    )
  );
}

function card02Volume(dim, pal, s) {
  const isWide = dim.width > dim.height;
  return shell(
    dim,
    pal,
    s,
    "02 / EL VOLUMEN DEL AÑO",
    h(
      "div",
      { flexDirection: "column", width: "100%", gap: isWide ? 20 : 34 },
      h(
        "div",
        { flexDirection: "column", alignItems: isWide ? "flex-start" : "center" },
        h(
          "div",
          { fontFamily: "DevMono", fontSize: isWide ? 20 : 28, color: pal.muted },
          "COMMITS VERIFICADOS EN 2026"
        ),
        h(
          "div",
          {
            fontSize: isWide ? 116 : 168,
            fontWeight: 700,
            color: pal.accent,
            lineHeight: 1.0,
          },
          fmtNum(s.volume.commits)
        )
      ),
      h(
        "div",
        { flexDirection: "row", width: "100%", gap: 20 },
        h(
          "div",
          {
            flexGrow: 1,
            flexDirection: "column",
            backgroundColor: pal.surface,
            border: `2px solid ${pal.border}`,
            borderRadius: 20,
            padding: isWide ? "20px 26px" : "30px 34px",
          },
          h("div", { fontFamily: "DevMono", fontSize: isWide ? 16 : 22, color: pal.muted }, "PROMPTS ENVIADOS"),
          h("div", { fontSize: isWide ? 44 : 62, fontWeight: 700, marginTop: 6 }, fmtNum(s.volume.prompts))
        ),
        h(
          "div",
          {
            flexGrow: 1,
            flexDirection: "column",
            backgroundColor: pal.surface,
            border: `2px solid ${pal.border}`,
            borderRadius: 20,
            padding: isWide ? "20px 26px" : "30px 34px",
          },
          h("div", { fontFamily: "DevMono", fontSize: isWide ? 16 : 22, color: pal.muted }, "LÍNEAS DE CÓDIGO"),
          h("div", { fontSize: isWide ? 44 : 62, fontWeight: 700, marginTop: 6 }, fmtNum(s.volume.loc))
        )
      ),
      h(
        "div",
        {
          backgroundColor: pal.accentSoft,
          border: `2px solid ${pal.accent}`,
          borderRadius: 20,
          padding: isWide ? "20px 28px" : "32px 38px",
          fontSize: isWide ? 22 : 30,
          lineHeight: 1.38,
          color: pal.text,
          fontWeight: 700,
        },
        `"${s.volume.roast}"`
      )
    )
  );
}

function card03Obsession(dim, pal, s) {
  const isWide = dim.width > dim.height;
  const rows = [
    ["COMMITS EN 2026", fmtNum(s.obsession.commits)],
    ["PROMPTS INVERTIDOS", fmtNum(s.obsession.prompts)],
    ["LÍNEAS GENERADAS / LOC", fmtNum(s.obsession.loc)],
    ["MES PICO DE ACTIVIDAD", s.obsession.peakMonth.toUpperCase()],
    ["PESO EN TU AÑO", `${s.obsession.sharePercent}%`],
  ];

  return shell(
    dim,
    pal,
    s,
    "03 / TU OBSESIÓN DEL AÑO",
    h(
      "div",
      {
        flexDirection: "column",
        width: "100%",
        backgroundColor: pal.surface,
        border: `2px solid ${pal.border}`,
        borderRadius: 26,
        padding: isWide ? "26px 38px" : "46px 48px",
        gap: isWide ? 14 : 26,
      },
      h(
        "div",
        { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
        h("div", { fontFamily: "DevMono", fontSize: isWide ? 16 : 22, color: pal.muted }, "RECEIPT // PROYECTO #1"),
        h(
          "div",
          {
            fontFamily: "DevMono",
            fontSize: isWide ? 16 : 22,
            color: pal.accentText,
            backgroundColor: pal.accent,
            padding: "6px 14px",
            borderRadius: 8,
            fontWeight: 700,
          },
          "TOP OBSESSION"
        )
      ),
      h(
        "div",
        {
          fontSize: isWide ? 48 : 70,
          fontWeight: 700,
          color: pal.text,
          borderBottom: `2px dashed ${pal.border}`,
          paddingBottom: isWide ? 14 : 24,
        },
        s.obsession.project
      ),
      h(
        "div",
        { flexDirection: "column", gap: isWide ? 10 : 18 },
        ...rows.map(([label, val]) =>
          h(
            "div",
            {
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              fontFamily: "DevMono",
              fontSize: isWide ? 20 : 28,
            },
            h("div", { color: pal.muted }, label),
            h("div", { color: pal.text, fontWeight: 700 }, val)
          )
        )
      ),
      // Barcode visual strip
      h(
        "div",
        {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: `2px dashed ${pal.border}`,
          paddingTop: isWide ? 14 : 24,
          gap: 5,
        },
        ...[4, 10, 3, 7, 12, 4, 6, 11, 3, 8, 5, 13, 4, 9, 3, 6, 11, 4, 7, 10, 3, 8, 5, 12, 4].map(
          (w) =>
            h("div", {
              width: `${w}px`,
              height: isWide ? "34px" : "56px",
              backgroundColor: pal.text,
              opacity: 0.85,
            })
        )
      )
    )
  );
}

function card04DreamTeam(dim, pal, s) {
  const isWide = dim.width > dim.height;
  const topRow = s.dreamTeam.slice(0, 2);
  const bottomRow = s.dreamTeam.slice(2, 5);

  const renderCard = (item, featured) =>
    h(
      "div",
      {
        flexGrow: 1,
        flexBasis: 0,
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: featured ? pal.accentSoft : pal.surface,
        border: `2px solid ${featured ? pal.accent : pal.border}`,
        borderRadius: 22,
        padding: isWide ? "20px 22px" : "32px 28px",
        minHeight: isWide ? "165px" : featured ? "320px" : "290px",
      },
      h(
        "div",
        { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
        h(
          "div",
          {
            fontFamily: "DevMono",
            fontSize: isWide ? 14 : 20,
            color: featured ? pal.accent : pal.muted,
            fontWeight: 700,
          },
          item.role
        ),
        h("div", { fontFamily: "DevMono", fontSize: isWide ? 13 : 18, color: pal.muted }, "2026")
      ),
      h(
        "div",
        {
          fontSize: isWide ? 28 : featured ? 46 : 36,
          fontWeight: 700,
          color: pal.text,
          marginTop: 12,
          marginBottom: 12,
        },
        item.name
      ),
      h("div", { fontFamily: "DevMono", fontSize: isWide ? 14 : 20, color: pal.muted }, item.tag)
    );

  return shell(
    dim,
    pal,
    s,
    "04 / EL DREAM TEAM (IA + TECH)",
    h(
      "div",
      { flexDirection: "column", width: "100%", gap: isWide ? 16 : 26 },
      h(
        "div",
        { fontSize: isWide ? 30 : 44, fontWeight: 700 },
        "Tu alineación titular de herramientas y modelos"
      ),
      h("div", { flexDirection: "row", width: "100%", gap: 18 }, ...topRow.map((it) => renderCard(it, true))),
      h("div", { flexDirection: "row", width: "100%", gap: 18 }, ...bottomRow.map((it) => renderCard(it, false)))
    )
  );
}

function card05LangsRepos(dim, pal, s) {
  const isWide = dim.width > dim.height;

  const renderBarList = (title, items, badgeText = "") =>
    h(
      "div",
      {
        flexGrow: 1,
        flexBasis: 0,
        flexDirection: "column",
        backgroundColor: pal.surface,
        border: `2px solid ${pal.border}`,
        borderRadius: 22,
        padding: isWide ? "20px 24px" : "30px 34px",
        gap: isWide ? 12 : 18,
      },
      h(
        "div",
        { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
        h("div", { fontSize: isWide ? 22 : 30, fontWeight: 700 }, title),
        badgeText
          ? h(
              "div",
              {
                fontFamily: "DevMono",
                fontSize: isWide ? 14 : 20,
                backgroundColor: pal.accentSoft,
                color: pal.accent,
                border: `1px solid ${pal.accent}`,
                padding: "4px 12px",
                borderRadius: 999,
              },
              badgeText
            )
          : null
      ),
      ...items.slice(0, 5).map((item, idx) =>
        h(
          "div",
          { flexDirection: "column", gap: 6 },
          h(
            "div",
            {
              flexDirection: "row",
              justifyContent: "space-between",
              fontSize: isWide ? 17 : 24,
              fontWeight: idx === 0 ? 700 : 400,
            },
            h("div", { color: idx === 0 ? pal.accent : pal.text }, `${idx + 1}. ${item.name}`),
            h("div", { fontFamily: "DevMono", color: pal.muted }, `${item.percent}%`)
          ),
          h(
            "div",
            {
              width: "100%",
              height: isWide ? "10px" : "14px",
              backgroundColor: pal.surfaceAlt,
              borderRadius: 999,
            },
            h("div", {
              width: `${Math.max(4, item.percent)}%`,
              height: "100%",
              backgroundColor: idx === 0 ? pal.accent : pal.muted,
              borderRadius: 999,
            })
          )
        )
      )
    );

  const ideLabel = s.developer.secondaryIde
    ? `IDE: ${s.developer.primaryIde} + ${s.developer.secondaryIde}`
    : `IDE: ${s.developer.primaryIde}`;

  return shell(
    dim,
    pal,
    s,
    "05 / LENGUAJES & REPOS (BASE 100%)",
    h(
      "div",
      {
        flexDirection: isWide ? "row" : "column",
        width: "100%",
        gap: isWide ? 22 : 28,
      },
      renderBarList("Top 5 Lenguajes", s.topLanguages, ideLabel),
      renderBarList("Top 5 Repositorios", s.topRepos, "100% actividad")
    )
  );
}

function card06TechUniverse(dim, pal, s) {
  const isWide = dim.width > dim.height;
  return shell(
    dim,
    pal,
    s,
    "06 / TU UNIVERSO TECH",
    h(
      "div",
      { flexDirection: "column", width: "100%", gap: isWide ? 22 : 36 },
      h(
        "div",
        { flexDirection: "row", alignItems: "baseline", gap: 18 },
        h(
          "div",
          { fontSize: isWide ? 82 : 120, fontWeight: 700, color: pal.accent, lineHeight: 1 },
          String(s.techUniverse.length)
        ),
        h(
          "div",
          { fontSize: isWide ? 30 : 44, fontWeight: 700, color: pal.text },
          "tecnologías tocadas este año"
        )
      ),
      h(
        "div",
        {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: isWide ? 12 : 16,
          width: "100%",
        },
        ...s.techUniverse.map((tech, idx) =>
          h(
            "div",
            {
              backgroundColor: idx < 3 ? pal.accentSoft : pal.surface,
              border: `2px solid ${idx < 3 ? pal.accent : pal.border}`,
              borderRadius: 999,
              padding: isWide ? "10px 20px" : "16px 28px",
              fontFamily: "DevMono",
              fontSize: isWide ? 18 : 26,
              fontWeight: idx < 3 ? 700 : 400,
              color: idx < 3 ? pal.accent : pal.text,
            },
            tech
          )
        )
      )
    )
  );
}

function card07Summary(dim, pal, s) {
  const isWide = dim.width > dim.height;
  const top3Langs = s.topLanguages.slice(0, 3).map((l) => `${l.name} ${l.percent}%`).join(" · ");

  const box = (label, value, accent = false) =>
    h(
      "div",
      {
        flexGrow: 1,
        flexBasis: 0,
        flexDirection: "column",
        backgroundColor: accent ? pal.accentSoft : pal.surface,
        border: `2px solid ${accent ? pal.accent : pal.border}`,
        borderRadius: 20,
        padding: isWide ? "16px 22px" : "28px 32px",
        gap: 6,
      },
      h("div", { fontFamily: "DevMono", fontSize: isWide ? 14 : 20, color: pal.muted }, label),
      h(
        "div",
        { fontSize: isWide ? 28 : 40, fontWeight: 700, color: accent ? pal.accent : pal.text },
        value
      )
    );

  return shell(
    dim,
    pal,
    s,
    "07 / DEV WRAPPED 2026 — RESUMEN FINAL",
    h(
      "div",
      { flexDirection: "column", width: "100%", gap: isWide ? 14 : 22 },
      h(
        "div",
        { flexDirection: "row", width: "100%", gap: 16 },
        box("EDAD DEV", `${s.devAge.devAge} · ${s.devAge.title}`, true),
        box("IDE PRINCIPAL", s.developer.primaryIde)
      ),
      h(
        "div",
        { flexDirection: "row", width: "100%", gap: 16 },
        box("COMMITS", fmtNum(s.volume.commits)),
        box("PROMPTS", fmtNum(s.volume.prompts)),
        box("LOC LIMPIAS", fmtNum(s.volume.loc))
      ),
      h(
        "div",
        { flexDirection: "row", width: "100%", gap: 16 },
        box("OBSESIÓN #1", s.obsession.project),
        box("LLM #1 / AGENTE #1", `${s.developer.favoriteLlm} + ${s.developer.primaryCodingAgent}`)
      ),
      box("TOP 3 LENGUAJES", top3Langs || "TypeScript 100%")
    )
  );
}

const CARDS = [
  ["01-dev-age", card01DevAge],
  ["02-volume", card02Volume],
  ["03-obsession", card03Obsession],
  ["04-dream-team", card04DreamTeam],
  ["05-languages-repos", card05LangsRepos],
  ["06-tech-universe", card06TechUniverse],
  ["07-summary", card07Summary],
];

async function main() {
  if (!existsSync(inputPath)) {
    console.error(`No se encontró ${inputPath}. Corre primero scripts/sanitize.mjs o npm run wrapped.`);
    process.exit(1);
  }

  const summary = JSON.parse(readFileSync(inputPath, "utf8"));
  const fonts = loadFonts();
  const pal = getPalette();

  const formats =
    formatArg === "all"
      ? ["9:16", "4:5", "16:9"]
      : [DIMENSIONS[formatArg] ? formatArg : "9:16"];

  for (const fmt of formats) {
    const dim = DIMENSIONS[fmt];
    const targetDir = join(process.cwd(), outBase, dim.slug);
    mkdirSync(targetDir, { recursive: true });

    for (const [slug, builder] of CARDS) {
      const vdom = builder(dim, pal, summary);
      const svg = await satori(vdom, {
        width: dim.width,
        height: dim.height,
        fonts,
      });

      const resvg = new Resvg(svg, { fitTo: { mode: "width", value: dim.width } });
      const pngBuffer = resvg.render().asPng();
      writeFileSync(join(targetDir, `${slug}.png`), pngBuffer);
      console.log(`[PNG] ${outBase}/${dim.slug}/${slug}.png`);
    }
  }
}

main();
