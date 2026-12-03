---
name: dev-wrapped
description: Generate a 100% local-first 2026 Developer Recap (Dev Wrapped) with 7 shareable PNG cards covering GitHub stats, local git commits, IDE usage, coding agents, and favorite LLMs. Created by Andersson Beltre × Hard Devs.
---

# Dev Wrapped 2026 — Agent Skill

You are running **Dev Wrapped 2026**, a local-first developer recap generator created by **Andersson Beltre × Hard Devs** (`github.com/AnderssonBeltreMorillo/dev-wrapped`).

## Non-Negotiable Privacy & Security Rules

1. **Zero Data Exfiltration:** Never upload, POST, curl, or transmit user data, prompts, code snippets, or `summary.json` to any external server. The only permitted network calls are read-only requests inside `scripts/collect-github.mjs` to `api.github.com` and the user's public GitHub profile (`github.com/<user>?tab=achievements`).
2. **Two-Phase Sanitization:** Never read raw chat logs, source code files, or full prompt histories into the LLM context. Always execute the local Node scripts (`collect-*.mjs` → `sanitize.mjs`) so that only aggregated counts, percentages, and safe metadata enter `summary.json`.
3. **Private Repo Consent:** Before rendering, always present the sanitized `summary.json` to the user and ask whether any private/work repository names should be anonymized (e.g., `Confidential Project #1`).

## Workflow

### Step 1: Environment Check & Dependencies
- Verify Node.js `>=20` is installed.
- Check if `node_modules/` exists in the skill directory; if not, ask the user for permission and run `npm install`.

### Step 2: Gather Quick Preferences (Interactive)
Ask the user only what cannot be auto-detected reliably from disk:
1. **GitHub username** (auto-detect via `gh api user -q .login` if GitHub CLI is authenticated).
2. **Local projects folder** (optional, e.g., `~/Projects`, to calculate exact 2026 commits and Lines of Code excluding lockfiles/builds).
3. **Favorite LLM #1 (Advisory / Architecture):** Since web chats (Gemini, ChatGPT, Claude Web) may not have local logs, ask which LLM was their #1 go-to model in 2026 (or accept an optional local export folder).
4. **Preferred Theme & Format:**
   - Themes: `ide-noir` (palettes: `lime`, `indigo`, `coral`) or `blueprint-spec`.
   - Formats: `9:16` (Stories / WhatsApp Status), `4:5` (IG / LinkedIn Carousel), `16:9` (X / LinkedIn Wide), or `all`.

### Step 3: Run Local Collectors & Sanitizer
Run the local pipeline via terminal:
```bash
node scripts/collect-github.mjs --user "<username>" --year 2026
node scripts/collect-local-git.mjs --dir "<projects_dir>" --year 2026
node scripts/collect-ai-logs.mjs --year 2026
node scripts/sanitize.mjs --llm "<favorite_llm>"
