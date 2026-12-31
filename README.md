# House of Pineau

Static site for [elpineau.com](https://elpineau.com). GitHub Pages serves the static site behind Cloudflare. The homepage includes the hillside, the shed interior and three playable games. National Cone Society still uses banner.webp. New Man lives under /new-man/.

## Design guide for future additions

Keep the hillside and shed as two views of one place. Open on the winding path, show the interior on request, and preserve a direct route to the work below. Both the painting and its labeled control should work by keyboard and touch. New projects should follow the existing project layout. Review a separate mockup before changing the visual direction.

- Keep the dark navy sky, sparse pixel stars, gold wordmark, beveled borders, cream serif text and mint links. Reuse the existing CSS and spacing.
- Give each project its own heading, direct link, concise description and original artwork. Follow the Pinshift reading order at wide and narrow widths. Keep the primary action distinct from optional support.
- Maintain 44 px controls, visible keyboard focus, a skip link, descriptive image alternatives and reduced-motion behavior. Keep animations optional and pausable.
- Reserve image dimensions. Use responsive sources and content hashes in filenames. Load secondary scenes on demand. Never replace the contents behind an existing hashed URL.
- Check 320, 390, 710, 711, 768 and 1440 px widths, including Tab, Enter and Space. Check that the scene can be entered and left, the GIF controls work, and the links still point to the intended release and creator.
- Compare cold loads with the first published layout. The local 390 px, 1x test used about 307 KB with Brotli and the desktop 1x test used about 950 KB. Record the reason for material increases. Check the social preview, canonical address and alt text after each change.

## Browser players

The homepage links to independent game pages under /play/. Serve the repository root over HTTP for local testing. Each game loads only on its own page. Keep the on-screen controls, keyboard bindings, fullscreen exit, back link and game selector working at phone and desktop widths.

- Kickshin Skateboarding and Kuri-Kuri Man use the scripts from their respective v1.0.0 HTML releases. Only the control selector changes to limit input handling to the six game buttons.
- Pinshift runs its v1.0.0 HEX with the [Ardens v0.25.16](https://github.com/tiberiusbrown/Ardens/releases/tag/v0.25.16) WebAssembly player. Keep the MIT notice beside the player. The loader fetches the local HEX only.
- Each game directory includes its corresponding release notices ZIP. Source links point to the public game repositories. Check downloads against each release's SHA256SUMS.txt before updating.

## Preview

Run `python3 -m http.server 8000 --bind 127.0.0.1` from the repository root. Check [home](http://127.0.0.1:8000/), [National Cone Society](http://127.0.0.1:8000/national-cone-society/) and [New Man](http://127.0.0.1:8000/new-man/). Test the Society banner link back home.

## Publish

Use topic branches and pull requests. Review changes before merging to main. In Settings → Pages verify publishing from main at / (root), custom domain elpineau.com and a valid HTTPS certificate. Keep CNAME and .nojekyll in the root.

## Deployment checks

Check the Pages deployment for the merged commit. Before changing DNS, verify the intended Pages origin independently and record existing DNS and proxy settings. Preserve mail and unrelated records. After switching, check both the apex and www, HTTPS, the shared banner, Society navigation and the game. Confirm the old origin is no longer receiving site traffic before retiring it.

For a content regression, revert the merge through a pull request. For a routing failure, restore the previous DNS and proxy settings while the previous host remains available.
