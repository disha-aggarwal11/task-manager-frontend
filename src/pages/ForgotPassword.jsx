import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, CheckCircle2 } from "lucide-react";
import Logo from "../components/Logo";
import Input from "../components/Input";
import Button from "../components/Button";
import api from "../services/api";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getFieldError = (value) => {
  const trimmed = value.trim();
  if (!trimmed) return "Email is required.";
  if (!EMAIL_REGEX.test(trimmed)) return "Enter a valid email address.";
  return "";
};

const parseBackendErrors = (data) => {
  const fieldErrors = {};
  let message = "";

  if (!data) return { fieldErrors, message };

  if (typeof data.message === "string") message = data.message;
  else if (typeof data.error === "string") message = data.error;

  if (data.errors && typeof data.errors === "object" && !Array.isArray(data.errors)) {
    Object.entries(data.errors).forEach(([key, value]) => {
      fieldErrors[key] = Array.isArray(value) ? value[0] : String(value);
    });
  }

  if (Array.isArray(data.errors)) {
    data.errors.forEach((entry) => {
      const key = entry.field || entry.name;
      const value = entry.message || entry.defaultMessage;
      if (key && value) fieldErrors[key] = value;
    });
  }

  return { fieldErrors, message };
};

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [touched, setTouched] = useState(false);
  const [apiError, setApiError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const showError = (touched || error) && error;

  const handleChange = (e) => {
    const { value } = e.target;
    setEmail(value);

    if (touched) {
      setError(getFieldError(value));
    }

    setApiError("");
  };

  const handleBlur = () => {
    setTouched(true);
    setError(getFieldError(email));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationError = getFieldError(email);
    setError(validationError);
    setTouched(true);
    if (validationError) return;

    setIsLoading(true);
    setApiError("");

    try {
      await api.post("/auth/forgot-password", {
        email: email.trim(),
      });

      setSubmitted(true);
      } catch (err) {
  console.group("Forgot Password Error");

  console.log("Full Error:", err);
  console.log("Status:", err.response?.status);
  console.log("Status Text:", err.response?.statusText);
  console.log("Response Data:", err.response?.data);
  console.log("Headers:", err.response?.headers);
  console.log("Request:", err.request);
  console.log("Message:", err.message);

  console.groupEnd();

  const { fieldErrors, message } = parseBackendErrors(err.response?.data);

  if (fieldErrors.email) {
    setError(fieldErrors.email);
    setTouched(true);
  }

  if (message) {
    setApiError(message);
  } else if (err.response) {
    setApiError(
      `Server Error (${err.response.status})`
    );
  } else if (err.request) {
    setApiError(
      "Request sent but no response received from server."
    );
  } else {
    setApiError(err.message || "Unknown error occurred.");
  }
}
      
    // } catch (err) {
    //   const { fieldErrors, message } = parseBackendErrors(err.response?.data);

    //   if (fieldErrors.email) {
    //     setError(fieldErrors.email);
    //     setTouched(true);
    //   }

    //   if (message) {
    //     setApiError(message);
    //   } else if (err.request) {
    //     setApiError("Unable to connect to the server.");
    //   } else if (!fieldErrors.email) {
    //     setApiError("Something went wrong. Please try again.");
    //   }
    // } 
    finally {
      setIsLoading(false);
    }
  };

  const handleSendAgain = () => {
    setSubmitted(false);
    setApiError("");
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
                Forgot password
              </h1>
              <p className="text-sm text-neutral-500">
                Enter your email address and we&apos;ll send you a link to reset your password.
              </p>
            </div>

            {submitted ? (
              <div className="space-y-5">
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-[10px] border border-[#1d5335]/20 bg-[#1d5335]/5 px-3.5 py-3 text-sm text-[#1d5335]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div className="leading-snug">
                    <p className="font-medium">Reset link sent</p>
                    <p className="mt-1 text-neutral-600">
                      If an account exists for{" "}
                      <span className="font-medium text-neutral-800">{email.trim()}</span>, you
                      will receive password reset instructions shortly.
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  fullWidth
                  onClick={handleSendAgain}
                >
                  Send again
                </Button>
              </div>
            ) : (
              <>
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
                    label="Email Address"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={showError}
                    placeholder="you@company.com"
                    disabled={isLoading}
                    required
                  />

                  <div className="pt-1">
                    <Button
                      type="submit"
                      fullWidth
                      isLoading={isLoading}
                      loadingText="Sending..."
                      disabled={isLoading}
                    >
                      Send reset link
                    </Button>
                  </div>
                </form>
              </>
            )}

            <div className="mt-6 text-center">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-500 transition-colors hover:text-[#1d5335]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to login
              </Link>
            </div>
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

export default ForgotPassword;
