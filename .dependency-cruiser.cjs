// Mimari sınırlar: docs/architecture.md, Forbidden dependencies (FD-1…FD-4). Spec 0004.
// Bu kurallar test/architecture/rules.test.ts içindeki örnek dosyalarla korunur.
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "FD-1",
      comment:
        "FD-1 — Ziyaretçi sayfaları (app/(site)) modüllere yalnız src/modules/<modül>/public.ts üzerinden erişir; bu dosya ziyaretçiye açık değil (docs/architecture.md, INV-5).",
      severity: "error",
      from: { path: "^app/\\(site\\)/" },
      to: {
        path: "^src/modules/",
        pathNot: "^src/modules/[^/]+/public\\.ts$",
      },
    },
    {
      name: "FD-2",
      comment:
        "FD-2 — Prisma istemcisi, sürücüsü ve üretilen istemci yalnız src/modules/db/ içinden içe aktarılır; diğer her yer src/modules/db girişini kullanır (docs/architecture.md).",
      severity: "error",
      from: { pathNot: "^src/modules/db/" },
      to: {
        path: [
          "(^|/)node_modules/@prisma/client/",
          "(^|/)node_modules/@prisma/adapter-pg/",
          "(^|/)node_modules/pg/",
          "^src/modules/db/generated/",
        ],
      },
    },
    {
      name: "FD-3",
      comment:
        "FD-3 — Bir modül başka bir modülün yalnız index.ts girişini içe aktarır (docs/architecture.md).",
      severity: "error",
      from: { path: "^src/modules/([^/]+)/" },
      to: {
        path: "^src/modules/[^/]+/",
        pathNot: ["^src/modules/$1/", "^src/modules/[^/]+/index\\.ts$"],
      },
    },
    {
      name: "FD-4",
      comment:
        "FD-4 — Tarayıcıda çalışan dosyalar (*.client.ts/tsx) src/modules altından hiçbir şey içe aktarmaz (docs/architecture.md).",
      severity: "error",
      from: { path: "\\.client\\.tsx?$" },
      to: { path: "^src/modules/" },
    },
  ],
  required: [
    {
      name: "FD-4-server-only",
      comment:
        "FD-4 — Modüllerin ziyaretçi girişleri (src/modules/<modül>/public.ts) server-only içe aktarır (docs/architecture.md).",
      severity: "error",
      module: { path: "^src/modules/[^/]+/public\\.ts$" },
      to: { path: "(^|/)node_modules/server-only/" },
    },
  ],
  options: {
    tsConfig: { fileName: "tsconfig.json" },
    tsPreCompilationDeps: true,
    doNotFollow: { path: ["node_modules", "^src/modules/db/generated/"] },
    exclude: { path: "^test/architecture/fixtures/" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
    },
  },
};
