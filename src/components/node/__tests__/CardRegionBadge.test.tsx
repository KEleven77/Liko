import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CardRegionBadge } from "../CardRegionBadge";

describe("CardRegionBadge", () => {
  it.each(["AU", "CA", "CN", "DE", "ES", "FR", "GB", "HK", "IN", "JP", "KR", "LU", "MY", "NL", "PH", "RU", "SG", "TR", "TW", "UA", "US"])(
    "renders the monochrome landmark badge for %s",
    (region) => {
      const html = renderToStaticMarkup(<CardRegionBadge region={region} />);
      expect(html).toContain('viewBox="0 0 24 24"');
      expect(html).toContain('stroke-width="1.5"');
      expect(html).toMatch(/data-tone="(?:sky|indigo|emerald)"/);
      expect(html).toContain(`>${region}</span>`);
    },
  );

  it("uses the reference badge tone for each landmark group", () => {
    expect(renderToStaticMarkup(<CardRegionBadge region="JP" />)).toContain('data-tone="sky"');
    expect(renderToStaticMarkup(<CardRegionBadge region="US" />)).toContain('data-tone="indigo"');
    expect(renderToStaticMarkup(<CardRegionBadge region="DE" />)).toContain('data-tone="emerald"');
  });

  it("falls back to a globe badge and preserves region accessibility labels", () => {
    const known = renderToStaticMarkup(<CardRegionBadge region="US" />);
    const fallback = renderToStaticMarkup(<CardRegionBadge region="NZ" />);
    const unknown = renderToStaticMarkup(<CardRegionBadge />);

    expect(known).toContain('aria-label="地区：US"');
    expect(fallback).toContain('data-tone="slate"');
    expect(fallback).toContain(">NZ</span>");
    expect(unknown).toContain('aria-label="未知地区"');
    expect(unknown).toContain(">N/A</span>");
  });
});
