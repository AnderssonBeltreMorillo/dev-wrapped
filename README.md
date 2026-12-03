# dev wrapped

> **Tu Developer Recap — 100% Local-First (Web Studio, Agent Skill y CLI Universal).**
> Commits reales de GitHub (públicos y privados), líneas de código locales, tu IDE favorito, agentes de código y tu LLM #1 transformados en 7 tarjetas PNG listas para compartir.

Creado por **[Andersson Beltre](https://github.com/AnderssonBeltreMorillo)** × **Hard Devs**

![Web Studio](https://img.shields.io/badge/Web%20Studio-Abrir%20Ahora-a3e635?style=flat-square)
![Local-First](https://img.shields.io/badge/Privacidad-100%25%20Local--First-09090b?style=flat-square)
![Zero Exfiltration](https://img.shields.io/badge/Red-Cero%20Servidores-6366f1?style=flat-square)
![License](https://img.shields.io/badge/Licencia-MIT-f97316?style=flat-square)

---

## Pruébalo ahora (sin instalar nada)

👉 **[Abrir dev wrapped — Web Studio](https://anderssonbeltremorillo.github.io/dev-wrapped/)**

Funciona directo en tu celular (iPhone / Android) o computadora, **100% en la memoria de tu navegador** y sin servidores intermedios.

---

## Las 7 Tarjetas Oficiales

1. **Edad de Developer & Arquetipo** — Calculada según tu antigüedad en GitHub, actividad, IDE y uso de IA (*Leyenda de Terminal*, *El Orquestador*, *Vibe Coder Certificado*, *Agente del Caos*, *Arquitecto Todoterreno*).
2. **El Volumen** — Commits reales verificados (públicos + privados), métricas de repos activos / Prompts / LOC limpias y una frase comparativa picante.
3. **Tu Obsesión #1** — Recibo técnico de tu proyecto más trabajado (cuenta repos privados y te permite enmascarar el nombre como `Proyecto Privado #ID` con un toque).
4. **El Dream Team (IA + Tech)** — 5 tarjetas con logos vectoriales locales dedicadas a tu **LLM #1**, tu **Agente de Código #1** y tu **Top 3 de Tecnologías/Infraestructura**.
5. **Top 5 Lenguajes & Top 5 Repositorios** — Ambos rankings normalizados sobre 100% basados en **commits reales** (ignora repos de puros archivos/imágenes sin código) e incluye tu **IDE Principal**.
6. **Tu Universo Tech** — Mapa espacial orbital con estrellas y planetas representando todas las tecnologías que tocaron tu stack con sus logos vectoriales.
7. **Resumen Final** — Tarjeta maestra estilo Bento lista para X, LinkedIn, Instagram o Estados de WhatsApp.

### Temáticas, Ediciones y Formatos
* **7 Temáticas visuales:** `IDE Noir` (*Lime*, *Indigo*, *Coral*), `Primavera · Blossom`, `Verano · Solar`, `Océano · Cyan` y `Blueprint · Claro`.
* **Ediciones atemporales:** Logo oficial `dev wrapped` adaptable a `Recap 2026`, `Primavera`, `Verano`, `Q1–Q4` o sin etiqueta.
* **Formatos de exportación:** `9:16` (WhatsApp / IG Stories con guía de Zona Segura), `4:5` (Carrusel Instagram / LinkedIn) y `16:9` (X / LinkedIn). Permite guardar/compartir las **7 tarjetas juntas en un solo toque**.

---

## Cómo usar dev wrapped

### Opción 1: Web Studio (Celular o PC — sin terminal)
1. Entra a **[anderssonbeltremorillo.github.io/dev-wrapped](https://anderssonbeltremorillo.github.io/dev-wrapped/)**.
2. Escribe tu usuario de GitHub, elige tu LLM #1, Agente #1 e IDE.
3. *(Opcional)* Pega un token temporal para incluir tus **repositorios privados** (ver guía abajo).
4. Toca **Generar mi Dev Wrapped** y descarga o comparte tus 7 tarjetas PNG.

#### Cómo incluir repositorios privados en la Web (Token temporal)
Si la mayor parte de tu trabajo vive en repos privados, genera un token temporal de solo 7 días en GitHub:

1. Abre **[github.com/settings/tokens](https://github.com/settings/tokens)** en tu navegador (Safari / Chrome).
2. Toca **Generate new token → Generate new token (classic)**.
3. En **Note** escribe `Dev Wrapped` y en **Expiration** elige **7 days**.
4. Marca **únicamente** estos 2 permisos:
   * **`repo`** (para leer commits y lenguajes de tus repos privados).
   * **`read:user`** (dentro del bloque `user`, solo lectura de perfil).
   * ⚠️ **No marques** `delete_repo`, `admin:org` ni ningún otro permiso administrativo.
5. Toca **Generate token**, copia el código (`ghp_...`) y pégalo en el campo de repositorios privados de la Web Studio.
6. Al terminar de guardar tus 7 tarjetas, vuelve a `github.com/settings/tokens` y pulsa **Delete** para revocar el token.

> **Privacidad de nombres:** En el panel de resultados puedes activar o desactivar con un toque la casilla **Ocultar nombres de repos privados (`Proyecto Privado #ID`)**. Tus métricas siempre suman al 100%, pero tú decides si el nombre real aparece en las tarjetas.

---

### Opción 2: Como Agent Skill (OpenCode, Claude Code, Codex, Cursor, Windsurf)

Clona el repositorio en la carpeta de skills de tu agente para escanear también tus **Prompts locales, IDE real y Líneas de Código (LOC)**:

```bash
git clone [https://github.com/AnderssonBeltreMorillo/dev-wrapped.git](https://github.com/AnderssonBeltreMorillo/dev-wrapped.git) ~/.agents/skills/dev-wrapped
cd ~/.agents/skills/dev-wrapped && npm install
```

Luego abre tu agente de código y escribe:
> *"Genera mi Dev Wrapped"*

---

### Opción 3: CLI Universal (VS Code, JetBrains, Neovim, Zed o terminal)

```bash
git clone [https://github.com/AnderssonBeltreMorillo/dev-wrapped.git](https://github.com/AnderssonBeltreMorillo/dev-wrapped.git)
cd dev-wrapped
npm install
npm run wrapped
```

Tus 7 tarjetas PNG se guardarán localmente en `./output/` y también se generará `summary.json` (que puedes importar directo en la Web Studio si quieres probar temáticas visualmente).

---

## Arquitectura de Seguridad (Cero Robo de Datos)

* **100% Client-Side en Web:** La Web Studio incluye una política estricta `Content-Security-Policy` que bloquea cualquier conexión de red salvo `https://api.github.com`. Tu token vive solo en la memoria de la pestaña y desaparece al cerrarla.
* **Sanitización en 2 fases (CLI / Skill):** Los scripts locales solo escriben conteos y porcentajes en `summary.json`. Tus prompts completos y código fuente jamás salen de tu disco.
* **Guardia automática en CI/CD:** Cada Pull Request es auditado por `.github/workflows/security-guard.yml` para bloquear llamadas de red no autorizadas (`fetch`, `http`, `curl`, `wget`, `eval`).
* **Núcleo protegido (`CODEOWNERS`):** Cualquier cambio en `SKILL.md`, `scripts/` o `.github/` requiere aprobación directa del propietario del repositorio.

---

## Créditos

Desarrollado por **[Andersson Beltre](https://github.com/AnderssonBeltreMorillo)** en colaboración con la comunidad **Hard Devs**.

Si compartes tu Dev Wrapped en X, LinkedIn, Instagram o WhatsApp, deja una ⭐ en este repositorio para que más devs puedan generar el suyo.
