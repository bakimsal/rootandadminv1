# Git

## Branches

- New behavior: `feature/<spec number>-<short name>`; there is no branch without a spec. ANALYZE creates it when the spec gets its number, and the spec, the plan and every gate record are committed there.
- Changed behavior: `change/<spec number>-<short name>`, from a mini-spec.
- Defects: `fix/a-<report id>-<short name>` (Baki), `fix/b-…` (Buğra).
- Small changes: `trivial/a-<short name>` (Baki), `trivial/b-…` (Buğra) (see below).
- Spec numbers are reserved per lane ([ekip-plani.md](ekip-plani.md)): Şerit A (Baki) `01xx`, Şerit B (Buğra) `02xx`; the branch name decides which files `npm run lanes` allows ([sahiplik.json](sahiplik.json), spec 0007). A branch name it cannot place is an error. New backlog entries and decision records follow the same split: A `B-100…` / `01xx`, B `B-200…` / `02xx`.
- Adding a dependency: `deps/<paket>` — only `package-lock.json` and the dependency sections of `package.json` (`dependencies`, `devDependencies`, `overrides`, `allowScripts`), merged the same day.
- Changing a frozen shared file or a contract: `chore/ortak-<kısa ad>`, approved by both.
- Undoing a merged pull request: GitHub's "Revert" button opens `revert-<PR>-…`; it counts as shared work and needs both approvals.
- The output of Project Start: `chore/project-start`.

## Commits

- Commit message rule: Conventional Commits — `<tür>(<kapsam>): <Türkçe açıklama>`. Tür İngilizce (`feat`, `fix`, `chore`, `docs`, `test`, `refactor`, `perf`, `build`, `ci`); kapsam modül ya da alan adı (`content`, `auth`, `media`, `site`, `admin` …); açıklama Türkçe, küçük harfle başlar, sonunda nokta yok. Örnek: `feat(content): zamanlanmış yayın eklendi`.
- A commit that carries out a plan step names it: `[plan <spec number>/<step>]`; a review fix names its round: `[plan <spec number>/fix-<round>]`.
- An approved plan covers the commits of its own steps; they need no separate approval.
- Only the verification command's own exit code decides whether a commit may follow. Do not pipe its output inside the chain that decides the commit; the pipe's exit code would win.
- Stage named paths only. Never stage everything at once; another session may have files in the same tree.
- No AI attribution: commit messages carry no `Co-Authored-By: Claude …` trailer and pull request descriptions no "Generated with Claude Code" line (Baki, 2026-12-09: the repository's Contributors list should show the two authors only).

## Never

- Commit directly to the default branch.
- Force-push or rewrite shared history. Undo with a revert.

## Small changes

Policy: küçük değişiklik (yazım hatası, etiket metni) spec gerektirmez; `trivial/a-<kısa ad>` ya da `trivial/b-<kısa ad>` dalında tek dar bir commit ve bir pull request ile girer, tek kişi inceler. Ekip arkadaşı katılana kadar inceleyen depo sahibidir ve CI yeşil olmalıdır; katıldıktan sonra her pull request'i diğer kişi inceler.

Applies only to a change that alters no acceptance criterion and touches no shared code
([process.md](process.md), Change requests). It is always one narrow commit with the verification command
green; if it needs another file or a new test, it was not a small change.

## Pull requests

- The verification command is green in CI, or in a full local run where there is no CI; the description names the spec and plan; gate records are copied from the files.
- `main` korunan daldır: yalnız pull request ile ve CI yeşilken birleştirilir (depo herkese açık; [0004](decisions/0004-barindirma.md)). Koruma 2026-12-08'den beri açık (spec 0005): doğrudan push yok, zorunlu denetim CI işi `verify`, kural yöneticileri de bağlar, onay sayısı 0 ve "dal güncel olmalı" (`strict`) kapalı — tek kişiyken gereksiz bekleme yaratıyor; eski `main` üzerinde yeşil olan bir PR'ın güncel `main`'le sorunu `main`'deki push CI'ında görülür (ekip arkadaşı katılınca ikisi de gözden geçirilir, [B-19](../specs/backlog.md)); birleşen dal otomatik silinir.
- İki kişilik düzen (2026-12-20, [0005](decisions/0005-iki-kisilik-calisma.md)): her PR'ı diğer kişi inceler ve GitHub'da onaylar; onay sayısı, T-0 birleştikten ve Buğra GitHub davetini kabul ettikten sonra 1 yapılır. Dalını güncel tutmak için `git merge origin/main` (rebase değil).
