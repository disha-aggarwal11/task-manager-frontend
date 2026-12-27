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

const ROLES = [
  { value: "EMPLOYEE", title: "Employee", sub: "Join with a code", icon: Users,
    active: "border-blue-500 bg-blue-50", inactive: "border-neutral-200 hover:border-blue-300",
    iconBg: "bg-blue-100 text-blue-700", check: "bg-blue-500" },
  { value: "MD", title: "MD / Owner", sub: "Create a workspace", icon: Briefcase,
    active: "border-[#1d5335] bg-[#1d5335]/5", inactive: "border-neutral-200 hover:border-[#1d5335]/40",
    iconBg: "bg-[#1d5335]/10 text-[#1d5335]", check: "bg-[#1d5335]" },
];

export default function SignUp() {
  const navigate = useNavigate();
  const [role, setRole] = useState("EMPLOYEE");
  const [form, setForm] = useState({ name: "", email: "", password: "", orgName: "", orgCode: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Required.";
    if (!form.email.trim()) e.email = "Required.";
    else if (!EMAIL_REGEX.test(form.email.trim())) e.email = "Invalid email.";
    if (!form.password) e.password = "Required.";
    else if (form.password.length < 6) e.password = "Min 6 characters.";
    if (role === "MD" && !form.orgName.trim()) e.orgName = "Required.";
    setErrors(e);
    return !Object.keys(e).length;
  };

  const change = (e) => {
    const { name, value } = e.target;
    setForm(p => ({ ...p, [name]: value }));
    if (errors[name]) setErrors(p => ({ ...p, [name]: "" }));
    setApiError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setApiError("");
    try {
      const res = await api.post("/auth/signup", {
        username: form.name.trim(), email: form.email.trim(), password: form.password, role,
        orgName: role === "MD" ? form.orgName.trim() : null,
        orgCode: role === "EMPLOYEE" && form.orgCode.trim() ? form.orgCode.trim() : null,
      });
      const { accessToken, token, user } = res.data;
      const t = accessToken || token;
      clearAuthHeader();
      ["token","user","readNotifications"].forEach(k => localStorage.removeItem(k));
      if (t) { localStorage.setItem("token", t); if (user) localStorage.setItem("user", JSON.stringify(user)); }
      navigate(isExecutiveRole(user?.role) ? "/md" : "/employee");
    } catch (err) {
      const msg = err.response?.data?.message;
      if (err.response?.status === 409) setApiError("Email already exists.");
      else if (err.response?.status === 404) setApiError("Join code not found. Leave blank for personal use.");
      else if (typeof msg === "string") setApiError(msg);
      else if (err.request) setApiError("Cannot connect to server.");
      else setApiError("Something went wrong.");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-dvh bg-[#fafafa] flex flex-col overflow-y-auto">
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-3">
        <div className="w-full max-w-sm">

          <div className="mb-2 flex justify-center">
            <Logo size="sm" layout="horizontal" showSubtitle={false} />
          </div>

          <div className="rounded-2xl border border-neutral-200/80 bg-white px-5 py-4 shadow-sm">
            <div className="mb-3 text-center">
              <h1 className="text-base font-semibold text-neutral-900">Create your account</h1>
              <p className="text-[11px] text-neutral-500">Free to use · No credit card needed</p>
            </div>

            {apiError && (
              <div role="alert" className="mb-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span>{apiError}</span>
              </div>
            )}

            <form onSubmit={submit} className="space-y-2.5" noValidate>
              {/* Role */}
              <div>
                <p className="mb-1 text-xs font-medium text-neutral-700">I am signing up as</p>
                <div className="grid grid-cols-2 gap-2">
                  {ROLES.map(opt => {
                    const sel = role === opt.value;
                    return (
                      <button key={opt.value} type="button" disabled={loading}
                        onClick={() => { setRole(opt.value); setApiError(""); setErrors({}); }}
                        className={`relative flex items-center gap-2 rounded-xl border-2 p-2 text-left transition-all disabled:opacity-50 ${sel ? opt.active : opt.inactive}`}>
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${opt.iconBg}`}>
                          <opt.icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-bold text-neutral-900">{opt.title}</span>
                          <span className="block text-[10px] text-neutral-500 leading-tight">{opt.sub}</span>
                        </span>
                        {sel && <span className={`absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full ${opt.check} text-white`}><Check className="h-2.5 w-2.5" /></span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Org field */}
              {role === "MD"
                ? <Input inputSize="sm" label="Company Name *" name="orgName" value={form.orgName} onChange={change} error={errors.orgName} placeholder="e.g. Acme Pvt Ltd" disabled={loading} required />
                : <Input inputSize="sm" label="Join Code (optional)" name="orgCode" value={form.orgCode} onChange={change} error={errors.orgCode} placeholder="e.g. ACME-4F2K" disabled={loading} />
              }
              <p className="text-[10px] text-neutral-400 -mt-1">
                {role === "MD" ? "You'll get a join code to share with your team." : "Get this from your MD. Leave blank for personal use."}
              </p>

              <Input inputSize="sm" label="Full Name *" name="name" autoComplete="name" value={form.name} onChange={change} error={errors.name} disabled={loading} required />
              <Input inputSize="sm" label="Email *" name="email" type="email" autoComplete="email" value={form.email} onChange={change} error={errors.email} placeholder="you@company.com" disabled={loading} required />
              <PasswordInput inputSize="sm" label="Password *" name="password" autoComplete="new-password" value={form.password} onChange={change} error={errors.password} helperText={!errors.password ? "Min 6 characters" : undefined} disabled={loading} required />

              <div className="space-y-2 pt-1">
                <Button type="submit" fullWidth isLoading={loading} loadingText="Creating...">Create Account</Button>
                <div className="relative"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-neutral-200" /></div><div className="relative flex justify-center"><span className="bg-white px-2 text-[10px] text-neutral-400">or</span></div></div>
                <Button type="button" variant="social" fullWidth disabled={loading} className="font-normal"
                  onClick={() => { window.location.href = `${import.meta.env.VITE_API_BASE_URL||"http://localhost:8080"}/oauth2/authorization/google`; }}>
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                  Continue with Google
                </Button>
              </div>
            </form>

            <p className="mt-3 text-center text-xs text-neutral-500">
              Have an account? <Link to="/login" className="font-semibold text-[#1d5335] hover:text-[#17462d]">Log in</Link>
            </p>
          </div>
          <p className="mt-2 text-center text-[10px] text-neutral-400">&copy; {new Date().getFullYear()} Task Manager</p>
        </div>
      </main>
    </div>
  );
}
