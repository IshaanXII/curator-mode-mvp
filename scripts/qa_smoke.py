from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:5173"
OUT = Path(r"C:\Users\Ishaan\Desktop\Team_Banerjee_Curator_Mode\02_MVP_App\screenshots")
OUT.mkdir(exist_ok=True)
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, headless=True, args=["--autoplay-policy=no-user-gesture-required"])
    ctx = browser.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
    page = ctx.new_page()
    errors = []
    page.on("console", lambda msg: errors.append(f"console[{msg.type}]: {msg.text}") if msg.type in ("error", "warning") else None)
    page.on("pageerror", lambda err: errors.append(f"pageerror: {err}"))
    page.goto(BASE, wait_until="networkidle")
    page.screenshot(path=str(OUT / "home_desktop.png"), full_page=True)
    print("Title:", page.title())
    print("H1:", page.locator("h1").first.inner_text())
    print("Errors:", errors)
    browser.close()
