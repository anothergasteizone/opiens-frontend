import { Outlet } from "react-router-dom";
import { useUserStore } from "../../api/services/User";
import AccessDenied from "../../pages/AccessDenied";

/**
 * Guard for routes flagged `requiresAuth`.
 */
const ProtectedRoute = () => {
  const user = useUserStore((s) => s.user);
  const isAuthenticated = !!user;

  return isAuthenticated ? <Outlet /> : <AccessDenied />;
};

export default ProtectedRoute;
