"""Task-based QA of the live Curator Mode MVP.

This is functional/UX QA performed by the team's QA script on the deployed MVP —
NOT a human usability pilot. Output: 02_MVP_App/qa_results.json
"""
from __future__ import annotations

import json
import os
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

LIVE = os.environ.get("QA_URL", "https://curator-mode.onrender.com")
OUT = Path(os.environ.get("QA_OUT", str(Path(__file__).resolve().parents[1] / "qa_results.json")))
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

results = []
errors = []


def record(name, fn):
    t0 = time.time()
    try:
        detail = fn()
        results.append({"task": name, "pass": True, "seconds": round(time.time() - t0, 2), "detail": detail or ""})
        print("PASS", name, f"({time.time()-t0:.1f}s)", detail or "")
    except Exception as e:  # noqa: BLE001
        results.append({"task": name, "pass": False, "seconds": round(time.time() - t0, 2), "detail": str(e)[:240]})
        print("FAIL", name, str(e)[:240])


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, headless=True, args=["--autoplay-policy=no-user-gesture-required"])

    def new_page(width=1440, height=1000, mobile=False):
        ctx = browser.new_context(viewport={"width": width, "height": height}, is_mobile=mobile, has_touch=mobile)
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        pg.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)
        return ctx, pg

    ctx, page = new_page()
    page.goto(LIVE + "/#/", wait_until="networkidle")
    page.wait_for_timeout(600)

    def t1():
        assert page.locator(".digest-hero").count() == 1
        txt = page.locator(".digest-main h2").inner_text()
        assert "3 songs are waiting in Flat 4" in txt, txt
        return txt
    record("Home loads with owner digest (3 waiting in Flat 4)", t1)

    def t2():
        page.locator(".digest-actions").get_by_role("button", name="Review suggestions").click()
        page.wait_for_timeout(600)
        assert page.locator(".queue-card").count() == 3
        return "queue cards = 3"
    record("Open Review suggestions → queue shows 3 pending songs", t2)

    def t3():
        first = page.locator(".queue-card").first
        first.locator(".btn-preview").click()
        page.wait_for_timeout(700)
        assert page.locator(".player-bar").is_visible()
        assert "PREVIEW" in page.locator(".player-badge").inner_text().upper()
        assert page.locator(".queue-card").count() == 3, "preview must not add or remove queue items"
        page.locator(".player-icon-btn").last.click()  # close player
        page.wait_for_timeout(200)
        return "player bar visible; preview did not change queue"
    record("Preview a pending song without adding it to the playlist", t3)

    def t4():
        first = page.locator(".queue-card").first
        first.get_by_role("button", name="Approve").click()
        page.wait_for_timeout(450)
        assert page.locator(".queue-card").count() == 2
        toast = page.locator(".toast").first.inner_text()
        assert "Approved" in toast and "Undo" in toast, toast
        return "queue=2; undo toast shown"
    record("Approve a suggestion → removed from queue, Undo toast shown", t4)

    def t5():
        page.locator(".toast-action").click()
        page.wait_for_timeout(500)
        assert page.locator(".queue-card").count() == 3
        return "queue restored to 3"
    record("Undo within 5 seconds restores the pending suggestion", t5)

    def t6():
        page.locator(".profile-trigger").click()
        page.wait_for_timeout(200)
        page.locator(".profile-option", has_text="Mohit").click()
        page.wait_for_timeout(450)
        page.get_by_role("tab", name="Your suggestions").click()
        page.wait_for_timeout(400)
        cards = page.locator(".suggestion-card").count()
        assert cards == 3, cards
        return "contributor suggestions = 3"
    record("Switch to contributor profile → Your suggestions shows only own items", t6)

    def t7():
        page.get_by_role("button", name="Suggest a song").first.click()
        page.wait_for_timeout(350)
        page.locator(".song-search-bar input").fill("Tum Hi Ho")
        page.wait_for_timeout(200)
        page.locator(".song-row .btn-add:not([disabled])").first.click()
        page.wait_for_timeout(500)
        toast = page.locator(".toast").last.inner_text()
        assert "Suggestion sent" in toast, toast
        assert page.locator(".suggestion-card", has_text="Tum Hi Ho").count() == 1
        return "suggestion sent; appears pending for contributor"
    record("Contributor suggests a song → Sent status, enters pending", t7)

    def t8():
        card = page.locator(".suggestion-card", has_text="Tum Hi Ho").first
        card.get_by_role("button", name="Withdraw").click()
        page.wait_for_timeout(450)
        txt = page.locator(".suggestion-card", has_text="Tum Hi Ho").first.inner_text()
        assert "Withdrawn" in txt, txt[:120]
        return "status = Withdrawn"
    record("Contributor withdraws a pending suggestion", t8)

    # Close the loop: as Aisha approve Dreams; as Mohit see notification
    page.locator(".profile-trigger").click()
    page.wait_for_timeout(200)
    page.locator(".profile-option", has_text="Aisha").click()
    page.wait_for_timeout(450)
    if page.get_by_role("tab", name="Review queue").count():
        page.get_by_role("tab", name="Review queue").click()
        page.wait_for_timeout(350)

    def t9():
        card = page.locator(".queue-card", has_text="Dreams").first
        card.get_by_role("button", name="Approve").click()
        page.wait_for_timeout(450)
        page.locator(".profile-trigger").click()
        page.wait_for_timeout(200)
        page.locator(".profile-option", has_text="Mohit").click()
        page.wait_for_timeout(450)
        page.get_by_role("button", name="Notifications").click()
        page.wait_for_timeout(350)
        top = page.locator(".notif-item").first.inner_text()
        assert "Added to Flat 4" in top and "Dreams" in top, top[:160]
        page.keyboard.press("Escape")
        return "notification: Added to Flat 4 — Dreams"
    record("Approve Dreams → contributor receives 'Added to Flat 4' notification", t9)

    # Review toggle off flow (discard all), then re-enable
    page.locator(".profile-trigger").click()
    page.wait_for_timeout(200)
    page.locator(".profile-option", has_text="Aisha").click()
    page.wait_for_timeout(450)
    page.goto(LIVE + "/#/playlist/flat-4", wait_until="networkidle")
    page.wait_for_timeout(500)
    sw = page.get_by_role("switch", name="Review additions for Flat 4")

    def t10():
        assert sw.get_attribute("aria-checked") == "true"
        sw.click()
        page.wait_for_timeout(350)
        assert page.locator("#review-off-title").count() == 1
        page.locator(".choice-card", has_text="Discard all").click()
        page.wait_for_timeout(450)
        assert sw.get_attribute("aria-checked") == "false"
        # turn back on
        sw.click()
        page.wait_for_timeout(350)
        assert page.locator("#review-on-title").count() == 1
        page.get_by_role("button", name="Turn on review").click()
        page.wait_for_timeout(400)
        assert sw.get_attribute("aria-checked") == "true"
        return "off → discard-all → on explainer → on"
    record("Review additions turn-off flow (discard all) + re-enable", t10)

    def t11():
        # open pilot feedback, verify form validation blocks empty submit, then test add + dashboard/export; Reset demo keeps response
        page.locator(".side-nav").get_by_role("button", name="Pilot feedback").click()
        page.wait_for_timeout(350)
        page.get_by_role("button", name="Submit feedback").click()
        page.wait_for_timeout(250)
        assert page.locator(".form-error").count() == 1
        page.locator(".role-option", has_text="Both").click()
        for idx, val in enumerate([4, 4, 4]):
            page.locator(".score-field").nth(idx).get_by_role("button", name=str(val), exact=True).click()
        page.locator("#fb-comment").fill("QA script test entry — not a human response.")
        page.locator("#fb-name").fill("QA Bot")
        page.get_by_role("button", name="Submit feedback").click()
        page.wait_for_timeout(400)
        assert page.locator("#feedback-success-title").count() == 1
        page.get_by_role("button", name="Responses on this device").click()
        page.wait_for_timeout(350)
        assert page.locator(".response-card").count() == 1
        page.get_by_role("button", name="Close dialog").click()
        page.wait_for_timeout(250)
        # Reset demo -> feedback must persist
        page.locator(".profile-trigger").click()
        page.wait_for_timeout(200)
        page.get_by_role("button", name="Reset demo").click()
        page.wait_for_timeout(400)
        page.locator(".side-nav").get_by_role("button", name="Pilot feedback").click()
        page.wait_for_timeout(300)
        page.get_by_role("button", name="Responses on this device").click()
        page.wait_for_timeout(300)
        assert page.locator(".response-card").count() == 1, "feedback must survive demo reset"
        page.keyboard.press("Escape")
        return "validation + save + dashboard + persists after reset"
    record("Pilot feedback validates, saves, dashboard shows it, survives Reset demo", t11)
    ctx.close()

    # Mobile tasks
    mctx, mp = new_page(390, 844, mobile=True)
    mp.goto(LIVE + "/#/", wait_until="networkidle")
    mp.wait_for_timeout(600)

    def t12():
        sw = mp.evaluate("document.documentElement.scrollWidth")
        assert sw <= 391, f"scrollWidth={sw}"
        return f"scrollWidth={sw}px at 390px viewport"
    record("Mobile home loads with no horizontal overflow", t12)

    def t13():
        mp.goto(LIVE + "/#/playlist/flat-4?tab=queue", wait_until="networkidle")
        mp.wait_for_timeout(600)
        sw = mp.evaluate("document.documentElement.scrollWidth")
        assert sw <= 391, f"scrollWidth={sw}"
        assert mp.locator(".queue-card").count() == 3
        assert mp.locator(".queue-card").first.get_by_role("button", name="Approve").is_visible()
        # approve + undo on mobile
        mp.locator(".queue-card").first.get_by_role("button", name="Approve").click()
        mp.wait_for_timeout(400)
        assert mp.locator(".queue-card").count() == 2
        mp.locator(".toast-action").click()
        mp.wait_for_timeout(450)
        assert mp.locator(".queue-card").count() == 3
        return "scrollWidth ok; approve + undo work on mobile"
    record("Mobile review queue: no overflow, Approve + Undo work", t13)
    mctx.close()
    browser.close()

passed = sum(1 for r in results if r["pass"])
summary = {
    "target": LIVE,
    "tested_at": "2026-12-28",
    "type": "Automated task-based functional QA on deployed MVP (not a human usability pilot)",
    "tasks_total": len(results),
    "tasks_passed": passed,
    "pass_rate": round(passed / len(results), 3),
    "console_or_page_errors": errors,
    "results": results,
}
OUT.write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
print("\nSUMMARY:", passed, "/", len(results), "passed | errors:", len(errors))
print("Saved", OUT)
