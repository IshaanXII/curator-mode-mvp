import re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = "http://127.0.0.1:5173"
OUT = Path(r"C:\Users\Ishaan\Desktop\Team_Banerjee_Curator_Mode\02_MVP_App\screenshots")
OUT.mkdir(exist_ok=True)
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

errors = []

def wire(page, label="desktop"):
    page.on("console", lambda msg: errors.append(f"{label} console[{msg.type}]: {msg.text}") if msg.type == "error" else None)
    page.on("pageerror", lambda err: errors.append(f"{label} pageerror: {err}"))

def click_profile(page, name):
    page.locator(".profile-trigger").click()
    page.locator(".profile-option", has_text=name).click()
    page.wait_for_timeout(450)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, headless=True, args=["--autoplay-policy=no-user-gesture-required"])
    ctx = browser.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
    page = ctx.new_page()
    wire(page)
    page.goto(BASE + "/#/", wait_until="networkidle")
    page.wait_for_timeout(600)
    page.screenshot(path=str(OUT / "01_home.png"), full_page=True)
    print("home loaded:", page.locator("h1").first.inner_text())

    # Open Flat 4
    page.locator(".digest-actions").get_by_role("button", name=re.compile("Review suggestions")).click()
    page.wait_for_timeout(600)
    print("URL after review suggestions:", page.url)
    page.screenshot(path=str(OUT / "02_queue.png"), full_page=True)
    assert page.locator(".queue-card").count() == 3, page.locator(".queue-card").count()

    # Preview first
    first = page.locator(".queue-card").first
    first.locator(".btn-preview").click()
    page.wait_for_timeout(700)
    expect(page.locator(".player-bar")).to_be_visible()
    print("player:", page.locator(".player-title").inner_text(), "| badge:", page.locator(".player-badge").inner_text())
    page.screenshot(path=str(OUT / "03_queue_preview.png"), full_page=True)

    # Approve first -> toast -> undo
    first.get_by_role("button", name="Approve").click()
    page.wait_for_timeout(500)
    expect(page.locator(".toast")).to_be_visible()
    print("toast after approve:", page.locator(".toast").first.inner_text().replace("\n", " | "))
    assert page.locator(".queue-card").count() == 2
    page.screenshot(path=str(OUT / "04_queue_approved_undo.png"), full_page=True)
    page.locator(".toast-action").click()
    page.wait_for_timeout(500)
    assert page.locator(".queue-card").count() == 3, "undo should restore 3 pending"
    print("undo restored: 3 pending")
    page.screenshot(path=str(OUT / "05_queue_after_undo.png"), full_page=True)

    # Playlist tab
    page.get_by_role("tab", name=re.compile("^Playlist")).click()
    page.wait_for_timeout(500)
    page.screenshot(path=str(OUT / "06_playlist_tracks.png"), full_page=True)

    # Switch to Mohit
    click_profile(page, "Mohit")
    page.wait_for_timeout(300)
    print("after switch to Mohit URL:", page.url)
    page.get_by_role("tab", name=re.compile("Your suggestions")).click()
    page.wait_for_timeout(500)
    page.screenshot(path=str(OUT / "07_contributor_suggestions.png"), full_page=True)
    print("Mohit suggestion cards:", page.locator(".suggestion-card").count())

    # Suggest a song
    page.get_by_role("button", name=re.compile("Suggest a song")).first.click()
    page.wait_for_timeout(400)
    page.screenshot(path=str(OUT / "08_suggest_modal.png"))
    page.locator(".song-search-bar input").fill("Tum")
    page.wait_for_timeout(250)
    print("search results:", page.locator(".song-row").count())
    page.locator(".song-row .btn-add:not([disabled])").first.click()
    page.wait_for_timeout(600)
    print("toast after suggest:", page.locator(".toast").last.inner_text().replace("\n", " | "))
    page.screenshot(path=str(OUT / "09_contributor_after_suggest.png"), full_page=True)

    # Withdraw new suggestion
    card = page.locator(".suggestion-card", has_text="Tum Hi Ho").first
    card.get_by_role("button", name="Withdraw").click()
    page.wait_for_timeout(500)
    print("withdrawn card text:", page.locator(".suggestion-card", has_text="Tum Hi Ho").first.inner_text().replace("\n", " | ")[:160])

    # Back to Aisha, approve Dreams
    click_profile(page, "Aisha")
    page.wait_for_timeout(300)
    print("after switch to Aisha URL:", page.url)
    if page.get_by_role("tab", name=re.compile("Review queue")).count():
        page.get_by_role("tab", name=re.compile("Review queue")).click()
        page.wait_for_timeout(400)
    card = page.locator(".queue-card", has_text="Dreams").first
    card.get_by_role("button", name="Approve").click()
    page.wait_for_timeout(500)
    print("toast after approving Dreams:", page.locator(".toast").last.inner_text().replace("\n", " | "))
    page.screenshot(path=str(OUT / "10_queue_after_approve.png"), full_page=True)

    # Switch to Mohit -> notification badge + added status
    click_profile(page, "Mohit")
    page.wait_for_timeout(500)
    print("Mohit URL:", page.url, "| bell:", page.locator(".bell-dot").inner_text() if page.locator(".bell-dot").count() else "none")
    page.screenshot(path=str(OUT / "11_contributor_notification.png"), full_page=True)
    # open notifications
    page.get_by_role("button", name=re.compile("^Notifications")).click()
    page.wait_for_timeout(300)
    page.screenshot(path=str(OUT / "12_notifications.png"))
    print("notifications top:", page.locator(".notif-item").first.inner_text().replace("\n", " | ")[:140])
    page.keyboard.press("Escape")

    # Review off / on modals as Aisha
    click_profile(page, "Aisha")
    page.wait_for_timeout(300)
    if not page.get_by_role("tab", name=re.compile("^Playlist")).count():
        page.goto(BASE + "/#/playlist/flat-4")
        page.wait_for_timeout(500)
    page.get_by_role("tab", name=re.compile("^Playlist")).click()
    page.wait_for_timeout(300)
    page.get_by_role("switch", name=re.compile("Review additions for Flat 4")).click()
    page.wait_for_timeout(350)
    page.screenshot(path=str(OUT / "13_review_off_modal.png"))
    print("review off modal title:", page.locator("#review-off-title").inner_text())
    page.get_by_role("button", name="Keep review on").click()
    page.wait_for_timeout(300)
    assert page.get_by_role("switch", name=re.compile("Review additions for Flat 4")).get_attribute("aria-checked") == "true"

    # Turn off discard all + turn back on
    page.get_by_role("switch", name=re.compile("Review additions for Flat 4")).click()
    page.wait_for_timeout(300)
    page.locator(".choice-card", has_text="Discard all").click()
    page.wait_for_timeout(500)
    print("after discard all, toggle:", page.get_by_role("switch", name=re.compile("Review additions for Flat 4")).get_attribute("aria-checked"))
    print("toast:", page.locator(".toast").last.inner_text().replace("\n", " | "))
    page.get_by_role("switch", name=re.compile("Review additions for Flat 4")).click()
    page.wait_for_timeout(350)
    page.screenshot(path=str(OUT / "14_review_on_modal.png"))
    page.get_by_role("button", name="Turn on review").click()
    page.wait_for_timeout(450)
    assert page.get_by_role("switch", name=re.compile("Review additions for Flat 4")).get_attribute("aria-checked") == "true"
    print("review re-enabled")

    # Feedback modal
    page.locator(".topbar").get_by_role("button", name=re.compile("Demo guide")).click()
    page.wait_for_timeout(300)
    page.screenshot(path=str(OUT / "15_demo_guide_modal.png"))
    page.get_by_role("button", name="Close dialog").click()
    page.wait_for_timeout(250)
    page.get_by_role("button", name=re.compile("Pilot feedback")).first.click()
    page.wait_for_timeout(350)
    page.locator(".role-option", has_text="Both").click()
    page.locator(".score-field").nth(0).get_by_role("button", name="4", exact=True).click()
    page.locator(".score-field").nth(1).get_by_role("button", name="5", exact=True).click()
    page.locator(".score-field").nth(2).get_by_role("button", name="4", exact=True).click()
    page.locator("#fb-comment").fill("Clear once I saw the queue. I would add a way to see who added each song.")
    page.locator("#fb-name").fill("QA Tester")
    page.screenshot(path=str(OUT / "16_feedback_form.png"))
    page.get_by_role("button", name="Submit feedback").click()
    page.wait_for_timeout(450)
    page.screenshot(path=str(OUT / "17_feedback_success.png"))
    print("feedback success heading:", page.locator("#feedback-success-title").inner_text())
    page.get_by_role("button", name=re.compile("Responses on this device")).click()
    page.wait_for_timeout(350)
    page.screenshot(path=str(OUT / "18_feedback_dashboard.png"))
    print("dashboard cards:", page.locator(".response-card").count())
    page.get_by_role("button", name="Close dialog").click()

    # Mobile
    mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    mp = mctx.new_page()
    wire(mp, "mobile")
    mp.goto(BASE + "/#/", wait_until="networkidle")
    mp.wait_for_timeout(600)
    sw = mp.evaluate("document.documentElement.scrollWidth")
    print("mobile home scrollWidth:", sw, "viewport 390")
    mp.screenshot(path=str(OUT / "19_mobile_home.png"), full_page=True)
    mp.goto(BASE + "/#/playlist/flat-4?tab=queue")
    mp.wait_for_timeout(600)
    sw = mp.evaluate("document.documentElement.scrollWidth")
    print("mobile queue scrollWidth:", sw)
    mp.screenshot(path=str(OUT / "20_mobile_queue.png"), full_page=True)
    mp.get_by_role("tab", name=re.compile("^Playlist")).click()
    mp.wait_for_timeout(400)
    mp.screenshot(path=str(OUT / "21_mobile_playlist.png"), full_page=True)
    mctx.close()

    print("\nCONSOLE / PAGE ERRORS:", len(errors))
    for e in errors:
        print(" -", e)
    browser.close()
