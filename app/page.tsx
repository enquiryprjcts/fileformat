"use client";

import { useState, useRef } from "react";

interface FormData {
  email: string;
  password: string;
  subject: string;
  message: string;
}

interface FormErrors {
  email?: string;
  password?: string;
  subject?: string;
}

type SubmitStatus = "idle" | "loading" | "success" | "error";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EnquiryFormPage() {
  const [formData, setFormData] = useState<FormData>({
    email: "",
    password: "",
    subject: "General Enquiry",
    message: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [attemptCount, setAttemptCount] = useState(0);

  const isSubmittingRef = useRef(false);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  function validate(): FormErrors {
    const next: FormErrors = {};

    if (!formData.email.trim()) {
      next.email = "Email address is required.";
    } else if (!EMAIL_REGEX.test(formData.email.trim())) {
      next.email = "Latest News.";
    }

    if (!formData.password) {
      next.password = "Password is required.";
    }

    if (!formData.subject) {
      next.subject = "Please select a subject.";
    }

    return next;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (isSubmittingRef.current) return; // blocks accidental double submission

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    isSubmittingRef.current = true;
    setStatus("loading");
    setErrorMessage("");

    try {
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result: { ok: boolean; error?: string } = await response.json();

      if (!response.ok || !result.ok) {
        throw new Error(result.error || "Something went wrong. Please try again.");
      }

      setStatus("success");
      setAttemptCount((prev) => prev + 1);
      setFormData({
        email: "",
        password: "",
        subject: "General Enquiry",
        message: "",
      });
    } catch (err) {
      setStatus("error");
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "We couldn't submit your enquiry. Please check your connection and try again."
      );
    } finally {
      isSubmittingRef.current = false;
    }
  }

  const isLoading = status === "loading";

  return (
    <main className="min-h-screen bg-[#EAF0F7] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-lg shadow-gray-100 p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">
              Employee Central
            </h1>
            <p className="mt-2 text-sm text-gray-500 leading-relaxed">
              Latest News.
            </p>
          </div>

          {status === "success" && (
            <div
              role="status"
              className="mb-6 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700"
            >
              {attemptCount < 4 ? (
  <span className="text-red-600 font-medium">
   Please review your information and confirm it is accurate before continuing.
  </span>
) : (
  <span className="text-green-600 font-medium">
    Submission successful! Your enquiry has been received.
  </span>
)}
            </div>
          )}

          {status === "error" && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {errorMessage}
            </div>
          )}

          <form
  onSubmit={handleSubmit}
  noValidate
  className="space-y-5 bg-white p-6 sm:p-8 rounded-2xl shadow-lg border border-gray-200"
>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
                Email Address <span className="text-blue-600">*</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                disabled={isLoading}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "email-error" : undefined}
                placeholder="you@example.com"
                className={`w-full rounded-xl border px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:ring-2 disabled:bg-gray-50 disabled:text-gray-400 ${
                  errors.email
                    ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                    : "border-gray-300 focus:border-blue-500 focus:ring-blue-100"
                }`}
              />
              {errors.email && (
                <p id="email-error" className="mt-1.5 text-xs text-red-600">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1.5">
                Password <span className="text-blue-600">*</span>
              </label>
              <input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                disabled={isLoading}
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? "password-error" : undefined}
                placeholder="••••••••"
                className={`w-full rounded-xl border px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:ring-2 disabled:bg-gray-50 disabled:text-gray-400 ${
                  errors.password
                    ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                    : "border-gray-300 focus:border-blue-500 focus:ring-blue-100"
                }`}
              />
              {errors.password && (
                <p id="password-error" className="mt-1.5 text-xs text-red-600">
                  {errors.password}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-1.5">
                Subject <span className="text-blue-600">*</span>
              </label>
              <select
                id="subject"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                disabled={isLoading}
                className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50 disabled:text-gray-400"
              >
                <option value="General Enquiry">General Enquiry</option>
              </select>
            </div>

          

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#172F4D] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#243F60] focus:outline-none focus:ring-2 focus:ring-[#AAB8C8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading && (
                <svg className="h-4 w-4 animate-spin text-white" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
              )}
              {isLoading ? "Submitting..." : "View Update"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}