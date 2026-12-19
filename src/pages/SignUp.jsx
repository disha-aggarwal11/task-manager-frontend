import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import Logo from "../components/Logo";
import Input from "../components/Input";
import PasswordInput from "../components/PasswordInput";
import Button from "../components/Button";
import api, { clearAuthHeader } from "../services/api";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const GoogleIcon = () => (
  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      fill="#4285F4"
    />
    <path
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      fill="#34A853"
    />
    <path
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      fill="#FBBC05"
    />
    <path
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      fill="#EA4335"
    />
  </svg>
);

const getPasswordStrength = (password) => {
  if (!password) return null;

  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password)) score += 1;

  if (score <= 2) {
    return { label: "Weak", segments: 1, color: "bg-red-500", textColor: "text-red-600" };
  }
  if (score <= 3) {
    return { label: "Fair", segments: 2, color: "bg-amber-500", textColor: "text-amber-600" };
  }
  return { label: "Strong", segments: 3, color: "bg-[#1d5335]", textColor: "text-[#1d5335]" };
};

const PasswordStrengthIndicator = ({ password }) => {
  const strength = getPasswordStrength(password);
  if (!strength) return null;

  return (
    <div className="mt-2 space-y-1.5" aria-live="polite">
      <div className="flex gap-1">
        {[1, 2, 3].map((segment) => (
          <div
            key={segment}
            className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
              segment <= strength.segments ? strength.color : "bg-neutral-200"
            }`}
          />
        ))}
      </div>
      <p className={`text-xs font-medium ${strength.textColor}`}>
        Password strength: {strength.label}
      </p>
    </div>
  );
};

const parseBackendErrors = (data) => {
  const fieldErrors = {};
  let message = "";

  if (!data) return { fieldErrors, message };

  if (typeof data.message === "string") message = data.message;
  else if (typeof data.error === "string") message = data.error;

  if (data.errors && typeof data.errors === "object" && !Array.isArray(data.errors)) {
    Object.entries(data.errors).forEach(([key, value]) => {
      const normalizedKey = key === "fullName" ? "name" : key;
      fieldErrors[normalizedKey] = Array.isArray(value) ? value[0] : String(value);
    });
  }

  if (Array.isArray(data.errors)) {
    data.errors.forEach((entry) => {
      const key = entry.field || entry.name;
      const value = entry.message || entry.defaultMessage;
      if (key && value) {
        const normalizedKey = key === "fullName" ? "name" : key;
        fieldErrors[normalizedKey] = value;
      }
    });
  }

  if (Array.isArray(data)) {
    data.forEach((entry) => {
      const key = entry.field || entry.name;
      const value = entry.message || entry.defaultMessage;
      if (key && value) {
        const normalizedKey = key === "fullName" ? "name" : key;
        fieldErrors[normalizedKey] = value;
      }
    });
  }

  return { fieldErrors, message };
};

const getFieldError = (name, value, formData) => {
  if (name === "name") {
    const trimmed = value.trim();
    if (!trimmed) return "Full name is required.";
    if (trimmed.length < 2) return "Name must be at least 2 characters.";
  }

  if (name === "email") {
    const trimmed = value.trim();
    if (!trimmed) return "Email is required.";
    if (!EMAIL_REGEX.test(trimmed)) return "Enter a valid email address.";
  }

  if (name === "password") {
    if (!value) return "Password is required.";
    if (value.length < 8) return "Password must be at least 8 characters.";
  }

  if (name === "confirmPassword") {
    if (!value) return "Please confirm your password.";
    if (value !== formData.password) return "Passwords do not match.";
  }

  if (name === "terms") {
    if (!value) return "You must accept the terms to continue.";
  }

  return "";
};

const SignUp = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    departmentId: "",
    designation: "",
    terms: false,
  });

  const [departments, setDepartments] = useState([]);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [apiError, setApiError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get("/departments/public")
      .then((res) => {
        if (active && Array.isArray(res.data)) {
          setDepartments(res.data);
        }
      })
      .catch(() => {
        // Optional dropdown — silently ignore if departments are not loaded yet.
      });
    return () => {
      active = false;
    };
  }, []);

  const showError = (field) => (touched[field] || errors[field]) && errors[field];

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    const nextValue = type === "checkbox" ? checked : value;

    const nextFormData = {
      ...formData,
      [name]: nextValue,
    };

    setFormData(nextFormData);

    if (touched[name] || name === "confirmPassword") {
      setErrors((prev) => ({
        ...prev,
        [name]: getFieldError(name, nextValue, nextFormData),
        ...(name === "password" && touched.confirmPassword
          ? { confirmPassword: getFieldError("confirmPassword", nextFormData.confirmPassword, nextFormData) }
          : {}),
      }));
    }

    setApiError("");
  };

  const handleBlur = (e) => {
    const { name, value, type, checked } = e.target;
    const fieldValue = type === "checkbox" ? checked : value;

    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({
      ...prev,
      [name]: getFieldError(name, fieldValue, formData),
      ...(name === "password" && touched.confirmPassword
        ? { confirmPassword: getFieldError("confirmPassword", formData.confirmPassword, { ...formData, password: fieldValue }) }
        : {}),
    }));
  };

  const validate = () => {
    const nextErrors = {
      name: getFieldError("name", formData.name, formData),
      email: getFieldError("email", formData.email, formData),
      password: getFieldError("password", formData.password, formData),
      confirmPassword: getFieldError("confirmPassword", formData.confirmPassword, formData),
      terms: getFieldError("terms", formData.terms, formData),
    };

    setErrors(nextErrors);
    setTouched({
      name: true,
      email: true,
      password: true,
      confirmPassword: true,
      terms: true,
    });

    return !Object.values(nextErrors).some(Boolean);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    setApiError("");

    try {
      const res = await api.post("/auth/signup", {
        username: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        departmentId: formData.departmentId ? Number(formData.departmentId) : null,
        designation: formData.designation.trim() || null,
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
        navigate("/dashboard-type");
      } else {
        navigate("/login");
      }
    } catch (err) {
      const { fieldErrors, message } = parseBackendErrors(err.response?.data);

      if (Object.keys(fieldErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...fieldErrors }));
        setTouched((prev) => ({
          ...prev,
          ...Object.keys(fieldErrors).reduce((acc, key) => ({ ...acc, [key]: true }), {}),
        }));
      }

      if (message) {
        setApiError(message);
      } else if (err.response?.status === 409) {
        setApiError("An account with this email already exists.");
      } else if (err.request) {
        setApiError("Unable to connect to the server.");
      } else if (!Object.keys(fieldErrors).length) {
        setApiError("Something went wrong. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = () => {
    window.location.href =
      `${import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"}/oauth2/authorization/google`;
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#fafafa] font-sans">
      <div
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_-20%,rgba(29,83,53,0.06),transparent)]"
        aria-hidden="true"
      />

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-10">
        <div className="w-full max-w-[430px]">
          <header className="mb-5 flex justify-center overflow-visible sm:mb-6">
            <Logo size="sm" layout="horizontal" showSubtitle={false} />
          </header>

          <div className="rounded-[20px] border border-neutral-200/80 bg-white p-6 shadow-[0_8px_40px_-12px_rgba(0,0,0,0.12),0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:p-8">
            <div className="mb-6 space-y-1 text-center">
              <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
                Create your account
              </h1>
              <p className="text-sm text-neutral-500">
                Sign up to start managing your tasks
              </p>
            </div>

            {apiError && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
                <p className="leading-snug">{apiError}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                label="Full Name"
                name="name"
                type="text"
                autoComplete="name"
                value={formData.name}
                onChange={handleChange}
                onBlur={handleBlur}
                error={showError("name")}
                disabled={isLoading}
                required
              />

              <Input
                label="Email Address"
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

              <div>
                <PasswordInput
                  label="Password"
                  name="password"
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={showError("password")}
                  helperText={!showError("password") ? "At least 8 characters" : undefined}
                  disabled={isLoading}
                  required
                />
                <PasswordStrengthIndicator password={formData.password} />
              </div>

              <PasswordInput
                label="Confirm Password"
                name="confirmPassword"
                autoComplete="new-password"
                value={formData.confirmPassword}
                onChange={handleChange}
                onBlur={handleBlur}
                error={showError("confirmPassword")}
                disabled={isLoading}
                required
              />

              <div className="grid gap-3 sm:grid-cols-2">
                {departments.length > 0 && (
                  <div className="flex w-full flex-col text-left">
                    <label
                      htmlFor="departmentId"
                      className="mb-2 block select-none text-sm font-medium text-neutral-700"
                    >
                      Department
                    </label>
                    <select
                      id="departmentId"
                      name="departmentId"
                      value={formData.departmentId}
                      onChange={handleChange}
                      disabled={isLoading}
                      className="h-12 w-full rounded-[10px] border border-neutral-200 bg-white px-3 text-sm text-neutral-900 transition-[border-color,box-shadow] duration-200 hover:border-neutral-300 focus:border-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">Select department</option>
                      {departments.map((dept) => (
                        <option key={dept.id} value={String(dept.id)}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <Input
                  label="Designation"
                  name="designation"
                  type="text"
                  value={formData.designation}
                  onChange={handleChange}
                  placeholder="e.g., Executive"
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-1.5">
                <label className="flex cursor-pointer select-none items-start gap-3 py-0.5">
                  <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                    <input
                      type="checkbox"
                      name="terms"
                      checked={formData.terms}
                      onChange={handleChange}
                      onBlur={handleBlur}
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
                  <span className="text-sm leading-snug text-neutral-600">
                    I agree to the Terms of Service and Privacy Policy
                  </span>
                </label>
                {showError("terms") && (
                  <p className="text-xs text-red-600" role="alert">
                    {errors.terms}
                  </p>
                )}
              </div>

              <div className="space-y-3 pt-1">
                <Button
                  type="submit"
                  fullWidth
                  isLoading={isLoading}
                  loadingText="Creating account..."
                >
                  Sign up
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
                  onClick={handleGoogleSignUp}
                >
                  <GoogleIcon />
                  Continue with Google
                </Button>
              </div>
            </form>

            <p className="mt-6 text-center text-sm text-neutral-500">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-semibold text-[#1d5335] transition-colors hover:text-[#17462d]"
              >
                Log in
              </Link>
            </p>
          </div>

          <footer className="mt-5 text-center sm:mt-6">
            <p className="text-xs text-neutral-400">
              &copy; {new Date().getFullYear()} Task Manager. All rights reserved.
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
};

export default SignUp;
