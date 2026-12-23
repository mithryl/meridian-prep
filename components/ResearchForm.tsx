"use client";

import { useState } from "react";

export interface FormData {
  company: string;
  role: string;
  contact: string;
  context: string;
  resume: string;
  accessCode: string;
}

interface ResearchFormProps {
  onSubmit: (data: FormData) => void;
  isLoading: boolean;
  /** Shown after the API answers 401. Entered once per browser; the server sets a cookie after. */
  accessRequired?: boolean;
}

const GOAL_OPTIONS = [
  "Interview prep",
  "Company research (considering applying)",
  "Offer evaluation",
];

export default function ResearchForm({ onSubmit, isLoading, accessRequired = false }: ResearchFormProps) {
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [contact, setContact] = useState("");
  const [goal, setGoal] = useState("");
  const [resume, setResume] = useState("");
  const [accessCode, setAccessCode] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!company.trim()) return;
    if (accessRequired && !accessCode.trim()) return;
    onSubmit({ company, role, contact, context: goal, resume: resume.trim(), accessCode: accessCode.trim() });
  }

  const inputClass =
    "w-full rounded-lg border border-white/[0.07] bg-white/[0.03] px-4 py-2.5 text-zinc-200 placeholder:text-zinc-600 focus:border-[var(--accent)]/40 focus:outline-none focus:ring-1 focus:ring-[var(--accent)]/20 transition-all duration-200";

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-5">
      <div>
        <label htmlFor="company" className="block text-sm font-medium text-zinc-400 mb-1.5">
          Company name
        </label>
        <input
          id="company"
          type="text"
          required
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="e.g. Example Studio"
          className={inputClass}
          disabled={isLoading}
        />
      </div>

      <div>
        <label htmlFor="role" className="block text-sm font-medium text-zinc-400 mb-1.5">
          Role / job title{" "}
          <span className="text-zinc-600 font-normal">(optional but recommended)</span>
        </label>
        <input
          id="role"
          type="text"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder="e.g. Senior Product Manager, Staff Engineer, Director of Marketing"
          className={inputClass}
          disabled={isLoading}
        />
      </div>

      <div>
        <label htmlFor="contact" className="block text-sm font-medium text-zinc-400 mb-1.5">
          Interviewer / contact{" "}
          <span className="text-zinc-600 font-normal">(optional)</span>
        </label>
        <input
          id="contact"
          type="text"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder="e.g. VP of Engineering"
          className={inputClass}
          disabled={isLoading}
        />
      </div>

      <div>
        <label htmlFor="goal" className="block text-sm font-medium text-zinc-400 mb-1.5">
          Goal{" "}
          <span className="text-zinc-600 font-normal">(optional)</span>
        </label>
        <select
          id="goal"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          className={`${inputClass} appearance-none`}
          disabled={isLoading}
        >
          <option value="" className="bg-zinc-900 text-zinc-500">Select...</option>
          {GOAL_OPTIONS.map((opt) => (
            <option key={opt} value={opt} className="bg-zinc-900 text-zinc-200">
              {opt}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="resume" className="block text-sm font-medium text-zinc-400 mb-1.5">
          Your experience / resume{" "}
          <span className="text-zinc-600 font-normal">(optional)</span>
        </label>
        <textarea
          id="resume"
          value={resume}
          onChange={(e) => setResume(e.target.value)}
          placeholder="Paste your resume, key experience, or a brief summary of your background..."
          rows={5}
          className={`${inputClass} resize-y`}
          disabled={isLoading}
        />
        <p className="mt-1.5 text-xs text-zinc-600">
          Helps tailor talking points and identify how your background maps to what they need.
        </p>
      </div>

      {accessRequired && (
        <div className="border-t border-white/[0.07] pt-5">
          <label htmlFor="accessCode" className="block text-sm font-medium text-zinc-400 mb-1.5">
            Access code
          </label>
          <input
            id="accessCode"
            type="password"
            autoComplete="off"
            value={accessCode}
            onChange={(e) => setAccessCode(e.target.value)}
            placeholder="Enter the code you were given"
            className={inputClass}
            disabled={isLoading}
          />
          <p className="mt-1.5 text-xs text-zinc-600">
            This tool is private. You only need to enter the code once per browser.
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={isLoading || !company.trim() || (accessRequired && !accessCode.trim())}
        className="btn-primary w-full rounded-lg px-4 py-3 text-sm font-semibold text-white tracking-wide focus:outline-none disabled:opacity-30 disabled:cursor-not-allowed"
      >
        {isLoading ? "Researching..." : "Generate Briefing"}
      </button>
    </form>
  );
}
