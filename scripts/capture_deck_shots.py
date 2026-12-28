"""Capture clean, high-resolution product screenshots for the deck and README."""
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:5173"
OUT = Path(r"C:\Users\Ishaan\Desktop\Team_Banerjee_Curator_Mode\02_MVP_App\screenshots\deck")
OUT.mkdir(parents=True, exist_ok=True)
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

def fresh(browser, w=1440, h=1024, mobile=False, scale=2):
    ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=scale, is_mobile=mobile, has_touch=mobile)
    page = ctx.new_page()
    return ctx, page

def switch_profile(page, name):
    page.locator(".profile-trigger").click()
    page.wait_for_timeout(250)
    page.locator(".profile-option", has_text=name).click()
    page.wait_for_timeout(500)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, headless=True, args=["--autoplay-policy=no-user-gesture-required"])
    errors = []

    # 1. Home
    ctx, page = fresh(browser)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(BASE + "/#/", wait_until="networkidle")
    page.wait_for_timeout(700)
    page.screenshot(path=str(OUT / "home.png"))
    ctx.close()

    # 2. Queue
    ctx, page = fresh(browser)
    page.goto(BASE + "/#/playlist/flat-4?tab=queue", wait_until="networkidle")
    page.wait_for_timeout(700)
    page.screenshot(path=str(OUT / "queue.png"))
    ctx.close()

    # 3. Playlist tracks
    ctx, page = fresh(browser)
    page.goto(BASE + "/#/playlist/flat-4", wait_until="networkidle")
    page.wait_for_timeout(700)
    page.screenshot(path=str(OUT / "playlist_tracks.png"))
    ctx.close()

    # 4. Contributor view
    ctx, page = fresh(browser)
    page.goto(BASE + "/#/", wait_until="networkidle")
    page.wait_for_timeout(500)
    switch_profile(page, "Mohit")
    page.goto(BASE + "/#/playlist/flat-4?tab=suggestions", wait_until="networkidle")
    page.wait_for_timeout(4200)
    page.screenshot(path=str(OUT / "contributor.png"))
    ctx.close()

    # 5. Suggest modal
    ctx, page = fresh(browser)
    page.goto(BASE + "/#/", wait_until="networkidle")
    page.wait_for_timeout(400)
    switch_profile(page, "Mohit")
    page.goto(BASE + "/#/playlist/flat-4?tab=suggestions", wait_until="networkidle")
    page.wait_for_timeout(4200)
    page.get_by_role("button", name="Suggest a song").first.click()
    page.wait_for_timeout(450)
    page.screenshot(path=str(OUT / "suggest_modal.png"))
    ctx.close()

    # 6. Review ON modal (Matchday as Mohit, review is off)
    ctx, page = fresh(browser)
    page.goto(BASE + "/#/", wait_until="networkidle")
    page.wait_for_timeout(400)
    switch_profile(page, "Mohit")
    page.goto(BASE + "/#/playlist/matchday", wait_until="networkidle")
    page.wait_for_timeout(600)
    page.get_by_role("switch", name="Review additions for Matchday").click()
    page.wait_for_timeout(450)
    page.screenshot(path=str(OUT / "review_on_modal.png"))
    ctx.close()

    # 7. Review OFF modal (Flat 4 as Aisha, 3 pending)
    ctx, page = fresh(browser)
    page.goto(BASE + "/#/playlist/flat-4", wait_until="networkidle")
    page.wait_for_timeout(600)
    page.get_by_role("switch", name="Review additions for Flat 4").click()
    page.wait_for_timeout(450)
    page.screenshot(path=str(OUT / "review_off_modal.png"))
    ctx.close()

    # 8. Undo toast after approval
    ctx, page = fresh(browser)
    page.goto(BASE + "/#/playlist/flat-4?tab=queue", wait_until="networkidle")
    page.wait_for_timeout(600)
    page.locator(".queue-card", has_text="Dreams").get_by_role("button", name="Approve").click()
    page.wait_for_timeout(400)
    page.screenshot(path=str(OUT / "undo_toast.png"))
    ctx.close()

    # 9. Notification after approving Dreams + switching to Mohit
    ctx, page = fresh(browser)
    page.goto(BASE + "/#/playlist/flat-4?tab=queue", wait_until="networkidle")
    page.wait_for_timeout(600)
    page.locator(".queue-card", has_text="Dreams").get_by_role("button", name="Approve").click()
    page.wait_for_timeout(400)
    switch_profile(page, "Mohit")
    page.wait_for_timeout(3700)
    page.get_by_role("button", name="Notifications").click()
    page.wait_for_timeout(400)
    page.screenshot(path=str(OUT / "notifications.png"))
    ctx.close()

    # 10. Pilot feedback modal
    ctx, page = fresh(browser)
    page.goto(BASE + "/#/", wait_until="networkidle")
    page.wait_for_timeout(500)
    page.locator(".side-nav").get_by_role("button", name="Pilot feedback").click()
    page.wait_for_timeout(450)
    page.screenshot(path=str(OUT / "pilot_feedback.png"))
    ctx.close()

    # 11. Mobile screenshots
    ctx, page = fresh(browser, 390, 844, mobile=True, scale=2)
    page.goto(BASE + "/#/", wait_until="networkidle")
    page.wait_for_timeout(700)
    page.screenshot(path=str(OUT / "mobile_home.png"))
    page.goto(BASE + "/#/playlist/flat-4?tab=queue", wait_until="networkidle")
    page.wait_for_timeout(700)
    page.screenshot(path=str(OUT / "mobile_queue_top.png"))
    page.locator(".queue-list").scroll_into_view_if_needed()
    page.wait_for_timeout(400)
    page.screenshot(path=str(OUT / "mobile_queue_cards.png"))
    ctx.close()

    # 12. Mobile contributor
    ctx, page = fresh(browser, 390, 844, mobile=True, scale=2)
    page.goto(BASE + "/#/", wait_until="networkidle")
    page.wait_for_timeout(500)
    page.locator(".profile-trigger").click()
    page.wait_for_timeout(250)
    page.locator(".profile-option", has_text="Mohit").click()
    page.wait_for_timeout(450)
    page.goto(BASE + "/#/playlist/flat-4?tab=suggestions", wait_until="networkidle")
    page.wait_for_timeout(4000)
    page.locator(".suggestion-list").scroll_into_view_if_needed()
    page.wait_for_timeout(350)
    page.screenshot(path=str(OUT / "mobile_contributor.png"))
    ctx.close()

    print("Screenshots saved to", OUT, "| errors:", errors)
    browser.close()
