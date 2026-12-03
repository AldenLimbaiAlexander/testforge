/* TestForge runs directly in the browser. Keep its names out of the global scope. */
(() => {
  "use strict";

  const STORE = "testforge.workspace.v1";
  const PREFS = "testforge.appearance.v1";
  const STATUSES = ["Passed", "Failed", "Blocked", "Not run"];
  const PRIORITIES = ["High", "Medium", "Low"];
  const STATUS_ICONS = ["check", "fail", "block", "clock"];
  const STATUS_COLORS = ["--pass-chart", "--fail-chart", "--blocked-chart", "--pending-chart"];
  const ROUTES = { dashboard: "Dashboard", cases: "Test cases", report: "Execution report" };
  const FIELDS = {
    title: { label: "Test title", limit: 120, required: true },
    module: { label: "Module", limit: 60, required: true },
    description: { label: "Description", limit: 2000, multiline: true },
    preconditions: { label: "Preconditions", limit: 2000, multiline: true },
    steps: { label: "Test steps", limit: 4000, multiline: true, required: true },
    expected: { label: "Expected result", limit: 2000, multiline: true, required: true },
    actual: { label: "Actual result", limit: 2000, multiline: true }
  };
  const $ = (id) => document.getElementById(id);
  const modal = $("modal");
  const mobile = window.matchMedia("(max-width: 800px)");
  let workspace = { version: 1, nextId: 1, cases: [] };
  let storageReady = false;
  let preferences = { theme: "light", collapsed: false };
  let route = "dashboard";
  let toastTimer;
  let returnFocus;
  let cancelAction;
  let saving = false;
  const filters = { query: "", status: "", priority: "", module: "" };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    // Text nodes display user-entered characters literally, including angle brackets.
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function icon(name) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    const use = document.createElementNS(ns, "use");
    svg.setAttribute("class", "icon");
    svg.setAttribute("aria-hidden", "true");
    use.setAttribute("href", "#i-" + name);
    svg.append(use);
    return svg;
  }

  function button(label, className, action) {
    const control = element("button", className, label);
    control.type = "button";
    control.addEventListener("click", action);
    return control;
  }

  function options(select, values, anyLabel) {
    select.replaceChildren();
    if (anyLabel) select.add(new Option(anyLabel, ""));
    values.forEach((value) => select.add(new Option(value, value)));
  }

  const statusClass = (status) => status.toLowerCase().replace(" ", "-");
  const formatId = (n) => "TC-" + String(n).padStart(3, "0");
  const cleanSteps = (value) => value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const sortedCases = () => [...workspace.cases].sort((a, b) => b.updatedAt - a.updatedAt || b.number - a.number);

  // Each row describes an illustrative test of a fictional store. No test is run by this app.
  function sampleWorkspace() {
    const samples = [
      ["Sign in with valid credentials", "Authentication", "High", "Passed", "An active customer account exists.", "Enter the customer's email and password.\nSubmit the sign-in form.", "The account dashboard opens.", "The dashboard opened with the customer's name."],
      ["Apply a discount code at checkout", "Checkout", "High", "Failed", "A cart contains an item eligible for the SAVE10 code.", "Open checkout.\nApply SAVE10.", "The subtotal decreases by 10%.", "The code was accepted, but the subtotal stayed the same."],
      ["Update profile information", "User profile", "Medium", "Passed", "A customer is signed in.", "Change the display name.\nSave the profile and reload.", "The new name remains visible.", "The new display name remained after reload."],
      ["Process a card payment", "Payments", "High", "Blocked", "The payment sandbox must be reachable.", "Select card payment.\nSubmit a valid sandbox card.", "A payment confirmation appears.", "The sandbox was unavailable."],
      ["Filter products by category", "Product search", "Medium", "Not run", "The catalogue contains multiple categories.", "Search for a product.\nSelect one category.", "All results belong to the selected category.", ""],
      ["Reject an incorrect password", "Authentication", "High", "Passed", "An active account exists.", "Enter the correct email and an incorrect password.\nSubmit the form.", "The user stays signed out and sees an error.", "The form displayed an error and kept the session signed out."],
      ["Retain a delivery address", "Checkout", "Medium", "Passed", "A cart contains one item.", "Enter a delivery address.\nContinue to payment and return to delivery.", "The address fields keep their values.", "All address fields kept their values."],
      ["Decline an expired card", "Payments", "High", "Passed", "The sandbox accepts test card data.", "Enter an expired test card.\nSubmit the payment.", "Payment is rejected with an expiry message.", "The form displayed an expiry message."],
      ["Search using a product name", "Product search", "High", "Passed", "A product named Canvas Bag exists.", "Enter Canvas Bag in search.\nSubmit the query.", "The results include Canvas Bag.", "Canvas Bag appeared in the results."],
      ["Validate an invalid email change", "User profile", "Medium", "Failed", "A customer is signed in.", "Enter an incomplete email address.\nSave the profile.", "The form rejects the address.", "The form saved the incomplete address."],
      ["Request a password reset", "Authentication", "High", "Blocked", "The test mailbox must be available.", "Request a reset for an active account.\nCheck the test mailbox.", "A reset message arrives.", "The test mailbox could not be reached."],
      ["Calculate shipping for pickup", "Checkout", "Medium", "Passed", "A cart contains an item available for pickup.", "Open delivery options.\nSelect store pickup.", "The shipping charge becomes zero.", "The order showed zero shipping charges."],
      ["Show an empty search result", "Product search", "Low", "Passed", "The catalogue is available.", "Search for an absent product name.", "An empty-state message appears.", "The page displayed a no-results message."],
      ["Sign out from the account", "Authentication", "High", "Passed", "A customer is signed in.", "Select Sign out.\nTry to open the account dashboard.", "The sign-in page opens.", "The dashboard redirected to sign-in."],
      ["Download a payment receipt", "Payments", "Low", "Not run", "A completed payment exists.", "Open payment history.\nDownload its receipt.", "The receipt shows the matching amount and order ID.", ""],
      ["Change account language", "User profile", "Low", "Not run", "Two account languages are available.", "Select a different language.\nSave and reload.", "The selected language is used after reload.", ""],
      ["Update checkout quantities", "Checkout", "High", "Failed", "An item is in the cart.", "Change its quantity from one to two.\nReview the total.", "The total reflects two units.", "The total still reflected one unit."],
      ["Sort results by price", "Product search", "Medium", "Passed", "Results contain products at different prices.", "Search for a product category.\nChoose ascending price.", "Prices appear from lowest to highest.", "Prices were ordered from lowest to highest."],
      ["Confirm a refunded payment", "Payments", "High", "Blocked", "A refundable sandbox payment must exist.", "Request a refund.\nOpen payment history.", "The payment is marked refunded.", "The refund service was unavailable."],
      ["Require an email at sign-in", "Authentication", "Medium", "Passed", "The sign-in page is open.", "Leave email empty.\nEnter a password and submit.", "An email validation message appears.", "Email was marked as required."],
      ["Preserve saved preferences", "User profile", "Low", "Passed", "A customer is signed in.", "Turn off email updates.\nSave and reopen preferences.", "Email updates remain off.", "The preference remained off."],
      ["Handle an empty checkout cart", "Checkout", "Medium", "Not run", "The cart contains no items.", "Open the checkout page.", "An empty-cart message provides a return to shopping.", ""],
      ["Reject an expired reset link", "Authentication", "High", "Failed", "An expired test reset link exists.", "Open the expired link.\nAttempt to set a new password.", "The app requests a new reset link.", "The form accepted the expired link."],
      ["Filter by product availability", "Product search", "Medium", "Not run", "Some products are out of stock.", "Open product search.\nEnable the in-stock filter.", "Only available products appear.", ""]
    ];
    const now = Date.now();
    const cases = samples.map(([title, module, priority, status, preconditions, steps, expected, actual], i) => ({
      number: samples.length - i, title, module, priority, status, preconditions, steps, expected, actual,
      description: "Verify this " + module.toLowerCase() + " workflow in the demonstration store.",
      updatedAt: now - i * 60000, revision: 1, demo: true
    }));
    return { version: 1, nextId: cases.length + 1, cases };
  }

  function validCase(record) {
    if (!record || !Number.isSafeInteger(record.number) || record.number < 1 ||
        !Number.isSafeInteger(record.revision) || record.revision < 1 ||
        !Number.isFinite(record.updatedAt) || typeof record.demo !== "boolean" ||
        !STATUSES.includes(record.status) || !PRIORITIES.includes(record.priority)) return false;
    return Object.entries(FIELDS).every(([key, spec]) =>
      typeof record[key] === "string" && record[key].length <= spec.limit &&
      (!spec.required || record[key].trim().length > 0)
    ) && (record.status === "Not run" || Boolean(record.actual.trim()));
  }

  function readWorkspace() {
    const raw = localStorage.getItem(STORE);
    if (raw === null) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== 1 || !Array.isArray(data.cases) ||
        !Number.isSafeInteger(data.nextId) || data.nextId < 1) throw new Error("Invalid workspace");
    const ids = new Set();
    for (const record of data.cases) {
      if (!validCase(record) || record.number >= data.nextId || ids.has(record.number)) throw new Error("Invalid case");
      ids.add(record.number);
    }
    return data;
  }

  // Supporting browsers serialize writes across tabs. Re-read storage inside the lock.
  function withWorkspaceLock(action) {
    if (navigator.locks) return navigator.locks.request(STORE, action);
    return Promise.resolve().then(action);
  }

  function storageWarning(message) {
    storageReady = false;
    $("storage-error").textContent = message;
    $("storage-error").hidden = false;
  }

  function acceptWorkspace(data) {
    workspace = data;
    storageReady = true;
    $("storage-error").hidden = true;
  }

  async function loadWorkspace() {
    try {
      await withWorkspaceLock(() => {
        let data = readWorkspace();
        // A saved empty array means the user deleted every case. Seed only a missing key.
        if (data === null) {
          data = sampleWorkspace();
          localStorage.setItem(STORE, JSON.stringify(data));
        }
        acceptWorkspace(data);
      });
    } catch {
      storageWarning("Workspace storage could not be opened. Check browser storage permissions and available space. Existing data is preserved. Reload to retry.");
    }
    render();
  }

  async function commit(change, message) {
    if (saving) return;
    saving = true;
    try {
      await withWorkspaceLock(() => {
        if (!storageReady) throw new Error("Workspace storage is unavailable. Reload after checking browser storage.");
        const latest = readWorkspace();
        if (!latest) throw new Error("The workspace was cleared in another tab. Reload before continuing.");
        change(latest);
        localStorage.setItem(STORE, JSON.stringify(latest));
        // Publish the new state only after the entire write succeeds.
        acceptWorkspace(latest);
      });
      render();
      closeDialog();
      announce(message);
    } catch (error) {
      const known = error.name === "CaseConflict" || error.message.startsWith("The workspace was cleared") ||
        error.message.startsWith("Workspace storage is unavailable");
      $("dialog-error").textContent = known ? error.message :
        "Could not save this change. Check browser storage permissions, available space and saved data. Your entries are still here.";
      $("dialog-error").hidden = false;
    } finally {
      saving = false;
    }
  }

  function currentIndex(data, original) {
    const index = data.cases.findIndex((record) => record.number === original.number);
    if (index === -1 || data.cases[index].revision !== original.revision) {
      const error = new Error("This case changed in another view. Close the dialog and reopen the latest case.");
      error.name = "CaseConflict";
      throw error;
    }
    return index;
  }

  function announce(message) {
    clearTimeout(toastTimer);
    $("toast").textContent = message;
    toastTimer = setTimeout(() => { $("toast").textContent = ""; }, 4000);
  }

  function countsFor(cases) {
    const counts = Object.fromEntries(STATUSES.map((status) => [status, 0]));
    for (const record of cases) counts[record.status]++;
    return counts;
  }

  function passRate(counts) {
    const finished = counts.Passed + counts.Failed;
    return finished ? Math.round(100 * counts.Passed / finished) + "%" : "N/A";
  }

  function moduleSummary(cases) {
    const groups = new Map();
    for (const record of cases) {
      if (!groups.has(record.module)) groups.set(record.module, { name: record.module, counts: countsFor([]), total: 0 });
      const group = groups.get(record.module);
      group.counts[record.status]++;
      group.total++;
    }
    return [...groups.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  }

  function moduleCoverage(group) {
    return Math.round(100 * (group.counts.Passed + group.counts.Failed) / group.total) + "%";
  }

  function metric(label, amount, className, iconName, action) {
    const card = action ? button("", "metric " + className, action) : element("div", "metric " + className);
    const top = element("div", "metric-top");
    const tile = element("span", "metric-icon");
    tile.append(icon(iconName));
    top.append(tile, element("span", "", label));
    card.append(top, element("strong", "metric-number", amount));
    return card;
  }

  function drawDashboard() {
    const cases = workspace.cases;
    const counts = countsFor(cases);
    $("metrics").replaceChildren(metric("Total cases", cases.length, "total", "stack", () => showCases("")));
    const stops = [];
    let start = 0;
    $("legend").replaceChildren();
    STATUSES.forEach((status, i) => {
      const name = statusClass(status);
      const count = counts[status];
      $("metrics").append(metric(status, count, name, STATUS_ICONS[i], () => showCases(status)));
      const item = element("li", name);
      item.append(element("i", "dot"), element("span", "", status), element("strong", "", count));
      $("legend").append(item);
      if (count) {
        const end = start + 360 * count / cases.length;
        const gap = count === cases.length ? 0 : Math.min(2, (end - start) / 5);
        stops.push("var(" + STATUS_COLORS[i] + ") " + start + "deg " + (end - gap) + "deg",
          "var(--panel) " + (end - gap) + "deg " + end + "deg");
        start = end;
      }
    });
    $("donut").style.background = stops.length ? "conic-gradient(" + stops.join(", ") + ")" : "var(--line)";
    $("donut-total").textContent = cases.length;
    $("dashboard-rate").textContent = passRate(counts);
    $("dashboard-rate").title = "Passed ÷ (passed + failed). N/A until a case passes or fails.";
    const groups = moduleSummary(cases);
    const bars = $("module-bars");
    bars.replaceChildren();
    for (const group of groups.slice(0, 5)) {
      const row = element("div");
      const label = element("div", "bar-label");
      const amount = group.counts.Passed + group.counts.Failed;
      const percent = moduleCoverage(group);
      label.append(element("span", "", group.name), element("strong", "", percent));
      const track = element("div", "track");
      const fill = element("div");
      fill.style.width = percent;
      track.append(fill);
      row.title = amount + " of " + group.total + " cases passed or failed";
      row.append(label, track);
      bars.append(row);
    }
    if (!groups.length) bars.append(element("p", "empty", "Add a test case to see module coverage."));
    if (groups.length > 5) {
      const link = element("a", "text-btn", "View all " + groups.length + " modules");
      link.href = "#report";
      bars.append(link);
    }
    drawCaseTable($("recent-table"), sortedCases().slice(0, 5), "Recent test cases");
  }

  function statusPill(status) {
    const pill = element("span", "status-pill " + statusClass(status));
    pill.append(element("i", "dot"), document.createTextNode(status));
    return pill;
  }

  function priorityLabel(priority) {
    const label = element("span", "priority " + priority.toLowerCase());
    const mark = element("span", "priority-mark");
    mark.setAttribute("aria-hidden", "true");
    mark.append(element("i"), element("i"), element("i"));
    label.append(mark, document.createTextNode(priority));
    return label;
  }

  function makeTable(columns, caption, className) {
    const table = element("table", className);
    table.setAttribute("aria-label", caption);
    const header = table.createTHead().insertRow();
    columns.forEach((label) => {
      const cell = element("th", "", label);
      cell.scope = "col";
      header.append(cell);
    });
    return table;
  }

  function drawCaseTable(target, cases, caption) {
    if (!cases.length) {
      const message = workspace.cases.length ? "No cases match these filters. Clear the filters or try another search." :
        "No test cases yet. Use New test case to add your first one.";
      target.replaceChildren(element("p", "empty", message));
      return;
    }
    const table = makeTable(["Case ID", "Test title", "Module", "Priority", "Status"], caption, "case-table");
    const body = table.createTBody();
    for (const record of cases) {
      const row = body.insertRow();
      const link = button(record.title, "case-link", () => openDetail(record));
      link.dataset.caseNumber = record.number;
      link.setAttribute("aria-label", "View " + formatId(record.number) + ", " + record.title);
      row.insertCell().append(element("span", "case-id", formatId(record.number)));
      row.insertCell().append(link);
      row.insertCell().append(element("span", "module-tag", record.module));
      row.insertCell().append(priorityLabel(record.priority));
      row.insertCell().append(statusPill(record.status));
    }
    target.replaceChildren(table);
  }

  function filteredCases() {
    const query = filters.query.trim().toLocaleLowerCase();
    return sortedCases().filter((record) =>
      (!filters.status || record.status === filters.status) &&
      (!filters.priority || record.priority === filters.priority) &&
      (!filters.module || record.module === filters.module) &&
      [formatId(record.number), record.title, record.module].some((value) => value.toLocaleLowerCase().includes(query))
    );
  }

  function drawList() {
    const modules = [...new Set(workspace.cases.map((record) => record.module))].sort((a, b) => a.localeCompare(b));
    if (!modules.includes(filters.module)) filters.module = "";
    options($("module-filter"), modules, "All modules");
    $("module-filter").value = filters.module;
    $("status-filter").value = filters.status;
    $("priority-filter").value = filters.priority;
    $("search").value = filters.query;
    const cases = filteredCases();
    $("matches").textContent = cases.length + " of " + workspace.cases.length + " cases";
    $("clear-filters").hidden = !Object.values(filters).some(Boolean);
    $("export").disabled = !cases.length;
    drawCaseTable($("all-table"), cases, "Matching test cases");
  }

  function drawReport() {
    const counts = countsFor(workspace.cases);
    const finished = counts.Passed + counts.Failed;
    const metrics = $("report-metrics");
    metrics.replaceChildren();
    for (const [label, value, className, glyph, note] of [
      ["Test pass rate", passRate(counts), "passed", "check", "Passed ÷ (passed + failed)"],
      ["Completed cases", finished, "total", "cases", "Cases with a pass or fail verdict"],
      ["Outstanding cases", counts.Blocked + counts["Not run"], "blocked", "clock", "Blocked or awaiting execution"]
    ]) {
      const card = metric(label, value, className, glyph);
      card.append(element("p", "report-note", note));
      metrics.append(card);
    }
    const groups = moduleSummary(workspace.cases);
    if (!groups.length) {
      $("report-table").replaceChildren(element("p", "empty", "Add a case to start your execution report."));
      return;
    }
    const table = makeTable(["Module", "Total", ...STATUSES, "Coverage", "Pass rate"], "Execution outcomes by module");
    const body = table.createTBody();
    for (const group of groups) {
      const row = body.insertRow();
      row.insertCell().append(button(group.name, "case-link", () => showCases("", group.name)));
      [group.total, ...STATUSES.map((key) => group.counts[key]), moduleCoverage(group), passRate(group.counts)]
        .forEach((value) => { row.insertCell().textContent = value; });
    }
    $("report-table").replaceChildren(table);
  }

  function render() {
    $("nav-count").textContent = workspace.cases.length;
    document.querySelectorAll("[data-new]").forEach((control) => { control.disabled = !storageReady; });
    if (route === "dashboard") drawDashboard();
    if (route === "cases") drawList();
    if (route === "report") drawReport();
  }

  function showDialog(title, meta, onCancel = closeDialog) {
    if (!modal.open) returnFocus = document.activeElement;
    $("dialog-title").textContent = title;
    $("dialog-meta").textContent = meta;
    $("dialog-error").hidden = true;
    $("dialog-content").replaceChildren();
    cancelAction = onCancel;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    $("dialog-close").focus();
    return $("dialog-content");
  }

  function closeDialog() {
    if (modal.open) modal.close();
    // Rendering the list replaces its buttons. Find the equivalent button by its stable ID.
    let target = returnFocus;
    if (target && (!target.isConnected || target.closest("[hidden]"))) {
      const id = target.dataset.caseNumber;
      target = id && document.querySelector("#" + route + "-view [data-case-number='" + id + "']");
    }
    (target || $(route + "-heading")).focus();
  }

  function openDetail(record) {
    const content = showDialog(record.title, formatId(record.number) + (record.demo ? " · Illustrative sample" : ""));
    const body = element("div", "detail-body");
    const badges = element("div", "detail-badges");
    badges.append(element("span", "module-tag", record.module), priorityLabel(record.priority), statusPill(record.status));
    const details = element("dl", "details");
    for (const key of ["description", "preconditions", "steps", "expected", "actual"]) {
      const value = element("dd");
      if (key === "steps") {
        const list = element("ol");
        cleanSteps(record.steps).forEach((step) => list.append(element("li", "", step)));
        value.append(list);
      } else {
        value.textContent = record[key] || (key === "actual" ? "No result recorded." : "None specified.");
      }
      const group = element("div");
      group.append(element("dt", "", FIELDS[key].label), value);
      details.append(group);
    }
    body.append(badges, details);
    const actions = element("div", "dialog-actions");
    actions.append(button("Delete", "btn danger push", () => confirmDelete(record)),
      button("Edit case", "btn subtle", () => openEditor(record)),
      button("Record result", "btn primary", () => openEditor(record, true)));
    content.append(body, actions);
  }

  function confirmDelete(record) {
    const content = showDialog("Delete this test case?", formatId(record.number), () => openDetail(record));
    const copy = element("p", "confirm-copy", "“" + record.title + "” and its recorded result will be removed from this browser. This action cannot be undone.");
    const actions = element("div", "dialog-actions");
    const cancel = button("Keep case", "btn subtle", () => openDetail(record));
    actions.append(cancel, button("Delete case", "btn danger", () => {
      commit((latest) => { latest.cases.splice(currentIndex(latest, record), 1); }, formatId(record.number) + " deleted.");
    }));
    content.append(copy, actions);
    cancel.focus();
  }

  function addField(grid, key, value, spec) {
    const wrap = element("div", spec.wide ? "wide" : "");
    const label = element("label", "", spec.label);
    const id = "field-" + key;
    label.htmlFor = id;
    const control = element(spec.values ? "select" : spec.multiline ? "textarea" : "input");
    control.name = key;
    control.id = id;
    if (spec.values) options(control, spec.values);
    if (spec.limit) control.maxLength = spec.limit;
    if (spec.multiline) control.rows = key === "steps" ? 3 : 2;
    if (spec.required) {
      control.required = true;
      const mark = element("span", "required", " *");
      mark.setAttribute("aria-hidden", "true");
      label.append(mark);
    }
    control.value = value;
    wrap.append(label, control);
    const ids = [id + "-error"];
    if (spec.hint) {
      const hint = element("span", "field-hint", spec.hint);
      hint.id = id + "-hint";
      ids.push(hint.id);
      wrap.append(hint);
    }
    const error = element("span", "field-error");
    error.id = id + "-error";
    control.setAttribute("aria-describedby", ids.join(" "));
    wrap.append(error);
    grid.append(wrap);
    return control;
  }

  function validateForm(form) {
    const values = {};
    let firstInvalid;
    for (const control of form.elements) {
      if (!control.name) continue;
      const key = control.name;
      const value = control.value.trim();
      const spec = FIELDS[key];
      let message = "";
      if (control.required && !value) {
        message = key === "actual" ? "Describe what happened or why execution was blocked." : "Enter " + spec.label.toLowerCase() + ".";
      } else if (spec && value.length > spec.limit) {
        message = "Use " + spec.limit + " characters or fewer.";
      }
      control.setAttribute("aria-invalid", String(Boolean(message)));
      $(control.id + "-error").textContent = message;
      if (message && !firstInvalid) firstInvalid = control;
      values[key] = key === "steps" ? cleanSteps(value).join("\n") : value;
    }
    if (firstInvalid) {
      firstInvalid.focus();
      return null;
    }
    return values;
  }

  function openEditor(record = null, executionOnly = false) {
    const title = executionOnly ? "Record execution result" : record ? "Edit test case" : "New test case";
    const cancel = record ? () => openDetail(record) : closeDialog;
    const content = showDialog(title, record ? formatId(record.number) : "ID assigned on save", cancel);
    const form = element("form");
    form.noValidate = true;
    const grid = element("div", "form-body form-grid");
    if (executionOnly) {
      grid.append(element("strong", "wide", record.title));
      const instructions = element("div", "details wide");
      const list = element("ol");
      cleanSteps(record.steps).forEach((step) => list.append(element("li", "", step)));
      const reference = element("dl", "details");
      const steps = element("dd");
      steps.append(list);
      reference.append(element("dt", "", "Preconditions"), element("dd", "", record.preconditions || "None specified."),
        element("dt", "", "Test steps"), steps, element("dt", "", "Expected result"), element("dd", "", record.expected));
      instructions.append(reference);
      grid.append(instructions);
    } else {
      for (const key of ["title", "module", "description", "preconditions", "steps", "expected"]) {
        addField(grid, key, record ? record[key] : "", { ...FIELDS[key], wide: !["description", "preconditions"].includes(key),
          hint: key === "steps" ? "Write one step per line." : "" });
      }
      addField(grid, "priority", record ? record.priority : "Medium", { label: "Priority", values: PRIORITIES });
    }
    const status = addField(grid, "status", record ? record.status : "Not run",
      { label: "Execution status", values: ["Not run", "Passed", "Failed", "Blocked"], wide: executionOnly });
    const actual = addField(grid, "actual", record && !(executionOnly && record.demo) ? record.actual : "",
      { ...FIELDS.actual, wide: true, hint: "Required for passed, failed and blocked cases." });
    function syncRequired() {
      actual.required = status.value !== "Not run";
      if (!actual.required) {
        actual.removeAttribute("aria-invalid");
        $(actual.id + "-error").textContent = "";
      }
    }
    status.addEventListener("change", syncRequired);
    const actions = element("div", "dialog-actions");
    const save = element("button", "btn primary", executionOnly ? "Save result" : "Save case");
    save.type = "submit";
    actions.append(button("Cancel", "btn subtle", cancel), save);
    form.append(grid, actions);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const values = validateForm(form);
      if (!values) return;
      commit((latest) => {
        if (record) {
          const index = currentIndex(latest, record);
          const resultChanged = executionOnly || values.status !== record.status || values.actual !== record.actual;
          latest.cases[index] = { ...record, ...values, revision: record.revision + 1,
            updatedAt: Date.now(), demo: record.demo && !resultChanged };
        } else {
          latest.cases.push({ ...values, number: latest.nextId, revision: 1, updatedAt: Date.now(), demo: false });
          latest.nextId++;
        }
      }, executionOnly ? "Execution result saved." : record ? "Test case updated." : "Test case created.");
    });
    content.append(form);
    syncRequired();
    (executionOnly ? status : form.elements.title).focus();
  }

  function csvCell(value) {
    let text = String(value);
    // Quote every field. Prefix spreadsheet formula triggers, including full-width variants.
    const normalized = text.normalize("NFKC");
    if (/^[\s\u0000-\u001f]*[=+\-@]/u.test(normalized) || /^[ \t]*[\t\r\n]/u.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function exportCsv() {
    const cases = filteredCases();
    if (!cases.length) return;
    const columns = [
      ["Test case ID", "number"], ["Test title", "title"], ["Module", "module"], ["Description", "description"],
      ["Preconditions", "preconditions"], ["Test steps", "steps"], ["Expected result", "expected"],
      ["Actual result", "actual"], ["Priority", "priority"], ["Execution status", "status"], ["Illustrative sample", "demo"]
    ];
    const rows = [columns.map(([label]) => label)];
    for (const record of cases) {
      rows.push(columns.map(([, key]) => {
        if (key === "number") return formatId(record.number);
        if (key === "demo") return record.demo ? "Yes" : "No";
        return record[key];
      }));
    }
    const csv = "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = element("a");
    link.href = url;
    link.download = "testforge-cases.csv";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    announce("CSV prepared for " + cases.length + (cases.length === 1 ? " case." : " cases."));
  }

  function resetFilters() {
    Object.assign(filters, { query: "", status: "", priority: "", module: "" });
  }

  function showCases(status, module = "") {
    resetFilters();
    Object.assign(filters, { status, module });
    if (location.hash === "#cases") drawList();
    else location.hash = "cases";
  }

  function applyRoute(focusHeading = false) {
    const hash = location.hash.slice(1);
    route = Object.hasOwn(ROUTES, hash) ? hash : "dashboard";
    for (const key of Object.keys(ROUTES)) $(key + "-view").hidden = key !== route;
    document.querySelectorAll("[data-route]").forEach((link) => {
      if (link.dataset.route === route) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    $("crumb").textContent = ROUTES[route];
    document.title = ROUTES[route] + " · TestForge";
    setMobileNav(false);
    if (modal.open) closeDialog();
    render();
    if (focusHeading) {
      $(route + "-heading").focus();
      window.scrollTo(0, 0);
    }
  }

  function readPreferences() {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS)) || {};
      preferences = { theme: saved.theme === "dark" ? "dark" : "light", collapsed: saved.collapsed === true };
    } catch { /* Keep the current appearance if preferences are unavailable. */ }
    applyPreferences();
  }

  function applyPreferences() {
    document.documentElement.dataset.theme = preferences.theme;
    document.body.classList.toggle("collapsed", preferences.collapsed);
    $("light-mode").setAttribute("aria-pressed", String(preferences.theme === "light"));
    $("dark-mode").setAttribute("aria-pressed", String(preferences.theme === "dark"));
    const label = mobile.matches ? "Close navigation" : preferences.collapsed ? "Expand sidebar" : "Collapse sidebar";
    $("collapse").setAttribute("aria-label", label);
    $("collapse").title = label;
    $("collapse").querySelector("span").textContent = label;
    $("collapse").setAttribute("aria-expanded", String(mobile.matches ? document.body.classList.contains("nav-open") : !preferences.collapsed));
  }

  function setPreference(key, value) {
    preferences[key] = value;
    applyPreferences();
    try { localStorage.setItem(PREFS, JSON.stringify(preferences)); }
    catch { announce("Appearance changed for this visit. Browser storage is unavailable."); }
  }

  function setMobileNav(open) {
    document.body.classList.toggle("nav-open", open);
    $("scrim").hidden = !open;
    $("surface").inert = open;
    $("menu").setAttribute("aria-expanded", String(open));
    applyPreferences();
    if (open) $("sidebar").querySelector('[aria-current="page"]').focus();
  }

  function dismissMobileNav() {
    setMobileNav(false);
    $("menu").focus();
  }

  function bindUI() {
    document.querySelector(".skip").addEventListener("click", (event) => {
      event.preventDefault();
      $("main").focus();
    });
    document.querySelectorAll("[data-new]").forEach((control) => control.addEventListener("click", () => openEditor()));
    document.querySelectorAll(".nav-item, .brand").forEach((link) => link.addEventListener("click", () => {
      if (link.hash === "#cases") resetFilters();
      if (link.hash === "#" + route) applyRoute(true);
    }));
    $("view-all").addEventListener("click", resetFilters);
    $("search").addEventListener("input", (event) => { filters.query = event.target.value; drawList(); });
    for (const key of ["status", "priority", "module"]) {
      $(key + "-filter").addEventListener("change", (event) => { filters[key] = event.target.value; drawList(); });
    }
    $("clear-filters").addEventListener("click", () => { resetFilters(); drawList(); $("search").focus(); });
    $("export").addEventListener("click", exportCsv);
    $("dialog-close").addEventListener("click", () => { if (!saving) closeDialog(); });
    modal.addEventListener("cancel", (event) => { event.preventDefault(); if (!saving) cancelAction(); });
    $("light-mode").addEventListener("click", () => setPreference("theme", "light"));
    $("dark-mode").addEventListener("click", () => setPreference("theme", "dark"));
    $("collapse").addEventListener("click", () => {
      if (mobile.matches) dismissMobileNav();
      else setPreference("collapsed", !preferences.collapsed);
    });
    $("menu").addEventListener("click", () => setMobileNav(true));
    $("scrim").addEventListener("click", dismissMobileNav);
    document.addEventListener("keydown", (event) => {
      if (!document.body.classList.contains("nav-open")) return;
      if (event.key === "Escape") dismissMobileNav();
      if (event.key !== "Tab") return;
      const links = $("sidebar").querySelectorAll("a, button");
      const first = links[0], last = links[links.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    mobile.addEventListener("change", () => setMobileNav(false));
    window.addEventListener("hashchange", () => applyRoute(true));
    window.addEventListener("storage", (event) => {
      if (event.key === PREFS || event.key === null) readPreferences();
      if (event.key !== STORE && event.key !== null) return;
      try {
        const updated = readWorkspace();
        if (updated) acceptWorkspace(updated);
        else storageWarning("The workspace was cleared in another tab. Reload to start a new workspace.");
      } catch { storageWarning("The saved workspace could not be read. Existing data is preserved. Check browser storage and reload."); }
      render();
    });
  }

  function start() {
    document.querySelectorAll("svg").forEach((svg) => svg.setAttribute("aria-hidden", "true"));
    readPreferences();
    const date = new Date();
    $("today").dateTime = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
    $("today").textContent = date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    options($("status-filter"), STATUSES, "All statuses");
    options($("priority-filter"), PRIORITIES, "All priorities");
    bindUI();
    applyRoute();
    loadWorkspace();
  }

  start();
})();
