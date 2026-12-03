# TestForge — Software QA Test Case Management System

TestForge is a browser-based workspace for planning manual software tests, recording what happened, and reviewing the latest results. Its dashboard, case library, and execution report all read from the same collection of cases.

The application uses HTML5, CSS3, vanilla JavaScript, and localStorage. All application assets are included. There is no package installation or build step.

![TestForge dashboard showing illustrative case counts, execution status, module coverage and recent cases](docs/dashboard.png)

## Project structure

```text
TestForge/
├── index.html                 Page structure, navigation, charts and dialog shell
├── css/style.css              Layout, themes, responsive rules and illustration
├── js/app.js                  Sample data, storage, validation, views and events
├── README.md                  Setup, usage and implementation walkthrough
└── docs/
    ├── manual-test-plan.md    Scenarios, expected outcomes and execution log
    └── dashboard.png          Screenshot of the running sample workspace
```

## Implementation plan

1. Lay out three views with semantic HTML and a collapsible navigation area. Use shared CSS color variables for both themes.
2. Define the case fields and one persistent workspace. Assign the ID when a new case is saved and validate the stored format when loading it.
3. Connect forms to create, edit, execute and delete actions. Derive the dashboard, report and search results from the same case collection.
4. Export the filtered list as CSV. Verify normal use, boundary conditions, storage failures and keyboard interactions against the manual plan.

## Run locally

Open `index.html` in a current desktop browser for a quick look. Keep the `css` and `js` folders beside it. For repeatable testing, serve the folder over HTTP so the browser has a stable storage origin.

1. Open a terminal in the folder containing `index.html`.
2. If Python is installed, run the following command to serve this folder. The browser runs the application.

   ```sh
   python -m http.server 8000 --bind 127.0.0.1
   ```

3. Open [the local dashboard](http://127.0.0.1:8000/). Use the same browser, hostname and port on later visits to return to the same data.
4. Press **Ctrl+C** in the terminal when finished.

Opening a file directly, serving it on another port, and visiting a GitHub Pages URL can each show a different workspace. Browser behavior for local HTML files can vary.

## Publish on GitHub Pages

1. Put the **contents** of this project folder in a GitHub repository. For a root deployment, `index.html`, `css/` and `js/` belong at the top of the chosen branch.
2. Open the repository's **Settings → Pages**. Select **Deploy from a branch**, choose the branch containing the files and select **/(root)**.
3. Save the settings. Once GitHub reports the deployment ready, open the site URL shown in Pages.
4. Open a case and reload the page to verify that the hosted copy can read its assets and browser storage.

Relative asset paths work under a repository subdirectory. Hash routes such as `#cases` let the browser open or refresh a view using the same HTML file. [GitHub Pages publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## A first session

1. **Explore the dashboard.** A fresh workspace has 24 fictional cases. Open a recent title to inspect the steps, expected result, and illustrative outcome. Samples carry an **Illustrative sample** label in the detail view and a corresponding column in CSV.
2. **Create a real case.** Choose **New test case**, give it a specific title and module, write one action per line, and describe an observable expected result. Description and preconditions can be empty. The initial priority is **Medium** and the initial status is **Not run**. Saving assigns an ID.
3. **Execute the case.** Open its title and select **Record result**. Follow the displayed steps in the software you are testing. Choose a status, enter your observation, and save. A blocked result should describe what prevented you from finishing. A new execution of a sample starts with an empty observation field.
4. **Find related cases.** Open **Test cases**. Search for part of an ID, title, or module and combine it with exact status, priority, and module filters. **Clear filters** restores the full list. Selecting a dashboard count or a module in the report opens a matching list.
5. **Maintain the library.** Use **Edit case** to revise a procedure. Use **Delete → Keep case** to cancel a deletion, or **Delete case** to confirm it. The ID stays fixed through edits and execution.
6. **Export a review set.** **Export CSV** downloads the matching cases, newest update first. Clear filters before exporting the whole library. The export includes all ten case fields and the sample indicator.
7. **Adjust the workspace.** Light and dark mode and the desktop sidebar preference persist in this browser. On small screens, open navigation with the menu button. Cases become stacked rows and dialogs scroll on short screens.

### What the metrics mean

| Metric | Calculation |
| --- | --- |
| Total cases | Number of saved case records |
| Status count | Number whose current status equals that label |
| Test pass rate | Passed ÷ (passed + failed) × 100, rounded to the nearest whole percent |
| Module coverage | (Passed + failed) ÷ all cases in that module × 100 |
| Outstanding cases | Blocked + not run |

For example, 3 passed, 1 failed, 2 blocked and 4 not run gives a **75% pass rate**. The same ten cases in one module give **40% module coverage**. A pass rate with zero passes and zero failures displays **N/A**. Module coverage measures completion of the listed manual cases. The dashboard shows the five modules with the most cases, and the report includes every module.

## Implementation walkthrough

### Follow one save

```text
Submit form → validateForm → commit → localStorage.setItem
                                           ↓
                             update workspace in memory
                                           ↓
                               render the active view
```

Suppose you record a failure. The form's **submit event** tells JavaScript that you selected Save. `validateForm` trims surrounding spaces and checks that you described the failure. `commit` reads the latest workspace, checks the case revision, writes the changed record, and then refreshes the view. The next time the dashboard opens, it counts that case under Failed. A failed storage write leaves the form open with your entries.

### Understand a record

Each case is a JavaScript **object**. Properties such as `title`, `module` and `expected` hold strings. All case objects live in an **array** called `cases`. Internally, `number: 25` becomes the visible ID `TC-025` through `formatId`. The workspace also stores `nextId`, which advances when a new case is saved. Deleting a case leaves the counter intact.

The `steps` property stores one action per line. The detail view splits that string and displays an ordered list. `updatedAt` determines recent-case order. `revision` increases with each save so an older open form can detect a conflicting edit. `demo` identifies an illustrative outcome. Recording an execution or changing the outcome replaces that designation.

### Find the relevant function

| Function | What to look for in `js/app.js` |
| --- | --- |
| `start`, `bindUI` | Connect HTML controls to event listeners and open the initial view. Start here when reading the code. |
| `loadWorkspace`, `readWorkspace` | Read and validate saved JSON. Insert examples only when the storage key is missing. A saved empty list remains empty. |
| `openEditor`, `validateForm` | Build the create, edit or execution form. Check required fields and length limits, show field-specific errors, and focus the first invalid control. |
| `commit`, `currentIndex` | Apply a change to freshly read data. Check that the original revision still matches before changing or deleting an existing case. |
| `countsFor`, `passRate`, `moduleSummary` | Calculate totals from the current records. Editing a case automatically affects these calculations on the next render. |
| `filteredCases`, `drawCaseTable` | Select matching records, sort by latest update, and build the accessible case list. Filtering leaves the stored data intact. |
| `element`, `openDetail` | Create DOM nodes and put user-provided values into text nodes. Text entered as HTML syntax is displayed literally. |
| `csvCell`, `exportCsv` | Quote cells, escape embedded quotes, protect formula-like text, and download the filtered records as a UTF-8 file. |

### Programming concepts in context

- **JSON and persistence.** localStorage holds strings. `JSON.stringify` turns the workspace into a string before saving. `JSON.parse` rebuilds the objects on load. The keys are `testforge.workspace.v1` for cases and `testforge.appearance.v1` for preferences.
- **State and rendering.** State is the current data plus choices such as the active filter. A rendering function converts that state into visible labels, rows, and charts. Status totals are derived from the case list each time.
- **Array operations.** `filter` returns just the matching cases. `map` converts records into another shape, such as CSV cells. Sorting a copy preserves the stored array's order.
- **Events.** Typing in Search fires an `input` event. A select menu fires `change`. Submitting a form fires `submit`. Each listener handles just the event it needs.
- **Concurrent edits.** On supported origins, the browser's Web Locks API takes turns writing to the workspace across tabs. A revision check catches a form that was opened before someone else saved the same case. The `storage` event refreshes other open tabs.
- **Accessible interactions.** Labels identify fields, invalid controls reference their error text, and native dialogs contain keyboard focus. Escape cancels a form or confirmation. Closing the dialog returns focus to its opener or the current page heading.

### CSV handling

Each field is enclosed in double quotes. Embedded quotes are doubled, so commas, quotes, and multi-line steps remain inside their field. A byte-order mark helps spreadsheet programs recognize UTF-8. Formula-like values and values starting with certain control characters receive a leading apostrophe in the export. The saved case retains its original text. Spreadsheet import and re-save behavior varies. For repeatable verification, inspect the raw CSV and import untrusted columns as text. [OWASP CSV handling guidance](https://community.owasp.org/attacks/CSV_Injection)

## Manual QA

Use the [manual test plan](docs/manual-test-plan.md) to verify the workflows yourself. It includes prerequisites, input data, expected outcomes, and a blank execution log. The example statuses in the dashboard describe fictional store tests. Record your observations of TestForge separately in the log.

## Known limitations

- Data belongs to a browser profile and origin. Clearing site data removes it, and private browsing may discard it on exit. Copies hosted on the same origin share the TestForge storage keys.
- The app records the latest result for each case. It has no execution history, attachments, synchronization, or team accounts. Testers perform the steps in the target software themselves.
- localStorage capacity depends on the browser. A large library can slow down full-list rendering and storage writes. The app reports write failures and leaves the form available.
- Browsers without Web Locks still re-read data and check revisions. Simultaneous writes from multiple tabs in those browsers can overlap. Use one editing tab there.
- CSV is a review export. Import and full workspace restoration are future features. An invalid saved workspace is preserved and reported for inspection.
- Modules use the spelling and capitalization entered by the tester. Use consistent names to group related cases.

## Future improvements

1. Keep a dated execution history so testers can compare runs and investigate regressions.
2. Add a validated import and backup workflow that previews changes and handles duplicate IDs.
3. Add pagination and reusable test suites for larger case libraries.
4. Add automated browser regression coverage for the workflows in the manual plan.
