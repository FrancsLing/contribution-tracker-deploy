import * as expensesRepository from "../repositories/expensesRepository.js";
import { generateId } from "../utils/crypto.js";

export async function listExpenses({
  search = "",
  purpose = "",
  section = "",
  dateFrom = "",
  dateTo = "",
} = {}) {
  const expenses = await expensesRepository.listExpenses();
  const normalizedSearch = search.toLowerCase();

  return expenses.filter(item => {
    if (normalizedSearch) {
      const text = `${item.title || ""} ${item.purpose || ""} ${item.proofLabel || ""}`.toLowerCase();
      if (!text.includes(normalizedSearch)) return false;
    }
    if (purpose && purpose !== "all" && item.purpose !== purpose) return false;
    if (section && section !== "all" && item.section !== section) return false;
    const itemDate = String(item.date || "").slice(0, 10);
    if (dateFrom && (!itemDate || itemDate < dateFrom)) return false;
    if (dateTo && (!itemDate || itemDate > dateTo)) return false;
    return true;
  });
}

export async function createExpense({
  title,
  purpose,
  section,
  amount,
  date,
  proofLabel,
  proofUrl,
  proofType,
}) {
  return expensesRepository.createExpense({
    id: generateId("exp"),
    title,
    purpose,
    section,
    date,
    amount,
    proofUrl,
    proofType,
    proofLabel,
  });
}
