import { Navigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import SplashScreen from "../ui/SplashScreen";
import { hydrateCurrentUser } from "../../redux/authSlice";

// Logged-in users only. Others go to /login, which sends them back here afterwards.
export default function ProtectedRoute({ children }) {
  const { user, loading, unreachable } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const location = useLocation();

  // Unreachable isn't logged out: they may well be logged in, so don't send them to /login.
  if (loading || unreachable) return <SplashScreen failed={unreachable} onRetry={() => dispatch(hydrateCurrentUser())} />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  return children;
}
