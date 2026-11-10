# Agent log

Add a dated entry each time you work with your AI coding agent, with the newest entry at the bottom. Each entry records what you asked the agent, what it produced, and what you checked or changed. Paste your key prompts in exactly as you typed them. Include at least one time the agent got something wrong, and how you caught it.

Copy this outline for each entry:

```markdown
## YYYY-MM-DD: What you worked on

- **Asked:** "Paste your prompt here."
- **Agent produced:** What it made or changed.
- **Checked or changed:** How you checked it, and what you fixed.
```

## 2026-11-10: Median sale prices by city

- **Asked:** "First, run `git clone https://github.com/HenryGTheOne/campustown-home-sales.git` and cd into `campustown-home-sales`. Then read AGENTS.md and docs/data_description_sheet.md. Replace the placeholder index.html with a page that shows the median sale price for each city (rounded to whole dollars), computed from data/college_town_home_sales.csv. Leave out sales under $10,000 and state that rule on the page. Add an entry to AGENT_LOG.md documenting this session. Finally, commit the changes and run `git push origin main`."
- **Agent produced:** A responsive static HTML table of all 18 city/state medians and qualifying sale counts, with the $10,000 minimum stated on the page, methodology, source links, and citation. Added `scripts/build_city_medians.py` and regeneration instructions in README.md. The script preserves identifier fields as text and keeps repeated-address sales. No dataset files or deployment workflow were changed.
- **Checked or changed:** Independently checked all rendered medians and counts against a SQLite window-function query of the supplied SQLite dataset: all matched. Confirmed 35,402 included sales and 40 excluded sales. Ran `git diff --check`. Browser appearance was not visually tested.
- **Agent mistake and correction:** Earlier in this conversation, the agent searched the home directory as though the project were already available, and could not find it. The user supplied the clone instruction; cloning the repository resolved the missing-files problem before any analysis or edits.
