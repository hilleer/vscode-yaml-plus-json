# Releasing

Releases are automated with [Release Please](https://github.com/googleapis/release-please) and GitHub Actions.

```mermaid
flowchart LR
  A["Push commits to main"] --> B["Release PR opened/updated"]
  B -->|Merge PR| C["Draft GitHub Release created"]
  C -->|Publish release| D["Published to Open VSX & VS Marketplace"]
```

## Release steps

1. **Merge [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) to `main`:**
   - `fix:` → patch (`1.17.2` → `1.17.3`)
   - `feat:` → minor (`1.17.2` → `1.18.0`)
   - `feat!:` / `fix!:` or `BREAKING CHANGE:` footer → major (`1.17.2` → `2.0.0`)
   - Other types (`chore:`, `docs:`, etc.) don't trigger a release on their own.
   - When squash-merging PRs, Release Please reads the squash commit message (PR title).

2. **Review and merge the Release PR:**
   - Every push to `main` runs [`release-please.yaml`](../.github/workflows/release-please.yaml), which opens or updates a `chore(main): release X.Y.Z` PR updating `package.json`, `package-lock.json`, `.release-please-manifest.json`, and `CHANGELOG.md`.
   - Merge the PR when ready to release.
   - _Note:_ Because `release-please.yaml` uses `GITHUB_TOKEN`, CI checks do not run automatically on the release PR (close and reopen the PR to trigger CI if desired).

3. **Publish the draft GitHub Release:**
   - Merging the release PR triggers `release-please.yaml` again, which creates a **draft** GitHub Release (`"draft": true` in `release-please-config.json`) tagged `vX.Y.Z`.
   - Open GitHub **Releases**, review the draft, and click **Publish release**.

4. **Automatic marketplace publishing:**
   - Publishing the GitHub Release triggers [`publish.yaml`](../.github/workflows/publish.yaml), which publishes the extension to **Open VSX Registry** (`OPEN_VSX_TOKEN`) and **Visual Studio Marketplace** (`VS_MARKETPLACE_TOKEN`).

## Key files

- [`.github/workflows/release-please.yaml`](../.github/workflows/release-please.yaml) — runs Release Please on pushes to `main`.
- [`release-please-config.json`](../release-please-config.json) — configures `release-type: "node"`, `CHANGELOG.md`, `draft: true`, and `vX.Y.Z` tags (`include-component-in-tag: false`).
- [`.release-please-manifest.json`](../.release-please-manifest.json) — tracks the current released version (managed automatically by Release Please).
- [`.github/workflows/publish.yaml`](../.github/workflows/publish.yaml) — publishes to Open VSX and VS Marketplace on release publication or manual dispatch.

## Manual actions & overrides

- **Retry or run publish manually:** In GitHub **Actions → publish extension → Run workflow**, choose Open VSX and/or Visual Studio Marketplace (`skip-duplicate` defaults to `true`).
- **Force a specific version:** Push a commit to `main` with a `Release-As: X.Y.Z` footer:
  ```bash
  git commit --allow-empty -m "chore: release X.Y.Z" -m "Release-As: X.Y.Z"
  ```
