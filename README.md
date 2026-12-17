# Garcon website

This repository publishes the [Garcon manual](https://docs.garconcode.com/) from the [Garcon source repository](https://github.com/cfal/garcon). Edit the manual and its Starlight configuration in Garcon under `docs/website/`. The CLI reference comes from `docs/cli.md`.

## Build locally

Use Node 24, Bun 1.4.5 and a clean, full Garcon checkout containing the manual. Run from this repository's root.

```sh
bun run build ../garcon
```

The argument defaults to `./garcon`. The build installs the locked manual dependencies, runs the upstream site checks and replaces this repository's `dist/` directory. It uses the source checkout's HEAD for revision links and rejects a mismatched `GARCON_DOCS_REF`. The manual also reads the root README, CLI reference, screenshots and web favicon. For local preview, run `bun run preview` in the checkout's `docs/website/` directory.

## Publishing

The [Pages workflow](.github/workflows/pages.yml) selects the latest successful `docs.yml` push to `cfal/garcon` on `main`. It checks out that exact commit and records it in `source.txt`. The upstream workflow needs a successful run before the first deployment.

Pull requests build without deploying. Pushes to `main` and manual runs on `main` publish the manual. Every six hours the workflow checks for a new source revision and skips unchanged deployments.

- Enable **GitHub Actions** as the Pages source and set the custom domain to `docs.garconcode.com`. Point the `docs` DNS CNAME to `garconcode.github.io` and enable HTTPS. Pages serves `dist/manual/` at the domain root.
- Merge the contents of `dist/product/` (the `product-redirects` workflow artifact) into the static site served at `garconcode.com`. It leaves the home page untouched. Serve `/install.sh` directly over HTTPS as plain text. It is copied unchanged from the same Garcon checkout. Enable directory indexes and preserve queries and fragments when adding trailing slashes, including for `/docs`. For example, `/docs/executors/connect/` opens `https://docs.garconcode.com/executors/connect/`. Legacy links such as `/docs/quickstart.html` also work. The redirect script preserves queries and fragments. Without JavaScript the fallback opens only the destination path.

After each Pages release, deploy the matching product artifact separately to update the installer and redirects. Pages does not publish the product artifact. A host-level permanent redirect can replace the static redirects if it handles the same legacy paths and preserves queries and fragments. Keep serving the installer separately.
