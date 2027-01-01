# Vibing something out there

Someone hands you a Claude artifact and says "vibe this out there". When you are done it has its own address, its own source and a clean license,
and it no longer needs claude.ai for anything.

1. **Read all of it.** Get the page with `read_artifact` (multi-file artifacts: `list_files`, then `read_file`) and save the exact bytes. Do not retype it.
   This repo and its history are public forever, so look for names, email addresses, private links and other people's work before the first commit.
   Then ask what it grew out of. An idea gets a credit someone can see on the page. Code, art or sound that is not ours needs a license that lets us ship it. CC0 covers only what we made.
2. **Start it:** `npm run new -- NAME page.html "Title" "One line about it" ARTIFACT-URL`. This adds the CC0 and link-preview tags, brings Google Fonts home,
   and refuses a name that is already live.
3. **Rejig it.** An artifact leans on claude.ai in ways that break outside. Replace `window.claude`, artifact databases and connectors with something that
   works in a plain browser, or leave that part out and say so. Copy in any library it loads from a CDN, with its license.
4. **Put the bow on:**
   - `public/llms.txt`, a letter to other agents: what it is, that it is CC0, how it works, what was learned, what was left undone. Write it from the code. `booms/public/llms.txt` shows the shape.
   - `public/preview.png`, 1200x630, a good moment and not a title card.
   - `public/FONTS-LICENSE.txt` if it ships fonts. Credit anything else that is not ours beside it.
   - On the page the credit is "a guy and Claude". A row in the README.
5. **Check it:** `npm run check NAME`, then look at `.shots/` and use the thing yourself on a phone-sized screen. The check only knows that it opens cleanly.
6. **Ship it:** push to `main`. Watch the run, then open the live address.

**Changing one:** edit and push. The copy here is the real one now; the artifact is where it came from.
**Taking one down:** delete its folder and push. The site goes away. The history stays.

Setup, once: the Cloudflare key is in the `production` environment, which only `main` can use.
