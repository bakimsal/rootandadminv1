import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  bosBelge,
  IcerikGosterimi,
  icerikMetni,
  type IcerikBelgesi,
} from "./index";

const paragraf = (text: string) => ({
  type: "paragraph",
  content: [{ type: "text", text }],
});

describe("içerik belgesi (spec 0007, AC-9)", () => {
  it("metindeki HTML çalışmaz, düz metin olarak görünür", () => {
    const tehlikeli = [
      "<script>alert(1)</script>",
      '<img src=x onerror="alert(1)">',
    ];
    const belge: IcerikBelgesi = {
      type: "doc",
      content: tehlikeli.map(paragraf),
    };

    const html = renderToStaticMarkup(<IcerikGosterimi belge={belge} />);

    expect(html).toBe(
      "<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>" +
        "<p>&lt;img src=x onerror=&quot;alert(1)&quot;&gt;</p>",
    );
    expect(icerikMetni(belge)).toBe(tehlikeli.join("\n"));
  });

  it("tanınmayan düğüm gösterilmez, boş belge boş kalır", () => {
    const belge: IcerikBelgesi = {
      type: "doc",
      content: [
        { type: "html", attrs: { html: "<b>x</b>" } },
        paragraf("Merhaba"),
      ],
    };

    expect(renderToStaticMarkup(<IcerikGosterimi belge={belge} />)).toBe(
      "<p>Merhaba</p>",
    );
    expect(icerikMetni(bosBelge())).toBe("");
  });
});
