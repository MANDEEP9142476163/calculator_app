const currentValue = document.querySelector("#current-value");
const previousExpression = document.querySelector("#previous-expression");
const keypad = document.querySelector(".keypad");
const historyList = document.querySelector("#history-list");
const historyEmpty = document.querySelector("#history-empty");
const clearHistoryButton = document.querySelector("#clear-history");
const themeToggle = document.querySelector("#theme-toggle");

let expression = "";
let justCalculated = false;
let history = JSON.parse(
  localStorage.getItem("nova-calculator-history") || "[]",
);
const operators = ["+", "-", "*", "/"];

function formatExpression(value) {
  return value.replaceAll("*", " × ").replaceAll("/", " ÷ ");
}
function formatNumber(value) {
  if (!Number.isFinite(value)) return "Error";
  return Number.parseFloat(value.toPrecision(12)).toString();
}
function display() {
  currentValue.textContent = expression || "0";
  currentValue.scrollLeft = currentValue.scrollWidth;
}
function clear() {
  expression = "";
  justCalculated = false;
  previousExpression.textContent = "Ready when you are";
  display();
}
function lastNumber() {
  return expression.split(/[+\-*/]/).at(-1);
}
function appendNumber(value) {
  if (justCalculated) {
    expression = "";
    previousExpression.textContent = "Ready when you are";
    justCalculated = false;
  }
  if (value === "." && lastNumber().includes(".")) return;
  if (value === "." && (!expression || operators.includes(expression.at(-1))))
    expression += "0";
  expression += value;
  display();
}
function appendOperator(value) {
  if (!expression) {
    if (value === "-") expression = "-";
    display();
    return;
  }
  if (expression === "-") return;
  justCalculated = false;
  if (operators.includes(expression.at(-1)))
    expression = expression.slice(0, -1);
  expression += value;
  display();
}
function erase() {
  if (justCalculated) return clear();
  expression = expression.slice(0, -1);
  display();
}
function evaluate() {
  const sanitized = expression.replace(/\s/g, "");
  if (!sanitized || sanitized === "-" || operators.includes(sanitized.at(-1)))
    return;
  if (!/^-?\d*\.?\d+(?:[+*/-]\d*\.?\d+)*$/.test(sanitized))
    return showError("Invalid expression");
  try {
    const result = Function(`"use strict"; return (${sanitized})`)();
    if (!Number.isFinite(result)) return showError("Cannot divide by zero");
    const formattedResult = formatNumber(result);
    const formattedExpression = formatExpression(sanitized);
    previousExpression.textContent = `${formattedExpression} =`;
    expression = formattedResult;
    justCalculated = true;
    addHistory(formattedExpression, formattedResult);
    display();
  } catch {
    showError("Error");
  }
}
function showError(message) {
  previousExpression.textContent = message;
  expression = "";
  justCalculated = true;
  currentValue.textContent = "Error";
}
function percent() {
  if (!expression || operators.includes(expression.at(-1))) return;
  const match = expression.match(/(-?\d*\.?\d+)$/);
  if (!match) return;
  expression =
    expression.slice(0, -match[0].length) +
    formatNumber(Number(match[0]) / 100);
  justCalculated = false;
  display();
}
function addHistory(input, result) {
  history.unshift({ input, result });
  history = history.slice(0, 10);
  localStorage.setItem("nova-calculator-history", JSON.stringify(history));
  renderHistory();
}
function renderHistory() {
  historyList.innerHTML = "";
  history.forEach(({ input, result }) => {
    const item = document.createElement("li");
    item.className = "history-entry";
    item.innerHTML = `<span class="history-expression">${input} =</span><span class="history-result">${result}</span>`;
    historyList.append(item);
  });
  historyEmpty.hidden = history.length > 0;
  clearHistoryButton.disabled = history.length === 0;
}
function setTheme(theme) {
  document.body.classList.toggle("dark", theme === "dark");
  themeToggle.querySelector(".theme-icon").textContent =
    theme === "dark" ? "☀" : "☾";
  themeToggle.setAttribute(
    "aria-label",
    theme === "dark" ? "Switch to light mode" : "Switch to dark mode",
  );
  localStorage.setItem("nova-calculator-theme", theme);
}

keypad.addEventListener("click", ({ target }) => {
  const button = target.closest("button");
  if (!button) return;
  if (button.dataset.value)
    operators.includes(button.dataset.value)
      ? appendOperator(button.dataset.value)
      : appendNumber(button.dataset.value);
  if (button.dataset.action === "clear") clear();
  if (button.dataset.action === "delete") erase();
  if (button.dataset.action === "percent") percent();
  if (button.dataset.action === "calculate") evaluate();
});
document.addEventListener("keydown", (event) => {
  if (/\d/.test(event.key)) appendNumber(event.key);
  else if (event.key === ".") appendNumber(".");
  else if (operators.includes(event.key)) appendOperator(event.key);
  else if (event.key === "Enter" || event.key === "=") {
    event.preventDefault();
    evaluate();
  } else if (event.key === "Backspace") erase();
  else if (event.key === "Escape") clear();
  else if (event.key === "%") percent();
});
clearHistoryButton.addEventListener("click", () => {
  history = [];
  localStorage.removeItem("nova-calculator-history");
  renderHistory();
});
themeToggle.addEventListener("click", () =>
  setTheme(document.body.classList.contains("dark") ? "light" : "dark"),
);
setTheme(localStorage.getItem("nova-calculator-theme") || "light");
renderHistory();
display();
