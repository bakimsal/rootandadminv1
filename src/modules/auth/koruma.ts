// Oturum denetimi unutulan panel kodunu bulur (spec 0102, R-8; B-100). Yalnız koruma.test.ts kullanır.
// Kural: panel sayfası, rota işleyicisi ve sunucu işlemi ilk iş olarak `await requireSession()` çağırır
// (docs/security.md). Tanınmayan yazım da bulgudur: emin olunamayan kod korumasız sayılır.
import { readdirSync, readFileSync } from "node:fs";
import { join, posix, relative } from "node:path";
import ts from "typescript";

const SOURCE_FILE = /\.(?:tsx?|jsx?|mjs)$/;
const TEST_FILE = /\.test\.tsx?$/;
const SKIPPED_DIRS = new Set(["node_modules", "generated", ".next"]);
// Görsel, simge ve harita dosyaları kendi adreslerinden çalışır; yerleşimin denetiminden geçmez.
const PANEL_FILE =
  /^(?:page|layout|template|default|(?:opengraph-image|twitter-image|icon|apple-icon)\d?|sitemap|manifest|robots)\.\w+$/;
const ROUTE_FILE = /^app\/(?:.+\/)?route\.\w+$/;
// Çıktıları oturumsuz isteğe giden 307 yanıtının gövdesine de girer; yalnız sabit yazıysa zararsızdır.
const SCREEN_FILE = /^(?:not-found|loading)\.\w+$/;
// Sayfanın ayrı çalışan, içerik gönderebilen dışa açık fonksiyonları.
const PANEL_EXPORTS = [
  "default",
  "generateMetadata",
  "generateViewport",
  "generateImageMetadata",
  "generateSitemaps",
];
const HTTP_METHODS = [
  "GET",
  "HEAD",
  "OPTIONS",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
];
const AUTH_MODULE = "src/modules/auth";

type Func = ts.FunctionLikeDeclaration;

// `(admin)` klasöründe ya da adresi `/yonetim` ile başlayan bir yerdeki dosya mı? `(grup)`, `@bölme` ve
// `(.)` önekleri adreste görünmez.
function isPanelFile(file: string, kind: RegExp): boolean {
  const [root, ...folders] = file.split("/");
  const name = folders.pop();
  if (root !== "app" || !name || !kind.test(name)) return false;
  const [first] = folders
    .filter((folder) => !/^(?:\([^.)][^)]*\)|@.+)$/.test(folder))
    .map((folder) => folder.replace(/^(?:\(\.{1,3}\))+/, ""));
  return folders[0] === "(admin)" || first === "yonetim";
}

// Dosyadaki korumasız giriş noktaları: `dosya#ad`.
export function findUnguarded(file: string, source: string): string[] {
  const tree = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    /x$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const guard = guardName(tree, file);
  const { exported, unknown } = exportedFunctions(tree);
  const found = new Set<string>();
  const check = (name: string, fn: Func | null | undefined) => {
    if (!fn || !startsWithGuard(fn, guard)) found.add(`${file}#${name}`);
  };

  if (isPanelFile(file, SCREEN_FILE)) {
    const screen = exported.get("default");
    const isAsync =
      screen &&
      ts
        .getModifiers(screen as ts.HasModifiers)
        ?.some(({ kind }) => kind === ts.SyntaxKind.AsyncKeyword);
    if (!screen || isAsync || importsModule(tree, file)) {
      check("default", screen);
    }
  }
  if (isPanelFile(file, PANEL_FILE)) {
    for (const name of PANEL_EXPORTS) {
      if (name === "default" || exported.has(name)) {
        check(name, exported.get(name));
      }
    }
    if (unknown) check("*", null);
  }
  if (ROUTE_FILE.test(file)) {
    for (const name of HTTP_METHODS) {
      if (exported.has(name)) check(name, exported.get(name));
    }
    if (unknown) check("*", null);
  }
  if (hasUseServer(tree.statements)) {
    for (const [name, fn] of exported) check(name, fn);
    if (unknown) check("*", null);
  }
  // Dosyanın içinde tek tek işaretlenen sunucu işlemleri.
  const visit = (node: ts.Node) => {
    if (ts.isFunctionLike(node)) {
      const fn = node as Func;
      if (fn.body && ts.isBlock(fn.body) && hasUseServer(fn.body.statements)) {
        const { line } = tree.getLineAndCharacterOfPosition(node.getStart());
        check(`satır ${line + 1}`, fn);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return [...found];
}

function hasUseServer(statements: ts.NodeArray<ts.Statement>): boolean {
  return directives(statements).includes("use server");
}

function directives(statements: ts.NodeArray<ts.Statement>): string[] {
  const texts: string[] = [];
  for (const statement of statements) {
    if (
      !ts.isExpressionStatement(statement) ||
      !ts.isStringLiteral(statement.expression)
    ) {
      break;
    }
    texts.push(statement.expression.text);
  }
  return texts;
}

// İçe aktarılan dosyanın depodaki yolu; paketler olduğu gibi kalır.
function resolveImport(from: string, file: string): string {
  if (from.startsWith("@/")) return from.slice(2);
  return from.startsWith(".") ? posix.join(posix.dirname(file), from) : from;
}

function importsModule(tree: ts.SourceFile, file: string): boolean {
  return tree.statements.some(
    (statement) =>
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.importClause?.phaseModifier !== ts.SyntaxKind.TypeKeyword &&
      resolveImport(statement.moduleSpecifier.text, file).startsWith(
        "src/modules/",
      ),
  );
}

// `requireSession`'ın bu dosyadaki adı; auth modülünden gelmiyorsa yok sayılır.
function guardName(tree: ts.SourceFile, file: string): string | null {
  for (const statement of tree.statements) {
    if (
      !ts.isImportDeclaration(statement) ||
      !ts.isStringLiteral(statement.moduleSpecifier)
    ) {
      continue;
    }
    const target = resolveImport(statement.moduleSpecifier.text, file);
    const isAuth =
      [AUTH_MODULE, `${AUTH_MODULE}/index`].includes(target) ||
      (target === `${AUTH_MODULE}/require-session` &&
        file.startsWith(`${AUTH_MODULE}/`));
    const names = statement.importClause?.namedBindings;
    if (!isAuth || !names || !ts.isNamedImports(names)) continue;
    for (const { name, propertyName } of names.elements) {
      if ((propertyName ?? name).text === "requireSession") return name.text;
    }
  }
  return null;
}

// İlk ifade `await requireSession()` ya da onun sonucunu tutan bir tanım mı?
function startsWithGuard(fn: Func, guard: string | null): boolean {
  if (!guard || !fn.body || !ts.isBlock(fn.body)) return false;
  // Parametrenin varsayılan değeri gövdeden, yani denetimden önce çalışır.
  if (fn.parameters.some(hasCall)) return false;
  const { statements } = fn.body;
  const first = statements[directives(statements).length];
  if (!first) return false;
  let expression: ts.Expression | undefined;
  if (ts.isExpressionStatement(first)) expression = first.expression;
  if (ts.isVariableStatement(first)) {
    expression = first.declarationList.declarations[0].initializer;
  }
  return Boolean(
    expression &&
    ts.isAwaitExpression(expression) &&
    ts.isCallExpression(expression.expression) &&
    ts.isIdentifier(expression.expression.expression) &&
    expression.expression.expression.text === guard,
  );
}

function hasCall(node: ts.Node): boolean {
  return (
    ts.isCallExpression(node) ||
    ts.isNewExpression(node) ||
    ts.isTaggedTemplateExpression(node) ||
    Boolean(ts.forEachChild(node, hasCall))
  );
}

// Dışa açılan adlar ve fonksiyonları; fonksiyonu bu dosyada bulunamayan ad `null`'dır.
function exportedFunctions(tree: ts.SourceFile) {
  const local = new Map<string, Func | null>();
  const exported = new Map<string, Func | null>();
  let unknown = false; // `export * from …`
  const has = (node: ts.HasModifiers, kind: ts.SyntaxKind) =>
    Boolean(ts.getModifiers(node)?.some((modifier) => modifier.kind === kind));
  const asFunction = (node: ts.Expression | undefined): Func | null =>
    node && (ts.isArrowFunction(node) || ts.isFunctionExpression(node))
      ? node
      : null;

  for (const statement of tree.statements) {
    if (ts.isFunctionDeclaration(statement)) {
      // Aşırı yüklemenin gövdesiz satırları atlanır.
      if (!statement.body) continue;
      if (statement.name) local.set(statement.name.text, statement);
      if (has(statement, ts.SyntaxKind.ExportKeyword)) {
        const isDefault = has(statement, ts.SyntaxKind.DefaultKeyword);
        exported.set(isDefault ? "default" : statement.name!.text, statement);
      }
    } else if (ts.isVariableStatement(statement)) {
      for (const { name, initializer } of statement.declarationList
        .declarations) {
        const names = ts.isIdentifier(name)
          ? [name.text]
          : name.elements.flatMap((element) =>
              ts.isBindingElement(element) && ts.isIdentifier(element.name)
                ? [element.name.text]
                : [],
            );
        for (const text of names) {
          const fn = ts.isIdentifier(name) ? asFunction(initializer) : null;
          local.set(text, fn);
          if (has(statement, ts.SyntaxKind.ExportKeyword)) {
            exported.set(text, fn);
          }
        }
      }
    } else if (
      ts.isClassDeclaration(statement) &&
      has(statement, ts.SyntaxKind.ExportKeyword)
    ) {
      exported.set(
        has(statement, ts.SyntaxKind.DefaultKeyword)
          ? "default"
          : statement.name!.text,
        null,
      );
    }
  }
  for (const statement of tree.statements) {
    if (ts.isExportAssignment(statement)) {
      const { expression } = statement;
      exported.set(
        "default",
        ts.isIdentifier(expression)
          ? (local.get(expression.text) ?? null)
          : asFunction(expression),
      );
    } else if (ts.isExportDeclaration(statement) && !statement.isTypeOnly) {
      const clause = statement.exportClause;
      if (!clause || !ts.isNamedExports(clause)) {
        unknown = true;
        continue;
      }
      for (const { name, propertyName, isTypeOnly } of clause.elements) {
        if (isTypeOnly) continue;
        exported.set(
          name.text,
          statement.moduleSpecifier
            ? null
            : (local.get((propertyName ?? name).text) ?? null),
        );
      }
    }
  }
  return { exported, unknown };
}

// `app` ve `src` altındaki bütün kaynak dosyaları (testler hariç): yol ve içerik.
export function readSources(base = process.cwd()): [string, string][] {
  const sources: [string, string][] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!SKIPPED_DIRS.has(entry.name)) walk(path);
      } else if (SOURCE_FILE.test(entry.name) && !TEST_FILE.test(entry.name)) {
        sources.push([
          relative(base, path).replaceAll("\\", "/"),
          readFileSync(path, "utf8"),
        ]);
      }
    }
  };
  for (const root of ["app", "src"]) walk(join(base, root));
  return sources;
}
