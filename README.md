# eric-han.com

Personal website of Eric Han. GitHub Pages builds it with Jekyll from `master`.

## Run it locally

```sh
bundle install
bundle exec jekyll serve    # http://localhost:4000
```

## Where things live

| To change | Edit |
|---|---|
| Courses taught | `_data/courses.yml` |
| Papers | `_data/papers.yml` |
| Student comments | `_data/feedback.yml` |
| Student ratings table | `_data/ratings.yml` |
| Education, experience, awards, service | `_data/history.yml` |
| Research notes list | `_data/notes.yml` |
| Page text | `index.html`, `teaching.html`, `research.html`, `about.html`, `contact.html` |
| Colours, type and layout | `assets/css/site.css` |
| The black box on the home page | `assets/js/box.js` |
| The gradient descent demo | `assets/js/descent.js` |
| The attack demo | `assets/js/attack.js` |
| Gaussian process maths shared by the demos | `assets/js/gp.js` |

`teaching/`, `research/`, `publications/` and `misc/` hold files that slides and
other sites link to. Keep their paths.

Fonts are self-hosted under the SIL Open Font License (`assets/fonts/`).
