const expenseForm = document.getElementById("expenseForm");
const expenseTable = document.getElementById("expenseTable");
const totalSpend = document.getElementById("totalSpend");
const transactionCount = document.getElementById("transactionCount");
const remainingBudget = document.getElementById("remainingBudget");
const budgetStatus = document.getElementById("budgetStatus");
const topCategory = document.getElementById("topCategory");
const topCategoryAmount = document.getElementById("topCategoryAmount");
const categoryChart = document.getElementById("categoryChart");
const categoryFilter = document.getElementById("categoryFilter");
const monthFilter = document.getElementById("monthFilter");
const searchFilter = document.getElementById("searchFilter");
const exportCsv = document.getElementById("exportCsv");
const clearAll = document.getElementById("clearAll");
const seedData = document.getElementById("seedData");
const budgetDisplay = document.getElementById("budgetDisplay");
const editBudget = document.getElementById("editBudget");
const budgetModal = document.getElementById("budgetModal");
const budgetInput = document.getElementById("budgetInput");
const saveBudget = document.getElementById("saveBudget");
const closeBudget = document.getElementById("closeBudget");

const STORAGE_KEY = "expense-tracker-data";
const BUDGET_KEY = "expense-tracker-budget";

const formatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const categories = [
  "Food",
  "Transport",
  "Housing",
  "Utilities",
  "Entertainment",
  "Health",
  "Shopping",
  "Other",
];

const colors = [
  "#6c5dd3",
  "#06b6d4",
  "#f97316",
  "#10b981",
  "#f43f5e",
  "#0ea5e9",
  "#a855f7",
  "#64748b",
];

const defaultMonth = new Date().toISOString().slice(0, 7);
monthFilter.value = defaultMonth;

let expenses = loadExpenses();
let budgets = loadBudgets();

function loadExpenses() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch (error) {
    return [];
  }
}

function loadBudgets() {
  try {
    return JSON.parse(localStorage.getItem(BUDGET_KEY)) ?? {};
  } catch (error) {
    return {};
  }
}

function saveExpenses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function saveBudgets() {
  localStorage.setItem(BUDGET_KEY, JSON.stringify(budgets));
}

function setTodayDate() {
  const today = new Date().toISOString().split("T")[0];
  expenseForm.elements.date.value = today;
}

function getActiveBudget() {
  return Number.parseFloat(budgets[monthFilter.value] ?? 0);
}

function openBudgetModal() {
  budgetInput.value = getActiveBudget();
  budgetModal.setAttribute("aria-hidden", "false");
}

function closeBudgetModal() {
  budgetModal.setAttribute("aria-hidden", "true");
}

function handleBudgetSave() {
  const value = Number.parseFloat(budgetInput.value || 0);
  budgets[monthFilter.value] = value;
  saveBudgets();
  closeBudgetModal();
  render();
}

function addExpense(expense) {
  expenses.unshift(expense);
  saveExpenses();
  render();
}

function deleteExpense(id) {
  expenses = expenses.filter((expense) => expense.id !== id);
  saveExpenses();
  render();
}

function filterExpenses() {
  const searchTerm = searchFilter.value.trim().toLowerCase();
  const categoryValue = categoryFilter.value;
  const monthValue = monthFilter.value;

  return expenses.filter((expense) => {
    const matchesMonth = monthValue
      ? expense.date.startsWith(monthValue)
      : true;
    const matchesCategory = categoryValue
      ? expense.category === categoryValue
      : true;
    const matchesSearch = searchTerm
      ? `${expense.description} ${expense.notes}`
          .toLowerCase()
          .includes(searchTerm)
      : true;

    return matchesMonth && matchesCategory && matchesSearch;
  });
}

function renderTable(filteredExpenses) {
  expenseTable.innerHTML = "";
  if (!filteredExpenses.length) {
    const emptyRow = document.createElement("div");
    emptyRow.className = "table__row";
    emptyRow.innerHTML = `
      <span colspan="6">No expenses match your filters yet.</span>
    `;
    expenseTable.appendChild(emptyRow);
    return;
  }

  filteredExpenses.forEach((expense) => {
    const row = document.createElement("div");
    row.className = "table__row";
    row.innerHTML = `
      <span>${expense.date}</span>
      <span>
        <strong>${expense.description}</strong><br />
        <small>${expense.notes || ""}</small>
      </span>
      <span>${expense.category}</span>
      <span>${expense.payment}</span>
      <span class="amount">${formatter.format(expense.amount)}</span>
      <span>
        <button class="ghost" data-id="${expense.id}">Delete</button>
      </span>
    `;
    row.querySelector("button").addEventListener("click", () => {
      deleteExpense(expense.id);
    });
    expenseTable.appendChild(row);
  });
}

function getCategoryTotals(filteredExpenses) {
  return filteredExpenses.reduce((totals, expense) => {
    totals[expense.category] = (totals[expense.category] || 0) + expense.amount;
    return totals;
  }, {});
}

function renderSummary(filteredExpenses) {
  const total = filteredExpenses.reduce(
    (sum, expense) => sum + expense.amount,
    0
  );
  const budget = getActiveBudget();
  const remaining = Math.max(budget - total, 0);

  totalSpend.textContent = formatter.format(total);
  transactionCount.textContent = `${filteredExpenses.length} transactions`;
  remainingBudget.textContent = formatter.format(remaining);

  if (budget) {
    const status = total > budget ? "Over budget" : "On track";
    budgetStatus.textContent = `${status} for ${monthFilter.value}`;
  } else {
    budgetStatus.textContent = "Set a budget";
  }

  budgetDisplay.textContent = formatter.format(budget);

  const categoryTotals = getCategoryTotals(filteredExpenses);
  const topEntry = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0];
  if (topEntry) {
    topCategory.textContent = topEntry[0];
    topCategoryAmount.textContent = formatter.format(topEntry[1]);
  } else {
    topCategory.textContent = "-";
    topCategoryAmount.textContent = formatter.format(0);
  }

  renderChart(categoryTotals, total);
}

function renderChart(categoryTotals, total) {
  const ctx = categoryChart.getContext("2d");
  ctx.clearRect(0, 0, categoryChart.width, categoryChart.height);

  const entries = Object.entries(categoryTotals);
  if (!entries.length) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "14px Inter";
    ctx.fillText("Add expenses to see category insights.", 20, 40);
    return;
  }

  const max = Math.max(...entries.map((entry) => entry[1]));
  const chartHeight = categoryChart.height - 60;
  const barWidth = categoryChart.width / entries.length - 24;

  entries.forEach(([category, amount], index) => {
    const barHeight = (amount / max) * chartHeight;
    const x = 24 + index * (barWidth + 24);
    const y = categoryChart.height - barHeight - 30;

    ctx.fillStyle = colors[categories.indexOf(category)] || "#94a3b8";
    ctx.fillRect(x, y, barWidth, barHeight);

    ctx.fillStyle = "#0f172a";
    ctx.font = "12px Inter";
    ctx.fillText(category, x, categoryChart.height - 10);

    ctx.fillStyle = "#64748b";
    ctx.fillText(
      `${Math.round((amount / total) * 100)}%`,
      x,
      y - 8
    );
  });
}

function renderCategoryOptions() {
  categoryFilter.innerHTML = '<option value="">All categories</option>';
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryFilter.appendChild(option);
  });
}

function exportToCsv(filteredExpenses) {
  const headers = ["Date", "Description", "Category", "Payment", "Amount", "Notes"];
  const rows = filteredExpenses.map((expense) => [
    expense.date,
    expense.description,
    expense.category,
    expense.payment,
    expense.amount,
    expense.notes,
  ]);

  const csvContent = [headers, ...rows]
    .map((row) =>
      row
        .map((cell) => `"${String(cell ?? "").replace(/"/g, "\"")}"`)
        .join(",")
    )
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `expenses-${monthFilter.value || "all"}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function seedSampleData() {
  const sample = [
    {
      description: "Morning coffee",
      amount: 6.5,
      category: "Food",
      payment: "Card",
      date: `${defaultMonth}-03`,
      notes: "Cappuccino",
    },
    {
      description: "Train pass",
      amount: 58,
      category: "Transport",
      payment: "Card",
      date: `${defaultMonth}-05`,
      notes: "Monthly ticket",
    },
    {
      description: "Streaming subscription",
      amount: 15.99,
      category: "Entertainment",
      payment: "Card",
      date: `${defaultMonth}-09`,
      notes: "Premium plan",
    },
    {
      description: "Grocery run",
      amount: 92.4,
      category: "Food",
      payment: "Card",
      date: `${defaultMonth}-12`,
      notes: "Weekly groceries",
    },
    {
      description: "Gym membership",
      amount: 42,
      category: "Health",
      payment: "Transfer",
      date: `${defaultMonth}-15`,
      notes: "Monthly fee",
    },
    {
      description: "Home supplies",
      amount: 34.25,
      category: "Shopping",
      payment: "Card",
      date: `${defaultMonth}-18`,
      notes: "Laundry + supplies",
    },
  ];

  expenses = sample.map((entry) => ({
    ...entry,
    id: crypto.randomUUID(),
  }));
  saveExpenses();
  render();
}

function render() {
  renderCategoryOptions();
  const filteredExpenses = filterExpenses();
  renderTable(filteredExpenses);
  renderSummary(filteredExpenses);
}

expenseForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(expenseForm);
  const expense = {
    id: crypto.randomUUID(),
    description: formData.get("description").trim(),
    amount: Number.parseFloat(formData.get("amount")),
    category: formData.get("category"),
    payment: formData.get("payment"),
    date: formData.get("date"),
    notes: formData.get("notes").trim(),
  };
  addExpense(expense);
  expenseForm.reset();
  setTodayDate();
});

monthFilter.addEventListener("change", render);
categoryFilter.addEventListener("change", render);
searchFilter.addEventListener("input", render);

exportCsv.addEventListener("click", () => {
  exportToCsv(filterExpenses());
});

clearAll.addEventListener("click", () => {
  if (confirm("Clear all expenses?")) {
    expenses = [];
    saveExpenses();
    render();
  }
});

seedData.addEventListener("click", seedSampleData);
editBudget.addEventListener("click", openBudgetModal);
closeBudget.addEventListener("click", closeBudgetModal);
saveBudget.addEventListener("click", handleBudgetSave);

budgetModal.addEventListener("click", (event) => {
  if (event.target === budgetModal) {
    closeBudgetModal();
  }
});

setTodayDate();
render();
