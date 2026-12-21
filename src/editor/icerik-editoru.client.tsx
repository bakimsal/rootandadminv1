"use client";

import { icerikMetni, type IcerikBelgesi } from "./belge";

export type IcerikEditoruProps = {
  deger: IcerikBelgesi;
  degisince: (belge: IcerikBelgesi) => void;
  etiket: string;
};

// T-0 taslağı: düz metin, her satır bir paragraf. Gerçek editör B-50'de aynı arayüzle gelir.
export function IcerikEditoru({
  deger,
  degisince,
  etiket,
}: IcerikEditoruProps) {
  return (
    <label className="flex flex-col gap-2">
      {etiket}
      <textarea
        rows={10}
        className="rounded-control border border-border-strong bg-bg-surface p-3"
        value={icerikMetni(deger)}
        onChange={(olay) =>
          degisince({
            type: "doc",
            content: olay.target.value.split("\n").map((satir) => ({
              type: "paragraph",
              content: satir ? [{ type: "text", text: satir }] : [],
            })),
          })
        }
      />
    </label>
  );
}
