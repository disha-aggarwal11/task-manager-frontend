import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertCircle, Check, CheckCircle2, X } from "lucide-react";
import Logo from "../components/Logo";
import PasswordInput from "../components/PasswordInput";
import Button from "../components/Button";
import api from "../services/api";

const PASSWORD_REQUIREMENTS = [
  { id: "length", label: "At least 8 characters", test: (p) => p.length >= 8 },
  { id: "uppercase", label: "One uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { id: "lowercase", label: "One lowercase letter", test: (p) => /[a-z]/.test(p) },
  { id: "number", label: "One number", test: (p) => /\d/.test(p) },
  { id: "special", label: "One special character", test: (p) => /[^a-zA-Z0-9]/.test(p) },
];

const getPasswordStrength = (password) => {
  if (!password) return null;

  const metCount = PASSWORD_REQUIREMENTS.filter((req) => req.test(password)).length;

  if (metCount <= 2) {
    return { label: "Weak", segments: 1, color: "bg-red-500", textColor: "text-red-600" };
  }
  if (metCount <= 4) {
    return { label: "Fair", segments: 2, color: "bg-amber-500", textColor: "text-amber-600" };
  }
  return { label: "Strong", segments: 3, color: "bg-[#1d5335]", textColor: "text-[#1d5335]" };
};

const PasswordStrengthIndicator = ({ password }) => {
  const strength = getPasswordStrength(password);
  if (!strength) return null;

  return (
    <div className="mt-2 space-y-1.5" aria-live="polite">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-neutral-500">Strength</span>
        <span className={`text-xs font-medium ${strength.textColor}`}>{strength.label}</span>
      </div>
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
    </div>
  );
};

const PasswordRequirementsChecklist = ({ password }) => {
  if (!password) return null;

  return (
    <ul className="mt-3 space-y-1.5" aria-label="Password requirements">
      {PASSWORD_REQUIREMENTS.map((req) => {
        const met = req.test(password);
        return (
          <li key={req.id} className="flex items-center gap-2 text-xs">
            {met ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-[#1d5335]" aria-hidden="true" />
            ) : (
              <X className="h-3.5 w-3.5 shrink-0 text-neutral-400" aria-hidden="true" />
            )}
            <span className={met ? "text-[#1d5335]" : "text-neutral-500"}>{req.label}</span>
          </li>
        );
      })}
    </ul>
  );
};

const isPasswordValid = (password) =>
  PASSWORD_REQUIREMENTS.every((req) => req.test(password));

const parseBackendErrors = (data) => {
  let message = "";

  if (!data) return message;

  if (typeof data.message === "string") message = data.message;
  else if (typeof data.error === "string") message = data.error;

  return message;
};

const getTokenErrorType = (status, message = "") => {
  const lower = message.toLowerCase();

  if (lower.includes("expired")) return "expired";
  if (lower.includes("invalid")) return "invalid";

  if (status === 410) return "expired";
  if (status === 404 || status === 400) return "invalid";

  return null;
};

const getFieldError = (name, value, formData) => {
  if (name === "newPassword") {
    if (!value) return "Password is required.";
    if (!isPasswordValid(value)) return "Password does not meet all requirements.";
  }

  if (name === "confirmPassword") {
    if (!value) return "Please confirm your password.";
    if (value !== formData.newPassword) return "Passwords do not match.";
  }

  return "";
};

const ResetPassword = () => {
  const navigate = useNavigate();
  const { token } = useParams();

  const [formData, setFormData] = useState({
    newPassword: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [apiError, setApiError] = useState("");
  const [tokenError, setTokenError] = useState(!token?.trim() ? "invalid" : null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const showError = (field) => (touched[field] || errors[field]) && errors[field];

  const handleChange = (e) => {
    const { name, value } = e.target;

    const nextFormData = {
      ...formData,
      [name]: value,
    };

    setFormData(nextFormData);

    if (touched[name] || name === "confirmPassword") {
      setErrors((prev) => ({
        ...prev,
        [name]: getFieldError(name, value, nextFormData),
        ...(name === "newPassword" && touched.confirmPassword
          ? {
              confirmPassword: getFieldError(
                "confirmPassword",
                nextFormData.confirmPassword,
                nextFormData
              ),
            }
          : {}),
      }));
    }

    setApiError("");
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;

    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({
      ...prev,
      [name]: getFieldError(name, value, formData),
      ...(name === "newPassword" && touched.confirmPassword
        ? {
            confirmPassword: getFieldError(
              "confirmPassword",
              formData.confirmPassword,
              { ...formData, newPassword: value }
            ),
          }
        : {}),
    }));
  };

  const validate = () => {
    const nextErrors = {
      newPassword: getFieldError("newPassword", formData.newPassword, formData),
      confirmPassword: getFieldError("confirmPassword", formData.confirmPassword, formData),
    };

    setErrors(nextErrors);
    setTouched({ newPassword: true, confirmPassword: true });

    return !Object.values(nextErrors).some(Boolean);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!token?.trim()) {
      setTokenError("invalid");
      return;
    }
    if (!validate()) return;

    setIsLoading(true);
    setApiError("");
    setTokenError(null);

    try {
      await api.post(`/auth/reset-password/${token}`, {
        newPassword: formData.newPassword,
      });

      setIsSuccess(true);
    } catch (err) {
      const message = parseBackendErrors(err.response?.data);
      const status = err.response?.status;
      const tokenErr = getTokenErrorType(status, message);

      if (tokenErr) {
        setTokenError(tokenErr);
      } else if (message) {
        setApiError(message);
      } else if (err.request) {
        setApiError("Unable to connect to the server.");
      } else {
        setApiError("Something went wrong. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const renderTokenError = () => {
    const isExpired = tokenError === "expired";

    return (
      <div className="space-y-5">
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
          <div className="leading-snug">
            <p className="font-medium">
              {isExpired ? "Reset link expired" : "Invalid reset link"}
            </p>
            <p className="mt-1">
              {isExpired
                ? "This password reset link has expired. Please request a new one."
                : "This password reset link is invalid or has already been used."}
            </p>
          </div>
        </div>

        <Button type="button" fullWidth onClick={() => navigate("/forgot-password")}>
          Request new link
        </Button>

        <div className="text-center">
          <Link
            to="/login"
            className="text-sm font-medium text-[#1d5335] transition-colors hover:text-[#17462d]"
          >
            Back to login
          </Link>
        </div>
      </div>
    );
  };

  const renderSuccess = () => (
    <div className="space-y-5">
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-[10px] border border-[#1d5335]/20 bg-[#1d5335]/5 px-3.5 py-3 text-sm"
      >
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1d5335]" aria-hidden="true" />
        <div className="leading-snug">
          <p className="font-medium text-neutral-900">Password updated successfully</p>
          <p className="mt-1 text-neutral-600">
            Your password has been updated successfully. You can now sign in using your new
            password.
          </p>
        </div>
      </div>

      <Button type="button" fullWidth onClick={() => navigate("/login")}>
        Go to login
      </Button>
    </div>
  );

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
                Reset password
              </h1>
              <p className="text-sm text-neutral-500">
                Create a new password for your account
              </p>
            </div>

            {tokenError ? (
              renderTokenError()
            ) : isSuccess ? (
              renderSuccess()
            ) : (
              <>
                {apiError && (
                  <div
                    role="alert"
                    className="mb-5 flex items-start gap-2.5 rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                  >
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-red-500"
                      aria-hidden="true"
                    />
                    <p className="leading-snug">{apiError}</p>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <div>
                    <PasswordInput
                      label="New Password"
                      name="newPassword"
                      autoComplete="new-password"
                      value={formData.newPassword}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={showError("newPassword")}
                      placeholder="Enter new password"
                      disabled={isLoading}
                      required
                    />
                    <PasswordStrengthIndicator password={formData.newPassword} />
                    <PasswordRequirementsChecklist password={formData.newPassword} />
                  </div>

                  <PasswordInput
                    label="Confirm Password"
                    name="confirmPassword"
                    autoComplete="new-password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={showError("confirmPassword")}
                    placeholder="Confirm new password"
                    disabled={isLoading}
                    required
                  />

                  <div className="pt-1">
                    <Button
                      type="submit"
                      fullWidth
                      isLoading={isLoading}
                      loadingText="Resetting..."
                      disabled={isLoading}
                    >
                      Reset password
                    </Button>
                  </div>
                </form>

                <div className="mt-6 text-center">
                  <Link
                    to="/login"
                    className="text-sm font-medium text-neutral-500 transition-colors hover:text-[#1d5335]"
                  >
                    Back to login
                  </Link>
                </div>
              </>
            )}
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

export default ResetPassword;
