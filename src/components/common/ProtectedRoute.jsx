import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

const hasAdminPermission = (user, requiredPermission) => {
  if (!requiredPermission || user?.role !== 'admin') return true;
  const perms = user?.permissions || {};
  if (Array.isArray(requiredPermission)) {
    return requiredPermission.some((key) => perms[key] !== false);
  }
  return perms[requiredPermission] !== false;
};

export const ProtectedRoute = ({ allowedRoles, requiredPermission, children }) => {
  const { user, isAuthenticated, loading, getDefaultRouteForRole } = useAuth();

  if (loading) {
    return <LoadingSpinner fullPage text="Authenticating user session..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  if (requiredPermission && !hasAdminPermission(user, requiredPermission)) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  return children;
};

export default ProtectedRoute;
