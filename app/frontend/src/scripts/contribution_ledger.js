const transactions = [];
const formatPeso = amount => "₱" + Math.abs(amount).toLocaleString("en-PH");

function drawLedger() {
  const query = (document.getElementById("ledgerSearch")?.value || "").toLowerCase();
  const type = document.getElementById("ledgerType")?.value || "all";
  const section = document.getElementById("ledgerSection")?.value || "all";
  const filtered = transactions.filter(item =>
    (item[0] + item[3]).toLowerCase().includes(query) &&
    (type === "all" || item[1] === type) &&
    (section === "all" || item[2] === section)
  );

  document.getElementById("ledgerRows").innerHTML = filtered.map(item =>
    `<tr><td><strong>${item[0]}</strong></td><td><span class="status ${item[1] === "Contribution" ? "paid" : "unpaid"}">${item[1]}</span></td><td>${item[2]}</td><td>${item[3]}</td><td>${item[4]}</td><td class="money">${item[5] < 0 ? "−" : ""}${formatPeso(item[5])}</td><td>—</td></tr>`
  ).join("") || '<tr><td colspan="7" class="empty">No transactions found.</td></tr>';
}

drawLedger();
["ledgerSearch", "ledgerType", "ledgerSection"].forEach(id => {
  const element = document.getElementById(id);
  element?.addEventListener(element.tagName === "INPUT" ? "input" : "change", drawLedger);
});
