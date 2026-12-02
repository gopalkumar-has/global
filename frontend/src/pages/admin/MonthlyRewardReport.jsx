
import React, { useEffect, useMemo, useState } from 'react';
import api from '../../api/axios';
import {
  Search,
  RefreshCw,
  Wallet,
  Calendar,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  X
} from 'lucide-react';

const money = (value) =>
  `$${(Number(value) || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

const formatDate = (value) => {
  if (!value) return 'Not yet';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Invalid date';

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata'
  });
};

const DailySalaryAdminReport = () => {
  const [report, setReport] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);

  const fetchReport = async () => {
    try {
      setLoading(true);
      setError('');

      const res = await api.get('/admin/monthly-salary-admin-report');

      if (!res.data?.success) {
        throw new Error(res.data?.message || 'Unable to load report');
      }

      setReport(Array.isArray(res.data.data) ? res.data.data : []);
      setTotals(res.data.totals || {});
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err.message ||
        'Failed to fetch salary report'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const filteredReport = useMemo(() => {
    const query = search.toLowerCase().trim();

    return report.filter(user => {
      const matchesSearch =
        !query ||
        String(user.userId || '').toLowerCase().includes(query) ||
        String(user.name || '').toLowerCase().includes(query) ||
        (user.directUsers || []).some(direct =>
          String(direct.userId || '').toLowerCase().includes(query) ||
          String(direct.name || '').toLowerCase().includes(query)
        );

      const matchesStatus =
        statusFilter === 'all' ||
        user.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [report, search, statusFilter]);

  const exportCSV = () => {
    if (!filteredReport.length) {
      alert('No data to export');
      return;
    }

    const columns = [
      'S.No.',
      'User ID',
      'Name',
      'Status',
      'Direct Business',
      'Direct User Count',
      'Direct Users Details',
      'Daily Salary',
      'Salary Start Date',
      'First Package Date',
      'Qualification End Date',
      'Days Paid',
      'Remaining Days',
      'Payout Count',
      'Total Salary Paid',
      'First Paid Date',
      'Last Paid Date',
      'Wallet Balance'
    ];

    const rows = filteredReport.map((user, index) => {
      const directDetails = (user.directUsers || [])
        .map(direct =>
          `${direct.name || 'User'} (#${direct.userId}) - ${money(direct.business)} - ${direct.packageCount || 0} packages`
        )
        .join(' | ');

      return [
        user.serialNumber || index + 1,
        user.userId,
        user.name,
        user.status,
        user.directBusiness,
        user.directUserCount ?? (user.directUsers || []).length,
        directDetails,
        user.dailySalary,
        formatDate(user.salaryStartDate || user.payoutStartAt),
        formatDate(user.firstPackageDate),
        formatDate(user.qualificationEndAt),
        user.salaryDaysPaid,
        user.remainingDays,
        user.payoutCount,
        user.totalSalaryPaid,
        formatDate(user.firstPaidDate),
        formatDate(user.lastPaidDate),
        user.walletBalance
      ];
    });

    const escapeCSV = value =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;

    const csv = [
      columns,
      ...rows
    ].map(row => row.map(escapeCSV).join(',')).join('\n');

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;'
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `Daily_Salary_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const statusColor = status => {
    if (status === 'qualified') {
      return 'bg-green-100 text-green-700 border-green-200';
    }

    if (status === 'completed') {
      return 'bg-blue-100 text-blue-700 border-blue-200';
    }

    if (status === 'not_qualified') {
      return 'bg-red-100 text-red-700 border-red-200';
    }

    return 'bg-amber-100 text-amber-700 border-amber-200';
  };

  return (
    <div className="p-4 space-y-5">

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-gray-800">
            Daily Salary Report
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Actual salary credits, payout dates and wallet details
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={fetchReport}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border px-4 py-2 font-bold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>

          <button
            onClick={exportCSV}
            className="rounded-lg bg-green-600 px-4 py-2 font-bold text-white hover:bg-green-700"
          >
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* SUMMARY */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">

        <div className="rounded-xl border bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-gray-500 text-xs font-bold uppercase">
            <Wallet size={17} />
            Total Users
          </div>
          <p className="text-2xl font-black text-gray-800 mt-2">
            {Number(totals.users || 0).toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-gray-500 text-xs font-bold uppercase">
            <CheckCircle size={17} />
            Qualified
          </div>
          <p className="text-2xl font-black text-green-600 mt-2">
            {Number(totals.qualified || 0).toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-gray-500 text-xs font-bold uppercase">
            <DollarSign size={17} />
            Actual Salary Paid
          </div>
          <p className="text-2xl font-black text-emerald-600 mt-2">
            {money(totals.totalPaid)}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-gray-500 text-xs font-bold uppercase">
            <Calendar size={17} />
            Total Payout Transactions
          </div>
          <p className="text-2xl font-black text-indigo-600 mt-2">
            {Number(totals.totalPayouts || 0).toLocaleString()}
          </p>
        </div>
      </div>

      {/* FILTERS */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            size={17}
            className="absolute left-3 top-3 text-gray-400"
          />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search User ID or Name"
            className="w-full rounded-lg border py-2.5 pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-indigo-300"
          />
        </div>

        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="rounded-lg border bg-white px-3 py-2.5 text-sm"
        >
          <option value="all">All Status</option>
          <option value="qualified">Qualified</option>
          <option value="completed">Completed</option>
          <option value="not_qualified">Not Qualified</option>
          <option value="not_started">Not Started</option>
        </select>
      </div>

      {/* TABLE */}
      <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
        <table className="min-w-[1750px] w-full text-sm text-left">
          <thead className="bg-gray-100 text-gray-600 uppercase text-[10px] tracking-wider">
            <tr>
              <th className="p-3 text-center">S.No.</th>
              <th className="p-3">User</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right" style={{ color: "#334155" }}>Direct Business (15 Days)</th>
              <th className="p-3 text-center">Direct Users</th>
              <th className="p-3 text-right">Daily Salary</th>
              <th className="p-3">Salary Start Date</th>
              <th className="p-3 text-center">Days Paid</th>
              <th className="p-3 text-right">Actual Total Paid</th>
              <th className="p-3">First Payment</th>
              <th className="p-3">Last Payment</th>
              <th className="p-3 text-right">Wallet Balance</th>
              <th className="p-3 text-center">History</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="13" className="p-12 text-center text-indigo-600 font-bold">
                  <RefreshCw className="inline animate-spin mr-2" size={18} />
                  Loading salary report...
                </td>
              </tr>
            ) : filteredReport.length === 0 ? (
              <tr>
                <td colSpan="13" className="p-10 text-center text-gray-500">
                  No salary records found.
                </td>
              </tr>
            ) : (
              filteredReport.map((user, index) => {
                const directUsers = user.directUsers || [];
                const directUserCount =
                  user.directUserCount ?? directUsers.length;

                return (
                  <tr
                    key={user.userId || index}
                    className="border-t hover:bg-gray-50"
                  >
                    <td className="p-3 text-center font-bold text-gray-500">
                      {user.serialNumber || index + 1}
                    </td>

                    <td className="p-3">
                      <p className="font-bold text-gray-800">{user.name}</p>
                      <p className="text-xs text-gray-500">#{user.userId}</p>
                    </td>

                    <td className="p-3">
                      <span className={`inline-block rounded-full border px-2 py-1 text-[10px] font-black uppercase ${statusColor(user.status)}`}>
                        {user.status}
                      </span>
                    </td>

                    <td className="p-3 text-right">
                      <span
                        className="inline-flex min-w-[112px] justify-end rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-extrabold"
                        style={{ color: "#111827", opacity: 1 }}
                        title="Eligible Level-1 direct package business during the 15-day qualification window"
                      >
                        {money(user.directBusiness)}
                      </span>
                      <p className="mt-1 text-[10px] font-semibold" style={{ color: "#64748b" }}>
                        Eligible direct volume
                      </p>
                    </td>

                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => setSelectedUser(user)}
                        disabled={!directUserCount}
                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {directUserCount} View
                      </button>
                    </td>

                    <td className="p-3 text-right font-black text-amber-600">
                      {money(user.dailySalary)}/day
                    </td>

                    <td className="p-3 text-xs text-gray-600">
                      {formatDate(user.salaryStartDate || user.payoutStartAt)}
                    </td>

                    <td className="p-3 text-center">
                      <span className="font-bold">
                        {user.salaryDaysPaid || 0}/90
                      </span>
                      <p className="text-[10px] text-gray-400">
                        {user.remainingDays ?? Math.max(0, 90 - Number(user.salaryDaysPaid || 0))} remaining
                      </p>
                    </td>

                    <td className="p-3 text-right font-black text-green-700">
                      {money(user.totalSalaryPaid)}
                      <p className="text-[10px] text-gray-400 font-normal">
                        {user.payoutCount || 0} credits
                      </p>
                    </td>

                    <td className="p-3 text-xs text-gray-600">
                      {formatDate(user.firstPaidDate)}
                    </td>

                    <td className="p-3 text-xs text-gray-600">
                      {formatDate(user.lastPaidDate)}
                    </td>

                    <td className="p-3 text-right font-bold text-indigo-700">
                      {money(user.walletBalance)}
                    </td>

                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => setSelectedUser(user)}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                      >
                        <Eye size={14} />
                        View
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-gray-500">
        Showing {filteredReport.length} of {report.length} users.
        Actual salary paid is calculated from successful daily_salary transactions.
      </p>

      {/* INDIVIDUAL PAYOUT HISTORY MODAL */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b p-4">
              <div>
                <h3 className="font-black text-gray-800">
                  {selectedUser.name} - Salary Details
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  {selectedUser.name} · #{selectedUser.userId}
                </p>
              </div>

              <button
                onClick={() => setSelectedUser(null)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 border-b bg-gray-50 p-4">
              <div>
                <p className="text-[10px] font-bold uppercase text-gray-500">
                  Total Salary Paid
                </p>
                <p className="text-xl font-black text-green-600">
                  {money(selectedUser.totalSalaryPaid)}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase text-gray-500">
                  Daily Salary
                </p>
                <p className="text-xl font-black text-amber-600">
                  {money(selectedUser.dailySalary)}
                </p>
              </div>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
              {/* DIRECT USERS DETAILS */}
              <section>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h4 className="font-black text-gray-800">Direct Users Business Details</h4>
                  <span className="text-xs font-semibold text-gray-500">
                    {selectedUser.directUserCount ?? selectedUser.directUsers?.length ?? 0} eligible direct users
                  </span>
                </div>

                {selectedUser.directUsers?.length ? (
                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full min-w-[600px] text-sm">
                      <thead className="bg-gray-100 text-xs uppercase text-gray-500">
                        <tr>
                          <th className="p-3 text-left">S.No.</th>
                          <th className="p-3 text-left">Direct User</th>
                          <th className="p-3 text-right">Business</th>
                          <th className="p-3 text-center">Packages</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedUser.directUsers.map((direct, index) => (
                          <React.Fragment key={direct.userId || index}>
                            <tr className="border-t">
                              <td className="p-3 text-gray-500">{index + 1}</td>
                              <td className="p-3">
                                <p className="font-bold text-gray-800">{direct.name || 'User'}</p>
                                <p className="text-xs text-gray-500">#{direct.userId}</p>
                              </td>
                              <td className="p-3 text-right">
                                <span
                                  className="inline-block rounded-md bg-emerald-50 px-2 py-1 font-extrabold"
                                  style={{ color: "#065f46", opacity: 1 }}
                                >
                                  {money(direct.business)}
                                </span>
                              </td>
                              <td className="p-3 text-center">{direct.packageCount || 0}</td>
                            </tr>
                            {direct.packages?.map((pkg, packageIndex) => (
                              <tr key={`${direct.userId}-${packageIndex}`} className="bg-gray-50">
                                <td className="p-2 pl-8 text-xs text-gray-400">↳</td>
                                <td className="p-2 text-xs text-gray-600">
                                  Package {packageIndex + 1}
                                </td>
                                <td className="p-2 text-right text-xs font-semibold text-gray-700">
                                  {money(pkg.amount)}
                                </td>
                                <td className="p-2 text-center text-xs text-gray-500">
                                  {formatDate(pkg.date)}
                                </td>
                              </tr>
                            ))}
                          </React.Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed p-6 text-center text-sm text-gray-500">
                    No eligible direct-user package business found in the 15-day qualification period.
                  </div>
                )}
              </section>

              {/* SALARY PAYMENT HISTORY */}
              <section>
                <h4 className="mb-3 font-black text-gray-800">Salary Payment History</h4>
                {selectedUser.payoutHistory?.length ? (
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-gray-100 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="p-3 text-left">Payment Date</th>
                      <th className="p-3 text-right">Amount</th>
                      <th className="p-3 text-left">Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedUser.payoutHistory.map((payment, index) => (
                      <tr key={index} className="border-b">
                        <td className="p-3 text-xs text-gray-600">
                          {formatDate(payment.date)}
                        </td>
                        <td className="p-3 text-right font-black text-green-700">
                          {money(payment.amount)}
                        </td>
                        <td className="p-3 text-xs text-gray-500">
                          {payment.description || 'Daily Salary'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                ) : (
                  <div className="py-8 text-center text-gray-500">
                    <XCircle className="mx-auto mb-2" size={25} />
                    No successful salary payments yet.
                  </div>
                )}
              </section>
            </div>

            <div className="border-t p-3 text-right">
              <button
                onClick={() => setSelectedUser(null)}
                className="rounded-lg bg-gray-800 px-5 py-2 text-sm font-bold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default DailySalaryAdminReport;
