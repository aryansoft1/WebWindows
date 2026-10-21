import { formatRational, parseAndEvaluate } from "./expression-engine.js";
import { evaluateScienceTemplate, SCIENCE_TEMPLATES } from "./science-formulas.js";

const HISTORY_KEY = "webwindows.calculator.history.v1";
const SCIENCE_PRESETS_KEY = "webwindows.calculator.science-presets.v1";
const SCIENCE_HISTORY_KEY = "webwindows.calculator.science-history.v1";

const elements = {
  preview: document.getElementById("expression-preview"),
  expressionDisplay: document.getElementById("expression-display"),
  editor: document.getElementById("expression-editor"),
  editorInput: document.getElementById("expression-input"),
  highlight: document.getElementById("expression-highlight"),
  groupPreviews: document.getElementById("group-previews"),
  editorError: document.getElementById("editor-error"),
  editOpen: document.getElementById("edit-open"),
  parenthesesOpen: document.getElementById("parentheses-open"),
  editCancel: document.getElementById("edit-cancel"),
  editDone: document.getElementById("edit-done"),
  mode: document.getElementById("calculator-mode"),
  scienceTabs: document.getElementById("science-view-tabs"),
  scienceTabButtons: Array.from(document.querySelectorAll("[data-science-view]")),
  scienceWorkbench: document.getElementById("science-workbench"),
  formulaSearch: document.getElementById("formula-search"),
  formulaFilters: document.getElementById("formula-filters"),
  formulaList: document.getElementById("formula-list"),
  formulaCount: document.getElementById("formula-count"),
  formulaDomainLabel: document.getElementById("formula-domain-label"),
  formulaTitle: document.getElementById("formula-title"),
  formulaDescription: document.getElementById("formula-description"),
  formulaEquation: document.getElementById("formula-equation"),
  formulaKind: document.getElementById("formula-kind"),
  formulaVersion: document.getElementById("formula-version"),
  formulaConditions: document.getElementById("formula-conditions"),
  formulaSource: document.getElementById("formula-source"),
  variableCount: document.getElementById("variable-count"),
  variableList: document.getElementById("variable-list"),
  scienceResultLabel: document.getElementById("science-result-label"),
  scienceResult: document.getElementById("science-result-value"),
  scienceResultUnit: document.getElementById("science-result-unit"),
  scienceResultError: document.getElementById("science-result-error"),
  scienceSteps: document.getElementById("science-steps"),
  sciencePresets: document.getElementById("science-presets"),
  savedGroups: document.getElementById("saved-groups"),
  saveSciencePreset: document.getElementById("save-science-preset"),
  scienceCopyResult: document.getElementById("science-copy-result"),
  scienceSaveHistory: document.getElementById("science-save-history"),
  scientificPanel: document.getElementById("scientific-panel"),
  angleMode: document.getElementById("angle-mode"),
  result: document.getElementById("result-value"),
  keypad: document.getElementById("keypad"),
  historyDialog: document.getElementById("history-dialog"),
  historyOpen: document.getElementById("history-open"),
  historyClose: document.getElementById("history-close"),
  historyList: document.getElementById("history-list"),
  historyClear: document.getElementById("history-clear"),
  copyResult: document.getElementById("copy-result")
};

let expression = "0";
let currentValue = null;
let editing = false;
let justEvaluated = false;
let currentError = null;
let editSnapshot = null;
let calculatorMode = "basic";
let angleMode = "DEG";
let scienceView = "formula";
let scienceDomain = "全部";
let selectedScienceTemplateId = "kinetic-energy";
let sciencePresets = loadSciencePresets();
let lastScienceCalculation = null;

function trimDecimalZeros(formatted) {
  return formatted.replace(/(\.\d*?[1-9])0+$|\.0+$/, "$1");
}

function formatValue(value, grouping = true) {
  const numerator = value.n < 0n ? -value.n : value.n;
  if (numerator === 0n) return "0";
  const numeratorDigits = numerator.toString();
  const denominatorDigits = value.d.toString();
  let exponent = numeratorDigits.length - denominatorDigits.length;
  if (exponent >= 0) {
    if (numerator < value.d * (10n ** BigInt(exponent))) exponent -= 1;
  } else if (numerator * (10n ** BigInt(-exponent)) < value.d) exponent -= 1;

  const significantDigits = calculatorMode === "scientific" ? 8 : 6;
  if (exponent >= 16 || exponent < -6) {
    const mantissa = exponent >= 0
      ? { n: value.n, d: value.d * (10n ** BigInt(exponent)) }
      : { n: value.n * (10n ** BigInt(-exponent)), d: value.d };
    const text = trimDecimalZeros(formatRational(mantissa, significantDigits - 1, false));
    return `${text}e${exponent >= 0 ? "+" : ""}${exponent}`;
  }
  const decimalPlaces = Math.min(12, Math.max(6, significantDigits - exponent - 1));
  return trimDecimalZeros(formatRational(value, decimalPlaces, grouping));
}

function formatScienceValue(value) {
  return new Intl.NumberFormat("zh-CN", { maximumSignificantDigits: 8 }).format(value).replace(/-/g, "−");
}

function valueForExpression(value) {
  if (value.d === 1n) return value.n.toString();
  let denominator = value.d;
  let twos = 0;
  let fives = 0;
  while (denominator % 2n === 0n) { denominator /= 2n; twos += 1; }
  while (denominator % 5n === 0n) { denominator /= 5n; fives += 1; }
  const decimalPlaces = Math.max(twos, fives);
  if (denominator === 1n && decimalPlaces <= 12) {
    return trimDecimalZeros(formatRational(value, decimalPlaces, false)).replace("−", "-");
  }
  return `${value.n}/${value.d}`;
}

function displayExpression(source) {
  return source.replace(/\d+(?:\.\d+)?/g, (raw) => {
    const [integer, decimal] = raw.split(".");
    const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return decimal == null ? grouped : `${grouped}.${decimal}`;
  });
}

function render() {
  document.querySelector(".calculator-app").classList.toggle("is-editing", editing);
  elements.preview.hidden = editing;
  elements.editor.hidden = !editing;
  elements.expressionDisplay.textContent = displayExpression(expression);
  if (editing) {
    renderEditor();
    return;
  }
  try {
    currentValue = parseAndEvaluate(expression, { angleMode }).value;
    elements.result.textContent = formatValue(currentValue);
    elements.result.classList.remove("is-invalid");
    elements.copyResult.disabled = false;
  } catch (_) {
    currentValue = null;
    elements.result.textContent = "—";
    elements.result.classList.add("is-invalid");
    elements.copyResult.disabled = true;
  }
}

function setInvalidResult() {
  elements.result.textContent = "—";
  elements.result.classList.add("is-invalid");
  elements.copyResult.disabled = true;
}

function openEditor() {
  if (!editing) {
    editSnapshot = { expression, currentValue, currentError, justEvaluated };
  }
  editing = true;
  elements.editorInput.value = expression;
  elements.editorError.hidden = true;
  elements.editorError.textContent = "";
  render();
  elements.editorInput.focus();
  const end = elements.editorInput.value.length;
  elements.editorInput.setSelectionRange(end, end);
  renderEditor();
}

function closeEditor(restore = false) {
  if (restore && editSnapshot) {
    expression = editSnapshot.expression;
    currentValue = editSnapshot.currentValue;
    currentError = editSnapshot.currentError;
    justEvaluated = editSnapshot.justEvaluated;
  }
  editing = false;
  editSnapshot = null;
  elements.editorError.hidden = true;
  render();
}

function openParenthesesEditor() {
  const source = expression.trimEnd();
  const startFresh = justEvaluated || source === "0";
  openEditor();
  const input = elements.editorInput;
  if (startFresh) input.value = "";
  else if (/[+−\-×÷]$/.test(source)) input.value = source;
  else input.value = `${source} × `;
  input.setSelectionRange(input.value.length, input.value.length);
  insertAtCaret("()", true);
}

function loadSciencePresets() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SCIENCE_PRESETS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item.id === "string" && typeof item.templateId === "string" && item.entries) : [];
  } catch (_) { return []; }
}

function persistSciencePresets() {
  try { localStorage.setItem(SCIENCE_PRESETS_KEY, JSON.stringify(sciencePresets)); } catch (_) { /* Storage may be disabled. */ }
}

function getScienceTemplate(id = selectedScienceTemplateId) {
  return SCIENCE_TEMPLATES.find((item) => item.id === id) || SCIENCE_TEMPLATES[0];
}

function renderFormulaList() {
  const query = elements.formulaSearch.value.trim().toLocaleLowerCase("zh-CN");
  const filtered = SCIENCE_TEMPLATES.filter((template) => {
    const matchesDomain = scienceDomain === "全部" || template.domain === scienceDomain;
    const searchable = `${template.title} ${template.description} ${template.equation} ${template.fields.map((field) => `${field.label} ${field.symbol} ${field.units.map((unit) => unit.label).join(" ")}`).join(" ")}`.toLocaleLowerCase("zh-CN");
    return matchesDomain && (!query || searchable.includes(query));
  });
  elements.formulaCount.textContent = `${filtered.length}/${SCIENCE_TEMPLATES.length}`;
  elements.formulaList.replaceChildren();
  if (!filtered.length) {
    const empty = document.createElement("p");
    empty.className = "formula-empty";
    empty.textContent = "没有匹配的公式";
    elements.formulaList.append(empty);
    return;
  }
  filtered.forEach((template) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "formula-card";
    button.dataset.formulaId = template.id;
    button.setAttribute("aria-current", template.id === selectedScienceTemplateId ? "true" : "false");
    const category = document.createElement("span");
    category.className = "formula-card-domain";
    category.textContent = template.domain;
    const title = document.createElement("strong");
    title.textContent = template.title;
    const equation = document.createElement("span");
    equation.className = "formula-card-equation";
    equation.textContent = template.equation;
    const description = document.createElement("span");
    description.className = "formula-card-description";
    description.textContent = template.description;
    button.append(category, title, equation, description);
    elements.formulaList.append(button);
  });
}

function renderScienceVariables(template, entries = null) {
  elements.variableList.replaceChildren();
  elements.variableCount.textContent = `${template.fields.length} 个变量`;
  template.fields.forEach((field) => {
    const current = entries?.[field.key] || { value: field.defaultValue, unit: field.defaultUnit };
    const card = document.createElement("div");
    card.className = "variable-card";
    const heading = document.createElement("div");
    heading.className = "variable-card-heading";
    const label = document.createElement("label");
    label.htmlFor = `science-variable-${field.key}`;
    label.textContent = field.label;
    const symbol = document.createElement("span");
    symbol.className = "variable-symbol";
    symbol.textContent = field.symbol;
    heading.append(label, symbol);

    const controls = document.createElement("div");
    controls.className = "variable-controls";
    const input = document.createElement("input");
    input.id = `science-variable-${field.key}`;
    input.type = "number";
    input.step = "any";
    input.inputMode = "decimal";
    input.value = current.value;
    input.dataset.variableKey = field.key;
    input.setAttribute("aria-label", `${field.label} ${field.symbol}`);
    if (field.min != null) {
      input.min = String(field.min);
      if (field.exclusiveMin) input.dataset.exclusiveMin = "true";
    }
    const select = document.createElement("select");
    select.dataset.variableUnit = field.key;
    select.setAttribute("aria-label", `${field.label}单位`);
    field.units.forEach((unit) => {
      const option = document.createElement("option");
      option.value = unit.id;
      option.textContent = unit.label;
      option.selected = unit.id === current.unit;
      select.append(option);
    });
    controls.append(input, select);

    const base = document.createElement("p");
    base.className = "variable-base-unit";
    base.textContent = `计算时换算为 ${field.baseUnit}`;
    card.append(heading, controls, base);
    elements.variableList.append(card);
  });
}

function currentScienceEntries() {
  const template = getScienceTemplate();
  const entries = {};
  template.fields.forEach((field) => {
    const input = elements.variableList.querySelector(`[data-variable-key="${field.key}"]`);
    const select = elements.variableList.querySelector(`[data-variable-unit="${field.key}"]`);
    entries[field.key] = { value: input?.value ?? "", unit: select?.value ?? field.defaultUnit };
  });
  return entries;
}

function renderScienceCalculation() {
  const template = getScienceTemplate();
  try {
    const result = evaluateScienceTemplate(template.id, currentScienceEntries());
    lastScienceCalculation = result;
    elements.scienceResult.textContent = formatScienceValue(result.value);
    elements.scienceResultUnit.textContent = result.resultUnit;
    elements.scienceResultError.hidden = true;
    elements.scienceResultError.textContent = "";
    elements.scienceSteps.replaceChildren();
    result.steps.forEach((step) => {
      const item = document.createElement("li");
      item.textContent = step;
      elements.scienceSteps.append(item);
    });
  } catch (error) {
    lastScienceCalculation = null;
    elements.scienceResult.textContent = "—";
    elements.scienceResultUnit.textContent = "";
    elements.scienceResultError.textContent = error.message;
    elements.scienceResultError.hidden = false;
    elements.scienceSteps.replaceChildren();
  }
}

function renderSciencePresets() {
  elements.sciencePresets.replaceChildren();
  elements.savedGroups.hidden = sciencePresets.length === 0;
  sciencePresets.forEach((preset) => {
    const template = getScienceTemplate(preset.templateId);
    const row = document.createElement("div");
    row.className = "saved-preset-row";
    const load = document.createElement("button");
    load.type = "button";
    load.className = "saved-preset-load";
    load.dataset.presetId = preset.id;
    load.textContent = preset.name || template.title;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "saved-preset-delete";
    remove.dataset.deletePresetId = preset.id;
    remove.setAttribute("aria-label", `删除${preset.name || template.title}`);
    remove.textContent = "×";
    row.append(load, remove);
    elements.sciencePresets.append(row);
  });
}

function selectScienceTemplate(templateId, entries = null) {
  const template = getScienceTemplate(templateId);
  selectedScienceTemplateId = template.id;
  elements.formulaDomainLabel.textContent = `${template.domain} · ${template.kind}`;
  elements.formulaTitle.textContent = template.title;
  elements.formulaDescription.textContent = template.description;
  elements.formulaEquation.textContent = template.equation;
  elements.scienceResultLabel.textContent = template.resultLabel;
  elements.formulaKind.textContent = template.kind;
  elements.formulaVersion.textContent = template.version;
  elements.formulaConditions.textContent = template.conditions;
  elements.formulaSource.textContent = template.source;
  renderScienceVariables(template, entries);
  renderFormulaList();
  renderScienceCalculation();
}

function updateSciencePresentation() {
  const app = document.querySelector(".calculator-app");
  const isScientific = calculatorMode === "scientific";
  const formulaView = isScientific && scienceView === "formula";
  const expressionView = isScientific && scienceView === "expression";
  app.classList.toggle("is-scientific", isScientific);
  app.classList.toggle("is-science-formula", formulaView);
  app.classList.toggle("is-science-expression", expressionView);
  elements.scienceTabs.hidden = !isScientific;
  elements.scienceWorkbench.hidden = !formulaView;
  elements.scientificPanel.hidden = !expressionView;
  elements.scienceTabButtons.forEach((button) => {
    const selected = button.dataset.scienceView === scienceView;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-selected", String(selected));
  });
}

function setCalculatorMode(mode) {
  calculatorMode = mode === "scientific" ? "scientific" : "basic";
  elements.mode.value = calculatorMode;
  updateSciencePresentation();
  render();
}

function setScienceView(view) {
  scienceView = view === "expression" ? "expression" : "formula";
  updateSciencePresentation();
}

function saveSciencePreset() {
  try { evaluateScienceTemplate(selectedScienceTemplateId, currentScienceEntries()); }
  catch (error) {
    elements.scienceResultError.textContent = error.message;
    elements.scienceResultError.hidden = false;
    return;
  }
  const template = getScienceTemplate();
  const entries = currentScienceEntries();
  const summary = template.fields.map((field) => {
    const entry = entries[field.key];
    return `${field.symbol}=${entry.value} ${entry.unit}`;
  }).join(" · ");
  sciencePresets = [{ id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, templateId: template.id, entries, name: `${template.title} · ${summary}` }, ...sciencePresets].slice(0, 12);
  persistSciencePresets();
  renderSciencePresets();
}

async function copyScienceResult() {
  if (!lastScienceCalculation) return;
  const text = `${formatScienceValue(lastScienceCalculation.value)} ${lastScienceCalculation.resultUnit}`;
  try {
    await navigator.clipboard.writeText(text);
    elements.scienceCopyResult.textContent = "已复制";
    window.setTimeout(() => { elements.scienceCopyResult.textContent = "复制结果"; }, 1200);
  } catch (_) {
    elements.scienceCopyResult.textContent = "复制不可用";
  }
}

function toggleAngleMode() {
  angleMode = angleMode === "DEG" ? "RAD" : "DEG";
  elements.angleMode.textContent = angleMode;
  render();
  if (editing) renderEditor();
}

function commitEditor() {
  const source = elements.editorInput.value.trim();
  try {
    const result = parseAndEvaluate(source, { angleMode });
    expression = source;
    currentValue = result.value;
    currentError = null;
    justEvaluated = true;
    saveHistory(source, formatValue(result.value));
    closeEditor();
  } catch (error) {
    showEditorError(error);
    setInvalidResult();
    elements.editorInput.focus();
  }
}

function calculateCurrent() {
  try {
    const result = parseAndEvaluate(expression, { angleMode });
    currentValue = result.value;
    currentError = null;
    justEvaluated = true;
    saveHistory(expression, formatValue(result.value));
    render();
  } catch (error) {
    currentError = error;
    openEditor();
    showEditorError(error);
    setInvalidResult();
  }
}

function showEditorError(error) {
  const position = Number.isInteger(error.position) ? `（第 ${error.position + 1} 个字符）` : "";
  elements.editorError.textContent = `${error.message}${position}`;
  elements.editorError.hidden = false;
}

function currentCaretGroup(source, position) {
  const stack = [];
  const pairs = [];
  for (let index = 0; index < source.length; index += 1) {
    if (source[index] === "(") stack.push(index);
    if (source[index] === ")" && stack.length) pairs.push([stack.pop(), index]);
  }
  const candidates = pairs.filter(([open, close]) => position >= open && position <= close);
  candidates.sort((left, right) => (left[1] - left[0]) - (right[1] - right[0]));
  return candidates[0] || null;
}

function renderHighlightedExpression() {
  const source = elements.editorInput.value;
  const caret = elements.editorInput.selectionStart || 0;
  const activePair = currentCaretGroup(source, caret);
  const stack = [];
  const partner = new Map();
  const depthAt = new Map();
  for (let index = 0; index < source.length; index += 1) {
    if (source[index] === "(") {
      depthAt.set(index, stack.length);
      stack.push(index);
    } else if (source[index] === ")" && stack.length) {
      depthAt.set(index, Math.max(0, stack.length - 1));
      const open = stack.pop();
      partner.set(open, index);
      partner.set(index, open);
    }
  }
  let html = "";
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    const escaped = character === "&" ? "&amp;" : character === "<" ? "&lt;" : character === ">" ? "&gt;" : character;
    if (character === "(" || character === ")") {
      const depth = depthAt.get(index) || 0;
      const active = activePair && (activePair[0] === index || activePair[1] === index);
      const valid = partner.has(index);
      html += `<span class="paren-${depth % 3}${active ? " paren-active" : ""}${valid ? "" : " paren-unmatched"}">${escaped}</span>`;
    } else {
      html += escaped;
    }
  }
  elements.highlight.innerHTML = html || " ";
  elements.highlight.scrollTop = elements.editorInput.scrollTop;
  elements.highlight.scrollLeft = elements.editorInput.scrollLeft;
}

function renderGroupPreviews(result) {
  elements.groupPreviews.replaceChildren();
  const groups = result.groups.filter((group) => group.end - group.start > 2).slice(0, 6);
  if (!groups.length) {
    elements.groupPreviews.hidden = true;
    return;
  }
  elements.groupPreviews.hidden = false;
  groups.forEach((group, index) => {
    const chip = document.createElement("span");
    chip.className = `group-chip${index % 2 ? " depth-1" : ""}`;
    const source = document.createElement("code");
    source.textContent = displayExpression(elements.editorInput.value.slice(group.start, group.end));
    const value = document.createElement("strong");
    value.textContent = formatValue(group.value);
    chip.append(source, value);
    elements.groupPreviews.append(chip);
  });
}

function renderEditor() {
  renderHighlightedExpression();
  elements.editorError.hidden = true;
  elements.editorError.textContent = "";
  try {
    const result = parseAndEvaluate(elements.editorInput.value, { angleMode });
    renderGroupPreviews(result);
    currentValue = result.value;
    elements.result.textContent = formatValue(currentValue);
    elements.result.classList.remove("is-invalid");
    elements.copyResult.disabled = false;
    currentError = null;
  } catch (error) {
    elements.groupPreviews.hidden = true;
    elements.groupPreviews.replaceChildren();
    currentError = error;
    currentValue = null;
    elements.result.textContent = "—";
    elements.result.classList.add("is-invalid");
    elements.copyResult.disabled = true;
    if (elements.editorInput.value.trim()) showEditorError(error);
  }
}

function insertAtCaret(text, pair = false) {
  const input = elements.editorInput;
  const start = input.selectionStart;
  const end = input.selectionEnd;
  if (pair && start !== end) {
    const selected = input.value.slice(start, end);
    input.setRangeText(`(${selected})`, start, end, "select");
    input.setSelectionRange(start + 1, start + 1 + selected.length);
  } else {
    const insertion = pair ? "()" : text;
    input.setRangeText(insertion, start, end, "end");
    if (pair) input.setSelectionRange(start + 1, start + 1);
  }
  input.focus();
  renderEditor();
}

function insertClosingParenthesis() {
  const input = elements.editorInput;
  const start = input.selectionStart;
  const end = input.selectionEnd;
  if (start === end && input.value[start] === ")") {
    input.setSelectionRange(start + 1, start + 1);
    input.focus();
    renderEditor();
    return;
  }
  insertAtCaret(")");
}

function removeAtCaret() {
  const input = elements.editorInput;
  const start = input.selectionStart;
  const end = input.selectionEnd;
  if (start !== end) {
    input.setRangeText("", start, end, "end");
  } else if (start > 0) {
    const emptyPair = input.value.slice(start - 1, start + 1) === "()";
    const from = emptyPair ? start - 1 : start - 1;
    const to = emptyPair ? start + 1 : start;
    input.setRangeText("", from, to, "end");
  }
  input.focus();
  renderEditor();
}

function addOperator(operator) {
  if (!editing && /e$/i.test(expression) && ["+", "−", "-"].includes(operator)) {
    expression = `${expression}${operator === "−" ? "-" : operator}`;
    justEvaluated = false;
    render();
    return;
  }
  if (editing) {
    const input = elements.editorInput;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const before = input.value.slice(0, start).trimEnd();
    if (/[+−\-×÷]$/.test(before)) {
      let operatorPosition = start - 1;
      while (operatorPosition >= 0 && /\s/.test(input.value[operatorPosition])) operatorPosition -= 1;
      input.setRangeText(`${operator} `, operatorPosition, end, "end");
    } else {
      insertAtCaret(` ${operator} `);
    }
    renderEditor();
    return;
  }
  if (justEvaluated && currentValue) expression = valueForExpression(currentValue);
  const trimmed = expression.trimEnd();
  if (/[+−\-×÷]$/.test(trimmed)) expression = `${trimmed.slice(0, -1)} ${operator} `;
  else expression = `${trimmed} ${operator} `;
  justEvaluated = false;
  render();
}

function appendDigit(digit) {
  if (editing) { insertAtCaret(digit); return; }
  if (justEvaluated || expression === "0") expression = digit === "." ? "0." : digit;
  else if (digit === ".") {
    const lastNumber = expression.split(/[+−\-×÷^]/).at(-1);
    if (!lastNumber.includes(".")) expression += ".";
  } else expression += digit;
  justEvaluated = false;
  render();
}

function appendPercent() {
  if (editing) { insertAtCaret("%"); return; }
  if (/[\d)]$/.test(expression)) expression += "%";
  justEvaluated = false;
  render();
}

function insertScientificFunction(name) {
  if (editing) {
    const input = elements.editorInput;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const selected = input.value.slice(start, end);
    input.setRangeText(`${name}(${selected})`, start, end, "end");
    if (!selected) input.setSelectionRange(start + name.length + 1, start + name.length + 1);
    input.focus();
    renderEditor();
    return;
  }
  const trimmed = expression.trimEnd();
  if (/[+−\-×÷^]$/.test(trimmed)) {
    expression = `${trimmed} ${name}()`;
    justEvaluated = false;
    openEditor();
    const position = elements.editorInput.value.lastIndexOf("()") + 1;
    elements.editorInput.setSelectionRange(position, position);
    renderEditor();
    return;
  }
  const operand = justEvaluated && currentValue ? valueForExpression(currentValue) : trimmed || "0";
  expression = `${name}(${operand})`;
  justEvaluated = false;
  render();
}

function insertScientificConstant(value) {
  if (editing) { insertAtCaret(value); return; }
  if (justEvaluated || expression === "0") expression = value;
  else if (/[+−\-×÷^]$/.test(expression.trimEnd())) expression = `${expression.trimEnd()} ${value}`;
  else expression = `${expression.trimEnd()} × ${value}`;
  justEvaluated = false;
  render();
}

function insertScientificSuffix(suffix, wrapSelection = false) {
  if (editing) {
    const input = elements.editorInput;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    if (wrapSelection && start !== end) {
      const selected = input.value.slice(start, end);
      input.setRangeText(`(${selected})${suffix}`, start, end, "end");
      renderEditor();
    } else insertAtCaret(suffix);
    return;
  }
  const operand = justEvaluated && currentValue ? valueForExpression(currentValue) : expression.trimEnd();
  if (/[+−\-×÷^]$/.test(operand)) return;
  expression = wrapSelection ? `(${operand})${suffix}` : `${operand}${suffix}`;
  justEvaluated = false;
  render();
}

function insertScientificPower() {
  if (editing) {
    const input = elements.editorInput;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    if (start !== end) {
      const selected = input.value.slice(start, end);
      input.setRangeText(`(${selected})^`, start, end, "end");
    } else input.setRangeText("^", start, end, "end");
    input.focus();
    renderEditor();
    return;
  }
  const operand = justEvaluated && currentValue ? valueForExpression(currentValue) : expression.trimEnd();
  if (/[+−\-×÷^]$/.test(operand)) return;
  expression = `(${operand})^`;
  justEvaluated = false;
  render();
}

function insertScientificReciprocal() {
  if (editing) {
    const input = elements.editorInput;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const selected = input.value.slice(start, end);
    if (selected) input.setRangeText(`1/(${selected})`, start, end, "end");
    else {
      input.setRangeText("1/()", start, end, "end");
      input.setSelectionRange(start + 3, start + 3);
    }
    input.focus();
    renderEditor();
    return;
  }
  const trimmed = expression.trimEnd();
  if (/[+−\-×÷^]$/.test(trimmed)) {
    expression = `${trimmed} 1/()`;
    justEvaluated = false;
    openEditor();
    const position = elements.editorInput.value.length - 1;
    elements.editorInput.setSelectionRange(position, position);
    renderEditor();
    return;
  }
  const operand = justEvaluated && currentValue ? valueForExpression(currentValue) : trimmed || "0";
  expression = `1/(${operand})`;
  justEvaluated = false;
  render();
}

function insertScientificExponent() {
  if (editing) {
    insertAtCaret("e");
    return;
  }
  const source = justEvaluated && currentValue ? valueForExpression(currentValue) : expression.trimEnd();
  if (!/\d(?:\.\d*)?$/.test(source)) return;
  expression = `${source}e`;
  justEvaluated = false;
  render();
}

function handleScientificAction(action) {
  if (["sin", "cos", "tan", "asin", "acos", "atan", "sinh", "cosh", "tanh", "asinh", "acosh", "atanh", "sqrt", "cbrt", "abs", "log", "log10", "log2", "ln", "exp", "pow10"].includes(action)) {
    insertScientificFunction(action);
  } else if (action === "pi") insertScientificConstant("π");
  else if (action === "e") insertScientificConstant("e");
  else if (action === "square") insertScientificSuffix("^2", true);
  else if (action === "cube") insertScientificSuffix("^3", true);
  else if (action === "power") insertScientificPower();
  else if (action === "factorial") insertScientificSuffix("!", true);
  else if (action === "reciprocal") insertScientificReciprocal();
  else if (action === "exponent") insertScientificExponent();
}

function toggleSign() {
  if (editing) {
    const start = elements.editorInput.selectionStart;
    const end = elements.editorInput.selectionEnd;
    if (start !== end) {
      const selected = elements.editorInput.value.slice(start, end);
      elements.editorInput.setRangeText(`(-${selected})`, start, end, "end");
    } else insertAtCaret("-");
    renderEditor();
    return;
  }
  if (expression === "0") return;
  if (expression.startsWith("-") && !/[+−×÷]/.test(expression.slice(1))) expression = expression.slice(1);
  else if (!/[+−×÷]$/.test(expression)) expression = `-${expression}`;
  justEvaluated = false;
  render();
}

function clearExpression() {
  if (editing) {
    elements.editorInput.value = "";
    elements.editorInput.focus();
    renderEditor();
  } else {
    expression = "0";
    currentValue = null;
    currentError = null;
    justEvaluated = false;
    render();
  }
}

function backspace() {
  if (editing) { removeAtCaret(); return; }
  if (justEvaluated) { expression = "0"; justEvaluated = false; }
  else if (expression.length <= 1) expression = "0";
  else expression = expression.slice(0, -1).trimEnd();
  render();
}

function handleKey(key) {
  if (key === "clear") { clearExpression(); return; }
  if (key === "backspace") { backspace(); return; }
  if (key === "equals") { editing ? commitEditor() : calculateCurrent(); return; }
  if (key === "sign") { toggleSign(); return; }
  if (["+", "−", "×", "÷"].includes(key)) { addOperator(key); return; }
  if (key === "%") { appendPercent(); return; }
  if (/^\d$/.test(key) || key === ".") appendDigit(key);
}

function getHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item.expression === "string").slice(0, 20) : [];
  } catch (_) { return []; }
}

function getScienceHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SCIENCE_HISTORY_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item.templateId === "string" && item.entries && Number.isFinite(item.value)).slice(0, 20) : [];
  } catch (_) { return []; }
}

function saveHistory(source, result) {
  const history = getHistory();
  history.unshift({ expression: source, result, mode: calculatorMode, angleMode, time: Date.now() });
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 20))); } catch (_) { /* Storage may be disabled. */ }
}

function saveScienceHistory() {
  if (!lastScienceCalculation) return;
  const template = getScienceTemplate();
  const record = {
    templateId: template.id,
    entries: currentScienceEntries(),
    value: lastScienceCalculation.value,
    resultUnit: lastScienceCalculation.resultUnit,
    time: Date.now()
  };
  const history = [record, ...getScienceHistory()].slice(0, 20);
  try { localStorage.setItem(SCIENCE_HISTORY_KEY, JSON.stringify(history)); } catch (_) { /* Storage may be disabled. */ }
  elements.scienceSaveHistory.textContent = "已记入";
  window.setTimeout(() => { elements.scienceSaveHistory.textContent = "记入历史"; }, 1200);
}

function renderHistory() {
  elements.historyList.replaceChildren();
  const history = [
    ...getHistory().map((item) => ({ ...item, recordType: "expression" })),
    ...getScienceHistory().map((item) => ({ ...item, recordType: "science" }))
  ].sort((left, right) => right.time - left.time);
  if (!history.length) {
    const empty = document.createElement("p");
    empty.className = "history-empty";
    empty.textContent = "还没有计算记录";
    elements.historyList.append(empty);
    return;
  }
  history.forEach((item) => {
    const button = document.createElement("button");
    button.className = "history-item";
    button.type = "button";
    const formula = document.createElement("span");
    formula.className = "history-expression";
    const result = document.createElement("span");
    result.className = "history-result";
    if (item.recordType === "science") {
      const template = getScienceTemplate(item.templateId);
      formula.textContent = `${template.title} · ${template.equation}`;
      result.textContent = `${formatScienceValue(item.value)} ${item.resultUnit || template.resultUnit}`;
    } else {
      formula.textContent = displayExpression(item.expression);
      try {
        result.textContent = formatValue(parseAndEvaluate(item.expression, { angleMode: item.angleMode }).value);
      } catch (_) {
        result.textContent = item.result;
      }
    }
    const time = document.createElement("span");
    time.className = "history-time";
    time.textContent = new Date(item.time).toLocaleString("zh-CN", { dateStyle: "short", timeStyle: "short" });
    button.append(formula, result, time);
    button.addEventListener("click", () => {
      if (item.recordType === "science") {
        elements.historyDialog.close();
        scienceView = "formula";
        selectScienceTemplate(item.templateId, item.entries);
        setCalculatorMode("scientific");
        return;
      }
      expression = item.expression;
      angleMode = item.angleMode === "RAD" ? "RAD" : "DEG";
      elements.angleMode.textContent = angleMode;
      calculatorMode = item.mode === "scientific" ? "scientific" : "basic";
      if (calculatorMode === "scientific") scienceView = "expression";
      elements.mode.value = calculatorMode;
      updateSciencePresentation();
      currentValue = parseAndEvaluate(expression, { angleMode }).value;
      justEvaluated = true;
      elements.historyDialog.close();
      render();
    });
    elements.historyList.append(button);
  });
}

elements.editOpen.addEventListener("click", openEditor);
elements.parenthesesOpen.addEventListener("click", openParenthesesEditor);
elements.expressionDisplay.addEventListener("click", openEditor);
elements.editCancel.addEventListener("click", () => closeEditor(true));
elements.editDone.addEventListener("click", commitEditor);
elements.mode.addEventListener("change", () => setCalculatorMode(elements.mode.value));
elements.scienceTabs.addEventListener("click", (event) => {
  const button = event.target.closest("[data-science-view]");
  if (button) setScienceView(button.dataset.scienceView);
});
elements.formulaSearch.addEventListener("input", renderFormulaList);
elements.formulaFilters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-formula-domain]");
  if (!button) return;
  scienceDomain = button.dataset.formulaDomain;
  elements.formulaFilters.querySelectorAll("[data-formula-domain]").forEach((item) => item.classList.toggle("is-active", item === button));
  renderFormulaList();
});
elements.formulaList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-formula-id]");
  if (button) selectScienceTemplate(button.dataset.formulaId);
});
elements.variableList.addEventListener("input", renderScienceCalculation);
elements.variableList.addEventListener("change", renderScienceCalculation);
elements.saveSciencePreset.addEventListener("click", saveSciencePreset);
elements.scienceCopyResult.addEventListener("click", copyScienceResult);
elements.scienceSaveHistory.addEventListener("click", saveScienceHistory);
elements.sciencePresets.addEventListener("click", (event) => {
  const deleteButton = event.target.closest("[data-delete-preset-id]");
  if (deleteButton) {
    sciencePresets = sciencePresets.filter((preset) => preset.id !== deleteButton.dataset.deletePresetId);
    persistSciencePresets();
    renderSciencePresets();
    return;
  }
  const loadButton = event.target.closest("[data-preset-id]");
  const preset = sciencePresets.find((item) => item.id === loadButton?.dataset.presetId);
  if (preset && SCIENCE_TEMPLATES.some((template) => template.id === preset.templateId)) {
    selectScienceTemplate(preset.templateId, preset.entries);
  }
});
elements.angleMode.addEventListener("click", toggleAngleMode);
elements.scientificPanel.addEventListener("click", (event) => {
  const button = event.target.closest("[data-science]");
  if (button) handleScientificAction(button.dataset.science);
});
elements.keypad.addEventListener("click", (event) => {
  const button = event.target.closest("[data-key]");
  if (button) handleKey(button.dataset.key);
});
document.querySelector(".parenthesis-tools").addEventListener("click", (event) => {
  const button = event.target.closest("[data-edit-key]");
  if (!button) return;
  const key = button.dataset.editKey;
  if (key === "(") insertAtCaret("()", true);
  else if (key === ")") insertClosingParenthesis();
  else if (["×", "÷"].includes(key)) addOperator(key);
  else insertAtCaret(key);
});
elements.editorInput.addEventListener("input", renderEditor);
elements.editorInput.addEventListener("click", renderHighlightedExpression);
elements.editorInput.addEventListener("keyup", renderHighlightedExpression);
elements.editorInput.addEventListener("scroll", renderHighlightedExpression);
elements.editorInput.addEventListener("keydown", (event) => {
  if (event.key === "(") {
    event.preventDefault();
    insertAtCaret("()", true);
  } else if (event.key === ")") {
    event.preventDefault();
    insertClosingParenthesis();
  } else if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    commitEditor();
  } else if (event.key === "Escape") {
    event.preventDefault();
    closeEditor(true);
  }
});
elements.historyOpen.addEventListener("click", () => { renderHistory(); elements.historyDialog.showModal(); });
elements.historyClose.addEventListener("click", () => elements.historyDialog.close());
elements.historyClear.addEventListener("click", () => {
  try {
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem(SCIENCE_HISTORY_KEY);
  } catch (_) { /* Storage may be disabled. */ }
  renderHistory();
});
elements.copyResult.addEventListener("click", async () => {
  const text = elements.result.textContent;
  try {
    await navigator.clipboard.writeText(text);
    elements.copyResult.title = "已复制";
    window.setTimeout(() => { elements.copyResult.title = "复制结果"; }, 1200);
  } catch (_) {
    elements.copyResult.title = "复制不可用";
  }
});
document.addEventListener("keydown", (event) => {
  if (editing || elements.historyDialog.open || event.ctrlKey || event.altKey || event.metaKey) return;
  if (/^\d$/.test(event.key) || event.key === ".") { event.preventDefault(); appendDigit(event.key); }
  else if (["+", "-", "*", "/"].includes(event.key)) {
    event.preventDefault();
    addOperator({ "-": "−", "*": "×", "/": "÷" }[event.key] || event.key);
  } else if (event.key === "%") { event.preventDefault(); appendPercent(); }
  else if (event.key === "Enter" || event.key === "=") { event.preventDefault(); calculateCurrent(); }
  else if (event.key === "Backspace") { event.preventDefault(); backspace(); }
  else if (event.key === "Escape") { event.preventDefault(); clearExpression(); }
});

selectScienceTemplate(selectedScienceTemplateId);
renderSciencePresets();
updateSciencePresentation();
render();
