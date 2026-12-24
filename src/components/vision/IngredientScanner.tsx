"use client";

import { useState, useRef, type KeyboardEvent, type ChangeEvent } from "react";
import { compressImageFile } from "./compressImage";
import type { MealIntent } from "@/types/pantry-ui";

const QUICK_STAPLES = [
  "boneless chicken",
  "thick yogurt",
  "garam masala",
  "lettuce",
  "tomato",
  "onion",
  "garlic",
  "egg",
];

const INTENT_OPTIONS: Array<{ value: MealIntent; label: string }> = [
  { value: "any", label: "Any Meal" },
  { value: "salad", label: "Salad" },
  { value: "curry", label: "Curry" },
  { value: "quick-dinner", label: "Quick Dinner (<=30m)" },
  { value: "leftover-remix", label: "Leftover Remix" },
];

interface IngredientScannerProps {
  ingredients: string[];
  onChangeIngredients: (items: string[]) => void;
  intent: MealIntent;
  onChangeIntent: (intent: MealIntent) => void;
  onSearch: () => void;
  isSearching?: boolean;
  onClassifyImage?: (dataUrl: string) => Promise<string[]>;
}

export function IngredientScanner({
  ingredients,
  onChangeIngredients,
  intent,
  onChangeIntent,
  onSearch,
  isSearching = false,
  onClassifyImage,
}: IngredientScannerProps) {
  const [inputValue, setInputValue] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanNote, setScanNote] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function addIngredient(raw: string) {
    const cleaned = raw.trim().toLowerCase();
    if (!cleaned || ingredients.includes(cleaned)) return;
    onChangeIngredients([...ingredients, cleaned]);
  }

  function removeIngredient(target: string) {
    onChangeIngredients(ingredients.filter((item) => item !== target));
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      addIngredient(inputValue);
      setInputValue("");
    }
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    setScanNote("Compressing image in browser...");

    try {
      const compressed = await compressImageFile(file, 640, 0.8);
      setPreviewUrl(compressed.dataUrl);

      if (onClassifyImage) {
        setScanNote("Running local ingredient detection...");
        const detected = await onClassifyImage(compressed.dataUrl);
        if (detected.length > 0) {
          const merged = Array.from(
            new Set([...ingredients, ...detected.map((d) => d.trim().toLowerCase())])
          );
          onChangeIngredients(merged);
          setScanNote(`Added ${detected.length} detected item(s). Edit chips below.`);
        } else {
          setScanNote("No items detected—add ingredients manually below.");
        }
      } else {
        setScanNote(
          `Image compressed (${compressed.width}x${compressed.height}). Connect browser ML to auto-tag.`
        );
      }
    } catch (err) {
      setScanNote(err instanceof Error ? err.message : "Could not process image.");
    } finally {
      setIsScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <section className="border-2 border-[#1E242B] bg-[#F4F1EA] p-4 text-[#1E242B] shadow-[4px_4px_0_#1E242B]">
      <div className="mb-3 flex items-center justify-between border-b-2 border-[#1E242B] pb-2">
        <h2 className="text-sm font-bold uppercase tracking-wider">
          Pantry Input
        </h2>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isScanning}
          className="cursor-pointer border-2 border-[#1E242B] bg-[#C97A16] px-3 py-1 text-xs font-bold uppercase text-white transition-colors hover:bg-[#a96510] disabled:opacity-50"
        >
          {isScanning ? "Scanning..." : "Upload Photo"}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {previewUrl && (
        <div className="mb-3 flex items-center gap-3 border border-[#1E242B] bg-white p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Compressed ingredient upload"
            className="h-14 w-14 border border-[#1E242B] object-cover"
          />
          <p className="text-xs font-medium">{scanNote}</p>
        </div>
      )}

      {!previewUrl && scanNote && (
        <p className="mb-3 border border-[#B43B2A] bg-white px-2 py-1 text-xs text-[#B43B2A]">
          {scanNote}
        </p>
      )}

      <div className="mb-3 flex gap-2">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type an ingredient and press Enter..."
          className="flex-1 border-2 border-[#1E242B] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#C97A16]"
        />
        <button
          type="button"
          onClick={() => {
            addIngredient(inputValue);
            setInputValue("");
          }}
          className="cursor-pointer border-2 border-[#1E242B] bg-white px-3 py-2 text-xs font-bold uppercase hover:bg-[#e5dfd3]"
        >
          Add
        </button>
      </div>

      <div className="mb-3">
        <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#1E242B]/70">
          Quick Staples
        </p>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_STAPLES.map((staple) => (
            <button
              key={staple}
              type="button"
              onClick={() => addIngredient(staple)}
              className="cursor-pointer border border-[#1E242B] bg-white px-2 py-1 text-xs hover:bg-[#e5dfd3]"
            >
              + {staple}
            </button>
          ))}
        </div>
      </div>

      {ingredients.length > 0 && (
        <div className="mb-3">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#1E242B]/70">
            Selected ({ingredients.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {ingredients.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 border border-[#1E242B] bg-[#1F6F43] px-2 py-1 text-xs font-medium text-white"
              >
                {item}
                <button
                  type="button"
                  onClick={() => removeIngredient(item)}
                  aria-label={`Remove ${item}`}
                  className="cursor-pointer font-bold hover:text-[#F4F1EA]"
                >
                  x
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <select
          value={intent}
          onChange={(e) => onChangeIntent(e.target.value as MealIntent)}
          className="border-2 border-[#1E242B] bg-white px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#C97A16]"
        >
          {INTENT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={onSearch}
          disabled={isSearching || ingredients.length === 0}
          className="flex-1 cursor-pointer border-2 border-[#1E242B] bg-[#1E242B] px-4 py-2 text-sm font-bold uppercase tracking-wider text-[#F4F1EA] transition-colors hover:bg-[#333c47] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSearching ? "Matching..." : "Find Recipes"}
        </button>
      </div>
    </section>
  );
}