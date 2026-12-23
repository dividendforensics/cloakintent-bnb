"""
Live Playwright Chromium QA + 4x 1440x900 Screenshots + Narrated 1920x1080 30fps MP4 Demo
for CloakIntent BNB against the live GitHub Pages deployment.
"""

import asyncio
import json
import os
import subprocess
import sys
from pathlib import Path

os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", r"D:\Tools\playwright-browsers")
os.environ.setdefault("TEMP", r"D:\tmp")
os.environ.setdefault("TMP", r"D:\tmp")

import edge_tts
from playwright.async_api import async_playwright

LIVE_URL = sys.argv[1] if len(sys.argv) > 1 else "https://dividendforensics.github.io/cloakintent-bnb/"
OUT_ROOT = Path(r"D:\Hackathons\13_BNB_Privacy_Hackathon_NEAR_Intents")
SHOT_DIR = OUT_ROOT / "screenshots"
VIDEO_DIR = OUT_ROOT / "video"
WORK_DIR = Path(r"D:\tmp\cloakintent-video-work")
FFMPEG = r"D:\Tools\ffmpeg\ffmpeg.exe"
FFPROBE = r"D:\Tools\ffmpeg\ffprobe.exe"

for d in (SHOT_DIR, VIDEO_DIR, WORK_DIR):
    d.mkdir(parents=True, exist_ok=True)

NARRATION_CHAPTERS = [
    (
        "c1_intro",
        "Welcome to CloakIntent BNB version two, built for the BNB Chain Privacy Hackathon NEAR Intents track. "
        "It authenticates live against the NEAR Confidential Private Shard using ERC-191 and the exact thirty-two-byte "
        "VersionedNonce, while routing cross-chain intents to BNB Chain.",
        "01  OVERVIEW  |  CloakIntent BNB v2.0 · Live NEAR Private Shard Auth",
    ),
    (
        "c2_flow",
        "Each treasury intent is split with exact BigInt conservation and zero dust leak into jittered chunks "
        "with unique replay-protection nonces and stealth commitments. Clicking any node on the interactive "
        "solver flow graph exposes its timing spread and exact slippage floor.",
        "02  FLOW GRAPH  |  Live Solver Quote & Unlinked Multi-Hop Splits",
    ),
    (
        "c3_redteam",
        "In the Agent Red-Team Firewall, we simulate a compromised AI agent attempting a fifty-thousand-dollar "
        "budget drain, an eight-fifty basis-point MEV sandwich slippage attack, a spent-nonce replay, and an "
        "unauthorized recipient redirect. All four attacks are blocked deterministically.",
        "03  RED-TEAM FIREWALL  |  4 AI Agent Attack Vectors Blocked",
    ),
    (
        "c4_envelope",
        "Every plan is signed live inside the browser using WebCrypto Ed25519 under a canonical NEP-413 envelope. "
        "Injecting a single one-USDT forgery invalidates both the SHA-256 digest and cryptographic signature instantly.",
        "04  ED25519 ENVELOPE  |  Live Signature & +1 USDT Forgery Catch",
    ),
    (
        "c5_proofs",
        "Finally, six core invariants are formally proved UNSAT with the Z3 SMT solver, and an independent Python "
        "differential oracle matches TypeScript bit-for-bit while rejecting a forged one-basis-point slippage tamper.",
        "05  Z3 6/6 & ORACLE  |  TS === Python Parity Verified",
    ),
]


async def synth_chapters():
    audio_info = []
    for key, text, caption in NARRATION_CHAPTERS:
        mp3_path = WORK_DIR / f"{key}.mp3"
        comm = edge_tts.Communicate(text=text, voice="en-US-AndrewNeural", rate="+5%")
        await comm.save(str(mp3_path))
        probe = subprocess.check_output(
            [
                FFPROBE, "-v", "error", "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1", str(mp3_path),
            ],
            text=True,
        ).strip()
        dur = float(probe)
        audio_info.append({"key": key, "mp3": str(mp3_path), "duration": dur, "caption": caption})
        print(f"TTS {key}: {dur:.2f}s")
    return audio_info


async def capture_qa_and_video(audio_info):
    console_errors = []
    page_errors = []

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)

        # Pass 1: 1440x900 QA + 4 screenshots
        ctx_qa = await browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
        page_qa = await ctx_qa.new_page()
        page_qa.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
        page_qa.on("pageerror", lambda err: page_errors.append(str(err)))

        await page_qa.goto(LIVE_URL, wait_until="load", timeout=60000)
        await page_qa.get_by_text("VERIFIED (2/2)").wait_for(timeout=20000)
        await page_qa.get_by_text("PRIVATE SHARD AUTH HTTP 200").first.wait_for(timeout=25000)
        try:
            await page_qa.locator("text=/LIVE TOKENS|OFFLINE SNAPSHOT/").first.wait_for(timeout=20000)
        except Exception:
            print("EARLY_CONSOLE_ERRORS:", console_errors)
            print("EARLY_PAGE_ERRORS:", page_errors)
            print("EARLY_BODY_SNIPPET:", (await page_qa.inner_text("body"))[:500])
            raise
        await page_qa.wait_for_timeout(500)  # allow final spot KPI settle

        overflow = await page_qa.evaluate("document.documentElement.scrollWidth > window.innerWidth")
        print(f"QA_OVERFLOW={overflow}")

        body_t1 = await page_qa.inner_text("body")
        assert "0 DUST LEAK" in body_t1, "Expected 0 DUST LEAK!"
        assert "VERIFIED (2/2)" in body_t1, "Expected Ed25519 VERIFIED (2/2)!"
        assert "PRIVATE SHARD AUTH HTTP 200" in body_t1, "Expected live NEAR Private Shard auth HTTP 200!"
        assert "0x5628f6c6" in body_t1, "Expected exact 32B VersionedNonce magic prefix!"
        assert "LIVE TOKENS" in body_t1 or "OFFLINE SNAPSHOT" in body_t1, "Expected 1Click catalog badge!"
        print("LIVE_CONFIDENTIAL_SHARD_AUTH=True")
        print("LIVE_1CLICK_TOKEN_BADGE=", "LIVE TOKENS" in body_t1)
        print("LIVE_1CLICK_QUOTE=", "LIVE 1CLICK SOLVER QUOTE:" in body_t1)

        await page_qa.get_by_text("Live NEAR Confidential Private Shard Session").scroll_into_view_if_needed()
        await page_qa.evaluate("window.scrollBy(0, -100)")
        await page_qa.wait_for_timeout(350)
        await page_qa.screenshot(path=str(SHOT_DIR / "01-live-1click-flow-graph.png"))

        # Tab 2: Red-team firewall (all 4 attacks)
        await page_qa.get_by_role("button", name="2. Agent Red-Team Firewall").click()
        await page_qa.wait_for_timeout(300)
        await page_qa.get_by_role("button", name="Attack: Budget Drain (+50k)").click()
        await page_qa.get_by_role("button", name="Attack: MEV Slippage (850 bps)").click()
        await page_qa.get_by_role("button", name="Attack: Replay Spent Nonce").click()
        await page_qa.get_by_role("button", name="Attack: Unauthorized Recipient").click()
        await page_qa.wait_for_timeout(300)
        body_t2 = await page_qa.inner_text("body")
        for code in ("POLICY_BUDGET_EXCEEDED", "POLICY_SLIPPAGE_EXCEEDED", "POLICY_REPLAY_NONCE_BLOCKED", "POLICY_RECIPIENT_UNAUTHORIZED"):
            assert code in body_t2, f"Missing firewall block code: {code}"
        await page_qa.evaluate("window.scrollTo(0, 380)")
        await page_qa.wait_for_timeout(300)
        await page_qa.screenshot(path=str(SHOT_DIR / "02-agent-redteam-firewall.png"))

        # Tab 3: Ed25519 envelope + forgery detection
        await page_qa.get_by_role("button", name="3. Ed25519 Intent Envelope").click()
        await page_qa.wait_for_timeout(350)
        await page_qa.evaluate("window.scrollTo(0, 380)")
        await page_qa.wait_for_timeout(300)
        await page_qa.screenshot(path=str(SHOT_DIR / "03-ed25519-envelope-verifier.png"))

        await page_qa.get_by_role("button", name="Inject +1 USDT Forgery").click()
        await page_qa.wait_for_timeout(300)
        body_t3 = await page_qa.inner_text("body")
        assert "FORGERY DETECTED (0/2)" in body_t3, "Expected FORGERY DETECTED (0/2)!"

        # Tab 4: Z3 6/6 & Oracle
        await page_qa.get_by_role("button", name="4. Z3 6/6 & Python Oracle").click()
        await page_qa.wait_for_timeout(350)
        body_t4 = await page_qa.inner_text("body")
        assert "6/6 PROVED (UNSAT)" in body_t4, "Expected Z3 6/6!"
        assert "CROSS_LANGUAGE_MATCH" in body_t4, "Expected Oracle CROSS_LANGUAGE_MATCH!"
        await page_qa.evaluate("window.scrollTo(0, 390)")
        await page_qa.wait_for_timeout(300)
        await page_qa.screenshot(path=str(SHOT_DIR / "04-z3-proofs-and-oracle.png"))

        await ctx_qa.close()

        # Pass 2: 1920x1080 live video
        rec_dir = WORK_DIR / "raw_video"
        rec_dir.mkdir(parents=True, exist_ok=True)
        ctx_vid = await browser.new_context(
            viewport={"width": 1920, "height": 1080},
            record_video_dir=str(rec_dir),
            record_video_size={"width": 1920, "height": 1080},
        )
        pv = await ctx_vid.new_page()
        await pv.goto(LIVE_URL, wait_until="load", timeout=60000)
        await pv.get_by_text("VERIFIED (2/2)").wait_for(timeout=20000)
        await pv.get_by_text("PRIVATE SHARD AUTH HTTP 200").first.wait_for(timeout=25000)
        await pv.locator("text=/LIVE TOKENS|OFFLINE SNAPSHOT/").first.wait_for(timeout=20000)
        await pv.wait_for_timeout(800)

        # Ch 1: Hero & KPIs
        await pv.evaluate("window.scrollTo({top: 0, behavior: 'smooth'})")
        await pv.wait_for_timeout(int(audio_info[0]["duration"] * 1000))

        # Ch 2: Live 1Click quote + SVG Flow Graph
        await pv.evaluate("window.scrollTo({top: 680, behavior: 'smooth'})")
        await pv.wait_for_timeout(4000)
        await pv.evaluate("window.scrollTo({top: 1120, behavior: 'smooth'})")
        await pv.wait_for_timeout(max(1000, int(audio_info[1]["duration"] * 1000) - 4000))

        # Ch 3: Red-team firewall
        await pv.evaluate("window.scrollTo({top: 260, behavior: 'smooth'})")
        await pv.get_by_role("button", name="2. Agent Red-Team Firewall").click()
        await pv.wait_for_timeout(1200)
        await pv.get_by_role("button", name="Attack: Budget Drain (+50k)").click()
        await pv.wait_for_timeout(1800)
        await pv.get_by_role("button", name="Attack: MEV Slippage (850 bps)").click()
        await pv.wait_for_timeout(1800)
        await pv.get_by_role("button", name="Attack: Replay Spent Nonce").click()
        await pv.wait_for_timeout(1800)
        await pv.get_by_role("button", name="Attack: Unauthorized Recipient").click()
        await pv.wait_for_timeout(max(1000, int(audio_info[2]["duration"] * 1000) - 6600))

        # Ch 4: Ed25519 envelope + forgery
        await pv.get_by_role("button", name="3. Ed25519 Intent Envelope").click()
        await pv.wait_for_timeout(2000)
        await pv.evaluate("window.scrollTo({top: 340, behavior: 'smooth'})")
        await pv.wait_for_timeout(2500)
        await pv.get_by_role("button", name="Inject +1 USDT Forgery").click()
        await pv.wait_for_timeout(max(1000, int(audio_info[3]["duration"] * 1000) - 4500))

        # Ch 5: Z3 6/6 & Oracle
        await pv.get_by_role("button", name="4. Z3 6/6 & Python Oracle").click()
        await pv.wait_for_timeout(1200)
        await pv.evaluate("window.scrollTo({top: 360, behavior: 'smooth'})")
        await pv.wait_for_timeout(max(1200, int(audio_info[4]["duration"] * 1000) - 4200))
        await pv.evaluate("window.scrollTo({top: 860, behavior: 'smooth'})")
        await pv.wait_for_timeout(3000)

        video_obj = pv.video
        await ctx_vid.close()
        raw_webm = Path(await video_obj.path())
        await browser.close()

    print(f"CONSOLE_ERRORS={len(console_errors)}")
    print(f"PAGE_ERRORS={len(page_errors)}")
    if console_errors:
        print("CONSOLE_ERROR_DETAILS:", console_errors)
    if page_errors:
        print("PAGE_ERROR_DETAILS:", page_errors)
    assert len(console_errors) == 0, f"Console errors detected: {console_errors}"
    assert len(page_errors) == 0, f"Page errors detected: {page_errors}"
    assert not overflow, "Horizontal overflow detected!"
    return raw_webm


def fmt_srt(sec: float) -> str:
    hrs = int(sec // 3600)
    mins = int((sec % 3600) // 60)
    s = int(sec % 60)
    ms = min(999, int(round((sec - int(sec)) * 1000)))
    return f"{hrs:02d}:{mins:02d}:{s:02d},{ms:03d}"


def build_final_mp4(raw_webm: Path, audio_info):
    concat_list = WORK_DIR / "audio_concat.txt"
    lines, srt_lines = [], []
    t_cursor = 0.0
    for idx, ch in enumerate(audio_info, start=1):
        lines.append(f"file '{ch['mp3'].replace(chr(92), '/')}'")
        srt_lines.append(f"{idx}\n{fmt_srt(t_cursor)} --> {fmt_srt(t_cursor + ch['duration'])}\n{ch['caption']}\n")
        t_cursor += ch["duration"]

    concat_list.write_text("\n".join(lines), encoding="utf-8")
    merged_audio = WORK_DIR / "narration_full.mp3"
    subprocess.run([FFMPEG, "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list), "-c:a", "libmp3lame", "-b:a", "192k", str(merged_audio)], check=True)

    srt_path = WORK_DIR / "chapters.srt"
    srt_path.write_text("\n".join(srt_lines), encoding="utf-8")
    srt_escaped = str(srt_path).replace("\\", "/").replace(":", "\\:")

    out_mp4 = VIDEO_DIR / "cloakintent-bnb-demo-narrated.mp4"
    subprocess.run([
        FFMPEG, "-y", "-i", str(raw_webm), "-i", str(merged_audio),
        "-vf", f"scale=1920:1080:flags=lanczos,fps=30,subtitles='{srt_escaped}':force_style='FontName=Arial,FontSize=15,Bold=1,PrimaryColour=&H000BB9F0&,BackColour=&HCC080C12&,BorderStyle=3,Outline=1,Shadow=0,MarginV=24,Alignment=2'",
        "-af", "loudnorm=I=-16:TP=-1.5:LRA=9",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart",
        str(out_mp4),
    ], check=True)
    print(f"FINAL_MP4={out_mp4}")

    probe_json = subprocess.check_output([
        FFPROBE, "-v", "error", "-show_entries", "format=duration,size:stream=codec_name,width,height,avg_frame_rate",
        "-of", "json", str(out_mp4),
    ], text=True)
    print("FFPROBE:", json.dumps(json.loads(probe_json), indent=2))
    vol = subprocess.run([FFMPEG, "-i", str(out_mp4), "-af", "volumedetect", "-f", "null", "NUL"], capture_output=True, text=True)
    for line in vol.stderr.splitlines():
        if "mean_volume" in line or "max_volume" in line:
            print("VOL:", line.strip())


async def main():
    audio_info = await synth_chapters()
    raw_webm = await capture_qa_and_video(audio_info)
    build_final_mp4(raw_webm, audio_info)


if __name__ == "__main__":
    asyncio.run(main())
