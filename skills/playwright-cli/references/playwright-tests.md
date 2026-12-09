# Running Playwright Tests

## ARTEX safety requirements

Run only reviewed tests against registered targets. Before execution:

- inspect navigation, requests, form submissions, uploads, downloads and cleanup;
- confirm the test account and all origins are approved;
- ensure secrets are supplied at runtime and cannot enter source, logs, traces or screenshots;
- run the smallest relevant test first and avoid broad suites against production;
- use the task-provided egress path;
- do not install or upgrade packages during the task.

Use `npx --no-install` only when the approved workspace already contains the matching package. Otherwise report the environment gap.


To run Playwright tests, use the `npx --no-install playwright test` command, or a package manager script. To avoid opening the interactive html report, use `PLAYWRIGHT_HTML_OPEN=never` environment variable.

```bash
# Run one reviewed test first
PLAYWRIGHT_HTML_OPEN=never npx --no-install playwright test <approved-test-file>

# Run all tests through a custom npm script
PLAYWRIGHT_HTML_OPEN=never npm run special-test-command
```

# Debugging Playwright Tests

To debug a failing Playwright test, run it with `--debug=cli` option. This command will pause the test at the start and print the debugging instructions.

**IMPORTANT**: run the command in the background and check the output until "Debugging Instructions" is printed. Make sure to stop the command after you have finished.

Once instructions containing a session name are printed, use `playwright-cli` to attach the session and explore the page.

```bash
# Run the test
PLAYWRIGHT_HTML_OPEN=never npx --no-install playwright test --debug=cli
# ...
# ... debugging instructions for "tw-abcdef" session ...
# ...

# Attach to the test
playwright-cli attach tw-abcdef
```

Keep the test running in the background while you explore and look for a fix.
The test is paused at the start, so you should step over or pause at a particular location
where the problem is most likely to be.

Every action you perform with `playwright-cli` generates corresponding Playwright TypeScript code.
This code appears in the output and can be copied directly into the test. Most failures involve locator or expectation drift, but the application may also have changed. Do not alter intended security behavior merely to make a test pass; record the evidence and ask the operator when intent is unclear.

After fixing the test, stop the background test run. Rerun to check that test passes.
