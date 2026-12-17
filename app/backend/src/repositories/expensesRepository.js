import { requestJsonServer } from "./jsonServerClient.js";

export async function listExpenses() {
  const expenses = await requestJsonServer("/expenses");
  return Array.isArray(expenses) ? expenses : [];
}

export async function createExpense(expense) {
  return requestJsonServer("/expenses", {
    method: "POST",
    body: expense,
  });
}
