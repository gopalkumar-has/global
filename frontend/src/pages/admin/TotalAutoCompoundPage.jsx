// import React, { useEffect, useState } from 'react';
// import api from "../../api/axios";
// import Papa from 'papaparse';
// import { saveAs } from 'file-saver';
// import { Layers } from 'lucide-react';

// const getISTDateStr = (dateObj = new Date()) => {
//   if (!dateObj) return '';
//   return new Date(dateObj).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
// };

// const getISTDateTimeString = (dateString) => {
//   if (!dateString) return '';
//   return new Date(dateString).toLocaleString('en-IN', {
//     timeZone: 'Asia/Kolkata',
//     day: '2-digit', month: 'short', year: 'numeric',
//     hour: '2-digit', minute: '2-digit', hour12: true
//   });
// };

// const TotalAutoCompoundPage = () => {
//   const [compoundUsers, setCompoundUsers] = useState([]);
//   const [filteredUsers, setFilteredUsers] = useState([]);
//   const [loading, setLoading] = useState(true);

//   const [searchId, setSearchId] = useState('');
//   const [searchDuration, setSearchDuration] = useState(''); 
//   const [fromDate, setFromDate] = useState('');
//   const [toDate, setToDate] = useState('');
  
//   const [currentPage, setCurrentPage] = useState(1);
//   const [itemsPerPage, setItemsPerPage] = useState(20); 

//   useEffect(() => {
//     const fetchCompoundUsers = async () => {
//       try {
//         const token = localStorage.getItem('adminToken');
//         const res = await api.get('/admin/auto-compound-users', {
//           headers: { Authorization: `Bearer ${token}` },
//         });
//         setCompoundUsers(res.data || []);
//       } catch (err) {
//         console.error("Auto Compound Fetch Error:", err);
//       } finally {
//         setLoading(false);
//       }
//     };
//     fetchCompoundUsers();
//   }, []);

//   useEffect(() => {
//     const filtered = compoundUsers.filter((user) => {
//       const matchesId = searchId ? String(user.userId).includes(searchId) : true;
//       const matchesDuration = searchDuration ? String(user.duration) === searchDuration : true; 

//       const dateStr = user.date ? getISTDateStr(new Date(user.date)) : null;
//       const matchesFrom = fromDate ? dateStr && dateStr >= fromDate : true;
//       const matchesTo = toDate ? dateStr && dateStr <= toDate : true;

//       return matchesId && matchesDuration && matchesFrom && matchesTo;
//     });

//     setFilteredUsers(filtered);
//     setCurrentPage(1);
//   }, [searchId, searchDuration, fromDate, toDate, compoundUsers]);

//   const todayIST = getISTDateStr(); 
  
//   let totalBusiness = 0;
//   let todayBusiness = 0;
//   let todayCount = 0;

//   filteredUsers.forEach(u => {
//       const amt = Number(u.amount) || 0;
//       const dateStr = u.date ? getISTDateStr(new Date(u.date)) : null;

//       totalBusiness += amt;
//       if (dateStr === todayIST) {
//           todayBusiness += amt;
//           todayCount++;
//       }
//   });

//   const totalPages = Math.ceil(filteredUsers.length / itemsPerPage) || 1;
//   const startIndex = (currentPage - 1) * itemsPerPage;
//   const paginatedUsers = filteredUsers.slice(startIndex, startIndex + itemsPerPage);

//   const exportToCSV = () => {
//     const table = filteredUsers.map((u, i) => ({
//       SNo: i + 1,
//       UserID: u.userId,
//       Name: u.name || '',
//       ActivatedBy: u.topUpBy || 'Self',
//       Amount: u.amount,
//       CycleDays: `${u.duration} Days`,
//       Status: u.status,
//       Date: getISTDateTimeString(u.date),
//     }));

//     const csv = Papa.unparse(table);
//     const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
//     saveAs(blob, `auto-compound-report-${Date.now()}.csv`);
//   };

//   return (
//     <div className="p-6 max-w-7xl pt-24 text-black mx-auto">
//       <h2 className="text-3xl font-bold text-indigo-700 mb-6 flex items-center gap-3">
//         <Layers className="text-[#d4af37]" size={32} /> Auto Compound Report (6%)
//       </h2>

//       {/* FILTER SECTION */}
//       <div className="flex flex-col md:flex-row gap-4 mb-6 flex-wrap bg-slate-50 p-4 rounded-xl border border-slate-200">
//         <input
//           type="text"
//           placeholder="Search User ID"
//           value={searchId}
//           onChange={(e) => setSearchId(e.target.value)}
//           className="px-4 py-2 border rounded w-full md:flex-1 shadow-sm outline-none font-semibold"
//         />

//         <select
//           value={searchDuration}
//           onChange={(e) => setSearchDuration(e.target.value)}
//           className="px-4 py-2 border rounded w-full md:flex-1 shadow-sm outline-none font-semibold text-slate-700"
//         >
//           <option value="">All Cycles</option>
//           <option value="25">25 Days Cycle</option>
//           <option value="50">50 Days Cycle</option>
//           <option value="100">100 Days Cycle</option>
//         </select>

//         <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="px-4 py-2 border rounded shadow-sm outline-none font-semibold" />
//         <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="px-4 py-2 border rounded shadow-sm outline-none font-semibold" />
        
//         <button onClick={() => { setFromDate(''); setToDate(''); setSearchDuration(''); setSearchId(''); }} className="bg-gray-200 text-gray-700 font-bold px-4 py-2 rounded hover:bg-gray-300 transition shadow-sm text-xs">Clear</button>
//       </div>

//       {/* 🚀 MAIN STATS CARDS */}
//       <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
//         <div className="bg-[#131927] border border-[#d4af37] p-4 rounded-xl">
//             <p className="text-[#e4c568] text-[10px] font-black uppercase tracking-widest">Total Activations</p>
//             <p className="text-white text-3xl font-black">{filteredUsers.length}</p>
//         </div>
//         <div className="bg-[#131927] border border-[#d4af37] p-4 rounded-xl">
//             <p className="text-[#e4c568] text-[10px] font-black uppercase tracking-widest">Total Business</p>
//             <p className="text-[#00ff88] text-3xl font-black">${totalBusiness}</p>
//         </div>
//         <div className="bg-[#131927] border border-slate-700 p-4 rounded-xl">
//             <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest">Today's Activations</p>
//             <p className="text-white text-3xl font-black">{todayCount}</p>
//         </div>
//         <div className="bg-[#131927] border border-slate-700 p-4 rounded-xl">
//             <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest">Today's Business</p>
//             <p className="text-[#00ff88] text-3xl font-black">${todayBusiness}</p>
//         </div>
//       </div>

//       <div className="flex justify-between items-center mb-4 mt-4">
//         <button onClick={exportToCSV} className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded shadow-sm font-black uppercase tracking-wider text-[11px]">Export CSV</button>
//       </div>

//       {/* DATA TABLE */}
//       {loading ? (
//         <div className="text-center p-10 text-gray-500 font-bold uppercase tracking-widest animate-pulse">⏳ Loading Auto Compound Data...</div>
//       ) : (
//         <div className="overflow-auto border rounded-lg shadow-sm bg-white">
//           <table className="min-w-full text-sm text-left">
//             <thead className="bg-[#131927] text-[#e4c568] border-b border-[#d4af37]">
//               <tr>
//                 <th className="px-4 py-3 font-black uppercase tracking-widest text-[11px]">User ID</th>
//                 <th className="px-4 py-3 font-black uppercase tracking-widest text-[11px]">Name</th>
//                 <th className="px-4 py-3 font-black uppercase tracking-widest text-[11px]">Amount</th>
//                 <th className="px-4 py-3 font-black uppercase tracking-widest text-[11px]">Cycle</th>
//                 <th className="px-4 py-3 font-black uppercase tracking-widest text-[11px]">Topped Up By</th>
//                 <th className="px-4 py-3 font-black uppercase tracking-widest text-[11px]">Status</th>
//                 <th className="px-4 py-3 font-black uppercase tracking-widest text-[11px]">Date (IST)</th>
//               </tr>
//             </thead>
//             <tbody className="divide-y divide-slate-100">
//               {paginatedUsers.length === 0 ? (
//                 <tr><td colSpan="7" className="text-center py-10 text-gray-400 font-bold uppercase tracking-widest">No records found</td></tr>
//               ) : (
//                 paginatedUsers.map((u, i) => (
//                   <tr key={u._id || i} className="hover:bg-slate-50 transition-colors">
//                     <td className="px-4 py-3 font-black text-indigo-600">#{u.userId}</td>
//                     <td className="px-4 py-3 text-gray-800 font-bold capitalize">{u.name}</td>
//                     <td className="px-4 py-3 text-emerald-600 font-black">${u.amount}</td>
//                     <td className="px-4 py-3">
//                         <span className="bg-[#d4af37]/20 text-[#d4af37] font-black border border-[#d4af37] px-2 py-1 rounded text-[10px] uppercase">{u.duration} Days</span>
//                     </td>
//                     <td className="px-4 py-3 text-xs font-bold text-gray-600">{u.topUpBy}</td>
//                     <td className="px-4 py-3">
//                         <span className={`px-2 py-1 rounded text-[10px] font-black uppercase tracking-widest ${u.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{u.status}</span>
//                     </td>
//                     <td className="px-4 py-3 text-slate-500 font-bold text-[11px] whitespace-nowrap">{getISTDateTimeString(u.date)}</td>
//                   </tr>
//                 ))
//               )}
//             </tbody>
//           </table>
//         </div>
//       )}

//       {/* PAGINATION */}
//       {totalPages > 1 && (
//         <div className="flex justify-center gap-4 mt-6">
//           <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="px-5 py-2 rounded bg-indigo-600 text-white font-black text-xs">Prev</button>
//           <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="px-5 py-2 rounded bg-indigo-600 text-white font-black text-xs">Next</button>
//         </div>
//       )}
//     </div>
//   );
// };

// export default TotalAutoCompoundPage;

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../../api/axios';
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import {
  Layers, RefreshCw, Search, Download, Users, Wallet,
  Activity, CheckCircle2, CalendarDays, Filter, X,
  ChevronLeft, ChevronRight, Phone, UserRound, Clock3
} from 'lucide-react';

const money = value =>
  Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const getISTDateStr = value => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};

const getISTDateTimeString = value => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

const statusStyle = status => {
  const value = String(status || '').toLowerCase();
  if (value === 'active') return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
  if (value === 'completed') return 'bg-blue-50 text-blue-700 ring-blue-200';
  if (value === 'distribution') return 'bg-amber-50 text-amber-700 ring-amber-200';
  return 'bg-slate-100 text-slate-600 ring-slate-200';
};

const TotalAutoCompoundPage = () => {
  const [compoundUsers, setCompoundUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchId, setSearchId] = useState('');
  const [searchName, setSearchName] = useState('');
  const [searchDuration, setSearchDuration] = useState('');
  const [searchStatus, setSearchStatus] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  const fetchCompoundUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('adminToken');
      const res = await api.get('/admin/auto-compound-users', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const rows = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
          ? res.data.data
          : [];
      setCompoundUsers(rows);
    } catch (err) {
      console.error('Auto Compound V2 Fetch Error:', err);
      setError(err.response?.data?.message || 'Unable to load Auto Compound records.');
      setCompoundUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCompoundUsers();
  }, [fetchCompoundUsers]);

  const filteredUsers = useMemo(() => {
    const idQuery = searchId.trim().toLowerCase();
    const nameQuery = searchName.trim().toLowerCase();

    return compoundUsers.filter(user => {
      const matchesId = !idQuery || String(user.userId || '').toLowerCase().includes(idQuery);
      const matchesName = !nameQuery || String(user.name || '').toLowerCase().includes(nameQuery);
      const matchesDuration = !searchDuration ||
        String(user.duration || user.selectedDays || '') === searchDuration;
      const matchesStatus = !searchStatus ||
        String(user.status || '').toLowerCase() === searchStatus;
      const dateStr = getISTDateStr(user.date);
      const matchesFrom = !fromDate || (dateStr && dateStr >= fromDate);
      const matchesTo = !toDate || (dateStr && dateStr <= toDate);
      return matchesId && matchesName && matchesDuration &&
        matchesStatus && matchesFrom && matchesTo;
    });
  }, [compoundUsers, searchId, searchName, searchDuration, searchStatus, fromDate, toDate]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchId, searchName, searchDuration, searchStatus, fromDate, toDate, itemsPerPage]);

  const todayIST = getISTDateStr(new Date());
  const stats = useMemo(() => filteredUsers.reduce((acc, user) => {
    const amount = Number(user.amount || 0);
    const status = String(user.status || '').toLowerCase();
    acc.totalCount += 1;
    acc.totalBusiness += amount;
    if (status === 'active') {
      acc.activeCount += 1;
      acc.activeBusiness += amount;
    }
    if (status === 'completed') acc.completedCount += 1;
    if (getISTDateStr(user.date) === todayIST) {
      acc.todayCount += 1;
      acc.todayBusiness += amount;
    }
    return acc;
  }, {
    totalCount: 0, totalBusiness: 0, activeCount: 0,
    activeBusiness: 0, completedCount: 0, todayCount: 0, todayBusiness: 0
  }), [filteredUsers, todayIST]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedUsers = filteredUsers.slice(startIndex, startIndex + itemsPerPage);

  const clearFilters = () => {
    setSearchId('');
    setSearchName('');
    setSearchDuration('');
    setSearchStatus('');
    setFromDate('');
    setToDate('');
  };

  const exportToCSV = () => {
    const rows = filteredUsers.map((user, index) => ({
      SNo: index + 1,
      PackageID: user.packageId || user._id,
      UserID: user.userId,
      Name: user.name,
      Mobile: user.mobile,
      ActivatedBy: user.topUpBy,
      Amount: user.amount,
      SelectedDays: user.selectedDays || user.duration,
      DaysCompleted: user.daysCompleted,
      DaysRemaining: user.daysRemaining,
      CurrentBalance: user.currentBalance,
      OriginalAmountSeparated: user.originalAmountSeparated,
      RemainingAmount: user.remainingAmount,
      DailyInstallment: user.dailyInstallment,
      DistributionDays: user.distributionDays,
      DistributionDaysCompleted: user.distributionDaysCompleted,
      DistributionDaysRemaining: user.distributionDaysRemaining,
      Status: user.status,
      StartDate: getISTDateTimeString(user.startDate),
      EndDate: getISTDateTimeString(user.endDate),
      ActivatedAtIST: getISTDateTimeString(user.date)
    }));
    const csv = Papa.unparse(rows);
    saveAs(
      new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
      `auto-compound-v2-report-${Date.now()}.csv`
    );
  };

  const StatCard = ({ label, value, detail, Icon, accent }) => (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.05)]">
      <div className={`absolute left-0 top-0 h-full w-1 ${accent}`} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.13em] text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">{value}</p>
          <p className="mt-1 text-xs font-medium text-slate-500">{detail}</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
          <Icon size={20} className="text-slate-700" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f5f7fb] px-3 pb-10 pt-24 text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1600px]">
        {/* Page heading */}
        <div className="mb-7 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-slate-900 p-3.5 shadow-lg shadow-slate-900/10">
              <Layers size={27} className="text-amber-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                  Auto Compound 
                </h1>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 ring-1 ring-amber-200">
                  Admin Report
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                Monitor package activations, member details and cycle progress
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={fetchCompoundUsers}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              Refresh Data
            </button>
            <button
              onClick={exportToCSV}
              disabled={!filteredUsers.length}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download size={15} /> Export CSV
            </button>
          </div>
        </div>

        {/* Summary cards */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Activations"
            value={stats.totalCount}
            detail={`${stats.todayCount} activations today`}
            Icon={Users}
            accent="bg-indigo-500"
          />
          <StatCard
            label="Total Business"
            value={`$${money(stats.totalBusiness)}`}
            detail={`Today: $${money(stats.todayBusiness)}`}
            Icon={Wallet}
            accent="bg-emerald-500"
          />
          <StatCard
            label="Active Packages"
            value={stats.activeCount}
            detail={`Active amount: $${money(stats.activeBusiness)}`}
            Icon={Activity}
            accent="bg-amber-500"
          />
          <StatCard
            label="Completed Packages"
            value={stats.completedCount}
            detail="Based on current filters"
            Icon={CheckCircle2}
            accent="bg-blue-500"
          />
        </div>

        {/* Filters */}
        <section className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-indigo-50 p-2">
                <Filter size={16} className="text-indigo-600" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Search & Filters</h2>
                <p className="text-xs text-slate-500">Find packages by member, cycle, status or date</p>
              </div>
            </div>
            <button
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <X size={14} /> Clear all
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">Member ID</span>
              <div className="flex items-center rounded-xl border border-slate-200 bg-white px-3 transition focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
                <Search size={15} className="shrink-0 text-slate-400" />
                <input
                  value={searchId}
                  onChange={e => setSearchId(e.target.value)}
                  placeholder="Enter member ID"
                  className="w-full border-0 bg-transparent px-2.5 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
                />
              </div>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">Member Name</span>
              <div className="flex items-center rounded-xl border border-slate-200 bg-white px-3 transition focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
                <UserRound size={15} className="shrink-0 text-slate-400" />
                <input
                  value={searchName}
                  onChange={e => setSearchName(e.target.value)}
                  placeholder="Enter member name"
                  className="w-full border-0 bg-transparent px-2.5 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
                />
              </div>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">Package Cycle</span>
              <select
                value={searchDuration}
                onChange={e => setSearchDuration(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">All cycles</option>
                <option value="25">25 Days</option>
                <option value="50">50 Days</option>
                <option value="100">100 Days</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">Package Status</span>
              <select
                value={searchStatus}
                onChange={e => setSearchStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="distribution">Distribution</option>
                <option value="completed">Completed</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">From Date (IST)</span>
              <div className="flex items-center rounded-xl border border-slate-200 px-3 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
                <CalendarDays size={15} className="text-slate-400" />
                <input
                  type="date"
                  value={fromDate}
                  onChange={e => setFromDate(e.target.value)}
                  className="w-full bg-transparent px-2.5 py-2.5 text-sm text-slate-700 outline-none"
                />
              </div>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">To Date (IST)</span>
              <div className="flex items-center rounded-xl border border-slate-200 px-3 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
                <CalendarDays size={15} className="text-slate-400" />
                <input
                  type="date"
                  value={toDate}
                  onChange={e => setToDate(e.target.value)}
                  className="w-full bg-transparent px-2.5 py-2.5 text-sm text-slate-700 outline-none"
                />
              </div>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">Rows Per Page</span>
              <select
                value={itemsPerPage}
                onChange={e => setItemsPerPage(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                <option value={10}>10 rows</option>
                <option value={20}>20 rows</option>
                <option value={50}>50 rows</option>
                <option value={100}>100 rows</option>
              </select>
            </label>
            <div className="flex items-end">
              <div className="w-full rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-500 ring-1 ring-slate-100">
                <span className="font-bold text-slate-800">{filteredUsers.length}</span> matching records
              </div>
            </div>
          </div>
        </section>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {/* Records table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Auto Compound Package Records</h2>
              <p className="mt-0.5 text-xs text-slate-500">Detailed member and package activity</p>
            </div>
            <div className="text-xs font-medium text-slate-500">
              Showing <span className="font-bold text-slate-900">{paginatedUsers.length}</span> of{' '}
              <span className="font-bold text-slate-900">{filteredUsers.length}</span>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 px-4 py-16">
              <RefreshCw size={25} className="animate-spin text-indigo-500" />
              <p className="text-sm font-medium text-slate-500">Loading Auto Compound records…</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1450px] text-left text-sm">
                <thead className="bg-slate-50">
                  <tr className="border-y border-slate-100 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500">
                    <th className="px-4 py-4">Member Details</th>
                    <th className="px-4 py-4">Package</th>
                    <th className="px-4 py-4">Activated By</th>
                    <th className="px-4 py-4">Cycle Progress</th>
                    <th className="px-4 py-4">Distribution</th>
                    <th className="px-4 py-4">Current Balance</th>
                    <th className="px-4 py-4">Remaining Amount</th>
                    <th className="px-4 py-4">Status</th>
                    <th className="px-4 py-4">Package Dates</th>
                    <th className="px-4 py-4">Activated At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedUsers.length === 0 ? (
                    <tr>
                      <td colSpan="10" className="px-4 py-16 text-center">
                        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100">
                          <Layers size={22} className="text-slate-400" />
                        </div>
                        <p className="font-semibold text-slate-700">
                          {error ? 'Unable to display records' : 'No records found'}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Try changing or clearing your filters.
                        </p>
                      </td>
                    </tr>
                  ) : paginatedUsers.map(user => (
                    <tr key={user._id} className="transition-colors hover:bg-indigo-50/30">
                      <td className="px-4 py-4">
                        <div className="font-bold text-indigo-700">#{user.userId || '—'}</div>
                        <div className="mt-1 flex items-center gap-1.5 font-semibold text-slate-800">
                          <UserRound size={13} className="text-slate-400" />
                          {user.name || 'Unknown'}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                          <Phone size={12} /> {user.mobile || 'N/A'}
                        </div>
                        <div className="mt-1 max-w-[170px] truncate text-[10px] text-slate-400" title={user.packageId}>
                          ID: {user.packageId || user._id || '—'}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="font-extrabold text-slate-900">${money(user.amount)}</div>
                        <span className="mt-1 inline-flex rounded-md bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700 ring-1 ring-amber-100">
                          {user.selectedDays || user.duration || 0} DAYS
                        </span>
                      </td>
                      <td className="max-w-[180px] px-4 py-4">
                        <span className="font-semibold text-slate-700">{user.topUpBy || 'Self'}</span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="font-bold text-slate-800">
                          {user.daysCompleted || 0} / {user.selectedDays || user.duration || 0}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {user.daysRemaining || 0} days remaining
                        </div>
                        <div className="mt-2 h-1.5 w-28 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-indigo-500"
                            style={{
                              width: `${Math.min(100, (Number(user.daysCompleted || 0) / Math.max(1, Number(user.selectedDays || user.duration || 0))) * 100)}%`
                            }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="font-bold text-slate-800">
                          {user.distributionDaysCompleted || 0} / {user.distributionDays || 0}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {user.distributionDaysRemaining || 0} days remaining
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 font-bold text-emerald-700">
                        ${money(user.currentBalance)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-700">
                        ${money(user.remainingAmount)}
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ${statusStyle(user.status)}`}>
                          {user.status || 'Unknown'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <CalendarDays size={12} className="text-slate-400" />
                          {getISTDateTimeString(user.startDate)}
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5 text-slate-400">
                          <Clock3 size={12} /> End: {getISTDateTimeString(user.endDate)}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs font-medium text-slate-600">
                        {getISTDateTimeString(user.date)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && filteredUsers.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                Showing {startIndex + 1}–{Math.min(startIndex + itemsPerPage, filteredUsers.length)} of {filteredUsers.length} packages
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                  disabled={safePage === 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={14} /> Previous
                </button>
                <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700">
                  {safePage} / {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
                  disabled={safePage === totalPages}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default TotalAutoCompoundPage;
