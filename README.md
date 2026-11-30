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
- Open terminal and run `npm start` to view the edited webpage in a browser
- Push to the branch when complete

### Deploying
- Stay on the `react-format` branch
- Run the build command (see WSL section below if on Windows with WSL)
- Then run `npm run deploy`
- Wait ~10 minutes and the `main` branch and website will be updated with the new changes

### WSL Deployment (Windows Subsystem for Linux)

If you're on Windows using WSL, npm scripts may fail with "UNC paths not supported" errors. Use these commands instead:

**Development:**
```bash
CI=false SKIP_PREFLIGHT_CHECK=true node node_modules/react-scripts/bin/react-scripts.js start
```

**Build:**
```bash
CI=false SKIP_PREFLIGHT_CHECK=true node node_modules/react-scripts/bin/react-scripts.js build
```

**Deploy:**
```bash
CI=false SKIP_PREFLIGHT_CHECK=true npx gh-pages -b main -d build
```

Alternatively, modify `package.json` scripts to use these commands directly for easier deployment.

### Website Sections

- Home - Introduction and overview
- Bioinformatics - Expertise in genomic analysis
- Grant Writing - Funding experience
- Teaching - Courses and mentoring
- Publications - Research papers
- Contact - Professional contact info
