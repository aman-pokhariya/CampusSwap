import { Navigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import SplashScreen from "../ui/SplashScreen";
import { hadSession } from "../../utils/sessionSync";

// Landing and auth pages. As soon as a user exists (after login, verify or reset) this
// redirects to where they were heading, or /home, so those pages never navigate themselves.
export default function PublicOnlyRoute({ children }) {
  const { user, loading } = useSelector((state) => state.auth);
  const location = useLocation();

  // Someone who was logged in here waits, because they're about to be sent on. Everyone else sees the page at
  // once, even while the server is still waking up.
  if (loading && hadSession()) return <SplashScreen />;
  // Passing the whole saved location keeps its ?query too (e.g. feed filters).
  if (user) return <Navigate to={location.state?.from ?? "/home"} replace />;

  return children;
}
