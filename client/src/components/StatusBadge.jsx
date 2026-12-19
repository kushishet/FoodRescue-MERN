const STATUS_STYLES = {
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Requested: 'bg-amber-50 text-amber-700 border-amber-200',
  Reserved: 'bg-sky-50 text-sky-700 border-sky-200',
  'Volunteer Assigned': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Picked Up': 'bg-violet-50 text-violet-700 border-violet-200',
  'In Transit': 'bg-blue-50 text-blue-700 border-blue-200',
  Delivered: 'bg-teal-50 text-teal-700 border-teal-200',
  Completed: 'bg-green-100 text-green-800 border-green-300',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  Expired: 'bg-rose-50 text-rose-700 border-rose-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Accepted: 'bg-green-100 text-green-800 border-green-300',
  'Pending Assignment': 'bg-amber-50 text-amber-700 border-amber-200',
  Assigned: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  verified: 'bg-green-100 text-green-800 border-green-300',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  open: 'bg-amber-50 text-amber-700 border-amber-200',
  investigating: 'bg-blue-50 text-blue-700 border-blue-200',
  resolved: 'bg-green-100 text-green-800 border-green-300',
  dismissed: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}>
      {status}
    </span>
  );
}
