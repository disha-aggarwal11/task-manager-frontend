import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Briefcase, Users, Check, Eye, EyeOff } from "lucide-react";
import Logo from "../components/Logo";
import Input from "../components/Input";
import PasswordInput from "../components/PasswordInput";
import Button from "../components/Button";
import api, { clearAuthHeader } from "../services/api";
import { isExecutiveRole } from "../utils/roles";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const GoogleIcon = () => (
  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

const getPasswordStrength = (pw) => {
  if (!pw) return null;
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^a-zA-Z0-9]/.test(pw)) s++;
  if (s <= 2) return { label: "Weak", segments: 1, color: "bg-red-500", textColor: "text-red-600" };
  if (s <= 3) return { label: "Fair", segments: 2, color: "bg-amber-500", textColor: "text-amber-600" };
  return { label: "Strong", segments: 3, color: "bg-[#1d5335]", textColor: "text-[#1d5335]" };
};

const PasswordStrengthIndicator = ({ password }) => {
  const s = getPasswordStrength(password);
  if (!s) return null;
  return (
    <div className="mt-2 space-y-1.5" aria-live="polite">
      <div className="flex gap-1">
        {[1, 2, 3].map((n) => (
          <div key={n} className={`h-1 flex-1 rounded-full transition-colors ${n <= s.segments ? s.color : "bg-neutral-200"}`} />
        ))}
      </div>
      <p className={`text-xs font-medium ${s.textColor}`}>Password strength: {s.label}</p>
    </div>
  );
};

const getFieldError = (name, value, form) => {
  if (name === "name") { const t = value.trim(); if (!t) return "Full name is required."; if (t.length < 2) return "Name must be at least 2 characters."; }
  if (name === "email") { const t = value.trim(); if (!t) return "Email is required."; if (!EMAIL_REGEX.test(t)) return "Enter a valid email address."; }
  if (name === "password") { if (!value) return "Password is required."; if (value.length < 8) return "Password must be at least 8 characters."; }
  if (name === "confirmPassword") { if (!value) return "Please confirm your password."; if (value !== form.password) return "Passwords do not match."; }
  if (name === "terms") { if (!value) return "You must accept the terms to continue."; }
  if (name === "orgName" && form.role === "MD") { if (!value.trim()) return "Organisation name is required."; }
  if (name === "orgCode" && form.role === "EMPLOYEE") { if (!value.trim()) return "Join code is required. Ask your MD."; }
  return "";
};

const parseBackendErrors = (data) => {
  const fieldErrors = {};
  let message = "";
  if (!data) return { fieldErrors, message };
  if (typeof data.message === "string") message = data.message;
  else if (typeof data.error === "string") message = data.error;
  if (data.errors && typeof data.errors === "object" && !Array.isArray(data.errors))
    Object.entries(data.errors).forEach(([k, v]) => { fieldErrors[k === "fullName" ? "name" : k] = Array.isArray(v) ? v[0] : String(v); });
  return { fieldErrors, message };
};

const ROLE_OPTIONS = [
  {
    value: "EMPLOYEE",
    title: "Employee / Supervisor",
    description: "I join an existing company. I need a join code from my MD.",
    icon: Users,
    activeClasses: "border-blue-500 bg-blue-50 ring-2 ring-blue-400/30",
    inactiveClasses: "border-neutral-200 hover:border-blue-300",
    iconBg: "bg-blue-100 text-blue-700",
    checkBg: "bg-blue-500",
  },
  {
    value: "MD",
    title: "Managing Director (MD)",
    description: "I create a new company workspace. I'll get a join code to share with my team.",
    icon: Briefcase,
    activeClasses: "border-[#1d5335] bg-[#1d5335]/5 ring-2 ring-[#1d5335]/25",
    inactiveClasses: "border-neutral-200 hover:border-[#1d5335]/40",
    iconBg: "bg-[#1d5335]/10 text-[#1d5335]",
    checkBg: "bg-[#1d5335]",
  },
];

const SignUp = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    role: "EMPLOYEE",
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    designation: "",
    orgName: "",
    orgCode: "",
    terms: false,
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [apiError, setApiError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const showErr = (f) => (touched[f] || errors[f]) && errors[f];

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    const v = type === "checkbox" ? checked : value;
    const next = { ...form, [name]: v };
    setForm(next);
    if (touched[name] || name === "confirmPassword") {
      setErrors((prev) => ({
        ...prev,
        [name]: getFieldError(name, v, next),
        ...(name === "password" && touched.confirmPassword
          ? { confirmPassword: getFieldError("confirmPassword", next.confirmPassword, next) } : {}),
      }));
    }
    setApiError("");
  };

  const handleBlur = (e) => {
    const { name, value, type, checked } = e.target;
    const v = type === "checkbox" ? checked : value;
    setTouched((p) => ({ ...p, [name]: true }));
    setErrors((p) => ({
      ...p,
      [name]: getFieldError(name, v, form),
      ...(name === "password" && touched.confirmPassword
        ? { confirmPassword: getFieldError("confirmPassword", form.confirmPassword, { ...form, password: v }) } : {}),
    }));
  };

  const validate = () => {
    const fields = ["name", "email", "password", "confirmPassword", "terms",
      ...(form.role === "MD" ? ["orgName"] : ["orgCode"])];
    const nextErrors = {};
    fields.forEach((f) => { nextErrors[f] = getFieldError(f, form[f], form); });
    setErrors(nextErrors);
    setTouched(fields.reduce((a, f) => ({ ...a, [f]: true }), {}));
    return !Object.values(nextErrors).some(Boolean);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setIsLoading(true);
    setApiError("");
    try {
      const res = await api.post("/auth/signup", {
        username: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        designation: form.designation.trim() || null,
        role: form.role,
        orgName: form.role === "MD" ? form.orgName.trim() : null,
        orgCode: form.role === "EMPLOYEE" ? form.orgCode.trim() : null,
      });
      const data = res.data;
      const token = data.accessToken || data.token || data.jwt;
      clearAuthHeader();
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("readNotifications");
      if (token) {
        localStorage.setItem("token", token);
        if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
        navigate(isExecutiveRole(data.user?.role) ? "/md" : "/employee");
      } else {
        navigate("/login");
      }
    } catch (err) {
      const { fieldErrors, message } = parseBackendErrors(err.response?.data);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors((p) => ({ ...p, ...fieldErrors }));
        setTouched((p) => ({ ...p, ...Object.keys(fieldErrors).reduce((a, k) => ({ ...a, [k]: true }), {}) }));
      }
      if (message) setApiError(message);
      else if (err.response?.status === 409) setApiError("An account with this email already exists.");
      else if (err.request) setApiError("Unable to connect to the server. Make sure the backend is running.");
      else if (!Object.keys(fieldErrors).length) setApiError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogle = () => {
    window.location.href = `${import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"}/oauth2/authorization/google`;
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#fafafa] font-sans">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_-20%,rgba(29,83,53,0.06),transparent)]" aria-hidden="true" />
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-10">
        <div className="w-full max-w-[480px]">
          <header className="mb-5 flex justify-center sm:mb-6">
            <Logo size="sm" layout="horizontal" showSubtitle={false} />
          </header>

          <div className="rounded-[20px] border border-neutral-200/80 bg-white p-6 shadow-[0_8px_40px_-12px_rgba(0,0,0,0.12),0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:p-8">
            <div className="mb-6 space-y-1 text-center">
              <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Create your account</h1>
              <p className="text-sm text-neutral-500">Sign up to start managing tasks</p>
            </div>

            {apiError && (
              <div role="alert" className="mb-5 flex items-start gap-2.5 rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                <p className="leading-snug">{apiError}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>

              {/* ── Step 1: Who are you? ─────────────────────────────── */}
              <div>
                <p className="mb-2 text-sm font-medium text-neutral-700">
                  I am joining as<span className="ml-0.5 text-red-500">*</span>
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {ROLE_OPTIONS.map((opt) => {
                    const selected = form.role === opt.value;
                    const Icon = opt.icon;
                    return (
                      <button key={opt.value} type="button" disabled={isLoading}
                        onClick={() => { setForm((p) => ({ ...p, role: opt.value, orgName: "", orgCode: "" })); setErrors({}); setTouched({}); }}
                        className={`relative flex flex-col items-start rounded-[14px] border-2 p-3.5 text-left transition-all disabled:opacity-50 ${selected ? opt.activeClasses : opt.inactiveClasses}`}>
                        <span className={`absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full transition-all ${selected ? `${opt.checkBg} text-white` : "border border-neutral-300 bg-white"}`}>
                          {selected && <Check className="h-3 w-3" />}
                        </span>
                        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${opt.iconBg}`}>
                          <Icon className="h-[18px] w-[18px]" />
                        </span>
                        <span className="mt-2.5 block text-xs font-bold leading-tight text-neutral-900">{opt.title}</span>
                        <span className="mt-1 block text-[10px] leading-snug text-neutral-500">{opt.description}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ── Step 2: Org field (changes based on role) ────────── */}
              {form.role === "MD" ? (
                <div>
                  <Input label="Company / Organisation Name" name="orgName" type="text"
                    value={form.orgName} onChange={handleChange} onBlur={handleBlur}
                    error={showErr("orgName")} placeholder="e.g., Acme Pvt Ltd"
                    disabled={isLoading} required />
                  <p className="mt-1.5 text-[11px] text-neutral-500">
                    After signup a unique <strong>join code</strong> will be generated — share it with your employees so they can register under your company.
                  </p>
                </div>
              ) : (
                <div>
                  <Input label="Organisation Join Code" name="orgCode" type="text"
                    value={form.orgCode} onChange={handleChange} onBlur={handleBlur}
                    error={showErr("orgCode")} placeholder="e.g., ACME-4F2K"
                    disabled={isLoading} required />
                  <p className="mt-1.5 text-[11px] text-neutral-500">
                    Ask your MD or supervisor for the join code of your company.
                  </p>
                </div>
              )}

              {/* ── Identity ─────────────────────────────────────────── */}
              <Input label="Full Name" name="name" type="text" autoComplete="name"
                value={form.name} onChange={handleChange} onBlur={handleBlur}
                error={showErr("name")} disabled={isLoading} required />

              <Input label="Email Address" name="email" type="email" autoComplete="email"
                value={form.email} onChange={handleChange} onBlur={handleBlur}
                error={showErr("email")} placeholder="you@company.com"
                disabled={isLoading} required />

              <Input label="Designation (Optional)" name="designation" type="text"
                value={form.designation} onChange={handleChange}
                placeholder="e.g., Sales Executive, Team Lead" disabled={isLoading} />

              {/* ── Password ─────────────────────────────────────────── */}
              <div>
                <PasswordInput label="Password" name="password" autoComplete="new-password"
                  value={form.password} onChange={handleChange} onBlur={handleBlur}
                  error={showErr("password")}
                  helperText={!showErr("password") ? "At least 8 characters" : undefined}
                  disabled={isLoading} required />
                <PasswordStrengthIndicator password={form.password} />
              </div>

              <PasswordInput label="Confirm Password" name="confirmPassword" autoComplete="new-password"
                value={form.confirmPassword} onChange={handleChange} onBlur={handleBlur}
                error={showErr("confirmPassword")} disabled={isLoading} required />

              {/* ── Terms ────────────────────────────────────────────── */}
              <div className="space-y-1.5">
                <label className="flex cursor-pointer select-none items-start gap-3 py-0.5">
                  <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                    <input type="checkbox" name="terms" checked={form.terms}
                      onChange={handleChange} onBlur={handleBlur} disabled={isLoading}
                      className="peer h-5 w-5 appearance-none rounded-[5px] border border-neutral-300 bg-white transition-colors checked:border-[#1d5335] checked:bg-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10 disabled:cursor-not-allowed disabled:opacity-50" />
                    <svg className="pointer-events-none absolute h-3 w-3 text-white opacity-0 peer-checked:opacity-100" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                      <path d="M2.5 6L5 8.5L9.5 3.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span className="text-sm leading-snug text-neutral-600">I agree to the Terms of Service and Privacy Policy</span>
                </label>
                {showErr("terms") && <p className="text-xs text-red-600" role="alert">{errors.terms}</p>}
              </div>

              {/* ── Submit ───────────────────────────────────────────── */}
              <div className="space-y-3 pt-1">
                <Button type="submit" fullWidth isLoading={isLoading} loadingText="Creating account...">
                  Create Account
                </Button>
                <div className="relative py-0.5">
                  <div className="absolute inset-0 flex items-center" aria-hidden="true">
                    <div className="w-full border-t border-neutral-200" />
                  </div>
                  <div className="relative flex justify-center">
                    <span className="bg-white px-3 text-xs font-medium text-neutral-400">or</span>
                  </div>
                </div>
                <Button type="button" variant="social" fullWidth disabled={isLoading} onClick={handleGoogle}>
                  <GoogleIcon />
                  Continue with Google
                </Button>
              </div>
            </form>

            <p className="mt-6 text-center text-sm text-neutral-500">
              Already have an account?{" "}
              <Link to="/login" className="font-semibold text-[#1d5335] transition-colors hover:text-[#17462d]">Log in</Link>
            </p>
          </div>

          <footer className="mt-5 text-center sm:mt-6">
            <p className="text-xs text-neutral-400">&copy; {new Date().getFullYear()} Task Manager. All rights reserved.</p>
          </footer>
        </div>
      </main>
    </div>
  );
};

export default SignUp;
