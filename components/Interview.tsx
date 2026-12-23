"use client";

import { useState, useRef, useCallback } from "react";
import Image from "next/image";
import Background from "@/components/Background";
import ResearchForm from "@/components/ResearchForm";
import BriefingCard from "@/components/BriefingCard";
import CopyExport from "@/components/CopyExport";

import { sampleBriefing, sampleCompany } from "@/lib/sample";

export default function Interview({ live }: { live: boolean }) {
  const [briefing, setBriefing] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [accessRequired, setAccessRequired] = useState(live);
  const abortRef = useRef<AbortController | null>(null);

  const handleSubmit = useCallback(
    async (data: {
      company: string;
      role: string;
      contact: string;
      context: string;
      resume: string;
      accessCode: string;
    }) => {
      if (abortRef.current) abortRef.current.abort();
      abortRef.current = new AbortController();

      setIsLoading(true);
      setBriefing("");
      setError("");
      setCompanyName(data.company);

      try {
        const res = await fetch("/api/research", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...data, accessCode: data.accessCode || undefined }),
          signal: abortRef.current.signal,
        });

        if (res.status === 401) {
          setAccessRequired(true);
          throw new Error(
            data.accessCode ? "That access code is not right." : "This tool needs an access code."
          );
        }

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || `Request failed (${res.status})`);
        }

        setAccessRequired(false);

        const reader = res.body?.getReader();
        if (!reader) throw new Error("No response stream");

        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const payload = line.slice(6);
            if (payload === "[DONE]") break;

            try {
              const parsed = JSON.parse(payload);
              if (parsed.error) throw new Error(parsed.error);
              if (parsed.text) {
                setBriefing((prev) => prev + parsed.text);
              }
            } catch (e) {
              if (e instanceof SyntaxError) continue;
              throw e;
            }
          }
        }
      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") return;
        setError(e instanceof Error ? e.message : "Something went wrong");
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return (
    <div className="min-h-full relative">
      <Background />
      <div className="relative z-10 mx-auto max-w-3xl px-5 py-4 sm:px-6 lg:px-8">
        <header className="mb-6 text-center">
          <div className="relative flex justify-center" style={{ marginBottom: '0px' }}>
            {/* Illumination glow behind logo */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: "radial-gradient(ellipse 80% 70% at 50% 50%, rgba(14,165,197,0.14) 0%, rgba(14,165,197,0.05) 40%, transparent 65%)",
              }}
            />
            <div
              className="relative opacity-90"
              style={{
                filter: "drop-shadow(0 0 14px rgba(14,165,197,0.3)) drop-shadow(0 0 40px rgba(14,165,197,0.12))",
              }}
            >
              <Image
                src="/meridian-logo.svg"
                alt="Meridian"
                width={320}
                height={102}
                priority
              />
            </div>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white/95">
            Interview Prep Agent
          </h1>
          <p className="mt-2 text-sm text-zinc-300 leading-relaxed">
            {live ? "Live research uses paid API calls. Inputs go to Anthropic. Leave out sensitive details." : "Sample mode · Fictional company · No API calls"}
          </p>
        </header>

        {!isLoading && (
          <div className="mb-8 text-center">
            <button type="button" className="btn-primary rounded-xl px-6 py-3 text-sm font-semibold"
              onClick={() => {
                setCompanyName(sampleCompany);
                setBriefing(sampleBriefing);
                setError("");
              }}>
              View sample briefing
            </button>
          </div>
        )}

        {live && <div className="mb-10">
          <div className="glass-card rounded-xl p-6 sm:p-8">
            <ResearchForm onSubmit={handleSubmit} isLoading={isLoading} accessRequired={accessRequired} />
          </div>
        </div>}

        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-950/20 p-4 mb-8">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        {(briefing || isLoading) && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white/90">
                {companyName}
              </h2>
              {!isLoading && briefing && (
                <CopyExport content={briefing} companyName={companyName} />
              )}
            </div>
            <BriefingCard content={briefing} isStreaming={isLoading} />
          </div>
        )}
      </div>
    </div>
  );
}
