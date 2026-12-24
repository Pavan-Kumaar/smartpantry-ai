"use client";

import { useState, type FormEvent } from "react";
import { classifyExpiry } from "@/lib/pantry/expiry";

export interface LoggedLeftover {
  id: string;
  ingredient: string;
  quantity: string;
  expiresAt: string; // YYYY-MM-DD
}

interface LeftoverLoggerProps {
  items: LoggedLeftover[];
  onAddLeftover: (item: Omit<LoggedLeftover, "id">) => Promise<void> | void;
  onRemoveLeftover?: (id: string) => Promise<void> | void;
  onRemixWithLeftovers?: (ingredients: string[]) => void;
}

function defaultExpiryDate(daysAhead = 2): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

export function LeftoverLogger({
  items,
  onAddLeftover,
  onRemoveLeftover,
  onRemixWithLeftovers,
}: LeftoverLoggerProps) {
  const [ingredient, setIngredient] = useState("");
  const [quantity, setQuantity] = useState("1 bowl");
  const [expiresAt, setExpiresAt] = useState(() => defaultExpiryDate(2));
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = ingredient.trim().toLowerCase();
    if (!cleaned) return;

    setIsSaving(true);
    setErrorMsg(null);
    try {
      await onAddLeftover({
        ingredient: cleaned,
        quantity: quantity.trim() || "1 serving",
        expiresAt,
      });
      setIngredient("");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save item.");
    } finally {
      setIsSaving(false);
    }
  }

  const activeIngredients = items
    .filter((i) => classifyExpiry(i.expiresAt).status !== "expired")
    .map((i) => i.ingredient);

  return (
    <section className="border-2 border-[#1E242B] bg-[#F4F1EA] p-4 text-[#1E242B] shadow-[4px_4px_0_#1E242B]">
      <div className="mb-3 flex items-center justify-between border-b-2 border-[#1E242B] pb-2">
        <h2 className="text-sm font-bold uppercase tracking-wider">
          Leftovers & Expiry
        </h2>
        {onRemixWithLeftovers && activeIngredients.length > 0 && (
          <button
            type="button"
            onClick={() => onRemixWithLeftovers(activeIngredients)}
            className="cursor-pointer border-2 border-[#1E242B] bg-[#1F6F43] px-2.5 py-1 text-xs font-bold uppercase text-white hover:bg-[#185835]"
          >
            Remix Now
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mb-3 grid gap-2 sm:grid-cols-4">
        <input
          type="text"
          value={ingredient}
          onChange={(e) => setIngredient(e.target.value)}
          placeholder="Leftover / item..."
          className="border-2 border-[#1E242B] bg-white px-2.5 py-1.5 text-sm sm:col-span-2"
        />
        <input
          type="text"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="Qty"
          className="border-2 border-[#1E242B] bg-white px-2.5 py-1.5 text-sm"
        />
        <input
          type="date"
          value={expiresAt}
          onChange={(e) => setExpiresAt(e.target.value)}
          className="border-2 border-[#1E242B] bg-white px-2.5 py-1.5 text-sm"
        />
        <button
          type="submit"
          disabled={isSaving || !ingredient.trim()}
          className="cursor-pointer border-2 border-[#1E242B] bg-[#C97A16] px-3 py-1.5 text-xs font-bold uppercase text-white hover:bg-[#a96510] disabled:opacity-50 sm:col-span-4"
        >
          {isSaving ? "Saving..." : "Log Leftover"}
        </button>
      </form>

      {errorMsg && (
        <p className="mb-3 border border-[#B43B2A] bg-white px-2 py-1 text-xs text-[#B43B2A]">
          {errorMsg}
        </p>
      )}

      {items.length === 0 ? (
        <p className="text-xs text-[#1E242B]/75">
          No leftovers logged yet. Track items expiring within 3 days to boost
          matching recipes.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {items.map((item) => {
            const { status, daysRemaining } = classifyExpiry(item.expiresAt);
            const badgeStyle =
              status === "expiring-soon"
                ? "bg-[#C97A16] text-white"
                : status === "expired"
                  ? "bg-[#B43B2A] text-white"
                  : "bg-[#1F6F43] text-white";

            const label =
              daysRemaining === null
                ? "No date"
                : daysRemaining < 0
                  ? `Expired ${Math.abs(daysRemaining)}d ago`
                  : daysRemaining === 0
                    ? "Expires today"
                    : `${daysRemaining}d left`;

            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 border border-[#1E242B] bg-white px-2.5 py-1.5 text-xs"
              >
                <div>
                  <span className="font-bold">{item.ingredient}</span>{" "}
                  <span className="text-[#1E242B]/70">({item.quantity})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`border border-[#1E242B] px-1.5 py-0.5 font-bold ${badgeStyle}`}>
                    {label}
                  </span>
                  {onRemoveLeftover && (
                    <button
                      type="button"
                      onClick={() => onRemoveLeftover(item.id)}
                      aria-label={`Remove ${item.ingredient}`}
                      className="cursor-pointer border border-[#1E242B] bg-[#F4F1EA] px-1.5 py-0.5 font-bold hover:bg-[#e5dfd3]"
                    >
                      x
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}