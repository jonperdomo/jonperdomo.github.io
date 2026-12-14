# My personal website

### Dependencies
- Node.js (20) and npm (installed via `https://nodejs.org/`)
- react-scripts (installed via `npm install`)

### Branches
- `main`
  - The deployed website 
- `react-format`
  - The editable React.js

### Updating
- Switch to the `react-format` branch and make updates
- Run `npx react-scripts start` to view the edited webpage in a browser
- Push to the branch when complete

### Deploying
- Stay on the `react-format` branch
- Run the build: `npx react-scripts build`
- Then deploy: `npx gh-pages -b main -d build`
- Wait ~10 minutes and the `main` branch and website will be updated with the new changes

**Note:** Use `npx` commands instead of `npm run deploy` on WSL to avoid path issues with react-scripts.

### Website Sections

- Home - Introduction and overview
- Bioinformatics - Expertise in genomic analysis
- Grant Writing - Funding experience
- Teaching - Courses and mentoring
- Publications - Research papers
- Games - Web-based games I developed with JavaScript and Three.js: Shoot Around and Racing.
- Contact - Professional contact info
