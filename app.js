document.addEventListener("DOMContentLoaded", () => {
  if (document.title.includes("Summary")) renderSummary();
  if (document.title.includes("Goals")) renderGoals();

  //Expenses / tracking page
  //Neil added 
  if (document.getElementById("add-income")){
    if (document.getElementById("expenseList")) renderExpenses(); // ← guard
   // your existing expense list
    wireIncomeForm();    // <-- attach Save Income handler
    wireExpenseForm();   
    renderIncomeUI();
    renderExpenseUI(); 
    renderIncomeVsExpense(); 
    
  }
});

//Neil added 
function wireIncomeForm() {
  const btn = document.getElementById("saveIncome");
  if (!btn) return;

  btn.addEventListener("click" , () => {
    const sourceEl = document.getElementById("incomeSource");
    const amountEl = document.getElementById("incomeAmount");
    const dateEl   = document.getElementById("incomeDate");

     const source = (sourceEl.value || "").trim();
    const amount = parseFloat(amountEl.value);
    const date   = dateEl.value;

     if (!source || !amount || !date) {
      alert("Please fill Source, Amount, and Date.");
      return;
    }

     const data = getData();                       // read existing storage
    if (!Array.isArray(data.incomes)) data.incomes = [];
    data.incomes.push({ id: uid(), source, amount, date });
    saveData(data);  

     // clear inputs and re-render UI
    sourceEl.value = "";
    amountEl.value = "";
    dateEl.value = "";
    renderIncomeUI();
    renderIncomeVsExpense();   // ← add this

  })
}

// Neil added this 
function wireExpenseForm() {
  const btn = document.getElementById("saveExpense");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const vendorEl = document.getElementById("expenseVendor");
    const amountEl = document.getElementById("expenseAmount");
    const dateEl   = document.getElementById("expenseDate");

    const vendor = (vendorEl.value || "").trim();
    const amount = parseFloat(amountEl.value);
    const date   = dateEl.value;

    if (!vendor || !amount || !date) {
      alert("Please fill Merchant, Amount, and Date.");
      return;
    }

    const data = getData();
    if (!Array.isArray(data.expenses)) data.expenses = [];
    data.expenses.push({ id: uid(), vendor, amount, date });
    saveData(data);

    vendorEl.value = ""; amountEl.value = ""; dateEl.value = "";
    renderExpenseUI();
    renderIncomeVsExpense(); // keep combined viz synced
  });
}

// —— chart helpers reused for expenses ——
//Neil added 
function groupExpensesByVendor(expenses) {
  const map = {};
  for (const e of expenses) {
    const key = (e.vendor || e.name ||  "Unknown").trim() || "Unknown";
    map[key] = (map[key] || 0) + (+e.amount || 0);
  }
  return Object.entries(map).sort((a,b)=> b[1]-a[1]);
}

//Neil added 
function renderExpenseChart(expenses) {
  const chart = document.getElementById("expenseChart");
  if (!chart) return;
  chart.innerHTML = "";
  if (!expenses.length) { chart.innerHTML = `<p class="meta" style="color:#555">No expenses yet.</p>`; return; }

  const rows = groupExpensesByVendor(expenses);
  const max = rows[0][1] || 1;
  for (const [label, value] of rows) {
    const row = document.createElement("div");
    row.className = "bar-row";
    const pct = Math.max(4, (value / max) * 100);
    row.innerHTML = `
      <div class="bar-label" title="${label}">${label}</div>
      <div class="bar"><span class="expense" style="width:${pct}%"></span></div>
      <div class="bar-value">$${value.toFixed(2)}</div>`;
    chart.appendChild(row);
  }
}

function renderExpenseUI() {
  const data = getData();
  const card = document.getElementById("expenseSummary");
  const sum  = document.getElementById("sumExpense");
  const cnt  = document.getElementById("sumExpenseCount");
  if (!card) return;

  const total = (data.expenses || []).reduce((s,e)=> s + (+e.amount||0), 0);
  card.style.display = "block";
  sum.textContent = `$${total.toFixed(2)}`;
  cnt.textContent = String((data.expenses || []).length);
  renderExpenseChart(data.expenses || []);
}

function groupIncomeBySource(incomes) {
  const map = {};
  for (const i of incomes) {
    const key = (i.source || "Unknown").trim() || "Unknown";
    map[key] = (map[key] || 0) + (+i.amount || 0);
  }
  // Return sorted [label, value] pairs
  return Object.entries(map).sort((a,b) => b[1] - a[1]);
}

function renderIncomeChart(incomes) {
  const chart = document.getElementById("incomeChart");
  if (!chart) return;

  chart.innerHTML = "";
  if (!incomes.length) {
    chart.innerHTML = `<p class="meta" style="color:#555">No income yet.</p>`;
    return;
  }

  const rows = groupIncomeBySource(incomes);
  const max = rows[0][1] || 1;

  for (const [label, value] of rows) {
    const row = document.createElement("div");
    row.className = "bar-row";
    const pct = Math.max(4, (value / max) * 100); // min 4% so tiny values still visible
    row.innerHTML = `
      <div class="bar-label" title="${label}">${label}</div>
      <div class="bar"><span class="income" style="width:${pct}%"></span></div>
      <div class="bar-value">$${value.toFixed(2)}</div>
    `;
    chart.appendChild(row);
  }
}

// helpers
function uid(){ return Math.random().toString(36).slice(2,10); }

//Neil Added this 
function renderIncomeUI() {
  const data = getData();
  const sumCard = document.getElementById("incomeSummary");
  const inlineChart = document.getElementById("inlineIncomeChart") || document.getElementById("incomeChart");
  const sumIncome = document.getElementById("sumIncome");
  const sumCount = document.getElementById("sumCount");
  if (!sumCard) return;

  // Calculate totals
  const total = (data.incomes || []).reduce((s, i) => s + (+i.amount || 0), 0);
  sumCard.style.display = "block";
  sumIncome.textContent = `$${total.toFixed(2)}`;
  sumCount.textContent = String((data.incomes || []).length);

  // Only show chart — no income list
  renderIncomeChart( data.incomes || []);
  inlineChart.classList.add("show");
}

//Neil added 
function renderIncomeVsExpense() {
  const data = getData();
  const inc = (data.incomes  || []).reduce((s,i)=> s + (+i.amount||0), 0);
  const exp = (data.expenses || []).reduce((s,e)=> s + (+e.amount||0), 0);
  const max = Math.max(inc, exp, 1);

  const card = document.getElementById("combinedSummary");
  const el   = document.getElementById("combinedChart");
  const net  = document.getElementById("netValue");
  if (!card || !el) return;

  card.style.display = "block";
  el.innerHTML = `
    <div class="bar-row">
      <div class="bar-label">Income</div>
      <div class="bar"><span class="income"  style="width:${(inc/max)*100}%"></span></div>
      <div class="bar-value">$${inc.toFixed(2)}</div>
    </div>
    <div class="bar-row">
      <div class="bar-label">Expenses</div>
      <div class="bar"><span class="expense" style="width:${(exp/max)*100}%"></span></div>
      <div class="bar-value">$${exp.toFixed(2)}</div>
    </div>
  `;
  const netVal = inc - exp;
  net.textContent = `${netVal < 0 ? "-$" + Math.abs(netVal).toFixed(2) : "$" + netVal.toFixed(2)}`;
}

function getData() {
  const defaultData = {
    totalBudget: 5000,
    expenses: [{ vendor: "Groceries", amount: 300 }, { vendor: "Internet", amount: 50 }],
    incomes: [], // <-- important
    goals: [
      { name: "Emergency Fund", target: 1000, current: 250 },
      { name: "Vacation", target: 1500, current: 400 }
    ]
  };
  return JSON.parse(localStorage.getItem("budgetData")) || defaultData;
}

function saveData(data) {
  localStorage.setItem("budgetData", JSON.stringify(data));
}

function renderExpenses() {
  const data = getData();
  const list = document.getElementById("expenseList");
  list.innerHTML = "";
  data.expenses.forEach(e => {
    const label = e.vendor || e.name || "Unknown";  
    const li = document.createElement("li");
    li.textContent = `${label}: $${(+e.amount).toFixed(2)}`;
    list.appendChild(li);
  });
}

function renderGoals() {
  const data = getData();
  const list = document.getElementById("goalList");
  list.innerHTML = "";
  data.goals.forEach(g => {
    const li = document.createElement("li");
    li.innerHTML = `<strong>${g.name}</strong><br>
    <progress value="${g.current}" max="${g.target}"></progress>
    <p>${((g.current/g.target)*100).toFixed(1)}% of $${g.target}</p>`;
    list.appendChild(li);
  });
}

function renderSummary() {
  const data = getData();
  const totalSpent = data.expenses.reduce((s,e)=>s+e.amount,0);
  const remaining = data.totalBudget - totalSpent;
  const content = document.getElementById("summaryContent");
  content.innerHTML = `
    <p><strong>Total Budget:</strong> $${data.totalBudget}</p>
    <p><strong>Total Spent:</strong> $${totalSpent}</p>
    <p><strong>Remaining:</strong> $${remaining}</p>`;
}
