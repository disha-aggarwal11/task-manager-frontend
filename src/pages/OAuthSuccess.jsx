import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { clearAuthHeader } from "../services/api";

const OAuthSuccess = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const token = searchParams.get("token");
    const email = searchParams.get("email");
    const name = searchParams.get("name");

    if (token) {
      clearAuthHeader();
      localStorage.removeItem("readNotifications");
      localStorage.setItem("token", token);
      if (email) {
        localStorage.setItem(
          "user",
          JSON.stringify({
            email,
            username: name || email.split("@")[0],
          })
        );
      }
      navigate("/dashboard-type", { replace: true });
    } else {
      navigate("/login?error=oauth_failed", { replace: true });
    }
  }, [navigate, searchParams]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#fafafa]">
      <p className="text-sm font-medium text-neutral-600">Completing Google login...</p>
    </div>
  );
};

export default OAuthSuccess;
