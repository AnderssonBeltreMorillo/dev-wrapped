#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline/promises";

const collectOnly = process.argv.includes("--collect-only");
const root = process.cwd();

function detectGhUser() {
  try {
    return execFileSync("gh", ["api", "user", "-q", ".login"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function runScript(scriptName, scriptArgs = []) {
  execFileSync(process.execPath, [join(root, "scripts", scriptName), ...scriptArgs], {
    stdio: "inherit",
  });
}

async function main() {
  const rl = createInterface({ input, output });

  console.log("\n======================================================");
  console.log("  DEV WRAPPED 2026 — Andersson Beltre × Hard Devs");
  console.log("  100% Local-First · Cero Exfiltración de Datos");
  console.log("======================================================\n");

  try {
    const detectedUser = detectGhUser();
    const userPrompt = detectedUser
      ? `1. Usuario de GitHub [${detectedUser}]: `
      : "1. Usuario de GitHub: ";
    const ghUser = (await rl.question(userPrompt)).trim() || detectedUser;

    if (!ghUser) {
      console.error("Necesitas indicar un usuario de GitHub para continuar.");
      process.exit(1);
    }

    const projectsDir = (
      await rl.question("2. Carpeta local de tus proyectos (Enter para omitir): ")
    ).trim();

    const exportDir = (
      await rl.question("3. Carpeta con exports JSON de chats IA (Enter para omitir): ")
    ).trim();

    const favoriteLlm =
      (await rl.question("4. ¿Cuál fue tu LLM #1 de confianza en 2026? [Gemini]: ")).trim() ||
      "Gemini";

    console.log("\nRecolectando métricas localmente...\n");

    runScript("collect-github.mjs", ["--user", ghUser, "--year", "2026"]);
    if (projectsDir) {
      runScript("collect-local-git.mjs", ["--dir", projectsDir, "--year", "2026"]);
    }
    const aiArgs = ["--year", "2026"];
    if (exportDir) aiArgs.push("--export-dir", exportDir);
    runScript("collect-ai-logs.mjs", aiArgs);

    runScript("sanitize.mjs", ["--llm", favoriteLlm, "--lang", "es"]);

    const summaryPath = join(root, "summary.json");
    if (existsSync(summaryPath)) {
      const summary = JSON.parse(readFileSync(summaryPath, "utf8"));
      console.log("\n--- Vista previa de repositorios detectados ---");
      summary.topRepos.forEach((r, i) => {
        console.log(`  ${i + 1}. ${r.name} (${r.percent}% · ${r.commits} commits)`);
      });

      const hideInput = (
        await rl.question(
          "\n¿Deseas anonimizar algún repo privado? Escribe nombres separados por coma (o Enter para dejarlos igual): "
        )
      ).trim();

      if (hideInput) {
        runScript("sanitize.mjs", [
          "--llm",
          favoriteLlm,
          "--lang",
          "es",
          "--anonymize",
          hideInput,
        ]);
      }
    }

    if (collectOnly) {
      console.log("\nListo: summary.json generado en la raíz.");
      return;
    }

    const themeInput = (
      await rl.question("\n5. Tema visual [ide-noir / blueprint-spec] (default: ide-noir): ")
    ).trim();
    const theme = themeInput === "blueprint-spec" ? "blueprint-spec" : "ide-noir";

    let palette = "lime";
    if (theme === "ide-noir") {
      const pInput = (
        await rl.question("6. Paleta de acento [lime / indigo / coral] (default: lime): ")
      ).trim();
      if (["lime", "indigo", "coral"].includes(pInput)) palette = pInput;
    }

    const formatInput = (
      await rl.question("7. Formato [9:16 / 4:5 / 16:9 / all] (default: 9:16): ")
    ).trim();
    const format = ["9:16", "4:5", "16:9", "all"].includes(formatInput) ? formatInput : "9:16";

    console.log("\nRenderizando tus 7 tarjetas PNG en local...\n");
    runScript("render.mjs", [
      "--input",
      "summary.json",
      "--theme",
      theme,
      "--palette",
      palette,
      "--format",
      format,
    ]);

    console.log("\n======================================================");
    console.log("  ¡Listo! Tus tarjetas están en ./output/");
    console.log("  Ningún prompt ni repositorio salió de tu máquina.");
    console.log("======================================================\n");
  } finally {
    rl.close();
  }
}

main();
