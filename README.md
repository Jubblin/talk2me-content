# Talk2Me content

Shareable board templates ("packs") for the Talk2Me AAC app. The app reads
these files anonymously and never writes to this repo.

**Template data only.** Never add anything about a real person: no names,
photos, recordings, usage or carer details. Live data about people stays in
the app's own database (Supabase, London).

## Layout

- `index.json`: the list of packs the app shows to carers.
- `packs/<id>.<locale>.json`: one pack. The format is described in the app
  repo (`docs/PACKS.md`).
- `scripts/validate.mjs`: the check CI runs on every pull request.

## How the app reads it

The app fetches through jsDelivr's GitHub mirror, which serves the `main`
branch with CORS headers so the PWA can read it too:
`https://cdn.jsdelivr.net/gh/Jubblin/talk2me-content@main/index.json`.
jsDelivr caches for up to 12 hours, so a merged change can take that long to
reach devices. This needs the repo to be public; nothing in it is secret.

Later, to roll changes out deliberately, the app can pin to a release tag
(`@v1`) instead of `@main`.

## Adding or changing a pack

1. Add or edit `packs/<id>.<locale>.json` and list it in `index.json`.
   Bump the pack's `version` when you change it.
2. Run `node scripts/validate.mjs`.
3. Open a pull request. Review checks wording, colours, and that any
   `arasaacId` is an id only (no images are stored here). Merging publishes it.

## Licence

Pack text and layouts are released under CC0 1.0 (see `LICENSE`). ARASAAC
pictogram ids refer to symbols that are licensed separately by ARASAAC
(CC BY-NC-SA); no ARASAAC images are stored in this repo.
