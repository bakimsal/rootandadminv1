"use client";

export type MedyaSeciciProps = {
  deger: string | null;
  degisince: (medyaId: string | null) => void;
};

// T-0 taslağı; gerçek seçici aynı arayüzle B-49'da gelir (docs/ekip-plani.md K-7).
export const MedyaSecici: React.FC<MedyaSeciciProps> = () => (
  <p>Medya seçici henüz yok.</p>
);
