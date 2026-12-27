import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import Logo from "../components/Logo";
import Input from "../components/Input";
import PasswordInput from "../components/PasswordInput";
import Button from "../components/Button";
import api, { clearAuthHeader } from "../services/api";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getFieldError = (name, value) => {
  if (name === "email") {
    const trimmed = value.trim();
    if (!trimmed) return "Email is required.";
    if (!EMAIL_REGEX.test(trimmed)) return "Enter a valid email address.";
  }

  if (name === "password") {
    if (!value) return "Password is required.";
    if (value.length < 6) return "Password must be at least 6 characters.";
  }

  return "";
};

const getInitialOAuthError = () => {
  const params = new URLSearchParams(window.location.search);
  const errorParam = params.get("error");
  if (!errorParam) return "";
  if (errorParam.includes("account_disabled")) {
    return "This account has been deactivated. Contact your administrator.";
  }
  if (errorParam.includes("access_denied")) {
    return "Google sign-in was denied. If your OAuth app is in testing mode, ensure your Google account is added to 'Test users' in Google Cloud Console.";
  }
  return "Google sign-in was canceled or failed. Please try again.";
};

const Login = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    rememberMe: false,
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [apiError, setApiError] = useState(getInitialOAuthError);
  const [isLoading, setIsLoading] = useState(false);

  const showError = (field) => (touched[field] || errors[field]) && errors[field];

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    const nextValue = type === "checkbox" ? checked : value;

    setFormData((prev) => ({
      ...prev,
      [name]: nextValue,
    }));

    if (touched[name]) {
      const fieldValue = type === "checkbox" ? checked : value;
      setErrors((prev) => ({
        ...prev,
        [name]: getFieldError(name, fieldValue),
      }));
    }

    setApiError("");
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({
      ...prev,
      [name]: getFieldError(name, value),
    }));
  };

  const validate = () => {
    const nextErrors = {
      email: getFieldError("email", formData.email),
      password: getFieldError("password", formData.password),
    };

    setErrors(nextErrors);
    setTouched({ email: true, password: true });
    return !nextErrors.email && !nextErrors.password;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    setApiError("");

    try {
      const res = await api.post("/auth/login", {
        email: formData.email.trim(),
        password: formData.password,
        rememberMe: formData.rememberMe,
      });

      const data = res.data;
      const token = data.accessToken || data.token || data.jwt;

      clearAuthHeader();
      localStorage.removeItem("readNotifications");
      if (token) localStorage.setItem("token", token);
      if (data.user)
        localStorage.setItem("user", JSON.stringify(data.user));

      navigate("/dashboard-type");
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        setApiError("Invalid email or password.");
      } else if (err.response?.data?.message) {
        setApiError(err.response.data.message);
      } else if (err.response) {
        setApiError("Server returned an error. Please try again.");
      } else if (err.request) {
        setApiError("Unable to connect to the server.");
      } else {
        setApiError("Something went wrong.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    window.location.href =
      `${import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"}/oauth2/authorization/google`;
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#fafafa] font-sans">
      <div
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_-20%,rgba(29,83,53,0.06),transparent)]"
        aria-hidden="true"
      />

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-3">
        <div className="w-full max-w-sm">
          <header className="mb-2 flex justify-center">
            <Logo size="sm" layout="horizontal" showSubtitle={false} />
          </header>

          <div className="rounded-2xl border border-neutral-200/80 bg-white px-5 py-5 shadow-sm">
            <div className="mb-4 space-y-0.5 text-center">
              <h1 className="text-lg font-semibold tracking-tight text-neutral-900">Welcome back</h1>
              <p className="text-xs text-neutral-500">Sign in to your account to continue</p>
            </div>

            {apiError && (
              <div
                role="alert"
                className="mb-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" aria-hidden="true" />
                <p className="leading-snug">{apiError}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3" noValidate>
              <Input
                inputSize="sm"
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                error={showError("email")}
                placeholder="you@company.com"
                disabled={isLoading}
                required
              />

              <PasswordInput
                inputSize="sm"
                label="Password"
                name="password"
                autoComplete="current-password"
                value={formData.password}
                onChange={handleChange}
                onBlur={handleBlur}
                error={showError("password")}
                disabled={isLoading}
                rightAction={
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-[#1d5335] transition-colors hover:text-[#17462d] hover:underline"
                  >
                    Forgot password?
                  </Link>
                }
                required
              />

              <label className="flex cursor-pointer select-none items-center gap-3 py-0.5">
                <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                  <input
                    type="checkbox"
                    name="rememberMe"
                    checked={formData.rememberMe}
                    onChange={handleChange}
                    disabled={isLoading}
                    className="peer h-5 w-5 appearance-none rounded-[5px] border border-neutral-300 bg-white transition-colors checked:border-[#1d5335] checked:bg-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  <svg
                    className="pointer-events-none absolute h-3 w-3 text-white opacity-0 peer-checked:opacity-100"
                    viewBox="0 0 12 12"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M2.5 6L5 8.5L9.5 3.5"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span className="text-sm leading-none text-neutral-600">
                  Remember me for 30 days
                </span>
              </label>

              <div className="space-y-2 pt-1">
                <Button
                  type="submit"
                  fullWidth
                  isLoading={isLoading}
                  loadingText="Signing in..."
                >
                  Sign in
                </Button>

                <div className="relative py-0.5">
                  <div className="absolute inset-0 flex items-center" aria-hidden="true">
                    <div className="w-full border-t border-neutral-200" />
                  </div>
                  <div className="relative flex justify-center">
                    <span className="bg-white px-3 text-xs font-medium text-neutral-400">
                      or
                    </span>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="social"
                  fullWidth
                  disabled={isLoading}
                  onClick={handleGoogleSignIn}
                  className="gap-2 text-sm font-normal"
                >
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

            <p className="mt-4 text-center text-xs text-neutral-500">
              Don&apos;t have an account?{" "}
              <Link
                to="/signup"
                className="font-semibold text-[#1d5335] transition-colors hover:text-[#17462d]"
              >
                Create account
              </Link>
            </p>
          </div>

          <footer className="mt-3 text-center">
            <p className="text-[10px] text-neutral-400">
              &copy; {new Date().getFullYear()} Task Manager. All rights reserved.
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
};

export default Login;
