import { useEffect, useState, useCallback } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Flag,
  HeartHandshake,
  Package,
  ShieldCheck,
  Users,
  Utensils,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/DashboardLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState, { LoadingSpinner } from '../components/EmptyState';
import api from '../services/api';

const PIE_COLORS = ['#16A34A', '#0EA5E9', '#F59E0B', '#6366F1', '#EF4444', '#64748B', '#14B8A6'];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('analytics');
  const [analytics, setAnalytics] = useState({ stats: {}, charts: {} });
  const [ngos, setNgos] = useState([]);
  const [users, setUsers] = useState([]);
  const [donations, setDonations] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [donationStatusFilter, setDonationStatusFilter] = useState('All');
  const [confirmUser, setConfirmUser] = useState(null);
  const [rejectModal, setRejectModal] = useState({ open: false, ngo: null, reason: '' });

  const loadData = useCallback(async () => {
    try {
      const [analyticsRes, ngosRes, usersRes, donRes, repRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/ngos'),
        api.get('/admin/users'),
        api.get('/admin/donations'),
        api.get('/reports'),
      ]);

      setAnalytics({
        stats: analyticsRes.data.stats || {},
        charts: analyticsRes.data.charts || {},
      });
      setNgos(ngosRes.data.ngos || []);
      setUsers(usersRes.data.users || []);
      setDonations(donRes.data.donations || []);
      setReports(repRes.data.reports || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load admin analytics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleVerifyNgo = async (ngoId) => {
    try {
      await api.patch(`/ngos/${ngoId}/verify`);
      toast.success('NGO verified successfully!');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification failed');
    }
  };

  const handleRejectNgo = async (e) => {
    e.preventDefault();
    if (!rejectModal.ngo) return;
    try {
      await api.patch(`/ngos/${rejectModal.ngo._id}/reject`, {
        reason: rejectModal.reason || 'Documents or registration details could not be verified.',
      });
      toast.success('NGO verification rejected');
      setRejectModal({ open: false, ngo: null, reason: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Rejection failed');
    }
  };

  const handleToggleUserStatus = async () => {
    if (!confirmUser) return;
    try {
      await api.patch(`/admin/users/${confirmUser._id}/status`);
      toast.success(`User ${confirmUser.isActive ? 'deactivated' : 'activated'}`);
      setConfirmUser(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user');
    }
  };

  const handleUpdateReport = async (reportId, status) => {
    try {
      await api.patch(`/reports/${reportId}`, { status });
      toast.success(`Report marked as ${status}`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update report');
    }
  };

  const s = analytics.stats;
  const pendingNgosCount = ngos.filter((n) => n.verificationStatus === 'pending').length;
  const openReportsCount = reports.filter((r) => ['open', 'investigating'].includes(r.status)).length;

  const filteredUsers = userRoleFilter === 'all' ? users : users.filter((u) => u.role === userRoleFilter);
  const filteredDonations =
    donationStatusFilter === 'All' ? donations : donations.filter((d) => d.status === donationStatusFilter);

  const navItems = [
    { id: 'analytics', label: 'Analytics & Impact', icon: BarChart3 },
    { id: 'ngos', label: 'NGO Verification', icon: ShieldCheck, badge: pendingNgosCount },
    { id: 'users', label: 'User Management', icon: Users },
    { id: 'donations', label: 'All Donations', icon: Package },
    { id: 'reports', label: 'Reports & Complaints', icon: Flag, badge: openReportsCount },
  ];

  return (
    <DashboardLayout
      title="Admin Command Center"
      subtitle="Platform analytics, NGO verification, user governance, and donation oversight"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {loading ? (
        <LoadingSpinner label="Loading platform analytics..." />
      ) : (
        <>
          {activeTab === 'analytics' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Total Users" value={s.totalUsers} subtitle={`${s.totalRestaurants} restaurants · ${s.activeVolunteers} volunteers`} icon={Users} />
                <StatCard title="Total Donations" value={s.totalDonations} subtitle={`${s.availableDonations} available · ${s.expiredDonations} expired`} icon={Package} />
                <StatCard title="Verified NGOs" value={s.verifiedNgos} subtitle={`${s.pendingNgos} awaiting review`} icon={HeartHandshake} />
                <StatCard
                  title="Meals Rescued"
                  value={s.estimatedMealsRescued}
                  subtitle={`~₹${((s.estimatedMealsRescued || 0) * 80).toLocaleString('en-IN')} saved · ${s.completedDonations} completed`}
                  icon={Utensils}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                  <h3 className="text-base font-extrabold text-[#1E293B]">Donations by Food Category</h3>
                  <p className="text-xs text-slate-500 mb-4">Distribution across surplus categories</p>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.charts.categoryBreakdown || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="count" name="Donations" fill="#16A34A" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                  <h3 className="text-base font-extrabold text-[#1E293B]">Donation Status Breakdown</h3>
                  <p className="text-xs text-slate-500 mb-4">Live snapshot of workflow stages</p>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={analytics.charts.statusBreakdown || []}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={95}
                          label={({ name, value }) => `${name} (${value})`}
                        >
                          {(analytics.charts.statusBreakdown || []).map((_, index) => (
                            <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h3 className="text-base font-extrabold text-[#1E293B]">7-Day Donation & Rescued Meals Trend</h3>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.charts.dailyTrend || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="donations" name="Donations" fill="#14532D" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="meals" name="Est. Meals" fill="#16A34A" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ngos' && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-[#1E293B]">NGO & Shelter Verification ({ngos.length})</h2>
              {ngos.length === 0 ? (
                <EmptyState icon={ShieldCheck} title="No NGO applications" description="Registered NGOs will appear here." />
              ) : (
                <div className="space-y-3">
                  {ngos.map((ngo) => (
                    <div
                      key={ngo._id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={ngo.verificationStatus} />
                          <span className="text-xs font-semibold text-slate-400">
                            Reg #: {ngo.registrationNumber}
                          </span>
                          <span className="text-xs text-slate-400">{ngo.organizationType}</span>
                        </div>
                        <h3 className="text-base font-bold text-[#1E293B]">{ngo.organizationName}</h3>
                        <p className="text-xs text-slate-600">
                          {ngo.address} · Capacity: {ngo.capacityMealsPerDay} meals/day
                        </p>
                        <p className="text-xs text-slate-500">
                          Contact: {ngo.contactPerson || ngo.user?.name} ({ngo.user?.email} · {ngo.contactPhone || ngo.user?.phone})
                        </p>
                        {ngo.rejectionReason && (
                          <p className="text-xs text-rose-600 font-medium">Reason: {ngo.rejectionReason}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {ngo.verificationStatus !== 'verified' && (
                          <button
                            type="button"
                            onClick={() => handleVerifyNgo(ngo._id)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white hover:bg-[#14532D]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Verify NGO
                          </button>
                        )}
                        {ngo.verificationStatus !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => setRejectModal({ open: true, ngo, reason: '' })}
                            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                          >
                            Reject
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-extrabold text-[#1E293B]">All Users ({filteredUsers.length})</h2>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold focus:border-[#16A34A] focus:outline-none"
                >
                  <option value="all">All Roles</option>
                  <option value="restaurant">Restaurants</option>
                  <option value="ngo">NGOs</option>
                  <option value="volunteer">Volunteers</option>
                  <option value="admin">Admins</option>
                </select>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">User</th>
                      <th className="px-5 py-3.5">Role</th>
                      <th className="px-5 py-3.5">Organization / Vehicle</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((u) => (
                      <tr key={u._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-[#1E293B]">{u.name}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="px-5 py-3.5 capitalize font-semibold text-slate-700">{u.role}</td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          {u.organizationName || u.vehicleType || '—'}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              u.isActive ? 'bg-green-100 text-green-800' : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {u.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {u.role !== 'admin' && (
                            <button
                              type="button"
                              onClick={() => setConfirmUser(u)}
                              className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition ${
                                u.isActive
                                  ? 'border-rose-200 text-rose-600 hover:bg-rose-50'
                                  : 'border-emerald-200 text-[#16A34A] hover:bg-[#DCFCE7]'
                              }`}
                            >
                              {u.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'donations' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-extrabold text-[#1E293B]">
                  Platform Donations Monitor ({filteredDonations.length})
                </h2>
                <select
                  value={donationStatusFilter}
                  onChange={(e) => setDonationStatusFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold focus:border-[#16A34A] focus:outline-none"
                >
                  <option value="All">All Statuses</option>
                  {[
                    'Available',
                    'Requested',
                    'Reserved',
                    'Volunteer Assigned',
                    'Picked Up',
                    'In Transit',
                    'Delivered',
                    'Completed',
                    'Cancelled',
                    'Expired',
                  ].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Food & Code</th>
                      <th className="px-5 py-3.5">Donor</th>
                      <th className="px-5 py-3.5">Quantity</th>
                      <th className="px-5 py-3.5">Assigned NGO</th>
                      <th className="px-5 py-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDonations.map((d) => (
                      <tr key={d._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-[#1E293B]">{d.foodName}</p>
                          <p className="text-xs text-slate-400">
                            {d.donationCode} · {d.category}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-700">
                          {d.donor?.organizationName || d.donor?.name}
                        </td>
                        <td className="px-5 py-3.5 text-xs font-semibold text-slate-700">
                          {d.quantity} {d.quantityUnit}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          {d.assignedNgo?.organizationName || d.assignedNgo?.name || '—'}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge status={d.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-[#1E293B]">Reports & Complaints ({reports.length})</h2>
              {reports.length === 0 ? (
                <EmptyState icon={Flag} title="No reports submitted" description="Platform complaints will appear here." />
              ) : (
                <div className="space-y-3">
                  {reports.map((rep) => (
                    <div
                      key={rep._id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={rep.status} />
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 capitalize">
                            {rep.targetType} · {rep.severity}
                          </span>
                          <span className="text-xs text-slate-400">
                            {new Date(rep.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-[#1E293B]">{rep.subject}</h3>
                        <p className="text-sm text-slate-600">{rep.description}</p>
                        <p className="text-xs text-slate-400">
                          Submitted by: {rep.reporter?.name} ({rep.reporter?.role})
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={rep.status}
                          onChange={(e) => handleUpdateReport(rep._id, e.target.value)}
                          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold focus:border-[#16A34A] focus:outline-none"
                        >
                          <option value="open">Open</option>
                          <option value="investigating">Investigating</option>
                          <option value="resolved">Resolved</option>
                          <option value="dismissed">Dismissed</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmUser)}
        title={confirmUser?.isActive ? 'Deactivate User' : 'Activate User'}
        message={`Are you sure you want to ${confirmUser?.isActive ? 'deactivate' : 'activate'} ${confirmUser?.name}?`}
        confirmLabel={confirmUser?.isActive ? 'Deactivate' : 'Activate'}
        variant={confirmUser?.isActive ? 'danger' : 'primary'}
        onConfirm={handleToggleUserStatus}
        onCancel={() => setConfirmUser(null)}
      />

      {rejectModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <h3 className="text-lg font-extrabold text-[#1E293B]">
              Reject "{rejectModal.ngo?.organizationName}"
            </h3>
            <form onSubmit={handleRejectNgo} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason for rejection</label>
                <textarea
                  rows={3}
                  required
                  value={rejectModal.reason}
                  onChange={(e) => setRejectModal({ ...rejectModal, reason: e.target.value })}
                  placeholder="Provide clear instructions for resubmission..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setRejectModal({ open: false, ngo: null, reason: '' })}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
