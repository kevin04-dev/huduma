# Huduma Centre Bilingual 3D NLP Kiosk

**An Intelligent Kiswahili–English Citizen Service Routing and Eligibility Assessment System**

A browser-based intelligent kiosk that combines Natural Language Processing (NLP), a certainty-factor expert system, backward-chaining inference, and an interactive 3D Huduma Centre environment to help citizens identify the appropriate government service counter and determine whether they meet the required service prerequisites.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Project Objectives](#3-project-objectives)
4. [Key Features](#4-key-features)
5. [Technology Stack](#5-technology-stack)
6. [System Architecture](#6-system-architecture)
7. [Knowledge Base](#7-knowledge-base)
8. [Project Structure](#8-project-structure)
9. [System Requirements](#9-system-requirements)
10. [Installation and Setup](#10-installation-and-setup)
11. [Using the Application](#11-using-the-application)
12. [Explainable AI and Inference](#12-explainable-ai-and-inference)
13. [3D Environment and Navigation](#13-3d-environment-and-navigation)
14. [Viva Editor](#14-viva-editor)
15. [Testing and Quality Assurance](#15-testing-and-quality-assurance)
16. [Troubleshooting](#16-troubleshooting)
17. [Deployment](#17-deployment)
18. [Security and Privacy](#18-security-and-privacy)
19. [Known Limitations](#19-known-limitations)

---

## 1. Project Overview

The Huduma Centre Bilingual 3D NLP Kiosk is an intelligent citizen-service assistance application designed to improve how citizens identify and access government services.

The system accepts natural-language requests in English, Kiswahili, Sheng, or a combination of these languages. It analyses the citizen's request, identifies the intended government service, evaluates the required documents, and recommends the appropriate service counter.

Unlike a conventional service directory, the application uses a rule-based expert system with backward chaining to identify missing information and ask relevant follow-up questions before recommending a service destination.

The application also provides an interactive 3D representation of a Huduma Centre, allowing users to explore service counters and observe how the system's reasoning influences navigation.

### Project Highlights

- Bilingual and code-switched natural-language processing.
- Custom NLP pipeline with morphological analysis and named entity recognition.
- Certainty-factor-based expert system.
- Backward-chaining inference and conversational slot filling.
- Interactive A-Frame 3D service hall.
- Explainable AI interface displaying the system's reasoning.
- Live knowledge-base and lexicon editing for demonstrations.

**Architecture:** Client-side browser application.  
**Backend:** No backend server required.  
**Database:** No database required.  
**Runtime:** Browser-based.

---

## 2. Problem Statement

Citizens visiting Huduma Centres often experience difficulties identifying the correct service counter and understanding the documentation required for particular government services.

These challenges can result in:

- Citizens being directed to incorrect service counters.
- Delays caused by discovering missing documents after joining queues.
- Repeated enquiries to reception personnel.
- Difficulty understanding why a particular service counter was recommended.

These problems become more challenging when citizens communicate using Kiswahili, English, Sheng, or mixed-language expressions.

The proposed system addresses these challenges through intelligent language processing, rule-based reasoning, conversational eligibility assessment, and visual service navigation.

It aims to provide citizens with clearer service guidance while making the decision-making process transparent to examiners and system users.

---

## 3. Project Objectives

The project is designed to achieve the following objectives:

1. **Develop a bilingual NLP engine:** Process Kiswahili and English queries, including code-switched expressions, through tokenization, morphological analysis, named entity recognition, and intent identification.

2. **Implement an expert system:** Use declarative IF–THEN production rules and certainty factors to determine appropriate government services and eligibility conditions.

3. **Implement backward chaining:** Identify missing prerequisites and ask targeted questions until the system has sufficient information to evaluate a service request.

4. **Develop a 3D service environment:** Represent a Huduma Centre using A-Frame, including service counters, navigation indicators, and interactive visual feedback.

5. **Provide explainable reasoning:** Display NLP results, inferred facts, fired rules, suppressed rules, certainty factors, and inference traces.

6. **Support practical demonstrations:** Provide a live editor that allows examiners to modify knowledge-base rules and lexicon entries and observe the resulting inference behaviour.

---

## 4. Key Features

### 4.1 Bilingual Natural Language Processing

The NLP engine processes citizen requests written in Kiswahili, English, Sheng, and mixed-language expressions.

Its processing capabilities include:

- Text tokenization.
- Punctuation normalization.
- Kiswahili morphological analysis.
- Affix stripping and lemma extraction.
- Language and concept identification.
- Named Entity Recognition (NER).
- Negation and affirmation detection.
- Regular-expression-based attribute extraction.
- TF-IDF and cosine similarity-based intent ranking.

### 4.2 Intelligent Service Routing

The expert system analyses the citizen's request and identifies the appropriate service counter.

Supported service counters include:

| Counter | Agency | Service Area |
|---|---|---|
| 01 | NRB | National Registration Bureau |
| 02 | KRA | Kenya Revenue Authority |
| 03 | NTSA | National Transport and Safety Authority |
| 04 | DCI | Directorate of Criminal Investigations |
| 05 | SHA | Social Health Authority |

### 4.3 Document Eligibility Assessment

The system evaluates whether the citizen has the information and documents required for a particular service.

Depending on the available facts, the system can return:

- **ELIGIBLE:** Available information satisfies the applicable requirements.
- **NEEDS_INFO:** Additional information is required.
- **BLOCKED:** A blocking condition prevents the requested process from proceeding.

### 4.4 Conversational Slot Filling

When information is missing, the system asks targeted questions in English and Kiswahili.

Citizens can respond using the Yes/No buttons or natural-language expressions such as:

- Ndiyo.
- Hapana.
- Yes, I have it.
- Not yet.

### 4.5 Explainable AI Dashboard

The application provides an inspection interface that exposes the reasoning process behind its recommendations.

It includes:

- Routing and slot information.
- NLP processing results.
- Named entities and polarity.
- Intent-ranking results.
- Goal-stack information.
- Fired and suppressed production rules.
- Working-memory contents.
- Certainty-factor calculations.

### 4.6 Interactive 3D Huduma Centre

The application includes a 3D service hall built with A-Frame.

The environment contains:

- Government service counters.
- A citizen avatar.
- Navigation arrows.
- Status indicators.
- An explainable-reasoning display.
- Interactive counter selection.
- Camera presets and movement controls.

---

## 5. Technology Stack

| Technology | Purpose |
|---|---|
| React 19 | User interface development |
| TypeScript 7 | Application logic and type safety |
| Vite 8 | Development server and build tooling |
| Tailwind CSS 4 | Interface styling |
| A-Frame 1.8 | Interactive 3D environment |
| Three.js | WebGL-based 3D rendering through A-Frame |
| Web Speech API | Speech recognition and speech synthesis |
| JSON | Knowledge-base and lexicon storage |

### Architectural Characteristics

The application uses a client-side architecture.

Its NLP engine, inference engine, dialogue manager, and knowledge-base data operate within the browser.

The application does not require:

- A backend API.
- A database server.
- An external NLP service.
- API keys for its core functionality.

---

## 6. System Architecture

The application follows a modular processing architecture.

A citizen can submit a request through typed input, speech input, preset queries, or an interactive 3D service counter.

The request is processed by the NLP engine before being passed to the inference engine.

### Processing Workflow

```text
          CITIZEN INPUT
                 |
                 v
       Natural Language Query
                 |
                 v
          NLP ENGINE
       -------------------
       Tokenization
       Morphological Analysis
       Named Entity Recognition
       Negation Detection
       Attribute Extraction
       Intent Classification
       -------------------
                 |
                 v
          INFERENCE ENGINE
       -------------------
       Working Memory
       Production Rules
       Conflict Resolution
       Backward Chaining
       Certainty Factors
       -------------------
                 |
                 v
         SERVICE DECISION
       -------------------
       Eligible
       Needs Information
       Blocked
       -------------------
                 |
          +------+------+
          |             |
          v             v
    2D EXPLANATION   3D SERVICE HALL
       PANEL          NAVIGATION
          |             |
          +------+------+
                 |
                 v
         CITIZEN FEEDBACK
                 |
                 v
        FOLLOW-UP QUESTIONS
```

### 6.1 NLP Engine

**Implementation:** `src/engine/NLPEngine.ts`

The NLP engine transforms natural-language input into structured facts that can be used by the inference engine.

Its processing stages include:

1. Tokenization and punctuation handling.
2. Kiswahili affix stripping and lemma extraction.
3. Named Entity Recognition and negation-scope analysis.
4. Extraction of structured attributes.
5. TF-IDF cosine similarity and bigram-based intent scoring.
6. Generation of inferred facts with associated certainty values and sources.

### 6.2 Inference Engine

**Implementation:** `src/engine/InferenceEngine.ts`

The inference engine evaluates the facts produced by the NLP engine against the application's declarative production rules.

Its responsibilities include:

- Maintaining working memory.
- Evaluating production-rule conditions.
- Resolving competing rules.
- Applying backward-chaining logic.
- Propagating certainty factors.
- Generating service decisions.
- Recording fired and suppressed rules.

The conflict-resolution process uses specificity, priority, certainty-factor magnitude, and declaration order.

### 6.3 Dialogue Manager

**Implementation:** `src/engine/DialogueManager.ts`

The dialogue manager processes responses to missing-information questions.

It identifies bilingual affirmation and negation and converts responses into facts that can be added to the inference process.

---

## 7. Knowledge Base

The application separates its domain knowledge from the main processing logic using JSON files.

| File | Description |
|---|---|
| `src/data/kb.json` | Production rules, service goals, slot questions, and service counters |
| `src/data/lexicon.json` | Kiswahili roots, Sheng terms, affixes, NER patterns, irregular English forms, and intent prototypes |

### Knowledge Base Contents

The knowledge base contains:

- 52 production rules.
- 9 service goals.
- 9 slot questions.
- 5 service counters.

The lexicon contains:

- 70 Kiswahili roots.
- 34 Sheng terms.
- 20 prefixes.
- 11 suffixes.
- 16 NER regular expressions.
- 49 English irregular forms.
- 9 intent prototypes.

The production rules use IF–THEN structures and certainty factors within the range of -1 to +1.

---

## 8. Project Structure

```text
Huduma-Centre-Bilingual-3D-NLP-Kiosk/
│
├── public/
│   └── assets/
│
├── scripts/
│   └── gen-certs.mjs
│
├── qa/
│   └── Browser QA and testing scripts
│
├── src/
│   ├── aframe/
│   │   └── components.ts
│   │
│   ├── components/
│   │   ├── HudumaScene3D.tsx
│   │   ├── KioskInputBar.tsx
│   │   ├── VivaEditorModal.tsx
│   │   ├── XAIInspectorPanel.tsx
│   │   └── SceneErrorBoundary.tsx
│   │
│   ├── data/
│   │   ├── kb.json
│   │   └── lexicon.json
│   │
│   ├── engine/
│   │   ├── NLPEngine.ts
│   │   ├── InferenceEngine.ts
│   │   └── DialogueManager.ts
│   │
│   ├── hooks/
│   │   └── useSpeech.ts
│   │
│   ├── types/
│   │   └── aframe.d.ts
│   │
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
│
├── .env.example
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 9. System Requirements

### Software Requirements

| Requirement | Minimum / Supported Environment |
|---|---|
| Node.js | 20.19 or later |
| Browser | Chrome, Edge, or Firefox |
| WebGL | WebGL2 support |
| Microphone | Optional; required for speech input |
| Operating System | Windows, Linux, or macOS |

Chrome or Edge is recommended for speech recognition functionality.

### Network Requirements

The core NLP and inference processing operate locally in the browser.

However, browser-based speech recognition may use the browser vendor's external recognition service and therefore may require internet connectivity.

---

## 10. Installation and Setup

### Step 1: Obtain the Project

Clone the repository or download the project files and extract them into your preferred development directory.

### Step 2: Open the Project

Open the project folder in Visual Studio Code or your preferred development environment.

### Step 3: Install Dependencies

Open the terminal inside the project directory and execute:

```powershell
npm install
```

### Step 4: Install `mkcert` and Generate a Trusted Local HTTPS Certificate

Local development uses a certificate signed by a local certificate authority created by [`mkcert`](https://github.com/FiloSottile/mkcert). Unlike a self-signed certificate, this CA is installed into the operating system's trust store, so Chrome, Edge, and Firefox treat `https://localhost:3000` as a genuine trusted HTTPS connection — no "Your connection is not private" warning and no security flags.

**Windows installation (one-time):**

```powershell
winget install --id FiloSottile.mkcert --exact --accept-source-agreements --accept-package-agreements
```

Close and reopen the terminal so the updated `PATH` is picked up, then verify:

```powershell
mkcert -version
```

If you prefer a manual install, download `mkcert-v*-windows-amd64.exe` from the [mkcert releases page](https://github.com/FiloSottile/mkcert/releases), rename it to `mkcert.exe`, and either add its folder to `PATH` or set `MKCERT_PATH` to the full path of the executable.

**Generate the certificate:**

```powershell
npm run certs
```

This script:

1. Creates the mkcert local root CA (if needed) and installs it in the Windows trust store (`mkcert -install`).
2. Issues a certificate valid for `localhost`, `127.0.0.1`, `::1`, `*.localhost`, this machine's hostname and LAN IPv4 addresses.
3. Writes `certs/cert.pem` and `certs/key.pem` and restricts the private key to the current Windows user.

The `certs/` directory is git-ignored. **Never commit certificates or private keys.**

Optional: to add extra hostnames or IPs (for example a kiosk tablet on the LAN), set `CERT_HOSTS` before running the script:

```powershell
$env:CERT_HOSTS = "192.168.1.20,huduma.local"; npm run certs
```

> Firefox uses its own certificate store. If you use Firefox and still see a warning, enable `security.enterprise_roots.enabled` in `about:config` so Firefox trusts the Windows certificate store (and the mkcert CA). Chrome and Edge work with no extra steps.

### Step 5: Start the Development Server

```powershell
npm run dev
```

The development server listens on port `3000` and serves trusted HTTPS:

```text
https://localhost:3000
```

The terminal prints `[https] Using trusted mkcert certificate in ./certs`. If the certificate files are missing, Vite still starts but prints a warning and falls back to HTTP; run `npm run certs` and restart to restore HTTPS.

### Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Starts the HTTPS development server at `https://localhost:3000` |
| `npm run certs` | Creates/refreshes the trusted mkcert certificate in `certs/` |
| `npm run lint` | Runs the TypeScript checking command |
| `npm run build` | Creates the production build |
| `npm run preview` | Previews the production build (HTTPS when certificates are available) |
| `npm run clean` | Removes the production build and specified generated files |

---

## 11. Using the Application

### 11.1 Submitting a Service Request

A citizen can interact with the kiosk through:

- Typed natural-language input.
- Preset example queries.
- Microphone input where supported.
- Interactive service-counter selection in the 3D environment.

### 11.2 Example Requests

**National Registration Bureau**

```text
Nataka ku-renew ID yangu imepotea,
nina OB abstract na number 34891204
```

Expected example result: NRB — ELIGIBLE.

**Missing Documentation**

```text
Kitambulisho changu kimeibiwa jana,
sina OB abstract bado
```

Expected example result: NRB — BLOCKED.

**First-Time National ID Application**

```text
Naomba kuapply national ID mara ya kwanza
niko 19 years na nina birth certificate
```

Expected example result: NRB — NEEDS_INFO.

**Kenya Revenue Authority**

```text
Nataka kusajili KRA PIN mpya na kufile
nil returns, niko na ID
```

Expected example result: KRA — ELIGIBLE.

**National Transport and Safety Authority**

```text
Leseni yangu ya udereva imeisha muda
nataka ku-renew smart DL kwa NTSA
```

Expected example result: NTSA — NEEDS_INFO.

**Directorate of Criminal Investigations**

```text
Nahitaji certificate of good conduct kwa ajira,
nina ID na eCitizen
```

Expected example result: DCI — ELIGIBLE.

**Social Health Authority**

```text
Nataka kusajili bima ya afya ya SHA
na nina kitambulisho
```

Expected example result: SHA — ELIGIBLE.

*These are documented demonstration examples. Actual results depend on the application's knowledge base and inference rules.*

### 11.3 Responding to Follow-Up Questions

When the system identifies missing information, it asks a relevant question.

The citizen can respond using:

- Yes / No buttons.
- `Ndiyo`.
- `Hapana`.
- `Yes, I have it`.
- `Not yet`.

The dialogue manager interprets the response and updates the information used during inference.

---

## 12. Explainable AI and Inference

A major feature of this project is the ability to inspect how the system reaches its decisions.

Rather than presenting only a final recommendation, the application exposes important stages of its reasoning.

### Routing and Slots

Displays the recommended service, eligibility status, certainty factor, and prerequisite information.

### NLP Pipeline

Displays:

- Extracted tokens.
- Language information.
- Morphological analysis.
- Lemmas and concepts.
- Named entities.
- Negation polarity.
- Extracted attributes.
- Intent-ranking results.

### Rule Trace

Displays:

- Inference goal stack.
- Fired production rules.
- Suppressed rules.
- Rule specificity.
- Rule priorities.
- Certainty factors.
- Working-memory contents.

### Certainty Factor Processing

The expert system uses certainty factors to represent the strength of supporting or opposing evidence.

The documented propagation formula is:

```text
CF = premiseCF × ruleCF
```

The documented MYCIN combination formula is:

```text
CFcombined = CF1 + CF2(1 - CF1)
```

These calculations contribute to the system's explainable inference process.

---

## 13. 3D Environment and Navigation

The 3D service hall is implemented using A-Frame and WebGL.

It provides a visual representation of the Huduma Centre and connects service-routing decisions to the virtual environment.

### Navigation Controls

| Control | Action |
|---|---|
| Hall Overview | Displays the overall service hall |
| Kiosk | Focuses on the kiosk |
| 3D XAI Panel | Focuses on the reasoning display |
| Target Desk | Focuses on the selected service counter |
| Mouse Drag | Changes the viewing direction |
| W, A, S, D | Moves through the environment |
| Counter Click | Loads a sample request for the selected desk |

### Visual Status Indicators

| Colour | Meaning |
|---|---|
| Green | Eligible |
| Amber | Additional information required |
| Red | Blocked |

The citizen avatar, floor arrows, status indicators, and explainability board respond to the current inference state.

---

## 14. Viva Editor

The Viva & Rules interface supports interactive modification of the knowledge base during demonstrations.

Its capabilities include:

- Editing production-rule certainty factors.
- Changing rule priorities.
- Modifying rule explanations.
- Inserting new production rules.
- Adding Kiswahili lexical roots.
- Exporting the knowledge base and lexicon as JSON.
- Restoring the default configuration.

Changes trigger inference again so that examiners can observe how modifications affect system decisions.

**Persistence:** Changes are session-based and reset when the application is reloaded.

---

## 15. Testing and Quality Assurance

The project includes a `qa/` directory containing browser-oriented quality-assurance scripts.

The documented testing areas include:

- Preset query processing.
- Backward-chaining slot dialogue.
- Camera presets.
- Text-to-speech functionality.
- Viva editor operations.
- Responsive layout.
- Invalid input handling.
- WebGL error handling.

### TypeScript Checking

Run:

```powershell
npm run lint
```

This project command performs TypeScript checking using `tsc --noEmit`.

### Production Build Verification

Run:

```powershell
npm run build
```

This generates the production output in the `dist/` directory.

### Browser QA

The project documents a browser QA command in the following form:

```powershell
node <path-to>\browser.mjs https://localhost:3000 --script qa/qa-e2e.mjs
```

Use the actual browser harness path available in the project.

### Manual Speech Testing

Speech recognition should be tested manually in Chrome or Edge using a secure context and an approved microphone permission.

---

## 16. Troubleshooting

| Problem | Recommended Solution |
|---|---|
| Browser displays "Your connection is not private" | The certificate is not trusted. Run `npm run certs` (installs the mkcert CA and issues a trusted certificate), then restart `npm run dev`. Do **not** click through the warning or disable certificate checks. |
| `npm run certs` reports mkcert not found | Install it with `winget install --id FiloSottile.mkcert --exact`, open a new terminal, or set `MKCERT_PATH` to `mkcert.exe`. |
| Certificate still untrusted after `npm run certs` | Close all browser windows and reopen (Chrome caches trust state). Confirm the mkcert CA is listed under `Certificates - Current User > Trusted Root Certification Authorities`. |
| `preview`/production server cannot find certificate | Set `HTTPS_CERT` and `HTTPS_KEY` to a valid CA-issued PEM certificate chain and private key, or leave HTTPS termination to the hosting platform. |
| Microphone permission denied | Allow microphone access through the browser's site permissions. |
| Speech recognition does not work offline | Use typed input; browser speech recognition may require internet connectivity. |
| WebGL context suspended | Reload the application and check browser graphics support and drivers. |
| Port 3000 is already in use | Stop the process using port 3000, or start Vite with `npm run dev -- --port=3001` (then open `https://localhost:3001`). |
| 3D environment is blank | Use a browser supporting WebGL2 and check graphics acceleration. |

---

## 17. Deployment

The production application can be generated using:

```powershell
npm run build
```

The resulting static files are stored in:

```text
dist/
```

The application can be deployed to a static hosting provider that supports HTTPS.

Potential hosting platforms include:

- Netlify.
- Vercel.
- GitHub Pages.
- Nginx-based static hosting.

### Deployment Considerations

- Deploy the contents of the production build directory.
- Configure HTTPS for production hosting using a valid certificate from a publicly trusted CA (for example Let's Encrypt, or the automatic TLS provided by Netlify, Vercel, and similar platforms).
- Do not deploy development certificates or private keys — `certs/` is git-ignored and the production build never includes TLS material.
- To serve the built app from a Node server that terminates TLS itself (for example `npm run preview` on a kiosk machine), set the standard environment variables to a CA-issued certificate chain and key:

  ```powershell
  $env:HTTPS_CERT = "C:\etc\ssl\huduma\fullchain.pem"
  $env:HTTPS_KEY  = "C:\etc\ssl\huduma\privkey.pem"
  npm run preview
  ```

  The certificate must be issued for the public hostname citizens will open (e.g. `huduma.example.go.ke`) by a trusted CA; browsers reject self-signed or mkcert certificates for any host other than the local development machine.
- Behind Nginx or another reverse proxy, terminate TLS at the proxy with a valid certificate and forward to the static `dist/` files.
- Test WebGL rendering on the production domain.
- Test microphone permissions and speech functionality in the target browser.

HTTPS is required for browser speech input functionality in supported environments.

---

## 18. Security and Privacy

The application uses a browser-native architecture and does not itself store or transmit citizen input to an application backend.

Important considerations include:

- No application database is required.
- No application API keys are required for core functionality.
- Local development certificates and private keys are stored in the git-ignored `certs/` directory and are never committed. Production uses a valid CA-issued certificate supplied through `HTTPS_CERT` / `HTTPS_KEY` or the hosting platform.
- Knowledge-base and lexicon modifications are session-based.
- Browser speech recognition may transmit audio to the browser vendor's recognition service.
- The application should display an appropriate privacy notice before deployment in a real citizen-service environment.

The current project is a demonstration application and should not be treated as an official government identity-verification or eligibility-authorisation platform.

---

## 19. Known Limitations

The current implementation has the following documented limitations:

1. **Rule-based NLP:** Processing accuracy depends on the available lexicon, language rules, and production rules rather than a trained statistical or machine-learning language model.

2. **Speech recognition dependency:** Voice recognition is browser-provided and may require an internet connection.

3. **Text-to-speech voice:** The configured voice profile is `en-KE`; Kiswahili text is spoken using the English voice profile.

4. **Session-based editing:** Viva editor modifications are not permanently saved and reset when the application reloads.

5. **3D touch interaction:** The WASD and cursor-based interaction model may be limited on some touch devices.

6. **Privacy notice:** The application does not currently display an in-app privacy notice.

7. **Production readiness:** The application is a demonstration system and requires further validation against real government service procedures before operational deployment.

---

**Project:** Huduma Centre Bilingual 3D NLP Kiosk  
**Primary Focus:** Natural Language Processing, Expert Systems, Backward Chaining, Explainable AI, and 3D Visualization.  
**Application Type:** Browser-based intelligent citizen-service assistance system.#   h u d u m a  
 