# TestForge manual test plan

## Scope and execution

Verify the static application in a current desktop browser and at a mobile viewport. Cover case management, execution metrics, storage, CSV, keyboard interaction, and both themes. All outcomes below are **expected outcomes**. The execution log is intentionally blank.

Serve the project as described in the README. Start with a separate browser profile for test data. Use the same origin for reload and multi-tab checks. Run scenarios QA-01 through QA-08 in order. Later scenarios state any special setup. Use a fresh disposable profile for tests that require an empty, cleared, or damaged workspace.

Record the build or commit, browser version, operating system, viewport, and date in your log. For a failure, record the case ID, inputs, reproduction steps, actual result, and a screenshot or downloaded CSV where relevant.

### Reference case

| Field | Test input |
| --- | --- |
| Test title | Download an order receipt |
| Module | Receipts |
| Description | Verify a customer can download a paid order receipt. |
| Preconditions | A paid order is available in the test account. |
| Test steps | Open the paid order. Then on a **new line**, enter “Select Download receipt.” |
| Expected result | One receipt downloads with the correct order number. |
| Actual result | Leave empty on creation. |
| Priority | High |
| Execution status | Not run |

### Case management and calculations

| ID | Action | Expected outcome |
| --- | --- | --- |
| QA-01 | Open the dashboard in a fresh profile. Add the four status counts and inspect the execution report. | The 24 illustrative cases comprise 12 passed, 4 failed, 3 blocked and 5 not run. The dashboard and report show a 75% pass rate. Opening a sample displays its sample label. |
| QA-02 | Choose New test case. Enter the reference case and save it. Open the new title from Recent test cases. | The new ID is TC-025 on the fresh dataset. All entered fields appear, including two ordered steps. Actual result shows “No result recorded.” Total becomes 25 and Not run becomes 6. |
| QA-03 | Open another new form. Enter only spaces in the title and module. Leave steps and expected result empty, then save. Cancel. | Each required field has a meaningful error. Focus moves to the title. Cancellation returns to the previous view and the count stays at 25. |
| QA-04 | Open TC-025, choose Edit case, change its title to “Download a paid order receipt” and save. Refresh and reopen it. | The new title persists. The ID, priority, module, and steps are retained. There is still one TC-025. |
| QA-05 | Open TC-025 and choose Record result. Select Failed and save with an empty actual result. Then enter “No file appeared after selecting Download receipt.” and save. | The first attempt focuses Actual result and explains the requirement. The second saves the failure. Failed becomes 5, Not run returns to 5, and the rate becomes 71% after rounding 12 ÷ 17. |
| QA-06 | Record another outcome for TC-025. Choose Blocked and enter “Receipt service unavailable.” Check the dashboard and report. | Blocked becomes 4, Failed returns to 4, and the rate returns to 75%. Receipts has one blocked case, 0% coverage and an N/A module pass rate. |
| QA-07 | Record Passed for TC-025 with the actual result “One receipt downloaded with the matching order number.” | Passed becomes 13, Blocked returns to 3 and the rate becomes 76% after rounding 13 ÷ 17. Receipts has 100% coverage. |
| QA-08 | Open TC-025. Choose Delete, then Keep case. Repeat and confirm Delete case. Create the reference case again. | Keeping it preserves the record. Confirming removes it from the list and recalculates metrics. The recreated record receives TC-026, leaving the deleted ID unused. |
| QA-09 | Edit an existing case and change multiple fields. Cancel. Start a new case and cancel that form too. | The existing values and counts are preserved. Unsaved creations consume no ID. |
| QA-10 | On a sample case, open Record result. Review its instructions. Enter your own observation and save an appropriate status. | The steps, preconditions and expected result are visible during execution. The old illustrative actual result starts blank in the form. After saving, the case shows your result and its illustrative label is removed. |

### Search, filters and exports

| ID | Action | Expected outcome |
| --- | --- | --- |
| QA-11 | On Test cases, search for a mixed-case fragment of the reference title, then the full saved ID, then “receipts”. | Each query matches the reference case. Search ignores capitalization and matches titles, IDs, and modules. |
| QA-12 | With the recreated reference case set to High and Not run, combine Receipts, High, Not run, and the query “receipt”. Change status to Failed. | The first combination includes the reference case. The second returns zero matches in this setup. The empty state explains how to recover and Export CSV is disabled. |
| QA-13 | Clear filters. Click Failed on the dashboard. Then open the report and select a module name. | Clearing restores the full count. The Failed tile opens only failed cases. The report link opens cases in the selected module and clears the previous status filter. |
| QA-14 | In a new case, enter the title `Receipt, "paid"`, module `Café`, and two separate step lines. Save, filter to Café, export and open the CSV with a CSV-aware reader. | The file has one data record in this setup. The comma and quotes stay within the title cell, both step lines stay in one cell, and the accented character is readable. All ten fields and the sample flag have headers. |
| QA-15 | Set that case's description to the literal text `=1+1`. Export, inspect the raw CSV with a text editor, and import the column as text in a spreadsheet. Repeat with `+1` or `＠name`. | The raw CSV cell has a leading apostrophe before the formula-like value and is quoted. Import as text retains the literal content. Reopening the case shows the original input. |
| QA-16 | Change a case title to `<b>Receipt preview</b>`. View its table row, details, and deletion prompt. Keep the case. | The angle brackets and tags display as ordinary text at every location. The title renders without applying bold markup. |

### Persistence, presentation and accessibility

| ID | Action | Expected outcome |
| --- | --- | --- |
| QA-17 | Save a change, refresh, close the tab, then reopen the same URL in the same profile. | The change persists. Samples do not duplicate and the ID is stable. |
| QA-18 | Select Dark mode. Collapse the desktop sidebar, reload, navigate using its icon links, expand, and select Light. | Theme and desktop collapse state survive reload. Every icon-only control has an accessible name and a visible focus outline. Expanding restores text navigation. |
| QA-19 | At 390 × 844 and 320 × 568, open and close the mobile menu, filter cases, and use the creation dialog. Also try a short landscape viewport. | Navigation can be dismissed. The case library uses stacked rows, the form scrolls to its save controls, and the page has no horizontal overflow. A wide report table scrolls within its own container. |
| QA-20 | Use only Tab, Shift+Tab, Enter, Space and Escape. Follow Skip to main content. Open New test case, trigger validation, and cycle focus inside the dialog. Close it. | Skip moves focus to main. Focus remains in the modal, the invalid field receives focus, and Escape closes the new form. Focus returns to New test case. |
| QA-21 | Using keyboard controls, open an existing title, choose Delete and press Escape. Close the detail view. On mobile, open navigation, Tab past its last control and press Escape. | Escape from confirmation returns to the case without deleting it. Closing details restores focus to the title. Mobile menu focus stays inside navigation and returns to the menu button on dismissal. |
| QA-22 | With a screen reader, inspect the form fields, error messages, status pills, navigation, and case table. Apply a filter and save a change. | Controls have meaningful names. Errors are associated with their fields. Status has a text label, the active nav item is identified, and the matching count and save notification are announced. |
| QA-23 | In a dedicated empty-test profile, delete all demo cases using confirmation. Refresh. Create one Not run case. Then mark it Blocked with a reason. | After reload the workspace stays empty and all counts are zero. Pass rate is N/A while empty, with only a not-run case, and with only a blocked case. No NaN or infinity appears. |
| QA-24 | Open the same case for editing in two tabs on the same origin. Save a distinct change in tab A. Try to save the older form in tab B. | Tab B shows a conflict message. The newer change remains stored. Closing and reopening the case in B shows the latest values. |
| QA-25 | In a disposable profile, block site storage using the browser's settings and reload. Restore storage permission and reload again. | With storage unavailable the app reports the problem and prevents a successful creation claim. Restoring permission allows the workspace to load or initialize normally. Record the browser setting used. |
| QA-26 | On a disposable origin only, use the browser's storage inspector to replace `testforge.workspace.v1` with the literal text `invalid`. Reload and inspect the stored value. | A storage warning appears and creation is disabled. The invalid value is preserved for inspection. Remove only that disposable test key and reload to reinitialize samples. |
| QA-27 | Open `#report` directly, navigate to Test cases, refresh, and use the browser's Back and Forward controls. | The URL fragment, visible page, active sidebar item, browser title and breadcrumb agree after each navigation. Refreshing the case library serves the same HTML entry point. |
| QA-28 | On a copy hosted under a repository subdirectory, visit the published URL and reload `#cases`. Inspect the browser Network panel and open a case. | The relative stylesheet and script load from the repository path. The application is styled and interactive. Case data persists under the hosted origin. |

## Execution log

Environment / build ____________________　Browser / OS ____________________　Date ____________________

Copy a row for each scenario. Enter **Passed**, **Failed**, or **Blocked** only after attempting the scenario. For a blocked check, describe the missing prerequisite.

| Scenario ID | Actual result | Outcome | Evidence or issue reference |
| --- | --- | --- | --- |
| | | | |

## Completion criteria

Record an observation for every scenario in scope. Recheck defects after fixes and link both observations. Document any remaining failures, skipped environments, or blocked checks before claiming coverage for a release.
