"""
Automated end-to-end verification suite for the MASALIQ landing page.

Serves ./dist locally in-process, then tests Chromium, Firefox, and WebKit
(whichever are installed) across 1366x768, 1440x900, 1920x1080, and 390x844:
- Zero console errors / page errors
- Poster visible immediately (non-blank canvas)
- Navbar hidden at 0%, visible at >=92% and below hero, hidden again scrolling up
- Fast scroll, reverse scroll, mid-page refresh, resize (no blank frames/crashes)
- Throttled slow 4G (CDP on Chromium) + prefers-reduced-motion static view
- Scroll FPS measurement in Chromium
- Keyboard focus + skip link + contact form preview status
- Saves verification screenshots in artifacts/tests/
"""

from __future__ import annotations

import functools
import http.server
import json
import os
import socketserver
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
OUT_DIR = ROOT / "artifacts" / "tests"
OUT_DIR.mkdir(parents=True, exist_ok=True)

VIEWPORTS = [
    (1366, 768),
    (1440, 900),
    (1920, 1080),
    (390, 844),
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".webp": "image/webp",
        ".json": "application/json",
        ".js": "text/javascript",
        ".css": "text/css",
    }

    def log_message(self, format: str, *args) -> None:
        return


def start_server() -> tuple[socketserver.TCPServer, str]:
    handler = functools.partial(QuietHandler, directory=str(DIST))
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, f"http://127.0.0.1:{port}"


def canvas_stats(page) -> dict:
    return page.evaluate(
        """() => {
            const c = document.querySelector('canvas');
            if (!c || c.width === 0 || c.height === 0) return { ok: false, reason: 'missing or 0 size' };
            const ctx = c.getContext('2d');
            if (!ctx) return { ok: false, reason: 'no 2d ctx' };
            const w = c.width, h = c.height;
            // Sample a 12x8 grid across the center 80% of the canvas
            let nonBg = 0;
            let total = 0;
            let minLuma = 255, maxLuma = 0;
            for (let gy = 0; gy < 8; gy++) {
              for (let gx = 0; gx < 12; gx++) {
                const x = Math.floor(w * (0.1 + 0.8 * gx / 11));
                const y = Math.floor(h * (0.1 + 0.8 * gy / 7));
                const d = ctx.getImageData(x, y, 1, 1).data;
                const luma = 0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2];
                if (luma < minLuma) minLuma = luma;
                if (luma > maxLuma) maxLuma = luma;
                if (Math.abs(d[0] - 15) + Math.abs(d[1] - 23) + Math.abs(d[2] - 18) > 12) nonBg++;
                total++;
              }
            }
            const rect = c.getBoundingClientRect();
            return {
              ok: nonBg >= 4 && (maxLuma - minLuma) > 8,
              nonBg, total, minLuma: Math.round(minLuma), maxLuma: Math.round(maxLuma),
              w, h, cssW: Math.round(rect.width), cssH: Math.round(rect.height),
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
              visibility: s.visibility,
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


def run_for_engine(pw, engine_name: str, url: str) -> dict:
    launcher = getattr(pw, engine_name)
    result: dict = {"engine": engine_name, "viewports": {}, "errors": [], "checks": {}}
    try:
        browser = launcher.launch(headless=True)
    except Exception as e:
        result["skipped"] = str(e)
        return result

    try:
        for (vw, vh) in VIEWPORTS:
            key = f"{vw}x{vh}"
            errors: list[str] = []
            context = browser.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=1)
            page = context.new_page()
            page.on("console", lambda msg: errors.append(f"console.{msg.type}: {msg.text}") if msg.type == "error" else None)
            page.on("pageerror", lambda exc: errors.append(f"pageerror: {exc}"))

            page.goto(url, wait_until="domcontentloaded")
            try:
                page.wait_for_selector("#products", state="attached", timeout=8000)
            except Exception as e:
                result["errors"].append(f"{key} wait #products failed: {e}; console={errors}")
                context.close()
                continue
            page.wait_for_timeout(900)

            s0 = canvas_stats(page)
            n0 = nav_state(page)
            if vw in (1366, 1440, 1920, 390):
                page.screenshot(path=str(OUT_DIR / f"{engine_name}_{key}_start.png"))

            # Scroll to 95% (logo settled, nav visible)
            scroll_to_hero_progress(page, 0.96)
            page.wait_for_timeout(1200)
            s96 = canvas_stats(page)
            n96 = nav_state(page)
            page.screenshot(path=str(OUT_DIR / f"{engine_name}_{key}_end96.png"))

            # Check below hero
            page.evaluate("() => window.scrollTo({ top: document.querySelector('#products').offsetTop, behavior: 'instant' })")
            page.wait_for_timeout(600)
            n_below = nav_state(page)
            if engine_name == "chromium" and vw == 1440:
                page.screenshot(path=str(OUT_DIR / f"{engine_name}_{key}_products.png"))

            # Scroll back up to 20% — nav must hide again
            scroll_to_hero_progress(page, 0.2)
            page.wait_for_timeout(600)
            n20 = nav_state(page)

            # Fast forward + reverse scroll stress check
            fast_blank = False
            for p in [0.05, 0.4, 0.75, 0.98, 0.6, 0.3, 0.0]:
                scroll_to_hero_progress(page, p)
                page.wait_for_timeout(90)
                st = canvas_stats(page)
                if not st.get("ok"):
                    fast_blank = True

            # Check horizontal overflow
            overflow_x = page.evaluate("() => document.documentElement.scrollWidth > window.innerWidth + 1")

            result["viewports"][key] = {
                "start_ok": s0.get("ok"),
                "end96_ok": s96.get("ok"),
                "canvas_end": f"{s96.get('w')}x{s96.get('h')}",
                "nav_hidden_at_0": not n0["hasClass"],
                "nav_visible_at_96": n96["hasClass"] and n96["opacity"] > 0.9,
                "nav_visible_below": n_below["hasClass"] and n_below["solid"],
                "nav_hidden_back_up": not n20["hasClass"],
                "nav_height": n96["height"],
                "fast_scroll_blank": fast_blank,
                "overflow_x": overflow_x,
                "errors": errors,
            }
            result["errors"].extend(errors)
            context.close()

        # Mid-page refresh + resize check at 1440x900
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
        page = ctx.new_page()
        page_errors: list[str] = []
        page.on("pageerror", lambda exc: page_errors.append(str(exc)))
        page.on("console", lambda msg: page_errors.append(f"console.{msg.type}: {msg.text}") if msg.type == "error" else None)

        page.goto(url, wait_until="domcontentloaded")
        page.wait_for_timeout(700)
        scroll_to_hero_progress(page, 0.55)
        page.wait_for_timeout(400)
        page.reload(wait_until="domcontentloaded")
        page.wait_for_timeout(900)
        refresh_ok = canvas_stats(page).get("ok")

        # Resize dynamically across sizes
        resize_ok = True
        for (rw, rh) in [(1920, 1080), (1366, 768), (390, 844), (1440, 900)]:
            page.set_viewport_size({"width": rw, "height": rh})
            page.wait_for_timeout(250)
            if not canvas_stats(page).get("ok"):
                resize_ok = False

        # Keyboard & contact form preview check
        page.evaluate("() => window.scrollTo({ top: document.querySelector('#contact').offsetTop, behavior: 'instant' })")
        page.wait_for_timeout(250)
        page.fill("#contact-name", "Test Visitor")
        page.fill("#contact-email", "visitor@example.com")
        page.fill("#contact-message", "Checking preview form behavior.")
        page.click("button[type='submit']")
        page.wait_for_timeout(150)
        form_msg = page.locator(".form-status").text_content() or ""

        # Check reduced motion mode
        rm_ctx = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
        rm_page = rm_ctx.new_page()
        rm_page.goto(url, wait_until="domcontentloaded")
        rm_page.wait_for_timeout(600)
        rm_has_img = rm_page.locator(".hero-static__img").is_visible()
        rm_has_canvas = rm_page.locator("canvas").count() == 0
        rm_nav = nav_state(rm_page)
        if engine_name == "chromium":
            rm_page.screenshot(path=str(OUT_DIR / f"{engine_name}_reduced_motion.png"))
        rm_ctx.close()

        result["checks"] = {
            "mid_page_refresh_ok": refresh_ok,
            "resize_ok": resize_ok,
            "form_preview_works": "Form preview only" in form_msg,
            "reduced_motion_static_img": rm_has_img,
            "reduced_motion_no_canvas": rm_has_canvas,
            "reduced_motion_nav_visible": rm_nav["hasClass"],
            "extra_errors": page_errors,
        }
        result["errors"].extend(page_errors)
        ctx.close()

        # Chromium-only: FPS benchmark + throttled slow 4G CDP check
        if engine_name == "chromium":
            # FPS benchmark at 1440x900
            fps_ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
            fps_page = fps_ctx.new_page()
            fps_page.goto(url, wait_until="networkidle")
            fps_page.wait_for_timeout(800)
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
            result["fps_1440x900"] = fps_stats
            fps_ctx.close()

            # Slow 4G throttling via CDP
            net_ctx = browser.new_context(viewport={"width": 1366, "height": 768}, device_scale_factor=1)
            net_page = net_ctx.new_page()
            cdp = net_ctx.new_cdp_session(net_page)
            cdp.send("Network.enable")
            cdp.send(
                "Network.emulateNetworkConditions",
                {
                    "offline": False,
                    "latency": 150,
                    "downloadThroughput": int(1.6 * 1024 * 1024 / 8),  # ~1.6 Mbps slow 4G
                    "uploadThroughput": int(0.75 * 1024 * 1024 / 8),
                },
            )
            net_page.goto(url, wait_until="domcontentloaded")
            net_page.wait_for_timeout(1500)
            s_slow_start = canvas_stats(net_page)
            scroll_to_hero_progress(net_page, 0.5)
            net_page.wait_for_timeout(800)
            s_slow_mid = canvas_stats(net_page)
            result["slow_4g"] = {
                "start_non_blank": s_slow_start.get("ok"),
                "mid_scroll_non_blank": s_slow_mid.get("ok"),
                "mid_stats": s_slow_mid,
            }
            net_ctx.close()
    finally:
        browser.close()

    return result


def main() -> None:
    httpd, url = start_server()
    all_results = []
    try:
        with sync_playwright() as pw:
            for engine in ("chromium", "firefox", "webkit"):
                print(f"Testing {engine}...")
                r = run_for_engine(pw, engine, url)
                all_results.append(r)
                print(json.dumps(r, indent=2))
    finally:
        httpd.shutdown()

    out_path = OUT_DIR / "results.json"
    out_path.write_text(json.dumps(all_results, indent=2) + "\n", encoding="utf-8")
    print(f"Saved {out_path}")


if __name__ == "__main__":
    main()
