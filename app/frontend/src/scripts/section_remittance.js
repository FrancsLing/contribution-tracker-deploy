const people = [];
const formatPeso = amount => "₱" + Number(amount).toLocaleString("en-PH");

function drawMembers() {
  const query = (document.getElementById("memberSearch")?.value || "").toLowerCase();
  const section = document.getElementById("sectionFilter")?.value || "all";
  const statusFilter = document.getElementById("statusFilter")?.value || "all";
  const matchingPeople = people.filter(member =>
    (member[0] + member[1]).toLowerCase().includes(query) &&
    (section === "all" || member[2] === section) &&
    (statusFilter === "all" ||
      (statusFilter === "Late / Missing" ? member[3] < member[4] :
        statusFilter === "Paid" ? member[3] >= member[4] :
          statusFilter === "Unpaid" ? member[3] === 0 :
            member[3] > 0 && member[3] < member[4]))
  );

  document.getElementById("memberRows").innerHTML = matchingPeople.map(member => {
    const status = member[3] >= member[4] ? "Paid" : member[3] === 0 ? "Unpaid" : "Partial";
    const statusClass = status === "Paid" ? "paid" : status === "Unpaid" ? "late" : "unpaid";
    return `<tr><td><strong>${member[0]}</strong><div class="muted">${member[1]}</div></td><td>${member[2]}</td><td>${formatPeso(member[4])}</td><td class="money">${formatPeso(member[3])}</td><td class="money">${formatPeso(member[4] - member[3])}</td><td><span class="status ${statusClass}">${status === "Partial" ? "Kulang / Partial" : status}</span></td><td>—</td></tr>`;
  }).join("") || '<tr><td colspan="7" class="empty">No students match your filters.</td></tr>';
}

drawMembers();
document.getElementById("memberSearch")?.addEventListener("input", drawMembers);
["sectionFilter", "statusFilter", "sortFilter"].forEach(id => {
  document.getElementById(id)?.addEventListener("change", drawMembers);
});
