// Gösterge Paneli (Şerit B). İçeriği B-52 ile gelir; bugün oturum olmadığı için hiç açılmaz (spec 0007, R-6).
import { requireSession } from "@/src/modules/auth";

export const dynamic = "force-dynamic";

export default async function GostergePaneliPage() {
  await requireSession();

  return (
    <main>
      <h1>Gösterge Paneli</h1>
    </main>
  );
}
