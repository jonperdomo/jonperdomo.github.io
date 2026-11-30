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
- Run `npm run deploy` (see WSL section below if on Windows with WSL)
- Wait ~10 minutes and the `main` branch and website will be updated with the new changes

### WSL Deployment (Windows Subsystem for Linux)

If you're on Windows using WSL and encounter permission errors, run this command before deploying:

```bash
chmod +x node_modules/.bin/*
```

Then deploy normally with:
```bash
npm run deploy
```

This fixes the execute permissions for npm binaries in the node_modules directory.

### Website Sections

- Home - Introduction and overview
- Bioinformatics - Expertise in genomic analysis
- Grant Writing - Funding experience
- Teaching - Courses and mentoring
- Publications - Research papers
- Contact - Professional contact info
