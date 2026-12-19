import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from './EmptyState';

export const getDashboardPathByRole = (role) => {
  switch (role) {
    case 'restaurant':
      return '/dashboard/restaurant';
    case 'ngo':
      return '/dashboard/ngo';
    case 'volunteer':
      return '/dashboard/volunteer';
    case 'admin':
      return '/dashboard/admin';
    default:
      return '/';
  }
};

export default function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <LoadingSpinner label="Verifying your session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  return children;
}
