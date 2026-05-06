// src/components/ForgotPasswordModal.tsx
import { useState, FormEvent } from "react";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface ForgotPasswordModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ForgotPasswordModal({ visible, onClose }: ForgotPasswordModalProps) {
  const [step, setStep] = useState<"username" | "otp" | "newPassword">("username");
  const [username, setUsername] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);

  async function handleForgotPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });

      if (response.ok) {
        setStep("otp");
        setMessage("OTP sent to your registered email.");
      } else {
        const data = await response.json();
        setError(data.message || "Failed to send OTP.");
      }
    } catch (error) {
      setError("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, otp }),
      });

      if (response.ok) {
        setStep("newPassword");
        setMessage("OTP verified successfully!");
      } else {
        const data = await response.json();
        setError(data.message || "Invalid or expired OTP.");
      }
    } catch (error) {
      setError("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, newPassword }),
      });

      if (response.ok) {
        setMessage("Password reset successfully! Redirecting...");
        setTimeout(() => {
          onClose();
          resetState();
        }, 3000);
      } else {
        const data = await response.json();
        setError(data.message || "Failed to reset password.");
      }
    } catch (error) {
      setError("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function resetState() {
    setStep("username");
    setUsername("");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setMessage("");
    setError("");
  }

  return (
    <AnimatePresence>
      {visible && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-md overflow-hidden rounded-[2.5rem] bg-card border border-border shadow-2xl p-10 space-y-8"
          >
            <div className="space-y-2">
              <h2 className="text-3xl font-black tracking-tighter">Security Reset</h2>
              <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">Recover your personnel access</p>
            </div>

            {error && (
              <div className="p-4 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-[0.7rem] font-black uppercase tracking-widest flex items-center gap-3">
                 <Icon icon="ph:warning-circle-bold" className="text-lg" />
                 {error}
              </div>
            )}

            {message && (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-[0.7rem] font-black uppercase tracking-widest flex items-center gap-3">
                 <Icon icon="ph:check-circle-bold" className="text-lg" />
                 {message}
              </div>
            )}

            {step === "username" && (
              <form onSubmit={handleForgotPassword} className="space-y-6">
                <div className="space-y-2">
                  <label htmlFor="forgot-username" className="text-[0.65rem] font-black uppercase tracking-widest ml-2">Username ID</label>
                  <input
                    id="forgot-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    placeholder="e.g. jdoe_admin"
                    className="w-full h-14 rounded-2xl bg-muted/10 border border-border px-6 text-sm font-medium focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-14 rounded-2xl bg-primary text-white text-xs font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-3"
                >
                  {loading ? (
                    <Icon icon="ph:spinner-gap-bold" className="text-2xl animate-spin" />
                  ) : (
                    <>
                      <span>Generate OTP</span>
                      <Icon icon="ph:paper-plane-tilt-bold" className="text-lg" />
                    </>
                  )}
                </button>
              </form>
            )}

            {step === "otp" && (
              <form onSubmit={handleVerifyOtp} className="space-y-6">
                <div className="space-y-2">
                  <label htmlFor="otp" className="text-[0.65rem] font-black uppercase tracking-widest ml-2">Verification Code</label>
                  <input
                    id="otp"
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                    placeholder="6-digit code"
                    className="w-full h-14 rounded-2xl bg-muted/10 border border-border px-6 text-center text-xl font-black tracking-[1em] focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-14 rounded-2xl bg-primary text-white text-xs font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-3"
                >
                  {loading ? (
                    <Icon icon="ph:spinner-gap-bold" className="text-2xl animate-spin" />
                  ) : (
                    <>
                      <span>Authorize Access</span>
                      <Icon icon="ph:shield-check-bold" className="text-lg" />
                    </>
                  )}
                </button>
              </form>
            )}

            {step === "newPassword" && (
              <form onSubmit={handlePasswordReset} className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[0.65rem] font-black uppercase tracking-widest ml-2">New Secret Matrix</label>
                    <div className="relative">
                      <input
                        type={passwordVisible ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        className="w-full h-14 rounded-2xl bg-muted/10 border border-border px-6 text-sm font-medium focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setPasswordVisible(!passwordVisible)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
                      >
                        <Icon icon={passwordVisible ? "ph:eye-slash-bold" : "ph:eye-bold"} className="text-xl" />
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[0.65rem] font-black uppercase tracking-widest ml-2">Confirm Matrix</label>
                    <div className="relative">
                      <input
                        type={confirmPasswordVisible ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        className="w-full h-14 rounded-2xl bg-muted/10 border border-border px-6 text-sm font-medium focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setConfirmPasswordVisible(!confirmPasswordVisible)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
                      >
                        <Icon icon={confirmPasswordVisible ? "ph:eye-slash-bold" : "ph:eye-bold"} className="text-xl" />
                      </button>
                    </div>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-14 rounded-2xl bg-primary text-white text-xs font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-3"
                >
                  {loading ? (
                    <Icon icon="ph:spinner-gap-bold" className="text-2xl animate-spin" />
                  ) : (
                    <>
                      <span>Commit Password</span>
                      <Icon icon="ph:lock-key-bold" className="text-lg" />
                    </>
                  )}
                </button>
              </form>
            )}

            <button
              onClick={onClose}
              className="w-full py-2 text-[0.6rem] font-black uppercase tracking-[0.3em] text-muted-foreground hover:text-primary transition-colors"
            >
              Cancel Synchronization
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
