# Dev Wrapped 2026

> **Tu Developer Recap 2026 — Agent Skill y CLI 100% Local-First.**
> Commits de GitHub, líneas de código locales, tu IDE favorito, agentes de código y tu LLM #1 transformados en 7 tarjetas PNG con estética de ingeniería listas para compartir.

Creado por **[Andersson Beltre](https://github.com/AnderssonBeltreMorillo)** × **Hard Devs**

![Local-First](https://img.shields.io/badge/Privacidad-100%25%20Local--First-a3e635?style=flat-square)
![Zero Exfiltration](https://img.shields.io/badge/Red-Cero%20Exfiltraci%C3%B3n-09090b?style=flat-square)
![Compatible](https://img.shields.io/badge/Compatible-OpenCode%20%7C%20Claude%20Code%20%7C%20Codex%20%7C%20Cualquier%20IDE-6366f1?style=flat-square)
![License](https://img.shields.io/badge/Licencia-MIT-f97316?style=flat-square)

---

## ¿Por qué Dev Wrapped?

Cada diciembre todo el mundo comparte su resumen de música, pero los developers pasamos el año tirando commits, peleando con CORS y orquestando agentes de IA.

**Dev Wrapped 2026** genera un recap visual de 7 tarjetas optimizado para **Estados de WhatsApp, Instagram Stories (9:16), Carruseles (4:5) y X / LinkedIn (16:9)** — sin subir jamás tus repos privados, historiales de chat ni prompts a ningún servidor externo.

---

## Las 7 Tarjetas Oficiales

1. **Edad de Developer & Arquetipo** — Calculada según tu antigüedad en GitHub, insignias públicas (`Pull Shark`, `YOLO`, `Quickdraw`, etc.), hábitos de IDE y ratio de uso de IA (*Leyenda de Terminal*, *El Orquestador*, *Vibe Coder Certificado*, *Agente del Caos*).
2. **El Volumen del Año** — Commits verificados + Prompts en lenguaje natural + Líneas de código limpias (LOC), acompañados de una frase comparativa atrevida lista para generar conversación.
3. **Tu Obsesión del Año** — Ficha/recibo técnico de tu proyecto #1 más trabajado (con opción para anonimizar repos privados o laborales).
4. **El Dream Team** — 5 tarjetas coleccionables dedicadas exclusivamente a tu **LLM #1**, tu **Agente de Código #1** y tu **Top 3 de Tecnologías/Infraestructura**.
5. **Top 5 Lenguajes & Top 5 Repos** — Ambos rankings normalizados sobre 100% por separado, con la insignia de tu **IDE Principal**.
6. **Tu Universo Tech** — Conteo total de tecnologías que tocaste en 2026 con sus logos oficiales en SVG local.
7. **El Resumen Final** — Tarjeta maestra estilo Bento/Spec lista para LinkedIn, X o firma de correo.

### Temas incluidos
* **`ide-noir`** — Estética oscura de ingeniería con textura de grano analógico y 3 paletas de acento (`lime`, `indigo`, `coral`).
* **`blueprint-spec`** — Estética clara tipo plano arquitectónico y ticket técnico de alto contraste.

---

## Inicio Rápido

### Opción A: Como Agent Skill (OpenCode, Claude Code, Codex, Cursor, Windsurf)

Clona el repositorio en la carpeta de skills de tu agente:

```bash
git clone https://github.com/AnderssonBeltreMorillo/dev-wrapped.git ~/.agents/skills/dev-wrapped
cd ~/.agents/skills/dev-wrapped && npm install
```

Luego abre tu agente de código y escribe:
> *"Genera mi Dev Wrapped 2026"*

### Opción B: CLI Universal (VS Code, JetBrains, Neovim, Zed o cualquier terminal)

```bash
git clone https://github.com/AnderssonBeltreMorillo/dev-wrapped.git
cd dev-wrapped
npm install
npm run wrapped
```

Tus 7 tarjetas PNG se guardarán localmente dentro de la carpeta `./output/`.

---

## Arquitectura de Seguridad (Cero Robo de Datos)

La privacidad de los developers no es negociable en este proyecto:

* **Sanitización en 2 fases:** Scripts locales en Node leen tus logs de Git y agentes en tu propia máquina y solo escriben conteos y porcentajes en `summary.json`. Tus prompts completos y código fuente nunca salen de tu disco.
* **Política estricta Zero-Network:** El renderizado, las tipografías y los logos SVG viven empaquetados localmente. Únicamente `scripts/collect-github.mjs` realiza peticiones de solo lectura a `api.github.com` / `github.com`.
* **Guardia automática en CI/CD:** Cada Pull Request es auditado por `.github/workflows/security-guard.yml` para bloquear llamadas no autorizadas (`fetch`, `http`, `curl`, `wget`, `eval`).
* **Núcleo protegido (`CODEOWNERS`):** Cualquier cambio en `SKILL.md`, `scripts/` o `.github/` requiere revisión y aprobación directa del propietario del repositorio.

---

## Cómo contribuir

¿Quieres aportar un nuevo tema visual en `themes/`, un nuevo recolector (GitLab, Bitbucket, Windsurf, Ollama) o frases comparativas en `data/roasts.json`?

1. Haz un fork de este repositorio.
2. Agrega tu tema dentro de `themes/<nombre-del-tema>/` (sin peticiones de red externas).
3. Abre un Pull Request — el workflow de seguridad validará automáticamente tu aporte antes de la revisión.

---

## Créditos

Desarrollado por **[Andersson Beltre](https://github.com/AnderssonBeltreMorillo)** en colaboración con la comunidad **Hard Devs**.

Si compartes tu Dev Wrapped en X, LinkedIn, Instagram o WhatsApp, deja una ⭐ en este repositorio para que más devs puedan generar el suyo.
