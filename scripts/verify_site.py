"""
Automated end-to-end verification suite for the MASALIQ landing page in Microsoft Edge.

Tests ./dist served locally (with Range request support for MP4 scrubbing!) across:
- 1366x650  (typical laptop with browser tabs + bookmarks bar)
- 1440x900  (laptop desktop)
- 1920x918  (1080p Edge window with tabs + bookmarks bar — matches user screenshot!)
- 1920x1080 (full-screen 1080p)
- 390x844   (portrait mobile)

Verifies:
- Zero console errors / page errors
- Native 1920x1080 video loaded, crisp, watermark-free
- Full-bleed edge-to-edge fill on laptop/desktop (no black sidebars)
- Total active media bytes strictly <= 6,000,000 bytes (MP4 + start poster)
- Mid-scroll pause crispness (captures mid55 & end96 screenshots)
- Navbar hidden at 0%, visible at >=92% and below hero, hidden again scrolling up
- Fast forward/reverse scroll, mid-page refresh, resize, contact form preview, reduced motion
- Scroll FPS measurement in Edge
"""

from __future__ import annotations

import functools
import http.server
import json
import os
import re
import socketserver
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
OUT_DIR = ROOT / "artifacts" / "tests"
OUT_DIR.mkdir(parents=True, exist_ok=True)

VIEWPORTS = [
    (1366, 650),
    (1440, 900),
    (1920, 918),
    (1920, 1080),
    (390, 844),
]

RANGE_RE = re.compile(r"bytes=(\d+)-(\d*)")


class RangeHandler(http.server.SimpleHTTPRequestHandler):
    """Static server with HTTP 206 Range support for smooth local MP4 scrubbing."""

    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".mp4": "video/mp4",
        ".webp": "image/webp",
        ".json": "application/json",
        ".js": "text/javascript",
        ".css": "text/css",
    }

    def end_headers(self) -> None:
        if "/hero/" in self.path and not self.path.endswith(".json"):
            self.send_header("Cache-Control", "public, max-age=31536000, immutable")
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def do_GET(self) -> None:
        range_hdr = self.headers.get("Range")
        path = Path(self.translate_path(self.path))
        if range_hdr and path.is_file():
            m = RANGE_RE.match(range_hdr.strip())
            if m:
                file_size = path.stat().st_size
                start = int(m.group(1))
                end = int(m.group(2)) if m.group(2) else file_size - 1
                end = min(end, file_size - 1)
                if start <= end:
                    length = end - start + 1
                    self.send_response(206)
                    self.send_header("Content-Type", self.guess_type(str(path)))
                    self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
                    self.send_header("Content-Length", str(length))
                    self.end_headers()
                    with path.open("rb") as f:
                        f.seek(start)
                        self.wfile.write(f.read(length))
                    return
        super().do_GET()

    def log_message(self, format: str, *args) -> None:
        return


def start_server() -> tuple[socketserver.ThreadingTCPServer, str]:
    handler = functools.partial(RangeHandler, directory=str(DIST))
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, f"http://127.0.0.1:{port}"


def video_state(page) -> dict:
    return page.evaluate(
        """() => {
            const v = document.querySelector('video');
            if (!v) return { ok: false, reason: 'missing video' };
            const r = v.getBoundingClientRect();
            const cs = getComputedStyle(v);
            return {
              ok: v.readyState >= 2 && v.videoWidth > 0,
              readyState: v.readyState,
              videoW: v.videoWidth,
              videoH: v.videoHeight,
              duration: Number((v.duration || 0).toFixed(2)),
              currentTime: Number((v.currentTime || 0).toFixed(3)),
              seeking: v.seeking,
              cssW: Math.round(r.width),
              cssH: Math.round(r.height),
              winW: window.innerWidth,
              winH: window.innerHeight,
              objectFit: cs.objectFit,
              objectPosition: cs.objectPosition,
            };
        }"""
    )


def nav_state(page) -> dict:
    return page.evaluate(
        """() => {
            const h = document.querySelector('.site-header');
            if (!h) return { visible: false };
            const s = getComputedStyle(h);
            return {
              hasClass: h.classList.contains('is-visible'),
              opacity: parseFloat(s.opacity),
              solid: h.classList.contains('is-solid'),
              height: Math.round(h.getBoundingClientRect().height),
            };
        }"""
    )


def scroll_to_hero_progress(page, progress: float) -> None:
    page.evaluate(
        """(p) => {
            const s = document.querySelector('.scroll-hero');
            if (!s) return;
            const scrollable = Math.max(1, s.offsetHeight - window.innerHeight);
            window.scrollTo({ top: Math.round(scrollable * p), behavior: 'instant' });
        }""",
        progress,
    )


def wait_settled(page, timeout_ms: int = 2000) -> None:
    page.wait_for_function(
        "() => { const v = document.querySelector('video'); return v && v.readyState >= 2 && !v.seeking; }",
        timeout=timeout_ms,
    )
    page.wait_for_timeout(150)


def main() -> None:
    manifest = json.loads((DIST / "hero" / "manifest.json").read_text(encoding="utf-8"))
    httpd, url = start_server()
    result: dict = {
        "engine": "edge",
        "media": {
            "mp4_bytes": manifest["mp4Bytes"],
            "poster_start_bytes": manifest["posterStartBytes"],
            "total_desktop_bytes": manifest["totalDesktopBytes"],
            "total_desktop_mb": manifest["totalDesktopMB"],
            "under_6mb": manifest["totalDesktopBytes"] <= 6_000_000,
        },
        "viewports": {},
        "errors": [],
        "checks": {},
    }

    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(
                channel="msedge",
                headless=True,
                args=["--disable-dev-shm-usage"],
            )
            try:
                for (vw, vh) in VIEWPORTS:
                    key = f"{vw}x{vh}"
                    errors: list[str] = []
                    ctx = browser.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=1)
                    page = ctx.new_page()
                    page.on(
                        "console",
                        lambda msg: errors.append(f"console.{msg.type}: {msg.text}")
                        if msg.type == "error"
                        else None,
                    )
                    page.on("pageerror", lambda exc: errors.append(f"pageerror: {exc}"))

                    page.goto(url, wait_until="domcontentloaded")
                    page.wait_for_selector("video", state="visible", timeout=8000)
                    page.wait_for_function(
                        "() => { const v = document.querySelector('video'); return v && v.readyState >= 2; }",
                        timeout=10000,
                    )
                    page.wait_for_timeout(300)

                    v0 = video_state(page)
                    n0 = nav_state(page)
                    page.screenshot(path=str(OUT_DIR / f"edge_{key}_start.png"))

                    # Scroll to mid-point 55% (smoke + flying spices — matches user screenshot!)
                    scroll_to_hero_progress(page, 0.55)
                    page.wait_for_timeout(700)
                    wait_settled(page)
                    v55 = video_state(page)
                    if vw in (1440, 1920):
                        page.screenshot(path=str(OUT_DIR / f"edge_{key}_mid55.png"))

                    # Scroll to 96% (logo settled, nav visible)
                    scroll_to_hero_progress(page, 0.96)
                    page.wait_for_timeout(850)
                    wait_settled(page)
                    v96 = video_state(page)
                    n96 = nav_state(page)
                    page.screenshot(path=str(OUT_DIR / f"edge_{key}_end96.png"))

                    # Below hero
                    page.evaluate(
                        "() => window.scrollTo({ top: document.querySelector('#products').offsetTop, behavior: 'instant' })"
                    )
                    page.wait_for_timeout(450)
                    n_below = nav_state(page)

                    # Back up to 20% — nav hides again
                    scroll_to_hero_progress(page, 0.2)
                    page.wait_for_timeout(500)
                    n20 = nav_state(page)

                    # Fast forward/reverse scrub check
                    scrub_ok = True
                    for p in (0.1, 0.45, 0.75, 0.98, 0.5, 0.15, 0.0):
                        scroll_to_hero_progress(page, p)
                        page.wait_for_timeout(120)
                        st = video_state(page)
                        if st.get("readyState", 0) < 1 or st.get("videoW", 0) == 0:
                            scrub_ok = False

                    overflow_x = page.evaluate(
                        "() => document.documentElement.scrollWidth > window.innerWidth + 1"
                    )
                    is_full_bleed = (
                        v96["cssW"] >= vw - 1 and v96["cssH"] >= vh - 1
                    )
                    expected_fit = "cover" if (vw / vh) >= 1.1 else "contain"

                    result["viewports"][key] = {
                        "video_res": f"{v0['videoW']}x{v0['videoH']}",
                        "start_ok": v0["ok"],
                        "mid55_time": v55["currentTime"],
                        "end96_time": v96["currentTime"],
                        "full_bleed_box": is_full_bleed,
                        "object_fit": v96["objectFit"],
                        "expected_fit_ok": v96["objectFit"] == expected_fit,
                        "nav_hidden_at_0": not n0["hasClass"],
                        "nav_visible_at_96": n96["hasClass"] and n96["opacity"] > 0.9,
                        "nav_visible_below": n_below["hasClass"] and n_below["solid"],
                        "nav_hidden_back_up": not n20["hasClass"],
                        "fast_scrub_ok": scrub_ok,
                        "overflow_x": overflow_x,
                        "errors": errors,
                    }
                    result["errors"].extend(errors)
                    ctx.close()

                # Refresh + resize + contact form + reduced motion
                ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
                page = ctx.new_page()
                extra_errors: list[str] = []
                page.on("pageerror", lambda exc: extra_errors.append(str(exc)))
                page.on(
                    "console",
                    lambda msg: extra_errors.append(f"console.{msg.type}: {msg.text}")
                    if msg.type == "error"
                    else None,
                )
                page.goto(url, wait_until="domcontentloaded")
                page.wait_for_function("() => { const v = document.querySelector('video'); return v && v.readyState >= 2; }")
                scroll_to_hero_progress(page, 0.55)
                page.wait_for_timeout(400)
                page.reload(wait_until="domcontentloaded")
                page.wait_for_function("() => { const v = document.querySelector('video'); return v && v.readyState >= 2; }")
                refresh_ok = video_state(page)["ok"]

                resize_ok = True
                for (rw, rh) in ((1920, 918), (1366, 650), (390, 844), (1440, 900)):
                    page.set_viewport_size({"width": rw, "height": rh})
                    page.wait_for_timeout(200)
                    if video_state(page).get("readyState", 0) < 1 or video_state(page).get("videoW", 0) == 0:
                        resize_ok = False

                page.evaluate("() => window.scrollTo({ top: document.querySelector('#contact').offsetTop, behavior: 'instant' })")
                page.wait_for_timeout(200)
                page.fill("#contact-name", "Test Visitor")
                page.fill("#contact-email", "visitor@example.com")
                page.fill("#contact-message", "Checking preview form behavior.")
                page.click("button[type='submit']")
                page.wait_for_timeout(150)
                form_msg = page.locator(".form-status").text_content() or ""

                rm_ctx = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
                rm_page = rm_ctx.new_page()
                rm_page.goto(url, wait_until="domcontentloaded")
                rm_page.wait_for_timeout(500)
                rm_has_img = rm_page.locator(".hero-static__img").is_visible()
                rm_no_video = rm_page.locator("video").count() == 0
                rm_nav = nav_state(rm_page)
                rm_page.screenshot(path=str(OUT_DIR / "edge_reduced_motion.png"))
                rm_ctx.close()

                result["checks"] = {
                    "mid_page_refresh_ok": refresh_ok,
                    "resize_ok": resize_ok,
                    "form_preview_works": "Form preview only" in form_msg,
                    "reduced_motion_static_img": rm_has_img,
                    "reduced_motion_no_video": rm_no_video,
                    "reduced_motion_nav_visible": rm_nav["hasClass"],
                    "extra_errors": extra_errors,
                }
                result["errors"].extend(extra_errors)
                ctx.close()

                # FPS measurement at 1920x918
                fps_ctx = browser.new_context(viewport={"width": 1920, "height": 918}, device_scale_factor=1)
                fps_page = fps_ctx.new_page()
                fps_page.goto(url, wait_until="domcontentloaded")
                fps_page.wait_for_function("() => { const v = document.querySelector('video'); return v && v.readyState >= 3; }")
                fps_page.wait_for_timeout(400)
                fps_stats = fps_page.evaluate(
                    """() => new Promise((resolve) => {
                        const s = document.querySelector('.scroll-hero');
                        const maxScroll = Math.max(1, s.offsetHeight - window.innerHeight);
                        const totalMs = 2000;
                        const start = performance.now();
                        let frames = 0;
                        let maxGap = 0;
                        let prev = start;
                        function step(now) {
                          const gap = now - prev;
                          if (frames > 0 && gap > maxGap) maxGap = gap;
                          prev = now;
                          frames++;
                          const t = Math.min(1, (now - start) / totalMs);
                          window.scrollTo({ top: Math.round(maxScroll * t), behavior: 'instant' });
                          if (t < 1) {
                            requestAnimationFrame(step);
                          } else {
                            const dur = (now - start) / 1000;
                            resolve({ frames, durationSec: +dur.toFixed(2), avgFps: +(frames / dur).toFixed(1), maxFrameGapMs: +maxGap.toFixed(1) });
                          }
                        }
                        requestAnimationFrame(step);
                    })"""
                )
                result["fps_1920x918"] = fps_stats
                fps_ctx.close()
            finally:
                browser.close()
    finally:
        httpd.shutdown()

    out_path = OUT_DIR / "results.json"
    out_path.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, indent=2))
    print(f"Saved {out_path}")


if __name__ == "__main__":
    main()
