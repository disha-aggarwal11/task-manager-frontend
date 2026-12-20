import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Briefcase, Users, Check } from "lucide-react";
import Logo from "../components/Logo";
import Input from "../components/Input";
import PasswordInput from "../components/PasswordInput";
import Button from "../components/Button";
import api, { clearAuthHeader } from "../services/api";
import { isExecutiveRole } from "../utils/roles";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const GoogleIcon = () => (
  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

const ROLE_OPTIONS = [
  {
    value: "EMPLOYEE",
    title: "Employee / Supervisor",
    sub: "I work at a company and want to manage tasks",
    icon: Users,
    active: "border-blue-500 bg-blue-50 ring-2 ring-blue-400/30",
    inactive: "border-neutral-200 hover:border-blue-300",
    iconBg: "bg-blue-100 text-blue-700",
    check: "bg-blue-500",
  },
  {
    value: "MD",
    title: "Managing Director (MD)",
    sub: "I run a company and need to assign & track tasks",
    icon: Briefcase,
    active: "border-[#1d5335] bg-[#1d5335]/5 ring-2 ring-[#1d5335]/25",
    inactive: "border-neutral-200 hover:border-[#1d5335]/40",
    iconBg: "bg-[#1d5335]/10 text-[#1d5335]",
    check: "bg-[#1d5335]",
  },
];

const SignUp = () => {
  const navigate = useNavigate();
  const [role, setRole] = useState("EMPLOYEE");
  const [form, setForm] = useState({ name: "", email: "", password: "", orgName: "", orgCode: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Full name is required.";
    if (!form.email.trim()) e.email = "Email is required.";
    else if (!EMAIL_REGEX.test(form.email.trim())) e.email = "Enter a valid email.";
    if (!form.password) e.password = "Password is required.";
    else if (form.password.length < 6) e.password = "At least 6 characters.";
    if (role === "MD" && !form.orgName.trim()) e.orgName = "Company name is required.";
    // orgCode is optional for employees — they can use the app solo
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    if (errors[name]) setErrors((p) => ({ ...p, [name]: "" }));
    setApiError("");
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
        role,
        orgName: role === "MD" ? form.orgName.trim() : null,
        orgCode: role === "EMPLOYEE" && form.orgCode.trim() ? form.orgCode.trim() : null,
      });

      const data = res.data;
      const token = data.accessToken || data.token;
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
      const msg = err.response?.data?.message || err.response?.data;
      if (err.response?.status === 409) setApiError("An account with this email already exists.");
      else if (err.response?.status === 404) setApiError("Join code not found. Check the code and try again, or leave it blank to create a personal workspace.");
      else if (typeof msg === "string" && msg) setApiError(msg);
      else if (err.request) setApiError("Cannot connect to server. Make sure the backend is running.");
      else setApiError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#fafafa] font-sans">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_-20%,rgba(29,83,53,0.06),transparent)]" aria-hidden="true" />
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-[460px]">
          <header className="mb-5 flex justify-center">
            <Logo size="sm" layout="horizontal" showSubtitle={false} />
          </header>

          <div className="rounded-[20px] border border-neutral-200/80 bg-white p-6 shadow-[0_8px_40px_-12px_rgba(0,0,0,0.12)] sm:p-8">
            <div className="mb-6 text-center">
              <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Create your account</h1>
              <p className="mt-1 text-sm text-neutral-500">Free to use. No credit card needed.</p>
            </div>

            {apiError && (
              <div role="alert" className="mb-5 flex items-start gap-2.5 rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{apiError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {/* Role */}
              <div>
                <p className="mb-2 text-sm font-medium text-neutral-700">I am signing up as</p>
                <div className="grid grid-cols-2 gap-3">
                  {ROLE_OPTIONS.map((opt) => {
                    const sel = role === opt.value;
                    const Icon = opt.icon;
                    return (
                      <button key={opt.value} type="button" disabled={isLoading}
                        onClick={() => { setRole(opt.value); setApiError(""); setErrors({}); }}
                        className={`relative flex flex-col items-start rounded-[14px] border-2 p-3.5 text-left transition-all disabled:opacity-50 ${sel ? opt.active : opt.inactive}`}>
                        <span className={`absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full ${sel ? `${opt.check} text-white` : "border border-neutral-300 bg-white"}`}>
                          {sel && <Check className="h-3 w-3" />}
                        </span>
                        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${opt.iconBg}`}>
                          <Icon className="h-[18px] w-[18px]" />
                        </span>
                        <span className="mt-2.5 block text-xs font-bold text-neutral-900">{opt.title}</span>
                        <span className="mt-0.5 block text-[10px] leading-snug text-neutral-500">{opt.sub}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Org field */}
              {role === "MD" ? (
                <div>
                  <Input label="Company / Organisation Name" name="orgName" type="text"
                    value={form.orgName} onChange={handleChange} error={errors.orgName}
                    placeholder="e.g. Acme Pvt Ltd" disabled={isLoading} required />
                  <p className="mt-1 text-[11px] text-neutral-500">
                    After signup you'll get a <strong>join code</strong> to share with your employees.
                  </p>
                </div>
              ) : (
                <div>
                  <Input label="Company Join Code (Optional)" name="orgCode" type="text"
                    value={form.orgCode} onChange={handleChange} error={errors.orgCode}
                    placeholder="e.g. ACME-4F2K — leave blank for personal use"
                    disabled={isLoading} />
                  <p className="mt-1 text-[11px] text-neutral-500">
                    Ask your MD for the join code. Leave blank to use the app for yourself.
                  </p>
                </div>
              )}

              {/* Name & Email */}
              <Input label="Full Name" name="name" type="text" autoComplete="name"
                value={form.name} onChange={handleChange} error={errors.name}
                disabled={isLoading} required />

              <Input label="Email Address" name="email" type="email" autoComplete="email"
                value={form.email} onChange={handleChange} error={errors.email}
                placeholder="you@company.com" disabled={isLoading} required />

              {/* Password */}
              <PasswordInput label="Password" name="password" autoComplete="new-password"
                value={form.password} onChange={handleChange} error={errors.password}
                helperText={!errors.password ? "At least 6 characters" : undefined}
                disabled={isLoading} required />

              {/* Submit */}
              <div className="space-y-3 pt-1">
                <Button type="submit" fullWidth isLoading={isLoading} loadingText="Creating account...">
                  Create Account
                </Button>
                <div className="relative py-0.5">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-neutral-200" /></div>
                  <div className="relative flex justify-center"><span className="bg-white px-3 text-xs text-neutral-400">or</span></div>
                </div>
                <Button type="button" variant="social" fullWidth disabled={isLoading}
                  onClick={() => { window.location.href = `${import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"}/oauth2/authorization/google`; }}>
                  <GoogleIcon />
                  Continue with Google
                </Button>
              </div>
            </form>

            <p className="mt-6 text-center text-sm text-neutral-500">
              Already have an account?{" "}
              <Link to="/login" className="font-semibold text-[#1d5335] hover:text-[#17462d]">Log in</Link>
            </p>
          </div>

          <p className="mt-5 text-center text-xs text-neutral-400">
            &copy; {new Date().getFullYear()} Task Manager. All rights reserved.
          </p>
        </div>
      </main>
    </div>
  );
};

export default SignUp;
