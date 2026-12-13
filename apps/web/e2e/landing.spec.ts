import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];

for (const viewport of VIEWPORTS) {
  test(`лендинг без ошибок в консоли и с видимыми тарифами (${viewport.width}px)`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const buyButtons = page.getByRole("button", { name: "LOAD_NODE" });
    await expect(buyButtons).toHaveCount(3);
    for (const button of await buyButtons.all()) {
      await button.scrollIntoViewIfNeeded();
      await expect(button).toBeVisible();
      const box = await button.boundingBox();
      expect(box?.width ?? 0).toBeGreaterThan(20);
      expect(box?.height ?? 0).toBeGreaterThan(10);
    }

    await buyButtons.first().click();
    await expect(page.getByText("Transaction_Protocol")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByText("Transaction_Protocol")).toBeHidden();

    expect(errors).toEqual([]);
  });
}
