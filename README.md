<div align="center">

# MechTeX Studio

**100% Offline Visual LaTeX Equation Editor & Engineering Math Studio for Windows**

**ویرایشگر بصری و تمام‌افلاین فرمول‌های LaTeX و مهندسی مکانیک برای ویندوز**

[![Tauri v2](https://img.shields.io/badge/Tauri-v2-24C8DB?style=flat-square&logo=tauri&logoColor=white)](https://v2.tauri.app/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Offline](https://img.shields.io/badge/Mode-100%25%20Offline-10B981?style=flat-square)](#)
[![Windows EXE](https://img.shields.io/badge/Platform-Windows%20NSIS%20.exe-0078D6?style=flat-square&logo=windows&logoColor=white)](#build--run)

[English Documentation](#-english-documentation) • [مستندات فارسی](#-مستندات-فارسی) • [Screenshots](#-screenshots--تصاویر-برنامه) • [Build & Setup](#-build--run)

<br />

<img src="docs/screenshots/workspace-dark.png" alt="MechTeX Studio Workspace (Dark Mode)" width="100%" />

</div>

---

## 🌐 English Documentation

### Overview

**MechTeX Studio** is a fast, 100% offline desktop LaTeX equation editor engineered with **Tauri v2 (Rust)**, **React + TypeScript**, **MathLive**, **KaTeX**, and **MathJax**. Built with a **Material 3 Expressive** single-viewport interface (`h-screen`, zero outer scrolling) and a **CodeCogs-inspired rapid input workflow**, it pairs an interactive WYSIWYG visual math canvas with a bi-directionally synced raw LaTeX source editor, a live command predictor, smart `Auto {}` bracket/macro expansion, and publication-grade PNG/SVG/MathML exports.

All fonts, math renderers, and assets are bundled locally—**zero internet connection or external CDN required**.

---

### Workspace & Options Explained

#### 1. Top App Bar
- **History Toggle (`History`)**: Shows or hides the **Saved Equations** side rail on desktop (opens a slide-over drawer on narrower windows).
- **Keyboard Shortcuts (`Shortcuts`)**: Opens a quick-reference dialog listing editor shortcuts and `Auto {}` productivity commands.
- **Theme Switch (`Light` / `Dark`)**: Toggles between Material 3 Expressive Dark and Light themes and saves your preference locally.
- **Export (`Export`)**: Opens the high-DPI PNG & Vector SVG Export modal.

#### 2. Unified 2-Row Symbol & Template Ribbon
All 15 symbol groups are accessible simultaneously in a compact 2-row horizontal ribbon with hover-to-expand popovers:
- **Row 1**:
  - **Accents**: Newton dots (`\dot{}`, `\ddot{}`), vectors (`\vec{}`), unit hats (`\hat{i}`), bars, tildes, plus extended bold tensors (`\boldsymbol{\sigma}`), overlines, and jerk (`\dddot{}`).
  - **Powers**: Superscripts (`^{}`), subscripts (`_{}`), combined sub/superscripts (`_{}^{}`), transpose (`^{T}`), Hermitian (`^{H}`), exponentials, and binomials.
  - **Operators**: `\pm`, `\mp`, `\cdot`, `\times`, `\div`, `\infty`, degrees, tensor products (`\otimes`), perpendicular/parallel, and angles.
  - **Calculus**: `\partial`, `\nabla`, divergence (`\nabla\cdot`), curl (`\nabla\times`), Laplacian (`\nabla^2`), limits, time/partial/material derivatives.
  - **Sets**: `\in`, `\notin`, `\subset`, `\cup`, `\cap`, `\emptyset`, and number sets (`\mathbb{R}`, `\mathbb{C}`, `\mathbb{Z}`, `\mathbb{N}`).
  - **Logic**: `\forall`, `\exists`, `\implies`, `\iff`, `\neg`, `\therefore`, `\land`, `\lor`, turnstiles.
  - **Arrows**: `\to`, `\mapsto`, `\leftarrow`, `\Rightarrow`, bidirectional arrows, equilibrium harpoons.
- **Row 2**:
  - **Fractions**: `\frac{}{}`, `\dfrac{}{}`, `\tfrac{}{}`, `\frac{d}{dt}`, `\frac{\partial}{\partial x}`, and 2nd-order derivatives.
  - **Integrals**: Definite (`\int_{}^{}`), double (`\iint`), triple (`\iiint`), contour (`\oint`), and half/full-line presets.
  - **Roots & Sums**: `\sqrt{}`, `\sqrt[]{}`, `\sum_{i=1}^{n}`, `\prod`, natural/base-10 logs, and trig functions.
  - **Brackets & Norms**: `()`, `[]`, `\{\}`, `|x|`, `\|x\|`, inner product `\langle u, v \rangle`, ceiling/floor, and evaluation bars.
  - **Lowercase & Uppercase Greek**: Immediate access to engineering Greek letters (`\alpha`, `\beta`, `\gamma`, `\theta`, `\omega`, `\zeta`, `\xi`, `\lambda`, `\mu`, `\rho`, `\sigma`, `\phi`, `\Gamma`, `\Delta`, `\Theta`, `\Lambda`, `\Sigma`, `\Omega`, etc.).
  - **Relations**: `\approx`, `\equiv`, `\propto`, `\le`, `\ge`, `\neq`, `\ll`, `\gg`, `\triangleq`, `\cong`.
  - **Matrices & Mech Templates (Hover Popover)**:
    - **Interactive 6×6 Matrix Builder**: Pick bracket style (**Square `[ ]`**, **Round `( )`**, **Det `| |`**, **Brace `{ }`**) and hover/click the 6×6 grid to insert an `N × M` matrix immediately.
    - **Mechanical & Control Engineering Templates**: One-click full templates for **State-Space Representation**, **2nd-Order Damped Vibration ODE**, **Normalized Oscillator ODE**, **2nd-Order Transfer Function $G(s)$**, **PID Control Law**, **Laplace & Fourier Transforms**, **Modal Eigenvalue Problem**, **Euler-Lagrange Equation**, **Cauchy Stress Tensor**, and **Navier-Stokes Momentum Equation**.

> **Smart Target Insertion**: Clicking any symbol button inserts it cleanly into whichever pane you focused most recently—either inside the **Visual Canvas** placeholder or directly at your cursor in **Live LaTeX Source** with the caret automatically placed inside the first `{}`.

#### 3. Interactive Visual Equation Canvas (Middle Tier)
Powered by **MathLive**, synchronized in real time with the LaTeX source below:
- Click directly inside fractions, matrices, integrals, subscripts, or exponents to edit visually.
- Type `/` to turn the preceding term into a fraction, or `\alpha` + `Space` for inline symbol conversion.
- **Canvas Toolbar**:
  - **Undo / Redo**: Step backward or forward inside the visual canvas (`Ctrl+Z` / `Ctrl+Y`).
  - **Zoom (`75%` – `135%`)**: Adjust visual canvas magnification cleanly without affecting export resolution.
  - **Keypad**: Toggle MathLive's built-in touch/mouse math virtual keyboard.
  - **Clear**: Reset the current equation cleanly.

#### 4. Live LaTeX Source, Predictor & `Auto {}` Mode (Bottom Tier)
- **Syntax Highlighting & Live Validation**: Color-coded commands, braces, operators, numbers, and comments with non-intrusive KaTeX syntax feedback in the header.
- **Floating LaTeX Command Predictor**:
  - Type `\` followed by any letters (e.g., `\fra`, `\par`, `\sig`) to open a floating autocomplete dropdown positioned right at your caret.
  - Displays the full LaTeX snippet, human label, and live **KaTeX preview** on every row.
  - Navigate with `↑` / `↓`, accept with `Enter` / `Tab` or click (cursor automatically lands inside the first `{}`), or dismiss with `Esc`.
- **`Auto {}` Smart Mode Switch** (enabled by default):
  - **Auto-Closing Pairs**: Typing `(`, `[`, `{`, or `|` automatically inserts its closing pair and places the cursor inside; typing the closing character steps over it; pressing `Backspace` on an empty pair removes both characters.
  - **Smart `\left(` Expansion**: Typing `(` immediately after `\left` expands to `\left(  \right)` with the cursor centered inside.
  - **Macro Auto-Expansion**: Pressing `Space` or `Enter` right after macros like `\frac`, `\dfrac`, `\sqrt`, `\int`, `\sum`, `\prod`, `\lim`, `\dot`, `\ddot`, or `\vec` expands their `{}` template automatically and places the cursor inside the first slot.
  - **`Tab` Placeholder Jumping**: When the predictor is closed, pressing `Tab` jumps sequentially to the next `{}` placeholder (and wraps around).

#### 5. Copy & High-DPI Export Bar
- **`Copy Raw LaTeX`** (`Ctrl + Enter`): Copies pure LaTeX code to clipboard.
- **`Inline ($...$)`** (`Ctrl + Shift + C`): Copies LaTeX wrapped in single `$...$` delimiters for Markdown/LaTeX inline text.
- **`Block ($$...$$)`**: Copies display-mode LaTeX wrapped in `$$...$$`.
- **`MathML (Word)`**: Converts the equation to clean MathML—paste directly into **Microsoft Word** (`Ctrl + V`) as an editable native Word equation.
- **`Export PNG / SVG`**: Opens the **Export Equation Asset** modal with:
  - **Background Surface**: `Transparent`, `Light`, or `Dark` with live preview.
  - **PNG Resolution**: `300 DPI` or `600 DPI` print-ready rasterization (with exact pixel dimension readout).
  - **Download Vector SVG** or **Download PNG** offline via native file save/download.

#### 6. Saved Equations Sidebar (Right Rail)
- Stores up to **50** recent/saved equations automatically in local storage (`localStorage`), with **Starred** favorites preserved even when history fills up.
- Includes instant **search**, **All / Starred** segmented filter, one-click **Star / Unstar**, **Delete**, and **Clear recent** (keeps starred equations intact).

---

### Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + Enter` | Copy Raw LaTeX to clipboard |
| `Ctrl + Shift + C` | Copy Inline LaTeX (`$...$`) |
| `\ + text` | Open live LaTeX Command Predictor |
| `\frac` + `Space` / `Enter` | Expand macro braces (`Auto {}` mode) |
| `\left(` | Expand to `\left(  \right)` centered inside |
| `Tab` | Jump to next empty `{}` placeholder |
| `/` (in Visual Canvas) | Convert preceding term into a fraction |
| `Ctrl + Z` / `Ctrl + Y` | Undo / Redo inside Visual Canvas |

---

## 📸 Screenshots / تصاویر برنامه

| Dark Workspace (Single-Viewport) | Hover Popover: 6×6 Matrix Builder & Mech Templates |
| :---: | :---: |
| ![Workspace Dark](docs/screenshots/workspace-dark.png) | ![Matrix & Templates Popover](docs/screenshots/ribbon-matrix-popover.png) |
| **Live LaTeX Predictor + `Auto {}` Mode** | **Light Mode & 300/600 DPI PNG / SVG Export** |
| ![LaTeX Predictor](docs/screenshots/latex-predictor.png) | ![Export Modal Light](docs/screenshots/export-modal-light.png) |

---

## 🛠 Build & Run

### Tech Stack
- **Desktop Shell**: Tauri v2 (Rust) — lightweight native Windows `.exe` (`nsis` installer)
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 + Motion
- **Math Engines (100% Bundled Offline)**: MathLive (`<math-field>` + MathML), KaTeX (UI & predictor previews), MathJax (`tex-svg` vector path export)
- **Offline Fonts**: `@fontsource/plus-jakarta-sans` & `@fontsource/jetbrains-mono`

### Local Development (Web Preview)
```bash
npm install --legacy-peer-deps
npm run dev
```

### Production Frontend Build & Type Check
```bash
npm run lint
npm run build
```

### Build Native Windows `.exe` Installer Locally (Requires Rust + Tauri Prerequisites)
```bash
npm run generate-icons
npm run tauri build
```
The Windows installer is generated under `src-tauri/target/release/bundle/nsis/`.

### Automated GitHub Actions Build
Every push to `main` or `master` (or manual `workflow_dispatch`) triggers `.github/workflows/build.yml` on `windows-latest`, generates icons via `npm run generate-icons`, builds the Tauri v2 installer, and uploads `MechTeX-Studio-Windows-Setup` as a downloadable artifact.

---

<div dir="rtl">

## 🇮🇷 مستندات فارسی

### معرفی پروژه

**MechTeX Studio** یک ویرایشگر دسکتاپ سریع، مدرن و **۱۰۰٪ آفلاین** برای نوشتن و خروجی گرفتن از فرمول‌های **LaTeX** و معادلات **مهندسی مکانیک، ارتعاشات، کنترل و ریاضیات مهندسی** است. این نرم‌افزار با **Tauri v2 (بکند Rust)**، **React + TypeScript** و موتورهای **MathLive**، **KaTeX** و **MathJax** ساخته شده و با طراحی **Material 3 Expressive** و سرعت تایپ مشابه `fxeditor.codecogs.com`، بدون نیاز به اینترنت روی ویندوز اجرا می‌شود.

---

### راهنمای بخش‌ها و آپشن‌های نرم‌افزار

#### ۱. نوار بالای برنامه (Top Header)
- **History (تاریخچه)**: باز و بسته کردن پنل **Saved Equations** در سمت راست برنامه (در صفحات کوچک‌تر به‌صورت کشویی باز می‌شود).
- **Shortcuts (میانبرها)**: نمایش پنجره راهنمای کلیدهای میانبر و قابلیت‌های هوشمند `Auto {}`.
- **Light / Dark (تم روشن و تاریک)**: تغییر آنی بین تم تاریک و روشن با ذخیره خودکار انتخاب کاربر.
- **Export (خروجی)**: باز کردن پنجره دریافت فایل تصویری `PNG` با کیفیت بالا یا وکتور `SVG`.

#### ۲. نوار یکپارچه ۲ ردیفه نمادها و قالب‌ها (Unified 2-Row Symbol Ribbon)
تمام ۱۵ دسته نمادها به‌صورت هم‌زمان در دو ردیف فشرده نمایش داده شده‌اند تا بدون جابه‌جایی بین تب‌ها به پرکاربردترین علامت‌ها دسترسی داشته باشید. با **نگه داشتن موس (Hover)** روی هر گروه، منوی کامل‌تر آن گروه باز می‌شود:

- **ردیف اول**:
  - **Accents (نشانه‌ها و مشتق نقطه‌ای)**: مشتق اول و دوم نیوتنی ($\dot{x}$ و $\ddot{x}$)، بردار ($\vec{v}$)، بردار یکه ($\hat{i}, \hat{j}, \hat{k}$)، میانگین ($\bar{x}$)، تخمین ($\tilde{x}$) و تانسورهای پررنگ ($\boldsymbol{\sigma}$).
  - **Powers (توان و اندیس)**: توان ($x^n$)، اندیس ($x_i$)، توان و اندیس هم‌زمان ($x_i^n$)، ترانهاده ($A^T$)، معکوس ($x^{-1}$) و ترکیب دوجمله‌ای.
  - **Operators (عملگرها)**: $\pm$، $\mp$، ضرب نقطه‌ای ($\cdot$)، ضرب برداری ($\times$)، تقسیم ($\div$)، بی‌نهایت ($\infty$)، درجه، عمود و موازی.
  - **Calculus (دیفرانسیل و نبلا)**: $\partial$، $\nabla$، دیورژانس ($\nabla\cdot$)، کرل ($\nabla\times$)، لاپلاسین ($\nabla^2$)، حد و مشتق‌های زمانی و مادی.
  - **Sets (مجموعه‌ها)**: عضو ($\in$)، زیرمجموعه ($\subset$)، اجتماع ($\cup$)، اشتراک ($\cap$)، تهی ($\emptyset$) و مجموعه‌های عددی ($\mathbb{R}, \mathbb{C}, \mathbb{Z}, \mathbb{N}$).
  - **Logic (منطق)**: سور عمومی ($\forall$)، سور وجودی ($\exists$)، استلزام ($\implies$)، هم‌ارزی ($\iff$)، نقیض ($\neg$) و نتیجه ($\therefore$).
  - **Arrows (فلش‌ها)**: انواع فلش‌های یک‌طرفه، دوطرفه و تعادلی.

- **ردیف دوم**:
  - **Fractions (کسرها)**: کسر معمولی (`\frac{}{}`)، کسر نمایشی بزرگ (`\dfrac{}{}`)، مشتق زمانی (`d/dt`) و مشتق جزئی (`\partial/\partial x`).
  - **Integrals (انتگرال‌ها)**: انتگرال معین، دوگانه ($\iint$)، سه‌گانه ($\iiint$)، انتگرال بسته خطی ($\oint$) و قالب‌های آماده $0$ تا $\infty$.
  - **Roots & Sums (رادیکال، سیگما و توابع)**: ریشه دوم و $n$ام، سیگما ($\sum$)، ضرب ($\prod$)، لگاریتم و توابع مثلثاتی.
  - **Brackets (کروشه و نرم بردار)**: پرانتز `()`، براکت `[]`، آکولاد `\{\}`، قدرمطلق $|x|$، نرم بردار $\|x\|$، ضرب داخلی و براکت سقف و کف.
  - **Greek & Greek Cap (حروف یونانی کوچک و بزرگ)**: حروف پرکاربرد مهندسی مانند $\alpha, \beta, \gamma, \theta, \omega, \zeta, \xi, \lambda, \mu, \rho, \sigma, \phi$ و حروف بزرگ $\Gamma, \Delta, \Theta, \Lambda, \Sigma, \Omega$.
  - **Relations (روابط)**: تقریب ($\approx$)، همانی ($\equiv$)، تناسب ($\propto$)، نامساوی‌ها ($\le, \ge, \neq, \ll, \gg$) و تعریف ($\triangleq$).
  - **Matrices & Mech (ماتریس‌ساز و قالب‌های مکانیک)**:
    - **ماتریس‌ساز تعاملی ۶×۶**: انتخاب نوع کروشه (**مربعی `[ ]`**، **پرانتز `( )`**، **دترمینان `| |`**، **آکولاد `{ }`**) و انتخاب ابعاد دلخواه تا `6×6` با حرکت موس و کلیک.
    - **قالب‌های آماده مهندسی مکانیک و کنترل**: فضای حالت (**State-Space**)، معادله ارتعاشات مرتبه دوم، تابع تبدیل (**Transfer Function**)، کنترلر **PID**، تبدیل **لاپلاس** و **فوریه**، مسئله مقدار ویژه مودال، معادله **اویلر-لاگرانژ**، تانسور تنش **کوشی** و معادله **ناویر-استوکس**.

#### ۳. بوم بصری تعاملی (Visual Equation Canvas)
مبتنی بر **MathLive** که به‌صورت دوطرفه و زنده با کد LaTeX پایین همگام است:
- می‌توانید مستقیماً روی صورت، مخرج، اندیس، توان یا درایه‌های ماتریس کلیک کرده و ویرایش کنید.
- زدن کلید `/` روی یک عبارت به‌سرعت آن را به کسر تبدیل می‌کند.
- دارای دکمه‌های **Undo / Redo**، بزرگ‌نمایی از **۷۵٪ تا ۱۳۵٪**، دکمه **Keypad** (صفحه‌کلید ریاضی لمسی/موس) و **Clear**.

#### ۴. ویرایشگر کد زنده LaTeX، پیش‌بینی‌گر هوشمند و حالت `Auto {}`
- **تایپ زنده و هایلایت رنگی**: رنگ‌بندی خودکار دستورات، آکولادها، عملگرها و اعداد همراه با بررسی لحظه‌ای صحت نحو LaTeX.
- **منوی پیش‌بینی‌گر دستورات (LaTeX Predictor)**:
  - با تایپ `\` و حروف بعدی (مثلاً `\fra` یا `\par`) منوی شناور زیر مکان‌نما باز می‌شود و **پیش‌نمایش ریاضی KaTeX** هر دستور را در سمت راست نشان می‌دهد.
  - با کلیدهای `↑` و `↓` انتخاب کنید، با `Enter` یا `Tab` (یا کلیک) درج کنید (مکان‌نما خودکار داخل اولین `{}` قرار می‌گیرد) و با `Esc` ببندید.
- **حالت هوشمند `Auto {}`** (به‌طور پیش‌فرض روشن):
  - **بستن خودکار براکت‌ها**: با تایپ `(`، `[`، `{` یا `|` علامت بسته به‌طور خودکار اضافه می‌شود؛ زدن علامت بسته از روی آن عبور می‌کند و `Backspace` روی جفت خالی هر دو را پاک می‌کند.
  - **تبدیل هوشمند `\left(`**: تایپ `(` بلافاصله بعد از `\left` به `\left(  \right)` تبدیل شده و مکان‌نما در وسط قرار می‌گیرد.
  - **باز شدن خودکار دستورات (Macro Expansion)**: با زدن `Space` یا `Enter` بعد از دستوراتی مانند `\frac`، `\sqrt`، `\int`، `\sum`، `\lim`، `\dot` و `\ddot` آکولادهای استاندارد آن‌ها باز شده و مکان‌نما داخل اولین جایگاه می‌رود.
  - **پرش سریع با `Tab`**: وقتی منوی پیش‌بینی بسته است، زدن `Tab` مکان‌نما را بین آکولادهای خالی `{}` بعدی جابه‌جا می‌کند.

#### ۵. نوار کپی سریع و خروجی‌های حرفه‌ای
- **Copy Raw LaTeX (`Ctrl + Enter`)**: کپی کد خالص LaTeX در کلیپ‌بورد.
- **Inline (`$...$`) (`Ctrl + Shift + C`)**: کپی فرمول درون‌خطی برای متون LaTeX و Markdown.
- **Block (`$$...$$`)**: کپی فرمول نمایشی تمام‌عرض.
- **MathML (Word)**: تبدیل به فرمول استاندارد MathML برای **چسباندن مستقیم داخل Microsoft Word** با `Ctrl + V` به‌صورت فرمول قابل ویرایش ورد!
- **Export PNG / SVG**:
  - انتخاب پس‌زمینه **شفاف (Transparent)**، **روشن (Light)** یا **تاریک (Dark)** با پیش‌نمایش زنده.
  - انتخاب دقت تصویر **300 DPI** یا **600 DPI** برای مقالات و چاپ، همراه با نمایش ابعاد دقیق پیکسلی.
  - دانلود **SVG وکتور** یا **PNG باکیفیت** به‌صورت کاملاً آفلاین.

#### ۶. پنل تاریخچه و علاقه‌مندی‌ها (Saved Equations)
- ذخیره خودکار تا **۵۰ فرمول اخیر** به‌صورت محلی (آفلاین).
- امکان **ستاره‌دار کردن (Star)** فرمول‌های مهم تا با پاک کردن تاریخچه حذف نشوند، به همراه **جستجو** و فیلتر **All / Starred**.

---

### جدول کلیدهای میانبر

| کلید میانبر | عملکرد |
| --- | --- |
| `Ctrl + Enter` | کپی کد Raw LaTeX |
| `Ctrl + Shift + C` | کپی فرمول Inline (`$...$`) |
| `\ + حروف` | باز کردن منوی پیش‌بینی‌گر LaTeX |
| `\frac` + `Space` یا `Enter` | تکمیل خودکار آکولادهای دستور در حالت `Auto {}` |
| `\left(` | تبدیل خودکار به `\left(  \right)` |
| `Tab` | پرش به جایگاه خالی `{}` بعدی |
| `/` (در بوم بصری) | تبدیل عبارت قبلی به کسر |
| `Ctrl + Z` / `Ctrl + Y` | بازگشت / انجام مجدد در بوم بصری |

---

### ساخت فایل نصبی ویندوز (`.exe`)

برای ساخت خودکار فایل نصب `.exe` در گیت‌هاب کافیست کدها را روی شاخه `main` یا `master` پوش کنید تا ورک‌فلو `.github/workflows/build.yml` به‌صورت خودکار آیکون‌ها را بسازد و خروجی `MechTeX-Studio-Windows-Setup` را در بخش **Actions Artifacts** آماده دانلود کند. برای اجرای لوکال وب و ساخت دسکتاپ:

<div dir="ltr">

```bash
# اجرای محیط توسعه وب
npm install --legacy-peer-deps
npm run dev

# ساخت نسخه تولیدی و ساخت فایل نصبی ویندوز (نیازمند Rust و پیش‌نیازهای Tauri)
npm run generate-icons
npm run tauri build
```

</div>

</div>
