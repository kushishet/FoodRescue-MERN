import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Leaf, Menu, X, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathByRole } from './ProtectedRoute';

export default function Navbar() {
  const { isAuthenticated, user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 py-3.5">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#16A34A] text-white shadow-xs">
            <Leaf className="h-5 w-5" />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-[#14532D]">FoodRescue</span>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
          <a href="/#how-it-works" className="hover:text-[#16A34A] transition">
            How It Works
          </a>
          <a href="/#features" className="hover:text-[#16A34A] transition">
            Features
          </a>
          <a href="/#benefits" className="hover:text-[#16A34A] transition">
            Benefits
          </a>
          <Link to="/explore" className="hover:text-[#16A34A] transition">
            Explore Donations
          </Link>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <Link
              to={getDashboardPathByRole(user?.role)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition"
            >
              Go to Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition shadow-xs"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 md:hidden"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-100 bg-white px-4 py-4 space-y-3 md:hidden">
          <a
            href="/#how-it-works"
            onClick={() => setMobileOpen(false)}
            className="block py-1.5 text-sm font-semibold text-slate-700"
          >
            How It Works
          </a>
          <a
            href="/#features"
            onClick={() => setMobileOpen(false)}
            className="block py-1.5 text-sm font-semibold text-slate-700"
          >
            Features
          </a>
          <Link
            to="/explore"
            onClick={() => setMobileOpen(false)}
            className="block py-1.5 text-sm font-semibold text-slate-700"
          >
            Explore Donations
          </Link>
          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            {isAuthenticated ? (
              <Link
                to={getDashboardPathByRole(user?.role)}
                className="w-full text-center rounded-xl bg-[#16A34A] px-4 py-2.5 text-sm font-semibold text-white"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="w-full text-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="w-full text-center rounded-xl bg-[#16A34A] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
