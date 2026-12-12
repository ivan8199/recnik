# Речник на рими

A static web app that finds Macedonian words by their ending. Results are ordered by word length, then alphabetically.

## Run locally

Opening `index.html` directly from disk does not work, because browsers block loading the word list that way. Start a local server in this folder:

```
npx serve
```

## Deploy to GitHub Pages

1. Create a repository on GitHub.
2. In this folder:
   ```
   git init -b main
   git add .
   git commit -m "Rhyme dictionary"
   git remote add origin https://github.com/<user>/<repository>.git
   git push -u origin main
   ```
3. In the repository, open **Settings → Pages**, choose **Deploy from a branch**, then branch `main` and folder `/ (root)`.

The site appears at `https://<user>.github.io/<repository>/` after a minute or two.

## Word list

`data/words.txt` is built by `build-words.js`. Sources and licences are in [data/SOURCES.txt](data/SOURCES.txt).
