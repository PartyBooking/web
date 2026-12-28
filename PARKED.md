# The site is parked

`index.html` is a coming-soon page while TargetBooker is in testing.
The real homepage is preserved verbatim as `home.html`, and
`pricing.html`, `features.html`, `info.html` and `terms.html` are
untouched — they're just redirected to the parked page for now.

## To put the real site back

1. Rename `index.html` → `coming-soon.html`
2. Rename `home.html` → `index.html`
3. Delete the `redirects` block from `vercel.json`
4. Remove the `noindex, nofollow` meta tag from the coming-soon page

## Two Vercel gotchas this ran into

- **`rewrites` don't work for this.** Vercel applies them only *after*
  checking the filesystem, so a path with a real file never reaches the
  rewrite. Hence renames + `redirects`, which run first.
- **`vercel.json` allows no comments.** It's validated against a strict
  schema, so a `"//"` key fails the build with an invalid-config error
  rather than being ignored. That's why this note lives in a file.

## The video guides are live while the rest is parked

`/guides` and `/guides/<name>` are not in the `redirects` list, so they work
now even though the rest of the site sends people to the parked page. They
carry the same `noindex, nofollow` tag as the parked page — drop it from
`guides.html` and `guides/*.html` when you unpark everything else.

The pages are generated: if a guide is re-recorded, drop the new file in
`assets/guides/` (re-encode it for the web first) and update the chapter
times in that guide's page by hand, or regenerate from the voiceover scripts.
