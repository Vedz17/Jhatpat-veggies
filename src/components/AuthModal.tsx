"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, Lock, Phone, RotateCcw, Sparkles, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { cn } from "@/lib/utils";

export function AuthModal() {
  const { isAuthModalOpen, setIsAuthModalOpen, completeLogin } = useStore();

  const [step, setStep] = useState<"PHONE" | "OTP">("PHONE");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [challengeToken, setChallengeToken] = useState("");
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setTimeout(() => setResendTimer((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [resendTimer]);

  if (!isAuthModalOpen) return null;

  const resetAndClose = () => {
    setStep("PHONE");
    setError(null);
    setOtpDigits(["", "", "", "", "", ""]);
    setDemoOtp(null);
    setIsAuthModalOpen(false);
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    const cleaned = phone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(cleaned)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: cleaned }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send OTP.");
        return;
      }
      setChallengeToken(data.challengeToken);
      setDemoOtp(data.demoOtp ?? null);
      setStep("OTP");
      setResendTimer(30);
      setOtpDigits(["", "", "", "", "", ""]);
      setTimeout(() => inputRefs.current[0]?.focus(), 80);
    } catch {
      setError("Network error while sending OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (codeOverride?: string) => {
    const code = codeOverride ?? otpDigits.join("");
    if (code.length !== 6) {
      setError("Please enter the 6-digit OTP.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phone.replace(/\D/g, ""),
          otp: code,
          name: name.trim(),
          challengeToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid OTP.");
        return;
      }
      completeLogin(data.user);
      resetAndClose();
    } catch {
      setError("Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, val: string) => {
    const digit = val.replace(/\D/g, "").slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    setError(null);

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    const joined = next.join("");
    if (joined.length === 6) {
      handleVerifyOtp(joined);
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141815]/50 p-4 backdrop-blur-[2px]"
      onClick={resetAndClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-xl border border-[#E7E5E0] bg-[#FFFFFF] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Header */}
        <div className="flex items-center justify-between border-b border-[#E7E5E0] bg-[#143628] px-5 py-4 text-[#FBFBF9]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-white/10">
              <Phone className="h-4 w-4 text-[#F59E0B]" />
            </div>
            <div>
              <h2 className="font-display text-sm font-semibold">
                {step === "PHONE" ? "Sign in to Zatpat Veggies" : "Verify Mobile OTP"}
              </h2>
              <p className="text-[11px] text-[#FBFBF9]/75">
                {step === "PHONE"
                  ? "Sync your cart, addresses & repeat loyalty rewards"
                  : `6-digit code sent to +91 ${phone}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="rounded-md p-1 text-[#FBFBF9]/80 hover:bg-white/10 hover:text-white"
            aria-label="Close login modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {step === "PHONE" ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#141815]">
                  Mobile Number <span className="text-[#C86D3B]">*</span>
                </label>
                <div className="flex overflow-hidden rounded-lg border border-[#E7E5E0] bg-[#FBFBF9] focus-within:border-[#143628]">
                  <span className="font-tabular flex items-center border-r border-[#E7E5E0] bg-[#F3F2EE] px-3 text-xs font-semibold text-[#141815]">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={(e) =>
                      setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    placeholder="98204 11234"
                    className="font-tabular w-full bg-transparent px-3 py-2.5 text-sm text-[#141815] placeholder:text-[#5C635E]/60 focus:outline-none"
                    autoFocus
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#5C635E]">
                  Your Name <span className="text-[11px] opacity-75">(Optional for first-time signup)</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="w-full rounded-lg border border-[#E7E5E0] bg-[#FBFBF9] px-3 py-2.5 text-xs text-[#141815] placeholder:text-[#5C635E]/60 focus:border-[#143628] focus:outline-none"
                />
              </div>

              {error && (
                <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700 border border-red-200">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || phone.length < 10}
                className="transition-editorial flex w-full items-center justify-center gap-2 rounded-lg bg-[#143628] py-3 text-xs font-semibold text-[#FFFFFF] hover:bg-[#0f291e] disabled:opacity-50"
              >
                <span>{loading ? "Sending OTP..." : "Send OTP"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#5C635E]">
                <Lock className="h-3 w-3 text-[#2D6A4F]" />
                <span>Session stays active across tab &amp; browser restarts</span>
              </p>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Dev / Demo Instant OTP Banner */}
              {demoOtp && (
                <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                    <span>
                      Demo OTP:{" "}
                      <strong className="font-tabular text-sm tracking-widest">
                        {demoOtp}
                      </strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const arr = demoOtp.split("");
                      setOtpDigits(arr);
                      handleVerifyOtp(demoOtp);
                    }}
                    className="rounded bg-amber-900 px-2 py-1 text-[10px] font-semibold text-white hover:bg-amber-800"
                  >
                    Auto-Fill
                  </button>
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#141815]">
                  Enter 6-Digit OTP
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      className={cn(
                        "font-tabular h-11 w-full rounded-lg border bg-[#FBFBF9] text-center text-base font-semibold text-[#141815] focus:border-[#143628] focus:bg-white focus:outline-none",
                        digit ? "border-[#143628]" : "border-[#E7E5E0]"
                      )}
                    />
                  ))}
                </div>
              </div>

              {error && (
                <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700 border border-red-200">
                  {error}
                </p>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={() => handleVerifyOtp()}
                className="transition-editorial flex w-full items-center justify-center gap-2 rounded-lg bg-[#143628] py-3 text-xs font-semibold text-[#FFFFFF] hover:bg-[#0f291e] disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{loading ? "Verifying..." : "Verify & Continue"}</span>
              </button>

              <div className="flex items-center justify-between text-xs text-[#5C635E]">
                <button
                  type="button"
                  onClick={() => setStep("PHONE")}
                  className="hover:text-[#141815] underline"
                >
                  Change number
                </button>
                {resendTimer > 0 ? (
                  <span className="font-tabular">
                    Resend OTP in {resendTimer}s
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSendOtp()}
                    className="inline-flex items-center gap-1 font-medium text-[#143628] hover:underline"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Resend OTP
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
