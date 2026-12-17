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

Enable **GitHub Actions** as the Pages source and leave the Pages custom domain empty. Pages serves `dist/manual/` at `https://garconcode.github.io/`. The scheduled check reads [the published revision](https://garconcode.github.io/source.txt) directly. The origin contains the manual at `/`, static redirects under `/docs/` and at `/docs.html`, and the unchanged `/install.sh` from the selected Garcon commit.

## Nginx proxy setup

Point both public domains at Nginx and terminate TLS there. Configure these routes independently of the Pages deployment.

| Public host | Requests to forward |
| --- | --- |
| `docs.garconcode.com` | All paths with the URI intact. This is the canonical manual host. |
| `garconcode.com` | Exact `/install.sh` for the installer. For static redirects, also forward exact `/docs`, exact `/docs.html` and the `/docs/` subtree. Keep the full `/docs` prefix and query string. Leave the home page and other product routes independent. |

Use these directives in each matching proxy location. The upstream URL has no trailing slash so Nginx retains the request URI. Adjust the trusted CA bundle path for the host. Strip cookies and authorization before forwarding to the public origin.

```nginx
proxy_pass https://garconcode.github.io;
proxy_set_header Host garconcode.github.io;
proxy_set_header Cookie "";
proxy_set_header Authorization "";
proxy_ssl_server_name on;
proxy_ssl_name garconcode.github.io;
proxy_ssl_verify on;
proxy_ssl_trusted_certificate /etc/ssl/certs/ca-certificates.crt;
proxy_ssl_verify_depth 3;
```

The static aliases use directory indexes. Keep trailing-slash redirects on the public host and preserve the query string. For example, `/docs/executors/connect/` opens `https://docs.garconcode.com/executors/connect/`. The browser script carries queries and fragments to the destination. Without JavaScript the fallback opens only the destination path.

Nginx can instead redirect ordinary product documentation paths directly to the canonical host, removing the `/docs` prefix and retaining queries. Leave fragments out of the redirect target so browsers inherit them. Handle legacy aliases such as `/docs/quickstart.html` and `/docs/find` before general rules.

## Product fallback

The separate `product-redirects` artifact (`dist/product/`) can be served by the product site for legacy links such as `/guide`, `/commands` and `/install`, including their `.html` aliases. It also contains the documentation redirects and installer for static hosting with directory indexes. Deploy it separately if needed. Never overlay the whole artifact on the manual because `/commands/` would redirect to itself.
