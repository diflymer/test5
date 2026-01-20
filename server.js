const express = require("express");
const puppeteer = require("puppeteer");

const app = express();
const PORT = process.env.PORT || 3000;

app.get("/login", (req, res) => {
  res.type("text/plain").send("diflymer");
});

function getNumFromRequest(req) {
  const raw = req.params.num ?? req.query.num;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return n;
}

app.get(["/zombie/:num", "/zombie"], async (req, res) => {
  const n = getNumFromRequest(req);
  if (n === null) {
    return res.status(400).type("text/plain").send("Bad Request: numeric param required");
  }

  const url = `https://kodaktor.ru/g/d7290da?${encodeURIComponent(String(n))}`;

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox"]
    });

    const page = await browser.newPage();
    page.setDefaultTimeout(15000);

    await page.goto(url, { waitUntil: "domcontentloaded" });

    const initialTitle = await page.title();

    // "по щелчку кнопки" — кликаем первую попавшуюся кнопку
    const button = await page.$("button, input[type='button'], input[type='submit']");
    if (!button) {
      return res.status(500).type("text/plain").send("No button found on target page");
    }

    await button.click();

    await page.waitForFunction(
      (t) => document.title && document.title !== t,
      {},
      initialTitle
    );

    const resultTitle = await page.title();
    res.type("text/plain").send(resultTitle);
  } catch (e) {
    res.status(500).type("text/plain").send(`Error: ${e && e.message ? e.message : String(e)}`);
  } finally {
    if (browser) {
      try {
        await browser.close();
      } catch (_) {}
    }
  }
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Server listening on http://localhost:${PORT}`);
});

