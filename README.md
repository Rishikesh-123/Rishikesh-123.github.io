# Rishikesh: personal website

My portfolio site, live at https://rishikesh-123.github.io

A static site with no build step: plain HTML, CSS and a little JavaScript, hosted on GitHub Pages.

## Files
- `index.html`: all the content, in sections (intro, AI and data projects, finance and CFA, experience, skills, education, contact)
- `assets/style.css`: the design, with light and dark themes
- `assets/script.js`: theme toggle, mobile menu, the Finance Data Agent replay, the finance project slider and the job picker
- `assets/Rishikesh_CV.pdf`: my CV

## Run it locally
```bash
git clone https://github.com/Rishikesh-123/Rishikesh-123.github.io
cd Rishikesh-123.github.io
python3 -m http.server 8000
```
Then open http://localhost:8000.

## Update the site
Edit `index.html`, then:
```bash
git add -A
git commit -m "Describe what changed"
git push
```
GitHub Pages republishes within a minute or two.
