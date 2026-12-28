# AutoReelFlow — ChatGPT-directed production

Single-user, local draft workspace. Requires Docker Desktop running Linux containers with Compose v2. The first build downloads Node 24 Alpine, FFmpeg, eSpeak NG and DejaVu fonts. No API keys or external services required.

## Create video in the browser

On this Windows installation use Start.cmd with Docker Desktop running. Open http://127.0.0.1:8787 and choose **Create video**.

- **From a topic** submits the topic and style to your ChatGPT-authenticated Codex CLI, using your account allowance. The planner uses excerpts from four installed YouTube skills, without web search. Check factual claims and credits before sharing. No copy and paste or separate API key required.
- **Exact script** runs locally, preserves your words and selects visuals using keywords. Use around 2 to 2.5 words per second. A very short script can leave long pauses. For custom media, use New project and its manual export.
- Choose 15, 30, 45 or 60 seconds and Generate video. Progress and Cancel appear on Dashboard. Completed work is saved under data/productions and displayed in Finished videos. Cancel cannot undo Codex usage already incurred. Nothing is posted.
- The site uses a fixed shot library including existing Earth footage, procedural cities, wind, waves, mountains and text. It works best for those subjects. Narration is Piper US English with timed captions and sound effects. 720 x 1280, 24 fps.

The website runs in Docker on port 8787. Start.cmd also starts a hidden local Node 24 worker on 127.0.0.1:8788. The worker is single-job, requires Python 3.14 on Windows and uses data/cinema for the narrator model, Python libraries and footage. Topic mode needs the Codex CLI signed in with ChatGPT. Docker alone runs the manual editor. This worker lives outside Docker and stays idle between jobs. To run it in a terminal instead, use node studio-engine/worker.mjs. The Windows libraries are platform-specific. On a Mac, use native Python 3 with pillow, numpy, piper-tts and imageio-ffmpeg installed, and keep Windows data/cinema/lib out of the Mac installation. Mac is untested.

Run node --test studio.test.mjs studio-engine/worker.test.mjs to test without using Codex.

## Start on Windows or macOS

On Windows double-click Start.cmd. On either system open a terminal in this folder and run

    docker compose up --build -d --wait

Visit http://127.0.0.1:8787. Stop with `docker compose down`. For a later offline start with an existing image use `docker compose up --no-build -d`.

## Move your workspace

1. Stop the source app with `docker compose down` before copying data.
2. Copy this folder including data/studio.sqlite to a fresh folder on the destination. A source-only ZIP creates a fresh workspace with three sample drafts. Git ignores data.
3. Start with the command above. Build locally on each machine so Docker selects the native architecture.
4. When switching back, stop both copies. Back up the older data folder before replacing it with the latest one. There is no sync or merge. Avoid editing two copies independently.

Keep the port on loopback. Anyone with access to the local server can edit drafts. The database is unencrypted. Archive retains drafts. Platform choices are metadata only. Reading time assumes 150 words/minute. Rendering is local. Social publishing is unavailable.

## Development

Node 24 with built-in SQLite, HTTP and a static browser UI. No npm dependencies. Run `node --test studio.test.mjs` for isolated API tests or `node server.mjs` from this directory with Docker stopped for local development. Rebuild after source edits. The handoff describes the earlier Orbit prototype, separate from this build.

## Produce with ChatGPT in Codex

Give the topic or exact narration directly to Codex with this project open. Alternatively open New project ? Prepare a ChatGPT brief and copy the brief into that chat. Only the Copy brief action uses the clipboard. Create video from a topic submits the topic through your signed-in Codex CLI. Review the copied text before sending. Codex uses AGENTS.md, creates assets and a manifest, then runs the local export. No Ollama or separate API key. Start-AI.cmd now delegates to Start.cmd.

On the dashboard refresh Finished videos for playback, script, notes and download. Copy the data folder with Docker stopped to move productions and drafts. Production files are separate from editable drafts. Private local media remains in the production directory until you remove it.

Example manifest for a local test in data/work/test/brief.json

```json
{
  "id": "first-test",
  "title": "A small test",
  "voice": "spoken",
  "scenes": [
    {"text":"Watch the light change.", "visual":"Animated gradient"}
  ]
}
```

Run `node produce.mjs data/work/test/brief.json` on the host with Node 24 while studio is running. Set an optional scene field `"media": "frame.png"` for a local PNG, JPEG or MP4 under the manifest folder. The visual field is a note. Missing media produces a gradient. Use unique lowercase ASCII slugs with digits or hyphens. Use spoken or silent for voice. See AGENTS.md for the production checklist.

## Make a vertical video

Use Docker Desktop with Linux containers. Direct Node development on Windows supports draft editing only because rendering needs the container tools and Linux font path.

1. Open an existing draft or New project. Paste an English script.
2. Optionally open Scene preview and choose a trusted JPG, PNG or MP4 for each scene. Leave slots empty for animated gradients. Clips are center-cropped, muted and looped or trimmed. Use only media you have permission to use.
3. Select English narration or Silent and click Render vertical MP4. Allow the render to finish with the editor open.
4. Preview the result. Click Download MP4 before saving or closing the editor. The downloaded file is independent of the project. Saving stores the draft only. Scene media selections are temporary and clear when their corresponding text changes or the editor closes.

Limits are 24 scenes, 1800 characters, 180 seconds and 100 MiB including upload overhead. Export is 720 by 1280 H.264/AAC at 24 fps with scene-level captions. One job at a time. English eSpeak NG is a basic synthetic voice. No AI model, stock service or internet is required after the Docker build.

From Windows PowerShell, test both narrated and silent exports against the running local app with

    Get-Content -Raw video-test.mjs | docker compose exec -T studio node --input-type=module

The supplied AutoReelFlow-Sample.mp4 uses an FFmpeg test clip, a gradient PNG and a fallback scene.

## Local YouTube skills and migration

The installer targets the handoff revision of https://github.com/Jakeschincariol/chatgpt-youtube-agent-skill and uses the Codex skill installer. It requires GitHub access, Python 3 and a Codex installation. From this directory run the following in PowerShell

    python3.14 install-youtube.py

On macOS use `python3 install-youtube.py`. The .agents/skills folder stays local to this workspace. The script skips existing skill directories. Verify the upstream license and skill contents before running third-party scripts. Open a new Codex turn after installation.

For a previous Phase 3 installation, stop the old project AI service if it is still running with `docker stop autoreelflow-ollama-1`. This retains model data. Use Start.cmd to rebuild the dashboard. Start-AI.cmd now launches the same studio without AI services. No background process monitors chat. Use Create video on the dashboard or request custom production in Codex.

## Windows setup verification

With Docker Desktop running, double-click Setup-AutoReelFlow.cmd from this workspace. It invokes the pinned skill installer, rebuilds studio, then runs verify-setup.mjs. The verification uses the original test graphics and manifest in data/work/circle-check. Keep that folder with this launcher. It renders the test once, verifies the gallery listing, byte ranges, complete download, streams and decoding, then stops the old autoreelflow-ollama-1 container only if it belongs to this Compose project. It preserves the model volume and SQLite drafts. If GitHub is unavailable the launcher still attempts the studio setup and reports the incomplete install separately.
