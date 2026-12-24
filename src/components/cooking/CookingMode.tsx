"use client";

import { useState } from "react";
import Link from "next/link";

interface CookingModeProps {
  title: string;
  category: string;
  prepTimeMinutes: number;
  steps: string[];
  youtubeVideoId?: string | null;
}

export function CookingMode({
  title,
  category,
  prepTimeMinutes,
  steps,
  youtubeVideoId,
}: CookingModeProps) {
  const safeSteps = steps.length > 0 ? steps : ["Follow recipe instructions as prepared."];
  const [currentStep, setCurrentStep] = useState(0);
  const [showVideo, setShowVideo] = useState(true);
  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${title} recipe`
  )}`;

  const isFirst = currentStep === 0;
  const isLast = currentStep === safeSteps.length - 1;

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 text-[#1E242B]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#1E242B] pb-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#1E242B]/70">
            {category} · {prepTimeMinutes} min
          </p>
          <h1 className="text-2xl font-bold">{title}</h1>
        </div>
        <Link
          href="/"
          className="border-2 border-[#1E242B] bg-[#F4F1EA] px-3 py-1.5 text-xs font-bold uppercase hover:bg-[#e5dfd3]"
        >
          Back to Pantry
        </Link>
      </div>

      <section className="border-2 border-[#1E242B] bg-[#F4F1EA] p-5 shadow-[4px_4px_0_#1E242B]">
        <div className="mb-3 flex items-center justify-between text-xs font-bold uppercase tracking-wider">
          <span>
            Step {currentStep + 1} of {safeSteps.length}
          </span>
          <span className="border border-[#1E242B] bg-white px-2 py-0.5">
            {Math.round(((currentStep + 1) / safeSteps.length) * 100)}%
          </span>
        </div>

        <p className="min-h-[6rem] border-2 border-[#1E242B] bg-white p-4 text-base leading-relaxed">
          {safeSteps[currentStep]}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setCurrentStep((s) => Math.max(0, s - 1))}
            disabled={isFirst}
            className="cursor-pointer border-2 border-[#1E242B] bg-white px-4 py-2 text-xs font-bold uppercase hover:bg-[#e5dfd3] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => setCurrentStep((s) => Math.min(safeSteps.length - 1, s + 1))}
            disabled={isLast}
            className="cursor-pointer border-2 border-[#1E242B] bg-[#1F6F43] px-4 py-2 text-xs font-bold uppercase text-white hover:bg-[#185835] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isLast ? "Finished" : "Next Step"}
          </button>
        </div>
      </section>

      <section className="border-2 border-[#1E242B] bg-[#F4F1EA] p-4 shadow-[4px_4px_0_#1E242B]">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider">
            Video Guide
          </h2>
          {youtubeVideoId ? (
            <button
              type="button"
              onClick={() => setShowVideo((v) => !v)}
              className="cursor-pointer border border-[#1E242B] bg-white px-2.5 py-1 text-xs font-bold uppercase hover:bg-[#e5dfd3]"
            >
              {showVideo ? "Hide Video" : "Show Video"}
            </button>
          ) : null}
        </div>

        {youtubeVideoId && showVideo ? (
          <div className="mt-3 aspect-video w-full border-2 border-[#1E242B] bg-black">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${youtubeVideoId}?rel=0`}
              title={`${title} video guide`}
              className="h-full w-full"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        ) : (
          <p className="mt-2 text-sm leading-relaxed text-[#1E242B]/80">
            {youtubeVideoId ? (
              "Video hidden. Click Show Video to bring it back."
            ) : (
              <>
                {"No embedded video for this recipe. "}
                <a
                  href={youtubeSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#1F6F43] underline underline-offset-2"
                >
                  Search YouTube for a guide
                </a>
              </>
            )}
          </p>
        )}
      </section>
    </div>
  );
}
