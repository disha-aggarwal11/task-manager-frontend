import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api, { clearAuthHeader } from "../services/api";
import { clearSession, setStoredUser } from "../utils/storage";

/**
 * Exchanges the HttpOnly refreshToken cookie set by the OAuth2 callback
 * for a short-lived access token and full user profile (including role & org).
 * No tokens or PII ever appear in the URL query string.
 */
const OAuthSuccess = () => {
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    const completeOAuth = async () => {
      try {
        clearAuthHeader();
        localStorage.removeItem("readNotifications");

        const res = await api.post("/auth/refresh-token");
        const token = res.data?.accessToken || res.data?.token;
        const user = res.data?.user;

        if (!active) return;

        if (!token) {
          throw new Error("Missing access token");
        }

        localStorage.setItem("token", token);
        if (user) {
          setStoredUser(user);
        }
        navigate("/dashboard-type", { replace: true });
      } catch {
        if (!active) return;
        clearAuthHeader();
        clearSession();
        navigate("/login?error=oauth_failed", { replace: true });
      }
    };

    completeOAuth();
    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#fafafa]">
      <p className="text-sm font-medium text-neutral-600">Completing Google login...</p>
    </div>
  );
};

export default OAuthSuccess;
