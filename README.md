# eric-han.com

Personal website of Eric Han. GitHub Pages builds it with Jekyll from `master`.

## Update the content

Courses, papers, history and student ratings come from the full record, which
is also what the CV is built from. It lives in the private dossier repository, in
`record/`. Edit it there and run `make site`: that writes only the entries
marked `site: true` into `_data/` here, and rebuilds the public CV, `misc/cv.pdf`. This repository is public, so nothing
hidden should be added to it.

The rest you edit here. You can do it in the browser: open the file on GitHub,
press the pencil, edit, commit to `master`. GitHub rebuilds the site by itself.
If a file has a mistake in it, the build fails and the site stays as it was.

| To change | Edit |
|---|---|
| Name, photo, contact details, office | `_data/profile.yml` |
| The words on every page | `_data/text.yml` |
| Courses | `record/courses.yml` in the dossier, then `make site` |
| Papers | `record/papers.yml` in the dossier, then `make site` |
| Experience, education, awards, service | `record/history.yml` in the dossier, then `make site` |
| Recommendation page: wording and login settings | `_data/recommendation.yml` |
| Student ratings | `record/ratings.yml` in the dossier, then `make site` |
| Logos on the timelines | `_data/logos.yml` |
| Research notes | `_data/notes.yml` |
| Menu, search-engine title and description | `_config.yml` |

If a value contains a colon followed by a space, or starts with a symbol, put
it in quotes.

## Run it locally

```sh
bundle install
bundle exec jekyll serve    # http://localhost:4000
```

## Change the design

| To change | Edit |
|---|---|
| Layout of a page | `index.html`, `teaching.html`, `research.html`, `about.html`, `recommendation.html` |
| The EH mark | `_includes/mark.html`, and `favicon.svg` with the PNG icons made from it |
| Colours, type and spacing | `assets/css/site.css` |
| Login, stored requests and your inbox | `firebase/README.md` has the setup; code is in `assets/js/recommendation.js`, `requests-store.js` and `inbox.js` |

`teaching/`, `research/`, `publications/` and `misc/` hold files that slides and
other sites link to. Keep their paths.

The font is self-hosted under the SIL Open Font License (`assets/fonts/`).
