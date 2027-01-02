# Sophia — Aetheria Oracle Shaman

**A warm, wise oracle and a neuro-adaptive harmonic frequency companion — running entirely in your browser.**

🌐 Live: **[aetheriasos.com](https://aetheriasos.com)** · 📱 Installable PWA · 🔒 100% local (no cloud, no accounts) · ⚡ Works fully offline

Sophia began as a chat interface to an oracle. She has since grown into a complete, self-contained **spiritual guidance + biofeedback platform**: a divination oracle, the 27-frequency Aetheria harmonic system with an EEG-adaptive tone engine, and an honest neuroscience toolkit that reads a Muse headband and a Polar heart-rate strap to help you find — and learn to recognize — your own coherent states.

Everything runs client-side in a single-page PWA. Your brainwaves, your heart data, your readings, and your conversations never leave your device. The one exception is yours to make: if you connect a model on a server, what you write is sent there.

---

## Two halves of one practice

| 🔮 The Oracle | 〰️ The Frequency System |
|---|---|
| A warm AI spiritual guide fluent in many symbolic systems | The 27-frequency Aetheria harmonic set with a brainwave-adaptive tone engine |
| Tarot · I Ching · Numerology · Astrology · Runes · Palmistry · Crystals · Chakras · Dream work | 174–6336 Hz · GUT/HEART/HEAD regimes · 432 Hz tuning · Solfeggio & Lo Shu walks |
| Runs on a **fully local** language model | Guided in real time by EEG, HRV, and hemodynamics |

The two meet in the middle: Sophia can read your live brain/heart state and shape both her guidance and the frequencies to it.

---

## 🔮 The Oracle

Sophia is a warm, grounded spiritual guide with deep fluency across symbolic traditions:

- **Tarot** — full 78-card deck (Major + Minor Arcana)
- **I Ching** — all 64 hexagrams
- **Numerology**, **Astrology**, **Runes** (Elder Futhark)
- **Palmistry**, **Crystals**, **Chakras**, and **Dream interpretation**
- The **Aetheria 27-frequency harmonic system** woven throughout

She's conversational, not prescriptive — a companion for reflection and self-awareness.

**She reaches for her tools herself.** Ask for a card and she draws one. Say something a card, a rune or a hexagram could meet, and she may reach for it unasked, or offer to. When you only need to be heard, she listens and draws nothing. Whatever she draws is shown on screen first, and she speaks from that. Sound, a listening session and a web search never start unless you ask. If you would rather she waited to be asked, switch the reaching off under Tools.

**She goes over her own words.** Small models make things up. Before a reply counts, she checks it for a card that was never drawn, for saying she is a person, for a tone that is said to heal, and for the same sentence as last time. What is wrong is left out, or she says it once more.

## 〰️ The Aetheria Frequency System

A 27-frequency harmonic framework built on **432 Hz tuning** and 3-6-9 harmonics, spanning three body-mind regimes:

- **GUT** (174–963 Hz) — grounding, body, root
- **HEART** (1206–3150 Hz) — emotion, flow, coherence
- **HEAD** (3504–6336 Hz) — clarity, insight, neural

**Playback modes:**
- **Solfeggio** tones and **Lo Shu** magic-square "walks" — geometric paths across the 27 positions: *Layer Ascent, Pillar Walk, Flying Star Vortex, CAB, Ouroboros,* and the full **CABI** journey (see [LOSHU_WALKS_IMPLEMENTATION.md](LOSHU_WALKS_IMPLEMENTATION.md))
- **CABI sub-bass mode** — a felt-in-the-body delivery with a theta–alpha modulation envelope
- **Adaptive selection** — when a headband is connected, the engine chooses and paces frequencies from your live EEG, dwelling longer where you settle and advancing as you shift

The **session guide** ([prescription-engine.js](prescription-engine.js)) turns what you share (your state, what you're carrying, your history) into a session to try: primary + supporting frequencies, walk pattern, session length, coherence target, and real-time adaptation rules — with a plain-language explanation. It follows the Aetheria Guide's rule: a session is practice and intention, not a treatment; for a health concern, see a qualified professional.

---

## 🧠 Neurofeedback & biosensing

Sophia connects directly to consumer biosensors over Web Bluetooth — no apps, no drivers, no middleware.

**Supported hardware**
- **Muse S Athena** (and Muse 2) — EEG (4/8-ch), **fNIRS** (HbO/HbR), **PPG**, accelerometer/gyroscope, battery, live band powers — via a browser-native BLE driver ([athena-core.js](athena-core.js))
- **Polar H10** — true R-R intervals for HR and HRV ([polar-h10.js](polar-h10.js))

**Live analysis modules** (all pure, dependency-free JavaScript)
- **HRV** ([hrv-analysis.js](hrv-analysis.js)) — RMSSD, SDNN, pNN50, LF/HF, and coherence over the last 64 clean seconds, from real R-R
- **Spiral-wave / traveling-wave** ([spiral-wave.js](spiral-wave.js)) — which sensors keep step beyond chance (what a shared reference or mains hum cannot fake), front↔back wave direction; the raw PLV and hemispheric ratio are still recorded
- **Neurodynamics** ([neurodynamics.js](neurodynamics.js)) — Takens-embedding attractor + fractal/complexity metrics
- **Signal calibration & provenance** ([aetheria-signal.js](aetheria-signal.js)) — an honest signal-quality gate and full processing provenance (what's raw vs. recovered vs. interpolated) so no measurement is taken on faith
- **fNIRS-driven pacing** — a settledness axis from hemodynamics that gates dwell/advance
- **Session logging** — per-window EEG + HRV fused on one time grid, exported for review

Also included: a rest-baseline capture, a live oscilloscope, a sleep mode, and portable JSON/CSV session exports.

---

## 🤖 Fully local AI

Sophia's language model runs **on your device** — nothing is sent to a server:

- **In-browser** via WebGPU / Transformers.js — ships several small ONNX models (Qwen 2.5 and 3.5, Gemma 4, LiquidAI LFM2.5 and LFM3, and more)
- **Local endpoints** — optionally point her at your own **Ollama**, **llama.cpp**, or **LM Studio** for larger models (Gemma, Llama, etc.)

No API keys, no accounts, no telemetry. The full Aetheria system prompt and frequency reference travel with the model, on your machine.

---

## 🔬 Honest science & calibration

Sophia is built on a hard rule: **facts are recorded; meaning is earned from data — never manufactured.** A technique that produces output from an unworn sensor is deleted, not shipped. Thresholds are calibrated from real sessions, not guessed.

The calibration effort — currently in the data-collection phase — includes:

- **The MSV (Meditation Signature Vector)** — six *device-independent ratios* (θ/β, α-coherence, γ/slow, γ-HCR, HRV coherence, HRV resonance frequency), each carrying an honest trust level and scoring role. Logged every session so collection is retroactively scorable.
- **HRV as the teacher** — cardiovascular resonance (~0.1 Hz HRV, a *validated* target) labels genuinely coherent moments, which then supervise the untargeted EEG ratios: *what does my brain do when my heart is coherent?* That earned, personal signature — not a stranger's average — is the north star.
- **The Transduction Solver** ([transduction-solver.html](transduction-solver.html)) — a biological frequency-transduction model predicting EEG shifts from acoustic input across six pathways (air, bone, chest, visceral, skeletal, and the cochlear OHC infrasound route), tested against your own data with a **null model** ("does it beat predicting the resting baseline?").
- **The calibration harness** ([tools/calibration-harness.mjs](tools/calibration-harness.mjs)) — cross-session analysis with sleep-confound flagging and a train/test honesty lock: nothing is "proven" unless it survives a held-out split.
- **The collection protocol** ([SOPHIA_COLLECTION_PROTOCOL.md](SOPHIA_COLLECTION_PROTOCOL.md)) — a 2×2 factorial (adaptive tones × 432 player) plus a delivery-mode arm, designed so the data can honestly test whether the tools actually help.

See [SOPHIA_CALIBRATION_GUIDE.md](SOPHIA_CALIBRATION_GUIDE.md) for the full design.

---

## 🏗️ Architecture

- **Vanilla JavaScript, no build step, no dependencies** — a single `index.html` plus a handful of classic-script modules that attach to `window`
- **Progressive Web App** — installable, offline-first via a precaching service worker ([sw.js](sw.js)); the app shell and sensors work with no network, the LLM loads lazily
- **Event-bus architecture** ([aetheria-bus.js](aetheria-bus.js)) bridges the BLE sensor drivers into the app
- **Privacy by construction** — all processing is client-side; biodata and conversations stay on-device

## 🚀 Getting started

**Just use it** — open **[aetheriasos.com](https://aetheriasos.com)** in a WebGPU-capable browser (Chrome/Edge recommended for Web Bluetooth). Install it as an app from the address bar for offline use.

**Connect sensors** (optional) — pair a Muse and/or Polar H10 from the sidebar over Bluetooth. No pairing is needed to chat or explore frequencies.

**Run locally**
```bash
git clone https://github.com/Lilrobodue/Sophia-Aetheria-Oracle-Shaman.git
cd Sophia-Aetheria-Oracle-Shaman
# serve over http:// (Web Bluetooth + service workers need a secure/localhost origin)
python -m http.server 8000
# open http://localhost:8000
```

**Run the calibration harness** (once you've collected sessions)
```bash
node tools/calibration-harness.mjs --dir <your-session-folder>
```

## 🗺️ Repository map

| File | Purpose |
|---|---|
| `index.html` | The whole app — UI, oracle, frequency engine, neurofeedback |
| `athena-core.js` | Muse S Athena / Muse 2 BLE driver (EEG, fNIRS, PPG, IMU) |
| `polar-h10.js` · `polar-wiring.js` | Polar H10 driver + app integration |
| `hrv-analysis.js` | Time- and frequency-domain HRV |
| `spiral-wave.js` · `neurodynamics.js` | Traveling-wave & nonlinear-dynamics EEG analysis |
| `aetheria-signal.js` | Signal calibration gate + provenance |
| `aetheria-reading.js` · `sophia-reading.js` | The headband reading: contact, band shares, change from your own start, the place on the 27. No signal, no reading |
| `care.js` | When someone writes that they want to die: checked before any reading, cast, memory or model. While its card is up, a reply still on its way is dropped: not shown, not read aloud, not kept |
| `sophia-safety.js` | How she notices that somebody may be in danger: an emergency, a poisoning, an overdose, abuse, a goodbye. Nothing is drawn or played then, and the right number stands on the page before she answers. It matches words and will miss some |
| `sophia-sense.js` · `sophia-feel.js` · `sophia-feel.bin` | How she knows what a moment asks for: written rules first, then a small table learned from made-up example messages. It runs on your device, and nothing you write is used for learning |
| `sophia-ear.js` · `sophia-ear.bin` | Hears a wish that is not put in the usual words, and a promise of hers that she could not keep. Learned from made-up messages too, and the written rules come first |
| `sophia-counts.js` | The days and the sums. The page reads the calendar; for a sum the model only writes down what is to be worked out, and the page checks the numbers and does it |
| `sophia-meanings.js` | What each card, rune, hexagram and tone says, in plain words, for her to speak from |
| `interval-analysis.js` · `prescription-engine.js` | Harmonic coherence, session lengths, the session guide |
| `aetheria-bus.js` | Event bus linking sensors to the app |
| `transduction-solver.html` | Biological frequency-transduction model |
| `tools/calibration-harness.mjs` | Cross-session calibration with a held-out honesty lock |
| `sw.js` · `manifest.json` | PWA offline shell + install metadata |
| `*.md` | Design guides and the collection protocol |

---

## ⚖️ What this is — and isn't

Sophia is a tool for **self-awareness, reflection, and exploration**. Neurofeedback here is about noticing and getting to know your own states.

**This is not a medical device.** It does not diagnose, treat, or cure anything, and it makes no clinical claims. The harmonic frequency framework and the transduction model are exploratory; their effects are treated as **hypotheses under active investigation**, held to a held-out-data standard before anything is asserted. Consumer EEG on dry electrodes has real limits, which the tooling discloses rather than hides. If you have a medical concern, talk to a qualified professional.

## 📜 License

Licensed under the **GNU Affero General Public License v3.0** — see [LICENSE](LICENSE).

## 🔗 Links

- **App:** [aetheriasos.com](https://aetheriasos.com)
- **Aetheria 432 Hz Player:** [aetheria432.com](https://aetheria432.com)

*Built with reverence and rigor — where the symbolic and the measurable meet.*
