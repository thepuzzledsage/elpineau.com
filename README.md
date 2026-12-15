# House of Pineau

Static site for [elpineau.com](https://elpineau.com). The home page and National Cone Society share banner.webp. New Man lives under /new-man/. All three pages run without a backend.

## Preview

Run `python3 -m http.server 8000 --bind 127.0.0.1` from the repository root. Open http://127.0.0.1:8000/ and follow the Society link and banner back. Visit /new-man/ separately to check the game.

## Publish

Use topic branches and pull requests. Review changes before merging to main. In Settings → Pages verify publishing from main at / (root), custom domain elpineau.com and a valid HTTPS certificate. Keep CNAME and .nojekyll in the root.

## Deployment checks

Check the Pages deployment for the merged commit. Before changing DNS, verify the intended Pages origin independently and record existing DNS and proxy settings. Preserve mail and unrelated records. After switching, check both the apex and www, HTTPS, the shared banner, Society navigation and the game. Confirm the old origin is no longer receiving site traffic before retiring it.

For a content regression, revert the merge through a pull request. For a routing failure, restore the previous DNS and proxy settings while the previous host remains available.
