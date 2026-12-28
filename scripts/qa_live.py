from pathlib import Path
from playwright.sync_api import sync_playwright

LIVE = "https://curator-mode.onrender.com"
OUT = Path(r"C:\Users\Ishaan\Desktop\Team_Banerjee_Curator_Mode\02_MVP_App\screenshots")
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, headless=True, args=["--autoplay-policy=no-user-gesture-required"])
    ctx = browser.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
    page = ctx.new_page()
    errs = []
    page.on("console", lambda m: errs.append(f"console[{m.type}] {m.text}") if m.type == "error" else None)
    page.on("pageerror", lambda e: errs.append(f"pageerror {e}"))
    resp = page.goto(LIVE + "/#/", wait_until="networkidle")
    page.wait_for_timeout(900)
    print("status", resp.status, "title", page.title())
    print("h1", page.locator("h1").first.inner_text())
    print("cards", page.locator(".playlist-card").count(), "| assets", page.locator("link[rel=icon]").get_attribute("href"))
    page.screenshot(path=str(OUT / "live_home.png"), full_page=False)
    page.locator(".digest-actions").get_by_role("button", name="Review suggestions").click()
    page.wait_for_timeout(800)
    print("queue cards", page.locator(".queue-card").count(), "| url", page.url)
    first = page.locator(".queue-card").first
    first.locator(".btn-preview").click()
    page.wait_for_timeout(1500)
    print("player", page.locator(".player-title").inner_text(), "| badge", page.locator(".player-badge").inner_text())
    # Check audio actually progressed
    prog = page.locator(".player-progress > span").first.inner_text()
    print("progress after 1.5s:", prog)
    page.screenshot(path=str(OUT / "live_queue.png"), full_page=False)
    # Approve + undo
    first.get_by_role("button", name="Approve").click()
    page.wait_for_timeout(400)
    print("toast:", page.locator(".toast").first.inner_text().replace("\n", " | ")[:120])
    page.locator(".toast-action").click()
    page.wait_for_timeout(500)
    print("queue after undo:", page.locator(".queue-card").count())
    print("ERRORS:", errs)
    browser.close()
