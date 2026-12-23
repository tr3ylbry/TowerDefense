import { expect, type Page } from "@playwright/test";

// A wave update can replace the live status before the next browser round trip.
export async function observeSalvage(page: Page, name: string, refund: number) {
  const credits = page.locator("#credits");
  const before = Number(await credits.innerText());
  const status = page.locator("#announcement");
  await status.evaluate((node, expected) => {
    const observer = new MutationObserver((changes) => {
      if (changes.some(change => Array.from(change.addedNodes).some(n => n.textContent === expected))) {
        node.setAttribute("data-observed-refund", expected);
        observer.disconnect();
      }
    });
    observer.observe(node, { childList: true });
  }, `Salvaged ${name} for ${refund} credits.`);
  return async () => {
    await expect(status).toHaveAttribute("data-observed-refund", `Salvaged ${name} for ${refund} credits.`);
    await expect.poll(async () => Number(await credits.innerText())).toBeGreaterThanOrEqual(before + refund);
  };
}
