import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  Clock,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  Sparkles,
  Truck,
  Utensils,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import DonationCard from '../components/DonationCard';
import api from '../services/api';

export default function LandingPage() {
  const [stats, setStats] = useState({
    estimatedMealsRescued: 0,
    totalRestaurants: 0,
    verifiedNgos: 0,
    completedDonations: 0,
    activeVolunteers: 0,
  });
  const [showcaseDonations, setShowcaseDonations] = useState([]);

  useEffect(() => {
    api
      .get('/stats/public')
      .then(({ data }) => {
        if (data.stats) setStats(data.stats);
      })
      .catch(() => {});

    api
      .get('/donations')
      .then(({ data }) => {
        setShowcaseDonations((data.donations || []).slice(0, 3));
      })
      .catch(() => {});
  }, []);

  const howItWorks = [
    {
      step: '01',
      title: 'Publish Surplus Food',
      desc: 'Restaurants, hotels, and caterers list surplus meals with photos, quantities, allergens, and expiry time in seconds.',
      icon: Utensils,
    },
    {
      step: '02',
      title: 'Smart NGO Matching',
      desc: 'Nearby verified NGOs receive instant alerts, view live expiry countdowns, and submit pickup requests.',
      icon: HeartHandshake,
    },
    {
      step: '03',
      title: 'Safe Volunteer Dispatch',
      desc: 'Once accepted, volunteers claim the delivery and follow OSRM turn-by-turn routes on OpenStreetMap.',
      icon: Truck,
    },
    {
      step: '04',
      title: 'Verified Delivery & Impact',
      desc: 'Real-time status tracking from Picked Up to Completed feeds live impact analytics and rescued meal counts.',
      icon: CheckCircle2,
    },
  ];

  const features = [
    {
      title: 'Live Expiry Countdowns',
      desc: 'Real-time timers on every food card plus automatic backend expiry locks prevent unsafe reservations.',
      icon: Clock,
    },
    {
      title: 'Verified NGO Network',
      desc: 'Only admin-verified shelters and NGOs can reserve food, ensuring compliance and safe distribution.',
      icon: ShieldCheck,
    },
    {
      title: 'Real-Time Socket.IO Alerts',
      desc: 'Instant notifications for nearby food drops, request approvals, and delivery milestones.',
      icon: Bell,
    },
    {
      title: 'OpenStreetMap & OSRM Routing',
      desc: 'Interactive pickup/drop-off maps with live driving distances and route directions for volunteers.',
      icon: MapPin,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-white border-b border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#DCFCE7] px-3.5 py-1.5 text-xs font-bold text-[#14532D]">
                <Sparkles className="h-3.5 w-3.5 text-[#16A34A]" />
                Smart Surplus Food Redistribution Network
              </div>

              <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#1E293B] leading-[1.1]">
                Save Food. Share Hope. <span className="text-[#16A34A]">Reduce Waste.</span>
              </h1>

              <p className="mt-5 max-w-2xl text-base sm:text-lg text-slate-600 leading-relaxed">
                FoodRescue connects restaurants, hotels, and event organizers with verified NGOs, shelters, and local
                volunteers in real time—transforming edible surplus into warm meals before it ever reaches a landfill.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#14532D] transition"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-[#1E293B] hover:border-[#16A34A] hover:text-[#16A34A] transition"
                >
                  Explore Donations
                </Link>
              </div>
            </div>

            {/* Clean Visual Summary Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-slate-200 bg-[#F8FAFC] p-6 shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">Live Rescue Flow</p>
                    <p className="text-lg font-extrabold text-[#1E293B]">From Kitchen to Community</p>
                  </div>
                  <span className="rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#14532D]">
                    Real-Time
                  </span>
                </div>

                <div className="mt-5 space-y-3.5">
                  <div className="flex items-center gap-3.5 rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#16A34A]">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#1E293B]">Surplus Listed by Donor</p>
                      <p className="text-xs text-slate-500">Allergens, servings & live expiry timer attached</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3.5 rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#16A34A]">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#1E293B]">Atomic NGO Reservation</p>
                      <p className="text-xs text-slate-500">Single-NGO lock prevents double booking</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3.5 rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#16A34A]">
                      <Truck className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#1E293B]">OSRM Guided Delivery</p>
                      <p className="text-xs text-slate-500">Assigned → Picked Up → In Transit → Delivered</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Statistics */}
      <section className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Estimated Meals Rescued',
              value: stats.estimatedMealsRescued,
              sub: `~₹${(stats.estimatedMealsRescued * 80).toLocaleString('en-IN')} value saved`,
            },
            { label: 'Partner Restaurants', value: stats.totalRestaurants },
            { label: 'Verified NGOs & Shelters', value: stats.verifiedNgos },
            { label: 'Active Volunteers', value: stats.activeVolunteers },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm text-center"
            >
              <p className="text-3xl sm:text-4xl font-extrabold text-[#16A34A]">{item.value}</p>
              <p className="mt-1 text-xs sm:text-sm font-semibold text-slate-600">{item.label}</p>
              {item.sub && <p className="mt-0.5 text-[11px] font-medium text-slate-400">{item.sub}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">Workflow</span>
          <h2 className="mt-2 text-3xl font-extrabold text-[#1E293B]">How FoodRescue Works</h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600">
            Four coordinated steps turn perishable surplus into safe community nourishment.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {howItWorks.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:shadow-md transition"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#16A34A]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-extrabold text-slate-300">{item.step}</span>
                </div>
                <h3 className="mt-4 text-base font-bold text-[#1E293B]">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="bg-white border-y border-slate-200/80 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">Capabilities</span>
            <h2 className="mt-2 text-3xl font-extrabold text-[#1E293B]">Built for Speed, Safety & Trust</h2>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#16A34A] text-white">
                    <Icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#1E293B]">{feat.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits for Restaurants & NGOs */}
      <section id="benefits" className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs">
            <span className="inline-block rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#14532D]">
              For Restaurants, Hotels & Caterers
            </span>
            <h3 className="mt-4 text-2xl font-extrabold text-[#1E293B]">Turn Surplus Into Social Impact</h3>
            <ul className="mt-5 space-y-3 text-sm text-slate-600">
              {[
                'List surplus items in under 60 seconds with photo & allergen tags',
                'Review incoming NGO profiles before accepting pickup requests',
                'Reduce landfill disposal costs and track rescued meal metrics',
                'Real-time pickup and delivery confirmation notifications',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#16A34A] mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-emerald-200 bg-[#14532D] p-8 text-white shadow-sm">
            <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-[#DCFCE7]">
              For Verified NGOs & Shelters
            </span>
            <h3 className="mt-4 text-2xl font-extrabold">Reliable Access to Nutritious Meals</h3>
            <ul className="mt-5 space-y-3 text-sm text-emerald-100">
              {[
                'Discover nearby donations sorted automatically by distance & expiry',
                'Filter by vegetarian, vegan, category, and serving count',
                'Receive instant Socket.IO alerts whenever nearby food is published',
                'Coordinate seamlessly with volunteer drivers to your shelter door',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#4ADE80] mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Food Donation Showcase */}
      <section className="bg-white border-t border-slate-200/80 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">Live Listings</span>
              <h2 className="mt-1 text-3xl font-extrabold text-[#1E293B]">Available Food Donations</h2>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#16A34A] hover:text-[#14532D]"
            >
              View all donations
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {showcaseDonations.length > 0 ? (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {showcaseDonations.map((d) => (
                <DonationCard
                  key={d._id}
                  donation={d}
                  actions={
                    <Link
                      to="/explore"
                      className="w-full text-center rounded-xl bg-[#DCFCE7] px-4 py-2 text-xs font-bold text-[#14532D] hover:bg-[#16A34A] hover:text-white transition"
                    >
                      View & Request
                    </Link>
                  }
                />
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
              No active surplus donations right now. Sign in as a Restaurant to publish the first listing!
            </div>
          )}
        </div>
      </section>

      {/* Call To Action */}
      <section className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-16">
        <div className="rounded-3xl bg-[#16A34A] px-6 py-12 sm:px-12 text-center text-white shadow-md">
          <h2 className="text-2xl sm:text-3xl font-extrabold">Ready to Rescue Surplus Food Today?</h2>
          <p className="mt-3 max-w-xl mx-auto text-sm sm:text-base text-emerald-50">
            Join restaurants, verified NGOs, and volunteer drivers building zero-waste communities.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-4">
            <Link
              to="/register"
              className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#14532D] hover:bg-[#DCFCE7] transition"
            >
              Create Free Account
            </Link>
            <Link
              to="/login"
              className="rounded-xl border border-white/40 px-6 py-3 text-sm font-bold text-white hover:bg-white/10 transition"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
