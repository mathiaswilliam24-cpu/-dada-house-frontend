import { db } from "@/lib/db";
import { ExpensesClient } from "./ExpensesClient";

export const dynamic = "force-dynamic";

export type BusinessExpenseRow = {
  id: string;
  name: string;
  category: string;
  subcategory: string | null;
  amount: number;
  frequency: string;
  isFixed: boolean;
  isDirect: boolean;
  department: string | null;
  location: string | null;
  effectiveDate: Date;
  endDate: Date | null;
  isActive: boolean;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export default async function BusinessExpensesPage() {
  const expenses = await db.businessExpense.findMany({
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  return <ExpensesClient expenses={expenses} />;
}
