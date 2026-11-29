import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const base = process.env.TEST_URL || "http://127.0.0.1:3100";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base);
  await page.getByRole("heading", { name: "Resumo da viagem" }).waitFor();
  await page.getByRole("button", { name: "Prévia demonstrativa" }).waitFor();
  const photo = page.getByRole("button", { name: "Trocar fotografia" });
  await photo.click();
  await page
    .getByText("Pôr do sol na Praia Grande, Arraial do Cabo", { exact: true })
    .waitFor();
  const mobile = page.getByRole("navigation", { name: "Menu do celular" });
  await mobile.getByRole("button", { name: "Mercado", exact: true }).click();
  await page.getByRole("button", { name: "Adicionar produto" }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Produto", { exact: true })
    .fill("Farinha de mandioca");
  await dialog.getByRole("button", { name: "Salvar" }).click();
  await page.getByRole("heading", { name: "Farinha de mandioca" }).waitFor();
  await page
    .getByRole("textbox", { name: "Pesquisar produtos" })
    .fill("Farinha de mandioca");
  await page
    .getByRole("button", { name: "Marcar Farinha de mandioca como comprado" })
    .click();
  await page
    .getByRole("button", { name: "Marcar Farinha de mandioca como pendente" })
    .waitFor();
  await mobile.getByRole("button", { name: "Mais" }).click();
  await dialog.getByRole("button", { name: "Para o Puri" }).click();
  await page.getByRole("button", { name: "R$ 20", exact: true }).click();
  await page.getByRole("button", { name: "Contribuir com carinho" }).click();
  await dialog.getByText(/Sugestão selecionada/).waitFor();
  await dialog.getByRole("button", { name: "Fechar" }).click();
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const area of [
      "inicio",
      "mercado",
      "casa",
      "rateio",
      "puri",
      "programacao",
      "avisos",
      "administracao",
    ]) {
      await page.goto(base + "/#" + area);
      await page.waitForFunction(
        (x) =>
          x === "inicio"
            ? document.title === "Figueira Omegaverso"
            : document.title.endsWith(" · Figueira Omegaverso"),
        area,
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "Conteúdo transborda em " + area + " / " + width,
      );
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "Chrome: navegação, galeria, compra, Pix e oito áreas em cinco larguras aprovados.",
  );
} finally {
  await browser.close();
}
