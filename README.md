# eric-han.com

Personal website of Eric Han. GitHub Pages builds it with Jekyll from `master`.

## Update the content

Everything you'd normally change is in `_data/`. You can do it in the browser:
open the file on GitHub, press the pencil, edit, commit to `master`. GitHub
rebuilds the site by itself. If a file has a mistake in it, the build fails
and the site stays as it was.

| To change | Edit |
|---|---|
| Name, photo, contact details, office | `_data/profile.yml` |
| The words on every page | `_data/text.yml` |
| Courses | `_data/courses.yml` |
| Papers | `_data/papers.yml` |
| Experience, education, awards, service | `_data/history.yml` |
| Recommendation page: wording and login settings | `_data/recommendation.yml` |
| Student ratings | `_data/ratings.yml` |
| Research notes | `_data/notes.yml` |
| Menu, search-engine title and description | `_config.yml` |

**New semester:** in `courses.yml`, add a line at the top of `runs` for each
course. The timeline on the home
page and the teaching page follow.

```yaml
      runs:
        - { term: AY26/27 S2, role: Lecture }
```

**New paper:** add it at the top of `papers.yml`. `term` and `short` put it on
the home page timeline.

```yaml
- venue: "ICML 2027"
  term: AY26/27 Special Term
  short: ICML
  title: "Paper title"
  authors: "Eric Han, Co Author"
  url: "https://link-to-paper"
  about: "One or two plain sentences on what it found."
  links:
    - { name: arXiv, url: "https://arxiv.org/abs/..." }
```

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
