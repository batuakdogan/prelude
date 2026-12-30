import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 200));
  });
  const shot = async (name) => {
    await p.waitForTimeout(650);
    await p.screenshot({ path: "docs/" + name + ".png" });
  };
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const scenario = (i) => p.locator("select").selectOption(String(i));
  await p.goto(process.env.PRELUDE_URL || "http://127.0.0.1:3001", {
    waitUntil: "networkidle",
    timeout: 60000,
  });
  for (const [width, height, name] of [
    [390, 844, "mobile"],
    [1024, 768, "small"],
    [1280, 800, "medium"],
    [1440, 900, "desktop"],
  ]) {
    await p.setViewportSize({ width, height });
    await shot(name);
  }
  await click("Review");
  await shot("review");
  await click("Collapse");
  await p.locator("main").click({ position: { x: 10, y: 65 } });
  await p.keyboard.press("Tab");
  await p.getByLabel("Draft body").waitFor();
  await shot("draft");
  await p.getByLabel("Draft body").focus();
  await p.keyboard.press("Tab");
  assert.equal(await p.locator("textarea:focus").count(), 0);
  await click("Calendar");
  await p.mouse.move(20, 50);
  await shot("moved");
  await p.locator(".appointment").filter({ hasText: "Design sync" }).click();
  assert.equal(
    await p.locator(".modal input[type=datetime-local]").inputValue(),
    "2025-06-13T14:30",
  );
  await click("Cancel");
  await click("Undo");
  await scenario(1);
  await click("Review");
  await shot("tasks");
  await p.getByLabel("Due date").last().fill("2025-06-17");
  await click("Apply");
  await p
    .getByText("Finish the authentication endpoint", { exact: false })
    .first()
    .waitFor();
  await scenario(2);
  await click("Review");
  await shot("update");
  await click("Apply");
  await scenario(3);
  await click("Review");
  await shot("conflict");
  assert(await p.getByLabel("Apply", { exact: true }).isDisabled());
  await click("Use email time");
  await click("Apply");
  await scenario(4);
  await click("Review");
  await shot("timezone");
  await click("Apply");
  await scenario(0);
  const header = p.locator(".Mail header");
  const box = await header.boundingBox();
  await p.mouse.move(box.x + 150, box.y + 20);
  await p.mouse.down();
  await p.mouse.move(box.x + 195, box.y + 40, { steps: 5 });
  await p.mouse.up();
  assert(Math.abs((await header.boundingBox()).x - box.x - 45) < 2);
  await click("Maximize Mail");
  assert((await header.boundingBox()).width > 1300);
  await click("Maximize Mail");
  await click("Minimize Mail");
  await click("Mail");
  await click("Close Mail");
  await click("Mail");
  await p.locator(".message").filter({ hasText: "Alex Chen" }).click();
  assert.equal(await p.locator(".Mail h2").innerText(), "Onboarding flow");
  await click("Reply");
  await p.getByLabel("Draft body").fill("Test draft");
  await click("Save draft");
  await click("Calendar");
  await p.locator(".appointment").filter({ hasText: "Client call" }).click();
  await p.locator(".modal input[type=number]").fill("120");
  await click("Save");
  await click("Mail");
  await p.locator("aside .row button").first().click();
  await p.getByText(/Move design sync to Friday at 3:00 PM/).waitFor();
  await click("Reset scenario");
  await p.getByText(/Move design sync to Friday at 2:30 PM/).waitFor();
  for (const name of ["Notes", "Tasks", "Settings", "Activity", "Mail"]) {
    await click(name);
    await p.locator(".front." + name).waitFor();
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await click("Review");
  await shot("mobile-review");
  await click("Apply");
  await click("Undo");
  await scenario(1);
  await click("Review");
  await p.locator(".review input[type=checkbox]").last().uncheck();
  await click("Apply");
  await p.locator(".Tasks.front").waitFor();
  await scenario(3);
  await click("Review");
  await click("Keep calendar");
  await click("Apply");
  await scenario(4);
  await click("Review");
  await click("Apply");
  await p.locator(".Calendar.front").waitFor();
  assert.deepEqual(errors, []);
  console.log("Browser checks passed");
} finally {
  await browser.close();
}
