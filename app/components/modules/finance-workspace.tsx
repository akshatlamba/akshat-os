"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { AlertTriangle, Plus, Trash2, Wallet } from "lucide-react";
import { useOsStore } from "@/app/lib/os-store";
import { formatInr, formatShortDate, toIsoDate } from "@/app/lib/date-utils";
import type {
  ExpenseCategory,
  FinanceTransaction,
  IncomeCategory,
} from "@/app/types/os";
import {
  EmptyState,
  ModalDialog,
  PageHero,
  ProgressBar,
  StatTile,
} from "../ui/glass-primitives";

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Food & Mess",
  "Gym & Nutrition",
  "Books & Tech",
  "Transit & Commute",
  "Unnecessary / Impulse",
  "Other",
];

const INCOME_CATEGORIES: IncomeCategory[] = [
  "Pocket Money / Allowance",
  "Stipend / Freelance",
  "Other",
];

export default function FinanceWorkspace() {
  const { state, updateState } = useOsStore();
  const [txModal, setTxModal] = useState(false);
  const [goalModal, setGoalModal] = useState(false);

  const [txType, setTxType] = useState<"expense" | "income">("expense");
  const [txTitle, setTxTitle] = useState("");
  const [txAmount, setTxAmount] = useState("");
  const [txCategory, setTxCategory] = useState<string>("Food & Mess");
  const [txDate, setTxDate] = useState("");
  const [txUnnecessary, setTxUnnecessary] = useState(false);

  const [sgTitle, setSgTitle] = useState("");
  const [sgTarget, setSgTarget] = useState("");
  const [budgetDraft, setBudgetDraft] = useState(
    String(state.financeConfig.monthlyBudget)
  );

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => toIsoDate(new Date()),
    () => ""
  );
  const monthPrefix = todayIso ? todayIso.slice(0, 7) : "";

  const monthTransactions = useMemo(
    () =>
      state.transactions.filter(
        (t) => !monthPrefix || t.date.startsWith(monthPrefix)
      ),
    [state.transactions, monthPrefix]
  );

  const monthlySpent = monthTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const monthlyIncome = monthTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const unnecessarySpent = monthTransactions
    .filter(
      (t) =>
        t.type === "expense" &&
        (t.unnecessary || t.category === "Unnecessary / Impulse")
    )
    .reduce((sum, t) => sum + t.amount, 0);

  const unnecessaryPct = monthlySpent
    ? Math.round((unnecessarySpent / monthlySpent) * 100)
    : 0;

  const budgetRemaining = state.financeConfig.monthlyBudget - monthlySpent;
  const netCashflow = monthlyIncome - monthlySpent;

  const categoryTotals = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of EXPENSE_CATEGORIES) map[c] = 0;
    for (const t of monthTransactions) {
      if (t.type === "expense") {
        map[t.category] = (map[t.category] ?? 0) + t.amount;
      }
    }
    return map;
  }, [monthTransactions]);

  function addTransaction(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(txAmount);
    if (!txTitle.trim() || !amt || amt <= 0) return;
    const entry: FinanceTransaction = {
      id: crypto.randomUUID(),
      type: txType,
      title: txTitle.trim(),
      amount: amt,
      category: txCategory as ExpenseCategory | IncomeCategory,
      date: txDate || todayIso,
      unnecessary:
        txType === "expense" &&
        (txUnnecessary || txCategory === "Unnecessary / Impulse"),
    };
    updateState((prev) => ({
      ...prev,
      transactions: [entry, ...prev.transactions],
    }));
    setTxTitle("");
    setTxAmount("");
    setTxUnnecessary(false);
    setTxModal(false);
  }

  function addSavingsGoal(e: React.FormEvent) {
    e.preventDefault();
    const target = Number(sgTarget);
    if (!sgTitle.trim() || !target || target <= 0) return;
    updateState((prev) => ({
      ...prev,
      savingsGoals: [
        ...prev.savingsGoals,
        {
          id: crypto.randomUUID(),
          title: sgTitle.trim(),
          currentAmount: 0,
          targetAmount: target,
        },
      ],
    }));
    setSgTitle("");
    setSgTarget("");
    setGoalModal(false);
  }

  function adjustSavingsGoal(id: string, delta: number) {
    updateState((prev) => ({
      ...prev,
      savingsGoals: prev.savingsGoals.map((g) =>
        g.id === id
          ? { ...g, currentAmount: Math.max(0, g.currentAmount + delta) }
          : g
      ),
    }));
  }

  return (
    <div className="animate-enter pb-10">
      <PageHero
        title="Finance"
        description="Student budget discipline in INR (₹). Make every unnecessary rupee visible and build toward financial independence."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setGoalModal(true)}
              className="rounded-full border border-[#D4D4CE]/60 bg-[#F1F1EE] px-4 py-2 text-xs font-semibold text-[#111111]"
            >
              + Savings Goal
            </button>
            <button
              type="button"
              onClick={() => setTxModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-5 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#2A2A2A]"
            >
              <Plus size={15} /> Log Expense / Income
            </button>
          </div>
        }
      />

      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Available Budget"
          value={formatInr(budgetRemaining)}
          sublabel={`Monthly cap: ${formatInr(state.financeConfig.monthlyBudget)}`}
          tone={budgetRemaining < 0 ? "error" : "tertiary"}
        />
        <StatTile label="Monthly Spending" value={formatInr(monthlySpent)} />
        <StatTile
          label="Monthly Income"
          value={formatInr(monthlyIncome)}
          sublabel={`Net: ${formatInr(netCashflow)}`}
          tone="primary"
        />
        <StatTile
          label="Unnecessary Spend"
          value={formatInr(unnecessarySpent)}
          sublabel={`${unnecessaryPct}% of monthly spend`}
          tone={unnecessarySpent > 0 ? "error" : "secondary"}
        />
      </section>

      {unnecessarySpent > 0 && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-[#DC2626]/40 bg-[#FEE2E2]/25 px-5 py-3.5 text-xs text-[#991B1B]">
          <AlertTriangle size={18} className="shrink-0 text-[#DC2626]" />
          <p>
            <strong>Leakage Alert:</strong> You have spent{" "}
            <span className="font-mono font-bold">
              {formatInr(unnecessarySpent)}
            </span>{" "}
            ({unnecessaryPct}% of this month&apos;s outflow) on flagged
            unnecessary or impulse items. Cut leaks to accelerate savings.
          </p>
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Category Breakdown */}
        <article className="glass-card space-y-4 p-6 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-[#111111]">
              Category Breakdown & Limits
            </h2>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={budgetDraft}
                onChange={(e) => setBudgetDraft(e.target.value)}
                aria-label="Monthly budget INR"
                className="w-24 rounded-lg border border-[#D4D4CE]/60 bg-[#F1F1EE] px-2.5 py-1 font-mono text-xs text-[#111111]"
              />
              <button
                type="button"
                onClick={() =>
                  updateState((prev) => ({
                    ...prev,
                    financeConfig: {
                      ...prev.financeConfig,
                      monthlyBudget: Math.max(0, Number(budgetDraft) || 0),
                    },
                  }))
                }
                className="rounded-lg bg-[#E5E5E0] px-3 py-1 text-xs font-semibold text-[#111111]"
              >
                Set Cap
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {EXPENSE_CATEGORIES.map((cat) => {
              const spent = categoryTotals[cat] ?? 0;
              const limit = state.financeConfig.categoryLimits[cat] ?? 1000;
              const pct = limit ? Math.round((spent / limit) * 100) : 0;
              const isLeak = cat === "Unnecessary / Impulse" && spent > 0;
              return (
                <div key={cat}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className={isLeak ? "font-semibold text-[#DC2626]" : "text-[#111111]"}>
                      {cat}
                    </span>
                    <span className="font-mono text-[#5F5F5F]">
                      {formatInr(spent)} / {formatInr(limit)}
                    </span>
                  </div>
                  <ProgressBar
                    percent={pct}
                    tone={pct > 100 || isLeak ? "error" : pct > 80 ? "tertiary" : "primary"}
                  />
                </div>
              );
            })}
          </div>
        </article>

        {/* Savings Goals */}
        <article className="glass-card space-y-4 p-6 lg:col-span-6">
          <h2 className="text-lg font-semibold text-[#111111]">Savings Goals</h2>
          {state.savingsGoals.map((goal) => {
            const pct = goal.targetAmount
              ? Math.round((goal.currentAmount / goal.targetAmount) * 100)
              : 0;
            return (
              <div key={goal.id} className="glass-subcard space-y-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#111111]">
                    {goal.title}
                  </span>
                  <span className="font-mono text-xs text-[#111111]">
                    {formatInr(goal.currentAmount)} / {formatInr(goal.targetAmount)}
                  </span>
                </div>
                <ProgressBar percent={pct} />
                <div className="flex items-center justify-between pt-1">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => adjustSavingsGoal(goal.id, 500)}
                      className="rounded-full bg-[#E8EFF7] px-3 py-1 font-mono text-[11px] text-[#1E3A5F]"
                    >
                      +₹500
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustSavingsGoal(goal.id, -500)}
                      className="rounded-full bg-[#E5E5E0] px-3 py-1 font-mono text-[11px] text-[#5F5F5F]"
                    >
                      -₹500
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        savingsGoals: prev.savingsGoals.filter(
                          (x) => x.id !== goal.id
                        ),
                      }))
                    }
                    aria-label="Delete savings goal"
                    className="text-[#7B7B7B] hover:text-[#DC2626]"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </article>
      </div>

      {/* Ledger */}
      <article className="glass-card p-6">
        <h2 className="mb-4 text-lg font-semibold text-[#111111]">
          Transaction Ledger
        </h2>
        {state.transactions.length === 0 ? (
          <EmptyState
            icon={<Wallet size={28} />}
            title="No expenses or income logged yet"
            description="Record every rupee you spend or earn. Flag impulse purchases so they stand out."
            action={
              <button
                type="button"
                onClick={() => setTxModal(true)}
                className="rounded-full bg-[#111111] px-4 py-2 text-xs font-bold text-[#FFFFFF]"
              >
                + Log Transaction
              </button>
            }
          />
        ) : (
          <ul className="space-y-2">
            {state.transactions.map((t) => (
              <li
                key={t.id}
                className="glass-subcard flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-medium text-[#111111]">
                      {t.title}
                    </p>
                    {t.unnecessary && (
                      <span className="rounded-full bg-[#FEE2E2]/80 px-2 py-0.5 text-[10px] font-semibold text-[#991B1B]">
                        Unnecessary
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-xs text-[#7B7B7B]">
                    {formatShortDate(t.date)} · {t.category}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums ${
                      t.type === "income"
                        ? "text-[#111111]"
                        : t.unnecessary
                          ? "text-[#DC2626]"
                          : "text-[#B45309]"
                    }`}
                  >
                    {t.type === "income" ? "+" : "-"}
                    {formatInr(t.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        transactions: prev.transactions.filter(
                          (x) => x.id !== t.id
                        ),
                      }))
                    }
                    aria-label="Delete transaction"
                    className="text-[#7B7B7B] hover:text-[#DC2626]"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </article>

      <ModalDialog
        open={txModal}
        onClose={() => setTxModal(false)}
        title="Log Transaction (₹)"
      >
        <form onSubmit={addTransaction} className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-2">
            {(["expense", "income"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setTxType(mode);
                  setTxCategory(
                    mode === "expense" ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0]
                  );
                }}
                className={`rounded-xl py-2 text-xs font-bold capitalize ${
                  txType === mode
                    ? "bg-[#111111] text-[#FFFFFF]"
                    : "bg-[#F1F1EE] text-[#5F5F5F]"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <input
            required
            value={txTitle}
            onChange={(e) => setTxTitle(e.target.value)}
            placeholder={
              txType === "expense"
                ? "e.g., Mess meal / Oats / Late-night snacks"
                : "e.g., Monthly allowance / Freelance gig"
            }
            className="rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2 text-sm text-[#111111]"
          />

          <div className="grid grid-cols-2 gap-3">
            <input
              required
              type="number"
              min={1}
              value={txAmount}
              onChange={(e) => setTxAmount(e.target.value)}
              placeholder="Amount (₹)"
              className="rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-2 font-mono text-xs text-[#111111]"
            />
            <select
              value={txCategory}
              onChange={(e) => setTxCategory(e.target.value)}
              className="rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-2 text-xs text-[#111111]"
            >
              {(txType === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </select>
          </div>

          <input
            type="date"
            value={txDate || todayIso}
            onChange={(e) => setTxDate(e.target.value)}
            className="rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3 py-2 font-mono text-xs text-[#111111]"
          />

          {txType === "expense" && (
            <label className="flex items-center gap-2 text-xs text-[#DC2626]">
              <input
                type="checkbox"
                checked={txUnnecessary}
                onChange={(e) => setTxUnnecessary(e.target.checked)}
                className="rounded border-[#D4D4CE] bg-[#F1F1EE] text-[#DC2626]"
              />
              Flag as unnecessary / impulse spending
            </label>
          )}

          <button
            type="submit"
            className="rounded-full bg-[#111111] px-5 py-2 text-xs font-bold text-[#FFFFFF]"
          >
            Save Transaction
          </button>
        </form>
      </ModalDialog>

      <ModalDialog
        open={goalModal}
        onClose={() => setGoalModal(false)}
        title="Add Savings Goal"
      >
        <form onSubmit={addSavingsGoal} className="flex flex-col gap-3">
          <input
            required
            value={sgTitle}
            onChange={(e) => setSgTitle(e.target.value)}
            placeholder="Goal title (e.g., Laptop RAM / Emergency Fund)"
            className="rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2 text-sm text-[#111111]"
          />
          <input
            required
            type="number"
            min={100}
            value={sgTarget}
            onChange={(e) => setSgTarget(e.target.value)}
            placeholder="Target amount (₹)"
            className="rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2 font-mono text-xs text-[#111111]"
          />
          <button
            type="submit"
            className="rounded-full bg-[#111111] px-5 py-2 text-xs font-bold text-[#FFFFFF]"
          >
            Create Goal
          </button>
        </form>
      </ModalDialog>
    </div>
  );
}
