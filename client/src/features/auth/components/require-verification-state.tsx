import { Navigate, Outlet, useLocation } from "react-router";
import { canVerify } from "../verification-state";

export function RequireVerificationState() {
  const { state } = useLocation();
  return canVerify(state) ? <Outlet /> : <Navigate to="/login" replace />;
}
