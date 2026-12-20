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
  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

const ROLE_OPTIONS = [
  {
    value: "EMPLOYEE",
    title: "Employee",
    sub: "Join a company with a code",
    icon: Users,
    active: "border-blue-500 bg-blue-50 ring-2 ring-blue-400/30",
    inactive: "border-neutral-200 hover:border-blue-300",
    iconBg: "bg-blue-100 text-blue-700",
    check: "bg-blue-500",
  },
  {
    value: "MD",
    title: "MD / Owner",
    sub: "Create a company workspace",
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
      else if (err.response?.status === 404) setApiError("Join code not found. Leave blank for personal use.");
      else if (typeof msg === "string" && msg) setApiError(msg);
      else if (err.request) setApiError("Cannot connect to server.");
      else setApiError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] font-sans flex flex-col">
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-4">
        <div className="w-full max-w-sm">

          {/* Logo */}
          <div className="mb-3 flex justify-center">
            <Logo size="sm" layout="horizontal" showSubtitle={false} />
          </div>

          <div className="rounded-2xl border border-neutral-200/80 bg-white px-5 py-5 shadow-sm">
            <div className="mb-4 text-center">
              <h1 className="text-lg font-semibold text-neutral-900">Create your account</h1>
              <p className="text-xs text-neutral-500">Free to use. No credit card needed.</p>
            </div>

            {apiError && (
              <div role="alert" className="mb-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{apiError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3" noValidate>

              {/* Role */}
              <div>
                <p className="mb-1.5 text-xs font-medium text-neutral-700">I am signing up as</p>
                <div className="grid grid-cols-2 gap-2">
                  {ROLE_OPTIONS.map((opt) => {
                    const sel = role === opt.value;
                    const Icon = opt.icon;
                    return (
                      <button key={opt.value} type="button" disabled={isLoading}
                        onClick={() => { setRole(opt.value); setApiError(""); setErrors({}); }}
                        className={`relative flex items-center gap-2 rounded-xl border-2 p-2.5 text-left transition-all disabled:opacity-50 ${sel ? opt.active : opt.inactive}`}>
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${opt.iconBg}`}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-bold text-neutral-900 truncate">{opt.title}</span>
                          <span className="block text-[10px] leading-tight text-neutral-500 truncate">{opt.sub}</span>
                        </span>
                        {sel && (
                          <span className={`absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full ${opt.check} text-white`}>
                            <Check className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Org field */}
              {role === "MD" ? (
                <div>
                  <Input label="Company Name" name="orgName" type="text"
                    value={form.orgName} onChange={handleChange} error={errors.orgName}
                    placeholder="e.g. Acme Pvt Ltd" disabled={isLoading} required />
                  <p className="mt-0.5 text-[10px] text-neutral-400">
                    You'll get a join code to share with your team after signup.
                  </p>
                </div>
              ) : (
                <div>
                  <Input label="Company Join Code (Optional)" name="orgCode" type="text"
                    value={form.orgCode} onChange={handleChange} error={errors.orgCode}
                    placeholder="e.g. ACME-4F2K — leave blank for personal use"
                    disabled={isLoading} />
                  <p className="mt-0.5 text-[10px] text-neutral-400">
                    Ask your MD. Leave blank for personal task management.
                  </p>
                </div>
              )}

              <Input label="Full Name" name="name" type="text" autoComplete="name"
                value={form.name} onChange={handleChange} error={errors.name}
                disabled={isLoading} required />

              <Input label="Email" name="email" type="email" autoComplete="email"
                value={form.email} onChange={handleChange} error={errors.email}
                placeholder="you@company.com" disabled={isLoading} required />

              <PasswordInput label="Password" name="password" autoComplete="new-password"
                value={form.password} onChange={handleChange} error={errors.password}
                helperText={!errors.password ? "At least 6 characters" : undefined}
                disabled={isLoading} required />

              <div className="space-y-2 pt-1">
                <Button type="submit" fullWidth isLoading={isLoading} loadingText="Creating account...">
                  Create Account
                </Button>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-neutral-200" /></div>
                  <div className="relative flex justify-center"><span className="bg-white px-2 text-[10px] text-neutral-400">or</span></div>
                </div>
                <Button type="button" variant="social" fullWidth disabled={isLoading}
                  onClick={() => { window.location.href = `${import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"}/oauth2/authorization/google`; }}>
                  <GoogleIcon />
                  <span className="text-xs">Continue with Google</span>
                </Button>
              </div>
            </form>

            <p className="mt-4 text-center text-xs text-neutral-500">
              Already have an account?{" "}
              <Link to="/login" className="font-semibold text-[#1d5335] hover:text-[#17462d]">Log in</Link>
            </p>
          </div>

          <p className="mt-3 text-center text-[10px] text-neutral-400">
            &copy; {new Date().getFullYear()} Task Manager. All rights reserved.
          </p>
        </div>
      </main>
    </div>
  );
};

export default SignUp;
