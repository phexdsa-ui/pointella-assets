# Pointella assets

The 3D models and music of [Pointella](https://github.com/phexdsa-ui/pointella) for its website and for Last Man Standing in the
browser, each file once: `https://phexdsa-ui.github.io/pointella-assets/f/<hash>`. GitHub allows a site 1 GB, and with these files in
Pointella's own site, twice, that was full (2026-12-28).

- **Nothing is kept in this repo.** The Pages workflow reads the files from Pointella's `main` and `live` branches and publishes them
  under their hash (`build.mjs`). It looks every hour; Actions, "Pages", Run workflow publishes at once.
- **A new or changed model** goes into Pointella as always. Until it is here, Pointella's site serves it itself.
- **What is not here**: the full-quality models (`models-full/`), the 3D fight's finer ships and the newer fleets' models. They would not
  fit; pages load them from Pointella's repo.
- The Android apps do not use this site. They get their files from Pointella's release `res`.
- Test: `node --test test.mjs`.
- Only "Phex" may appear as a name here. In every new clone run `node tools/names.mjs setup` once: it checks each commit, and GitHub checks every pull request ([how](https://github.com/phexdsa-ui/pointella/blob/main/docs/names.md)).

How the pages use it: Pointella's `docs/resources.md`. The models, music and names are not free to use: see Pointella's
[NOTICE.md](https://github.com/phexdsa-ui/pointella/blob/main/NOTICE.md). The code here is MIT, as there.
