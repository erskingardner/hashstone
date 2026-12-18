import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

test("the static HTML advertises both PNGs on the Pages domain", () => {
  const root = new URL("../", import.meta.url);
  const site = `https://${readFileSync(new URL("CNAME", root), "utf8").trim()}/`;
  const meta = {};
  const images = [];
  new HTMLRewriter()
    .on('head link[rel="canonical"]', { element(el) { meta.canonical = el.getAttribute("href"); } })
    .on("head meta[content]", {
      element(el) {
        const key = el.getAttribute("property") || el.getAttribute("name");
        const value = el.getAttribute("content");
        if (key === "og:image") images.push({ url: value });
        else if (key?.startsWith("og:image:")) images.at(-1)[key.slice(9)] = value;
        else meta[key] = value;
      }
    }).transform(readFileSync(new URL("index.html", root), "utf8"));

  expect(meta.canonical).toBe(site);
  expect(meta["og:url"]).toBe(site);
  expect(meta["og:type"]).toBe("website");
  expect(meta["og:title"]).toContain(meta["og:site_name"]);
  expect(meta["og:description"]).toBe(meta.description);
  expect(meta["twitter:card"]).toBe("summary_large_image");
  expect(meta["twitter:title"]).toBe(meta["og:title"]);
  expect(meta["twitter:description"]).toBe(meta["og:description"]);
  expect(meta["twitter:image"]).toBe(images[0].url);
  expect(meta["twitter:image:alt"]).toBe(images[0].alt);
  expect(images.map(image => image.height)).toEqual(["630", "1200"]);
  for (const image of images) {
    expect(image.url.startsWith(site + "assets/")).toBe(true);
    expect(image.alt.length).toBeGreaterThan(0);
    expect(image.type).toBe("image/png");
    expect(image.width).toBe("1200");
    const png = readFileSync(new URL(image.url.slice(site.length), root));
    expect(png.toString("hex", 0, 8)).toBe("89504e470d0a1a0a");
    expect(png.readUInt32BE(16)).toBe(Number(image.width));
    expect(png.readUInt32BE(20)).toBe(Number(image.height));
  }
});
