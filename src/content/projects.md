# Project notes

## Looking for

Frontend roles in Germany, remote or hybrid. Open to relocating within Germany and can start immediately.

## Stromblick

A live dashboard of Germany's electricity market, built on the Bundesnetzagentur's SMARD open data. It shows 15-minute day-ahead prices, the generation mix and tomorrow's cheapest hours, and visitors can ask an AI assistant about a day on the market. The site is in English and German, with light and dark themes. The code is open source under the MIT license, and the decisions are recorded in the repository as architecture decision records (ADRs).

Main decisions and why:

- **Data in its own database:** the API ingests SMARD's data into Postgres, and the browser only talks to the API. A year of 15-minute prices is about 35,000 points per series, so Postgres aggregates them per hour or per day and a response never holds more than 1,000 points. Aggregating was chosen over picking sample points, so that every value in a chart, table or AI answer has a clear meaning.
- **Updates on a timer inside the API:** GitHub's scheduler started only 5 of 41 hourly runs in a test, which left the data up to 11 hours old.
- **Fast charts:** ECharts draws on a canvas, is loaded lazily and draws at most 800 points per series. Repainting only what changed cut each mouse move over the stacked chart from about 240 ms to under 30 ms in a test with a year of data.
- **An AI assistant grounded in the dashboard's data:** the model can only ask for three read-only tools, and the API runs them against Stromblick's own database. Answers stream to the browser. The API uses its own small interface to the model, with Gemini as one adapter behind it, so the provider can change. Limits per visitor and for the whole site keep the cost down.
- **Shared schemas:** the API, the web app and the OpenAPI docs use the same Zod schemas, so they can't disagree on data shapes.
- **Security:** a strict Content Security Policy with no inline code.
- **Quality checks:** unit and API tests, browser tests with Playwright and axe accessibility checks, and Lighthouse minimum scores on every pull request.
- **Deliberately not built:** authentication (there is no user data), microservices and Kubernetes (one API is the right size), and feature flags (one developer and small releases).

How it is built: with AI, deliberately and in the open. Claude writes the code; Tuhama directs the work, chooses between options and trade-offs, reviews every change before it is merged and tests it locally. Each change goes through an issue, a pull request and CI.

## @tuhama/translation-manager

A web-based tool for managing the translation files of React and other JavaScript projects. It is published on npm under the MIT license and runs locally.

- Finds translation keys that are used in the code but missing from the files, and unused keys that can be removed.
- Adds a whole new language by translating every string from an existing one.
- Translates missing texts in bulk, with a review before saving.
- Passes the code around each key to the AI model, so translations fit their context.
- Works with OpenAI, Google Gemini, Groq, local models through Ollama or LM Studio, other OpenAI-compatible servers, and Google Cloud Translate.
- Supports single files per language and folders with several files.
- Has a command that reports translation coverage as JSON.
- Known limitation: keys that are put together dynamically in code may not be detected.
