# AutoReelFlow | New chat handoff

## Start here

Continue AutoReelFlow, my Windows-first short-video creator and publisher. The earlier prototype was called Orbit. I want to grow an audience before spending money. Keep the core workflow free of subscriptions, paid AI APIs, rented GPUs and paid hosting. I may reinvest social media earnings later. Do not buy credits, use metered generation or publish to my accounts without my explicit approval.

First inspect the project files and any local instructions. Preserve any work I’ve added. If you find both AutoReelFlow and Orbit, compare them before bringing over missing pieces. If no source is available, ask me for the current source folder or Orbit-Windows.zip before assuming the prototype exists. The workspace where this handoff was written had neither. This handoff records prior work and contains no application code.

## Product goal

Turn a brief, brand guidelines or a supplied script into an original vertical video with visuals, narration, readable captions and a preview. Export an MP4 locally. Later, let users connect their own YouTube channels and Facebook Pages, approve posts, schedule Shorts and Reels, and track performance. Keep manual export available throughout. Favor a simple Windows experience with a double-click launcher.

## What the prior chat built

The latest package was Orbit-Windows.zip. Orbit.zip was an earlier version. Venus.mp4 was an example render. The following details come from the prior session and should be checked against the files you receive.

- Windows 10/11 x64. Extract the archive to a writable folder, double-click Start.cmd, leave the terminal open and visit http://127.0.0.1:8787. First launch downloads FFmpeg from the imageio-ffmpeg 0.6.0 Windows wheel and verifies its SHA-256. Subsequent renders of supplied scripts should work offline.
- Start.cmd and launch.py start a single-user loopback server. The package included embedded Python 3.12.10, NumPy and Pillow. studio.py handles rendering and HTTP requests. index.html is the browser UI. The POST routes are /score, /draft and /render.
- The renderer splits English text by sentence or line, up to 800 characters and 12 scenes. It pans across numbered local photos such as photos/1.jpg and photos/2.png, with a stylized orbit animation for missing images. It adds scene-level text and narration, then exports 720 × 1280 H.264/AAC MP4 at 24 fps. The same named photos can accidentally carry over between projects.
- Windows narration uses System.Speech via PowerShell with a silent option. The two voice choices depend on installed voices. Linux tests used FFmpeg flite. Optional drafting calls local Ollama at 127.0.0.1:11434 with qwen2.5:3b by default. A supplied script needs no language model.
- Only the opening-line scorer was integrated from [Jake Schincariol’s YouTube Agent Skill](https://github.com/Jakeschincariol/chatgpt-youtube-agent-skill/tree/6314d3c17dfa1e596096654204e8a09e28cdfd74/skills/yt-script). Retain hookscore.py, hooks.json and LICENSE-youtube.txt together. Its score is an editing suggestion, not a prediction of views.

## Verification and gaps
`
The previous session checked ZIP integrity, the scoring endpoint and a Linux render with a photo, an animated scene and speech. Windows startup, Windows speech, real Ollama drafting and operation on my PC remain unconfirmed. No hardware details beyond the Windows target are known.

Automatic stock footage search, video clip import, Kokoro voices, word-level captions, generative footage, account linking, scheduling, publishing and analytics were discussed but remain unimplemented in the known prototype. Runway is deferred. The GitHub skills themselves do not render video or upload it.

## Suggested next milestone

1. Establish a baseline. Test the sample script, opening score, silent and narrated exports, and offline restart. Check that the MP4 plays with readable text and synchronized audio. Report Windows-specific tests separately from Linux checks.
2. Improve visual variety without paid services. Add a scene preview and local MP4 selection per scene alongside photos. Use FFmpeg to crop to vertical, trim or loop clips to narration length, and mute source audio by default. Keep the existing fallback for missing media. Avoid reusing assets across projects without warning.
3. Verify with a short three-scene example using a clip, a photo and the fallback. Deliver a Windows ZIP, a sample MP4 and brief setup instructions. State what was actually tested.

Later consider optional free stock search with source and license records, local neural narration, timed captions and more YouTube editing tools. For publishing, use official OAuth, protected token storage, previews and duplicate prevention. Verify current platform review and disclosure requirements before enabling public uploads. No live publishing is authorized by this handoff.

## Current source — Phase 2 script workspace, 2026-12-28

Continue in D:\AutoReelFlow. Phase 1 dashboard, SQLite drafts, Windows launcher and Docker Compose are active. The Orbit notes above are historical. Keep the current files and data directory. No Git repository here.

- Phase 2A adds optional local Qwen 2.5 3B drafting through the Compose ai profile. The editor accepts a brief, tone, platform and duration. Only an accepted suggestion enters the editor, and Save draft persists it. No automatic downloads on ordinary dashboard startup.
- Phase 2B adds English sentence and newline splitting, 18-word maximum segments, estimated timing and basic opening tips. These are original heuristics. The original Orbit scorer is absent. Scene preview is text only.
- Windows with Docker Desktop and Linux containers. Node 24 tests passed for persistence, validation, local generation with a test double, offline errors and scene timing. The browser showed the 27-word hiking sample as three scenes ending at 10.8 seconds. Mac not tested. Hardware observed on Windows is RX 6800 with about 16 GiB VRAM and 32 GiB system RAM. AI container uses CPU.
- Next add project-specific local MP4 and image selection per scene, then verify a clip, photo and fallback with actual narration and vertical MP4 export. No publishing or paid generation.

### Phase 2 verification update

Installed the optional local Ollama service and Qwen 2.5 3B in the Docker volume on this PC. Start-AI.cmd starts both and pulls a missing model. Start.cmd retains the manual path. Tested Compose commands, not launcher double-click. All four Node tests passed including live AI with TEST_LOCAL_AI=1. Browser verified generation, explicit replacement, six-scene preview and dismissal without saving. One automatic pace revision keeps the closer draft. Duration targets remain approximate (15 s target produced 12 s estimated, 30 s produced 18 s). Scene list displays the first 100 entries. Current source package is AutoReelFlow-Phase2.zip without data or model weights. Next work remains per-scene local media.

## Phase 3 rendering milestone — 2026-12-28

The Node app now exposes POST /api/render. Docker installs FFmpeg, DejaVu and eSpeak NG. Each render uses an isolated temporary folder, measured English speech or silent timing, burned scene captions and optional per-scene PNG/JPEG or muted, looped/cropped MP4. Fallback is an animated gradient. Windows Docker Desktop test video-test.mjs decoded narrated (7.293 s) and silent (5.625 s) three-scene exports, 720x1280 H.264/AAC 24 fps. Silent audio decoded to zeros. Sample uses synthetic test patterns, not stock footage. No paid services. Next verify editor integration.

### Phase 3 editor milestone — 2026-12-28

Editor now supports optional scene file selection, temporary previews, voice mode, rendering, cancel, inline player and MP4 download. The existing SQLite data was left intact. Windows Docker Desktop deployed successfully. All four studio tests passed including live local AI. Browser rendered Beyond the Peaks and exposed a blob download link. Browser automation expired during the download check. Actual save to disk via the browser and inline playback remain unverified. Checked decoded sample frames visually. No macOS test. README covers limits and setup. AutoReelFlow-Phase3.zip includes source and AutoReelFlow-Sample.mp4, no database or weights.

Next verify browser playback and download in a fresh browser session, then persist media selections per project. The current version isolates media per editor session and removes temporary render files. Download before saving or closing. Keep manual generation offline, English narration is basic and captions are scene-level. No publishing enabled.

## Option A — ChatGPT-directed production, 2026-12-28

User chose ChatGPT/Codex in this workspace for writing and directing videos. No local LLM. Preserve the local manual editor and Docker FFmpeg service. The updated source replaces Ollama drafting with a brief copier, removes Ollama from Compose and routes Start-AI.cmd to Start.cmd. AGENTS.md and README explain chat-driven production. Run node produce.mjs with a local brief.json to submit scene assets, then find movie.mp4, notes and media in data/productions/<id>. Finished videos supports review, seeking and downloads. This is separate from manual draft storage. No new footage generator or voice engine was added.

All three Node tests passed including a simulated render and duplicate protection. Verified serving a range from the existing sample MP4 in an isolated local server. Compose config passed. Automatic permission review timed out before GitHub installation, updating Windows Docker and stopping the old AutoReelFlow Ollama container. GitHub connector unavailable. The skills and live rollout are NOT confirmed. No production brief received, no new video created. Next install the pinned skills via install-youtube.py, review their actual contents, stop only the old project Ollama service if running, rebuild studio and verify a real chat-directed export in the dashboard. No publishing or paid services.

## Windows setup follow-up

Setup-AutoReelFlow.cmd and verify-setup.mjs added for Option A. Test inputs are in data/work/circle-check. Node tests passed 3/3 and the manifest with three 720x1280 images passed a mock submission. Automatic approval review timed out for both the skill installation and Docker deployment, including retries. GitHub connector failed. Neither command launched. Skills, deployment, old Ollama shutdown and live export remain unverified. Next run Setup-AutoReelFlow.cmd with Docker Desktop running, check its results, review installed skills and inspect the actual exported captions and narration. No paid services or publishing.

## Option A installation confirmed
User ran setup. All 11 YouTube skills registered with Codex and LICENSE-youtube.txt present. Windows Docker studio healthy, old project Ollama container exited 0. Live gallery API lists circle-check. ffprobe confirmed 720x1280 H.264 and AAC, 10.334 s. Browser playback and subjective quality not assessed. Next get the first topic or supplied script, apply the relevant installed skills and review the export.

## Production check — earth-brakes
Confirmed all 11 skills installed, Ollama stopped and gallery accessible. Produced the 30-second Earth Short with an isolated custom FFmpeg assembly callback in data/work/earth-brakes/finish.mjs using the existing produce.mjs storage workflow. Piper, original graphics, timed captions and Solar System Scope textures apply to this production only. Gallery download identical to data/productions/earth-brakes/movie.mp4, decoded 720 frames, H.264/AAC exactly 30 seconds. Description has credits. No publication. Preserve assets and use new IDs for future versions.

## Dashboard video creation milestone

Create video is live. Start.cmd launches Docker studio on 8787 plus a loopback-only Node worker on 8788. From a topic uses the signed-in ChatGPT Codex CLI once for structured planning using excerpts of yt-script, yt-edit, yt-shorts and yt-package. It uses account allowance and has no web research. Exact script skips Codex. studio-engine/film.py renders with Piper, FFmpeg, captions, local sound design and 11 existing or procedural shot options. Preserve data/cinema, studio-engine and data/productions. No Ollama, API key or publishing. The earlier Copy brief workflow remains available separately.

Five tests passed. One approved live topic request produced a 9-scene Earth plan, tested through the planner and renderer directly and stored as short-d6c7720e-8157-41fa-8bff-648b591cab8c (30 s). Browser Exact script produced short-c965f31a-4a2c-46eb-821b-51f81264b5b5 (15 s) and played it. Gallery and FFprobe verified 720x1280 H.264/AAC with matching stream durations for both. No second live topic call through UI. Windows only tested, not Mac. Actual double-click after reboot untested. Next expand topic-specific footage and per-scene editing. The website selects shots from a fixed library, unlike bespoke in-chat production.

## Wan 2.1 standalone Colab test, Version 3

Wan21-Free-GPU-Test.ipynb and https://colab.research.google.com/drive/1zsdH56-7VtQ1m2blPoIW0_7X5sBioYye match. Default v3_480 uses the Version 2 Earth prompt and seed 42, 480 x 832, 33 frames at 16 fps, 25 steps. Both prior presets remain. Schema, code compilation, settings comparison, missing GPU guard and synthetic MP4 checks passed. User will run the free T4 test. Review MP4 and benchmark against Version 2 (409.75 s total, 12.51 GiB peak allocated) before any integration. GPU memory fit and quality remain unverified.

## Wan 2.1 standalone Kaggle Version 3

Wan21-Kaggle-V3.ipynb keeps the Colab V3 settings and pins the V2 model revision. The original Colab file remains unchanged. Enable Internet and GPU T4 x2, then Save Version > Save & Run All once. One GPU generates the clip. The four-file ZIP is under /kaggle/working. Local schema, syntax, preset parity, missing GPU guard, synthetic MP4 and ZIP checks passed. User will test Kaggle. Check GPU memory, runtime, visual motion and cloud detail before integration. No platform changes.
