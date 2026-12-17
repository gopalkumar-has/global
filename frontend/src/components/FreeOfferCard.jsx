
// // import React, { useCallback, useEffect, useState } from "react";
// // import {
// //   Gift,
// //   Clock,
// //   CheckCircle,
// //   AlertCircle,
// //   ShieldCheck,
// //   Sparkles,
// //   RefreshCw,
// //   Lock,
// //   Unlock,
// //   TrendingUp,
// //   Users,
// //   Wallet,
// //   Target
// // } from "lucide-react";
// // import api from "../api/axios";

// // const FreeOfferCard = () => {
// //   const [offer, setOffer] = useState(null);
// //   const [eligible, setEligible] = useState(false);
// //   const [loading, setLoading] = useState(true);
// //   const [claiming, setClaiming] = useState(false);
// //   const [refreshing, setRefreshing] = useState(false);
// //   const [message, setMessage] = useState("");
// //   const [messageType, setMessageType] = useState("success");

// //   const fetchOffer = useCallback(async (silent = false) => {
// //     try {
// //       if (!silent) setLoading(true);

// //       const res = await api.get("/free-offer");

// //       if (!res.data?.success) {
// //         throw new Error(
// //           res.data?.message || "Unable to load offer"
// //         );
// //       }

// //       setEligible(Boolean(res.data.eligible));

// //       if (res.data.claimed && res.data.data) {
// //         setOffer(res.data.data);
// //       } else if (res.data.eligible && res.data.data) {
// //         setOffer({
// //           ...res.data.data,
// //           status: "available"
// //         });
// //       } else {
// //         setOffer(null);
// //       }
// //     } catch (error) {
// //       console.error("Free package status error:", error);

// //       setMessage(
// //         error.response?.data?.message ||
// //         error.message ||
// //         "Unable to load free package."
// //       );

// //       setMessageType("error");
// //     } finally {
// //       setLoading(false);
// //       setRefreshing(false);
// //     }
// //   }, []);

// //   useEffect(() => {
// //     fetchOffer();
// //   }, [fetchOffer]);

// //   const refreshStatus = async () => {
// //     setRefreshing(true);
// //     setMessage("");
// //     await fetchOffer(true);
// //   };

// //   const claimOffer = async () => {
// //     try {
// //       setClaiming(true);
// //       setMessage("");

// //       const res = await api.post("/free-offer/activate");

// //       if (res.data?.success) {
// //         setOffer(res.data.data);
// //         setEligible(false);

// //         setMessage(
// //           "FREE $10 package claimed successfully. Your 45-day reward period has started."
// //         );

// //         setMessageType("success");

// //         await fetchOffer(true);
// //       } else {
// //         setMessage(
// //           res.data?.message || "Unable to claim free offer."
// //         );

// //         setMessageType("error");
// //       }
// //     } catch (error) {
// //       setMessage(
// //         error.response?.data?.message ||
// //         "Unable to claim free offer."
// //       );

// //       setMessageType("error");
// //     } finally {
// //       setClaiming(false);
// //     }
// //   };

// //   const money = (value) =>
// //     `$${Number(value || 0).toFixed(2)}`;

// //   const formatDate = (value) => {
// //     if (!value) return "Not available";

// //     const date = new Date(value);

// //     if (Number.isNaN(date.getTime())) {
// //       return "Not available";
// //     }

// //     return date.toLocaleString("en-IN", {
// //       day: "2-digit",
// //       month: "short",
// //       year: "numeric",
// //       hour: "2-digit",
// //       minute: "2-digit"
// //     });
// //   };

// //   const getRemainingDays = (deadline) => {
// //     if (!deadline) return 0;

// //     return Math.max(
// //       0,
// //       Math.ceil(
// //         (new Date(deadline).getTime() - Date.now()) /
// //           86400000
// //       )
// //     );
// //   };

// //   const ProgressBar = ({ value, target = 50 }) => {
// //     const percentage = Math.min(
// //       100,
// //       Math.max(
// //         0,
// //         (Number(value || 0) / target) * 100
// //       )
// //     );

// //     return (
// //       <div className="mt-2">
// //         <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
// //           <div
// //             className="h-full rounded-full bg-gradient-to-r from-[#b88a25] to-[#f4cf72] transition-all duration-500"
// //             style={{ width: `${percentage}%` }}
// //           />
// //         </div>

// //         <div className="mt-1 flex justify-between text-[9px] text-gray-500">
// //           <span>{percentage.toFixed(0)}% completed</span>
// //           <span>Target $50</span>
// //         </div>
// //       </div>
// //     );
// //   };

// //   const BusinessCard = ({
// //     title,
// //     amount,
// //     icon: Icon,
// //     description
// //   }) => {
// //     const completed = Number(amount || 0) >= 50;

// //     return (
// //       <div className="rounded-lg border border-[#b89545]/25 bg-[#11110e] p-3">
// //         <div className="flex items-center justify-between gap-2">
// //           <div className="flex items-center gap-1.5">
// //             <Icon size={14} className="text-[#eab308]" />
// //             <span className="text-[11px] font-bold text-gray-300">
// //               {title}
// //             </span>
// //           </div>

// //           {completed ? (
// //             <CheckCircle
// //               size={14}
// //               className="text-green-400"
// //             />
// //           ) : (
// //             <Clock
// //               size={13}
// //               className="text-yellow-500"
// //             />
// //           )}
// //         </div>

// //         <p className="mt-2 text-xl font-black text-[#f4cf72]">
// //           {money(amount)}
// //         </p>

// //         <p className="mt-1 text-[9px] text-gray-500">
// //           {description}
// //         </p>

// //         <ProgressBar value={amount} />
// //       </div>
// //     );
// //   };

// //   if (loading) {
// //     return (
// //       <div className="mb-4 animate-pulse rounded-xl border border-yellow-500/20 bg-[#0b0b0b] p-4">
// //         <div className="h-4 w-36 rounded bg-yellow-500/10" />
// //         <div className="mt-3 h-6 w-48 rounded bg-white/10" />
// //         <div className="mt-4 h-16 rounded-lg bg-white/5" />
// //       </div>
// //     );
// //   }

// //   if (!offer && !eligible) return null;

// //   const status = offer?.status || "available";

// //   const active = status === "active";
// //   const completed = status === "completed";
// //   const expired = status === "expired";

// //   const roiEligible = Boolean(offer?.roiEligible);

// //   const personal = Number(
// //     offer?.personalBusiness || 0
// //   );

// //   const strong = Number(
// //     offer?.strongLegBusiness || 0
// //   );

// //   const other = Number(
// //     offer?.otherLegBusiness || 0
// //   );

// //   const lockedPoints = Number(
// //     offer?.lockedRewardPoints || 0
// //   );

// //   const releasedPoints = Number(
// //     offer?.releasedRewardPoints || 0
// //   );

// //   const cancelledPoints = Number(
// //     offer?.cancelledRewardPoints || 0
// //   );

// //   const daysCompleted = Number(
// //     offer?.daysCompleted || 0
// //   );

// //   const totalDays = Number(
// //     offer?.totalDays || 45
// //   );

// //   const expiryDate =
// //     offer?.expiryDate ||
// //     offer?.claimDeadline;

// //   const remainingDays = getRemainingDays(expiryDate);

// //   const personalQualified = personal >= 50;

// //   const teamQualified =
// //     strong >= 50 && other >= 50;

// //   const qualificationComplete =
// //     personalQualified || teamQualified;

// //   const roiMethod =
// //     offer?.roiEligibilityMethod ||
// //     offer?.eligibilityMethod;

// //   const verifiedThrough =
// //     roiMethod === "personal"
// //       ? "Personal Business"
// //       : roiMethod === "team"
// //         ? "Strong Leg + Other Leg"
// //         : personalQualified
// //           ? "Personal Business"
// //           : teamQualified
// //             ? "Strong Leg + Other Leg"
// //             : "Not Completed";

// //   return (
// //     <section className="relative mb-4 overflow-hidden rounded-xl border border-[#b89545]/50 bg-[#080808] shadow-[0_8px_25px_rgba(0,0,0,0.35)]">

// //       <div className="pointer-events-none absolute -right-16 -top-20 h-44 w-44 rounded-full bg-yellow-500/10 blur-[65px]" />

// //       <div className="pointer-events-none absolute -bottom-16 -left-16 h-40 w-40 rounded-full bg-amber-600/10 blur-[60px]" />

// //       <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#eab308] to-transparent" />

// //       <div className="relative z-10 p-3.5 sm:p-4">

// //         {/* Header */}
// //         <div className="flex items-center justify-between gap-2">
// //           <div className="flex items-center gap-2.5">
// //             <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-yellow-500/30 bg-yellow-500/10">
// //               <Gift
// //                 size={21}
// //                 className="text-[#f4cf72]"
// //               />
// //             </div>

// //             <div>
// //               <div className="mb-0.5 flex items-center gap-1">
// //                 <Sparkles
// //                   size={10}
// //                   className="text-yellow-500"
// //                 />

// //                 <p className="text-[9px] font-bold uppercase tracking-[2px] text-[#c9a95c]">
// //                   Special Welcome Offer
// //                 </p>
// //               </div>

// //               <h2 className="text-base font-black text-[#f5e6b8] sm:text-lg">
// //                 FREE $10 PACKAGE
// //               </h2>
// //             </div>
// //           </div>

// //           <button
// //             type="button"
// //             onClick={refreshStatus}
// //             disabled={refreshing}
// //             className="flex items-center gap-1.5 rounded-md border border-yellow-500/30 bg-yellow-500/10 px-2.5 py-1.5 text-[10px] font-bold text-yellow-400 hover:bg-yellow-500/20 disabled:opacity-50"
// //           >
// //             <RefreshCw
// //               size={12}
// //               className={refreshing ? "animate-spin" : ""}
// //             />

// //             Refresh
// //           </button>
// //         </div>

// //         {/* Package details */}
// //         <div className="mt-3 grid grid-cols-2 gap-2">
// //           <div className="rounded-lg border border-[#b89545]/25 bg-[#11110e] p-3">
// //             <p className="text-[9px] font-bold uppercase tracking-wider text-gray-500">
// //               Package Value
// //             </p>

// //             <p className="mt-1 text-2xl font-black text-[#f4cf72]">
// //               $10
// //             </p>
// //           </div>

// //           <div className="rounded-lg border border-[#b89545]/25 bg-[#11110e] p-3">
// //             <p className="text-[9px] font-bold uppercase tracking-wider text-gray-500">
// //               Reward Period
// //             </p>

// //             <p className="mt-1 text-2xl font-black text-white">
// //               45 Days
// //             </p>
// //           </div>
// //         </div>

// //         {/* Available offer */}
// //         {status === "available" && eligible && (
// //           <div className="mt-3 rounded-lg border border-yellow-500/30 bg-yellow-500/5 p-3">
// //             <div className="flex items-start gap-2">
// //               <ShieldCheck
// //                 size={17}
// //                 className="shrink-0 text-yellow-400"
// //               />

// //               <div>
// //                 <p className="text-xs font-bold text-white">
// //                   You are eligible for the FREE $10 offer!
// //                 </p>

// //                 <p className="mt-1 text-[10px] leading-4 text-gray-400">
// //                   Available for members with no previous
// //                   paid Normal or Auto Compound V2 package history.
// //                 </p>
// //               </div>
// //             </div>

// //             <div className="mt-3 rounded-md bg-black/40 p-2.5">
// //               <p className="text-[10px] font-bold text-[#f4cf72]">
// //                 ROI Qualification Conditions
// //               </p>

// //               <p className="mt-1.5 text-[10px] text-gray-300">
// //                 A. Personal paid package business $50+
// //               </p>

// //               <p className="mt-1 text-[10px] text-gray-300">
// //                 OR
// //               </p>

// //               <p className="mt-1 text-[10px] text-gray-300">
// //                 B. Strong Leg $50+ AND Other Leg $50+
// //               </p>
// //             </div>

// //             <button
// //               type="button"
// //               onClick={claimOffer}
// //               disabled={claiming}
// //               className="mt-3 w-full rounded-lg border border-yellow-300/50 bg-gradient-to-r from-[#b88a25] via-[#f0ce75] to-[#b88a25] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-[#171006] transition hover:brightness-110 disabled:opacity-50"
// //             >
// //               {claiming
// //                 ? "CLAIMING..."
// //                 : "CLAIM FREE $10 PACKAGE"}
// //             </button>
// //           </div>
// //         )}

// //         {/* Active package: ROI status */}
// //         {active && (
// //           <div className="mt-3">

// //             <div className={`rounded-lg border p-3 ${
// //               roiEligible
// //                 ? "border-green-500/30 bg-green-500/5"
// //                 : "border-yellow-500/30 bg-yellow-500/5"
// //             }`}>
// //               <div className="flex items-center gap-1.5">
// //                 {roiEligible ? (
// //                   <CheckCircle
// //                     size={17}
// //                     className="text-green-400"
// //                   />
// //                 ) : (
// //                   <Lock
// //                     size={16}
// //                     className="text-yellow-400"
// //                   />
// //                 )}

// //                 <p className={`text-xs font-bold ${
// //                   roiEligible
// //                     ? "text-green-400"
// //                     : "text-yellow-400"
// //                 }`}>
// //                   {roiEligible
// //                     ? "ROI Qualification Completed"
// //                     : "Package Active - ROI Locked"}
// //                 </p>
// //               </div>

// //               <p className="mt-2 text-[10px] leading-4 text-gray-400">
// //                 {roiEligible
// //                   ? "Your ROI qualification is complete. Locked promotional points can now be released, and future daily ROI is eligible for release."
// //                   : "Your package is active for Direct and Level Income. Daily ROI accumulates as locked promotional points until you complete one of the business conditions below."}
// //               </p>

// //               {roiEligible && (
// //                 <div className="mt-3 rounded-md bg-black/30 p-2.5">
// //                   <p className="text-[9px] font-bold uppercase tracking-wider text-gray-500">
// //                     Qualified Through
// //                   </p>

// //                   <p className="mt-1 text-xs font-bold text-[#f4cf72]">
// //                     {verifiedThrough}
// //                   </p>

// //                   {offer?.roiEligibleAt && (
// //                     <p className="mt-1 text-[9px] text-gray-500">
// //                       Verified: {formatDate(offer.roiEligibleAt)}
// //                     </p>
// //                   )}
// //                 </div>
// //               )}
// //             </div>

// //             {/* Business progress */}
// //             {/* <div className="mt-3">
// //               <div className="mb-2 flex items-center gap-1.5">
// //                 <Target
// //                   size={14}
// //                   className="text-yellow-500"
// //                 />

// //                 <h3 className="text-xs font-bold text-white">
// //                   ROI Qualification Progress
// //                 </h3>
// //               </div>

// //               <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
// //                 <BusinessCard
// //                   title="Personal Business"
// //                   amount={personal}
// //                   icon={Wallet}
// //                   description="Your own paid packages"
// //                 />

// //                 <BusinessCard
// //                   title="Strong Leg Business"
// //                   amount={strong}
// //                   icon={TrendingUp}
// //                   description="Largest direct branch business"
// //                 />

// //                 <BusinessCard
// //                   title="Other Leg Business"
// //                   amount={other}
// //                   icon={Users}
// //                   description="Remaining branches combined"
// //                 />
// //               </div>

// //               <div className="mt-2 rounded-lg border border-white/10 bg-[#11110e] p-3">
// //                 <p className="text-[10px] font-bold text-gray-300">
// //                   Qualification Conditions
// //                 </p>

// //                 <div className="mt-2 flex items-center justify-between gap-2 text-[10px]">
// //                   <span className="text-gray-400">
// //                     Personal Business $50+
// //                   </span>

// //                   <span className={
// //                     personalQualified
// //                       ? "font-bold text-green-400"
// //                       : "text-yellow-400"
// //                   }>
// //                     {personalQualified
// //                       ? "Completed"
// //                       : "Pending"}
// //                   </span>
// //                 </div>

// //                 <div className="my-1 text-center text-[9px] text-gray-600">
// //                   OR
// //                 </div>

// //                 <div className="flex items-center justify-between gap-2 text-[10px]">
// //                   <span className="text-gray-400">
// //                     Strong $50+ AND Other $50+
// //                   </span>

// //                   <span className={
// //                     teamQualified
// //                       ? "font-bold text-green-400"
// //                       : "text-yellow-400"
// //                   }>
// //                     {teamQualified
// //                       ? "Completed"
// //                       : "Pending"}
// //                   </span>
// //                 </div>

// //                 <div className="mt-3 border-t border-white/10 pt-2">
// //                   <p className={`text-[10px] font-bold ${
// //                     roiEligible || qualificationComplete
// //                       ? "text-green-400"
// //                       : "text-yellow-400"
// //                   }`}>
// //                     {roiEligible
// //                       ? "ROI Qualification Verified"
// //                       : qualificationComplete
// //                         ? "Business target reached - refresh to verify"
// //                         : "Complete any one condition during the 45-day period"}
// //                   </p>
// //                 </div>
// //               </div>
// //             </div> */}

// //             {/* Locked and released points */}
// //             <div className="mt-3 grid grid-cols-2 gap-2">
// //               <div className="rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-3">
// //                 <div className="flex items-center gap-1.5 text-yellow-400">
// //                   <Lock size={13} />

// //                   <span className="text-[9px] font-bold uppercase tracking-wider">
// //                     Locked Points
// //                   </span>
// //                 </div>

// //                 <p className="mt-1.5 text-xl font-black text-[#f4cf72]">
// //                   {money(lockedPoints)}
// //                 </p>
// //               </div>

// //               <div className="rounded-lg border border-green-500/20 bg-green-500/5 p-3">
// //                 <div className="flex items-center gap-1.5 text-green-400">
// //                   <Unlock size={13} />

// //                   <span className="text-[9px] font-bold uppercase tracking-wider">
// //                     Released Points
// //                   </span>
// //                 </div>

// //                 <p className="mt-1.5 text-xl font-black text-green-400">
// //                   {money(releasedPoints)}
// //                 </p>
// //               </div>
// //             </div>

// //             <p className="mt-2 text-[9px] text-gray-500">
// //               Daily ROI: $0.30 | Promotional points only.
// //               Not cash or wallet balance.
// //             </p>

// //             {/* Reward processing */}
// //             <div className="mt-3 rounded-lg border border-white/10 bg-[#11110e] p-3">
// //               <div className="flex justify-between text-[10px]">
// //                 <span className="text-gray-400">
// //                   Reward Processing
// //                 </span>

// //                 <span className="font-bold text-[#f4cf72]">
// //                   {daysCompleted}/{totalDays} Days
// //                 </span>
// //               </div>

// //               <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
// //                 <div
// //                   className="h-full rounded-full bg-gradient-to-r from-green-600 to-green-400 transition-all"
// //                   style={{
// //                     width: `${Math.min(
// //                       100,
// //                       (daysCompleted / Math.max(totalDays, 1)) * 100
// //                     )}%`
// //                   }}
// //                 />
// //               </div>

// //               <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
// //                 <div>
// //                   <p className="text-gray-500">
// //                     Activation Date
// //                   </p>

// //                   <p className="mt-1 text-gray-300">
// //                     {formatDate(offer.activationDate || offer.claimDate)}
// //                   </p>
// //                 </div>

// //                 <div>
// //                   <p className="text-gray-500">
// //                     Expiry Date
// //                   </p>

// //                   <p className="mt-1 text-gray-300">
// //                     {formatDate(expiryDate)}
// //                   </p>
// //                 </div>
// //               </div>

// //               <div className="mt-3 border-t border-white/10 pt-2">
// //                 <div className="flex justify-between text-[10px]">
// //                   <span className="text-gray-500">
// //                     Remaining Package Period
// //                   </span>

// //                   <span className="font-bold text-[#f4cf72]">
// //                     {remainingDays} Days
// //                   </span>
// //                 </div>
// //               </div>
// //             </div>
// //           </div>
// //         )}

// //         {/* Completed */}
// //         {completed && (
// //           <div className="mt-3 rounded-lg border border-green-500/30 bg-green-500/5 p-4">
// //             <CheckCircle
// //               size={22}
// //               className="text-green-400"
// //             />

// //             <h3 className="mt-2 text-sm font-black text-green-400">
// //               Package Completed
// //             </h3>

// //             <p className="mt-1 text-[10px] text-gray-400">
// //               Your 45-day promotional reward processing period is completed.
// //             </p>

// //             <div className="mt-3 grid grid-cols-2 gap-2">
// //               <div className="rounded-md bg-black/30 p-3">
// //                 <p className="text-[9px] text-gray-500">
// //                   Released Points
// //                 </p>

// //                 <p className="mt-1 text-lg font-black text-green-400">
// //                   {money(releasedPoints)}
// //                 </p>
// //               </div>

// //               <div className="rounded-md bg-black/30 p-3">
// //                 <p className="text-[9px] text-gray-500">
// //                   Locked Points
// //                 </p>

// //                 <p className="mt-1 text-lg font-black text-[#f4cf72]">
// //                   {money(lockedPoints)}
// //                 </p>
// //               </div>
// //             </div>
// //           </div>
// //         )}

// //         {/* Expired */}
// //         {expired && (
// //           <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/5 p-3">
// //             <div className="flex items-center gap-1.5 text-red-400">
// //               <AlertCircle size={17} />

// //               <h3 className="text-xs font-bold">
// //                 Free Offer Expired
// //               </h3>
// //             </div>

// //             <p className="mt-2 text-[10px] leading-4 text-gray-400">
// //               Your 45-day promotional reward period has ended.
// //               Any ROI that was not eligible for release remains subject
// //               to the package expiry rules.
// //             </p>

// //             <p className="mt-2 text-[10px] text-gray-300">
// //               Cancelled locked points: {money(cancelledPoints)}
// //             </p>

// //             <p className="mt-1 text-[10px] text-gray-300">
// //               Remaining locked points: {money(lockedPoints)}
// //             </p>
// //           </div>
// //         )}

// //         {/* Message */}
// //         {message && (
// //           <div
// //             className={`mt-3 flex items-start gap-2 rounded-lg border p-2.5 text-[10px] ${
// //               messageType === "success"
// //                 ? "border-green-500/20 bg-green-500/5 text-green-400"
// //                 : "border-red-500/20 bg-red-500/5 text-red-400"
// //             }`}
// //           >
// //             {messageType === "success" ? (
// //               <CheckCircle
// //                 size={14}
// //                 className="mt-0.5 shrink-0"
// //               />
// //             ) : (
// //               <AlertCircle
// //                 size={14}
// //                 className="mt-0.5 shrink-0"
// //               />
// //             )}

// //             {message}
// //           </div>
// //         )}
// //       </div>
// //     </section>
// //   );
// // };

// // export default FreeOfferCard;





// import React, { useCallback, useEffect, useState } from "react";
// import {
//   Gift,
//   CheckCircle,
//   AlertCircle,
//   Lock,
//   Sparkles
// } from "lucide-react";
// import api from "../api/axios";

// const FreeOfferCard = () => {
//   const [offer, setOffer] = useState(null);
//   const [eligible, setEligible] = useState(false);
//   const [claimed, setClaimed] = useState(false);
//   const [loading, setLoading] = useState(true);
//   const [claiming, setClaiming] = useState(false);
//   const [message, setMessage] = useState("");
//   const [messageType, setMessageType] = useState("success");

//   const fetchOffer = useCallback(async () => {
//     try {
//       const res = await api.get("/free-offer");

//       if (!res.data?.success) {
//         throw new Error(
//           res.data?.message || "Unable to check free package."
//         );
//       }

//       const isClaimed = Boolean(res.data.claimed);

//       setClaimed(isClaimed);
//       setEligible(!isClaimed && Boolean(res.data.eligible));
//       setOffer(isClaimed ? res.data.data : null);
//       setMessage("");
//     } catch (error) {
//       console.error("Free offer status error:", error);

//       setMessage(
//         error.response?.data?.message ||
//         error.message ||
//         "Unable to check free package."
//       );
//       setMessageType("error");
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   useEffect(() => {
//     fetchOffer();
//   }, [fetchOffer]);

//   const claimOffer = async () => {
//     if (claiming || claimed || !eligible) return;

//     try {
//       setClaiming(true);
//       setMessage("");

//       const res = await api.post("/free-offer/activate");

//       if (!res.data?.success) {
//         throw new Error(
//           res.data?.message || "Unable to claim free package."
//         );
//       }

//       await fetchOffer();

//       setMessage("FREE $10 PACKAGE CLAIMED SUCCESSFULLY!");
//       setMessageType("success");
//     } catch (error) {
//       setMessage(
//         error.response?.data?.message ||
//         error.message ||
//         "Unable to claim free package."
//       );
//       setMessageType("error");
//     } finally {
//       setClaiming(false);
//     }
//   };

//   if (loading) {
//     return (
//       <div className="mb-4 animate-pulse rounded-xl border border-yellow-500/20 bg-[#0b0b0b] p-4">
//         <div className="h-5 w-40 rounded bg-yellow-500/10" />
//         <div className="mt-4 h-10 rounded-lg bg-white/5" />
//       </div>
//     );
//   }

//   if (!claimed && !eligible && !message) return null;

//   const personal = Number(offer?.personalBusiness || 0);
//   const strong = Number(offer?.strongLegBusiness || 0);
//   const other = Number(offer?.otherLegBusiness || 0);

//   const personalQualified = personal >= 50;
//   const teamQualified = strong >= 50 && other >= 50;

//   const roiEligible =
//     Boolean(offer?.roiEligible) ||
//     personalQualified ||
//     teamQualified;

//   return (
//     <section className="relative mb-4 overflow-hidden rounded-xl border border-[#b89545]/50 bg-[#080808] shadow-lg">

//       <div className="pointer-events-none absolute -right-16 -top-20 h-40 w-40 rounded-full bg-yellow-500/10 blur-[60px]" />

//       <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#eab308] to-transparent" />

//       <div className="relative z-10 p-4">

//         <div className="flex items-center gap-3">
//           <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-yellow-500/30 bg-yellow-500/10">
//             <Gift size={23} className="text-[#f4cf72]" />
//           </div>

//           <div>
//             <div className="flex items-center gap-1">
//               <Sparkles size={10} className="text-yellow-500" />
//               <p className="text-[9px] font-bold uppercase tracking-[2px] text-[#c9a95c]">
//                 Special Welcome Offer
//               </p>
//             </div>

//             <h2 className="text-lg font-black text-[#f5e6b8]">
//               FREE $10 PACKAGE
//             </h2>
//           </div>
//         </div>

//         <div className="mt-3 rounded-lg border border-[#b89545]/25 bg-[#11110e] p-3 text-center">
//           <p className="text-[9px] font-bold uppercase tracking-wider text-gray-500">
//             Package Value
//           </p>
//           <p className="mt-1 text-3xl font-black text-[#f4cf72]">
//             $10
//           </p>
//         </div>

//         {/* Package not claimed */}
//         {!claimed && eligible && (
//           <button
//             type="button"
//             onClick={claimOffer}
//             disabled={claiming}
//             className="mt-3 w-full rounded-lg border border-yellow-300/50 bg-gradient-to-r from-[#b88a25] via-[#f0ce75] to-[#b88a25] px-4 py-3 text-xs font-black uppercase tracking-wider text-[#171006] transition hover:brightness-110 disabled:opacity-50"
//           >
//             {claiming ? "CLAIMING..." : "CLAIM FREE $10 PACKAGE"}
//           </button>
//         )}

//         {/* Package claimed */}
//         {claimed && (
//           <>
//             <div className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 p-3">
//               <CheckCircle size={17} className="text-green-400" />
//               <span className="text-xs font-bold text-green-400">
//                 FREE PACKAGE CLAIMED
//               </span>
//             </div>

//             <div className="mt-3 rounded-lg border border-green-500/20 bg-green-500/5 p-3">
//               <div className="flex items-center gap-2">
//                 <CheckCircle size={16} className="text-green-400" />
//                 <p className="text-xs font-bold text-green-400">
//                   Package Active
//                 </p>
//               </div>

//               <p className="mt-1 text-[10px] leading-4 text-gray-400">
//                 Your Free Package is active for Direct Income and Level Income.
//               </p>
//             </div>

//             {/* ROI qualification status */}
//             <div className="mt-3 rounded-lg border border-yellow-500/20 bg-[#11110e] p-3">

//               <div className="flex items-center gap-2">
//                 {roiEligible ? (
//                   <CheckCircle size={16} className="text-green-400" />
//                 ) : (
//                   <Lock size={16} className="text-yellow-400" />
//                 )}

//                 <p className={`text-xs font-bold ${
//                   roiEligible ? "text-green-400" : "text-yellow-400"
//                 }`}>
//                   {roiEligible
//                     ? "ROI Qualification Completed"
//                     : "ROI Qualification Pending"}
//                 </p>
//               </div>

//               <div className="mt-3 space-y-2">

//                 <div className="flex items-center justify-between gap-2 text-[11px]">
//                   <span className="text-gray-400">
//                     Personal Topup $50+
//                   </span>

//                   <span className={personalQualified ? "font-bold text-green-400" : "text-yellow-400"}>
//                     {personalQualified ? "Completed" : "Pending"}
//                   </span>
//                 </div>

//                 <div className="flex items-center justify-between gap-2 text-[11px]">
//                   <span className="text-gray-400">
//                     Strong Leg $50+
//                   </span>

//                   <span className={strong >= 50 ? "font-bold text-green-400" : "text-yellow-400"}>
//                     {strong >= 50 ? "Completed" : "Pending"}
//                   </span>
//                 </div>

//                 <div className="flex items-center justify-between gap-2 text-[11px]">
//                   <span className="text-gray-400">
//                     Other Leg $50+
//                   </span>

//                   <span className={other >= 50 ? "font-bold text-green-400" : "text-yellow-400"}>
//                     {other >= 50 ? "Completed" : "Pending"}
//                   </span>
//                 </div>

//               </div>

//               <p className="mt-3 border-t border-white/10 pt-2 text-[10px] leading-4 text-gray-500">
//                 ROI qualification: Personal Topup $50+ OR Strong Leg $50+ AND Other Leg $50+.
//               </p>
//             </div>
//           </>
//         )}

//         {message && (
//           <div className={`mt-3 flex items-center gap-2 rounded-lg border p-2.5 text-[10px] ${
//             messageType === "success"
//               ? "border-green-500/20 bg-green-500/5 text-green-400"
//               : "border-red-500/20 bg-red-500/5 text-red-400"
//           }`}>
//             {messageType === "success" ? (
//               <CheckCircle size={14} />
//             ) : (
//               <AlertCircle size={14} />
//             )}
//             {message}
//           </div>
//         )}

//       </div>
//     </section>
//   );
// };

// export default FreeOfferCard;



import React, { useCallback, useEffect, useState } from "react";
import {
  Gift,
  CheckCircle,
  AlertCircle,
  Lock,
  Sparkles
} from "lucide-react";
import api from "../api/axios";
import MessageModal from "./modals/MessageModal";

const FreeOfferCard = () => {
  const [offer, setOffer] = useState(null);
  const [eligible, setEligible] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);

  const [messageModal, setMessageModal] = useState({
    open: false,
    title: "",
    message: "",
    type: "info"
  });

  const showMessage = (title, message, type = "info") => {
    setMessageModal({
      open: true,
      title,
      message,
      type
    });
  };

  const handleMessageClose = () => {
    setMessageModal((previous) => ({
      ...previous,
      open: false
    }));
  };

  const fetchOffer = useCallback(async () => {
    try {
      const res = await api.get("/free-offer");

      if (!res.data?.success) {
        throw new Error(
          res.data?.message || "Unable to check free package."
        );
      }

      const isClaimed = Boolean(res.data.claimed);

      setClaimed(isClaimed);
      setEligible(!isClaimed && Boolean(res.data.eligible));
      setOffer(isClaimed ? res.data.data : null);

    } catch (error) {
      console.error("Free offer status error:", error);

      showMessage(
        "Free Package Error",
        error.response?.data?.message ||
          error.message ||
          "Unable to check free package.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOffer();
  }, [fetchOffer]);

  const claimOffer = async () => {
    if (claiming || claimed || !eligible) return;

    try {
      setClaiming(true);

      const res = await api.post("/free-offer/activate");

      if (!res.data?.success) {
        throw new Error(
          res.data?.message || "Unable to claim free package."
        );
      }

      setClaimed(true);
      setEligible(false);
      setOffer(res.data.data || { status: "active" });

      showMessage(
        "Activation Successful",
        res.data.message ||
          "FREE $10 PACKAGE CLAIMED SUCCESSFULLY!",
        "success"
      );

      // Refresh actual package status
      await fetchOffer();

    } catch (error) {
      console.error("Free package claim error:", error);

      showMessage(
        "Activation Failed",
        error.response?.data?.message ||
          error.message ||
          "Unable to claim free package. Please try again.",
        "error"
      );
    } finally {
      setClaiming(false);
    }
  };

  if (loading) {
    return (
      <div className="mb-4 animate-pulse rounded-xl border border-yellow-500/20 bg-[#0b0b0b] p-4">
        <div className="h-5 w-40 rounded bg-yellow-500/10" />
        <div className="mt-4 h-10 rounded-lg bg-white/5" />
      </div>
    );
  }

  if (!claimed && !eligible) return null;

  const personal = Number(offer?.personalBusiness || 0);
  const strong = Number(offer?.strongLegBusiness || 0);
  const other = Number(offer?.otherLegBusiness || 0);

  const personalQualified = personal >= 50;
  const teamQualified = strong >= 50 && other >= 50;

  const roiEligible =
    Boolean(offer?.roiEligible) ||
    personalQualified ||
    teamQualified;

  return (
    <>
      <section className="relative mb-4 overflow-hidden rounded-xl border border-[#b89545]/50 bg-[#080808] shadow-lg">

        <div className="pointer-events-none absolute -right-16 -top-20 h-40 w-40 rounded-full bg-yellow-500/10 blur-[60px]" />

        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#eab308] to-transparent" />

        <div className="relative z-10 p-4">

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-yellow-500/30 bg-yellow-500/10">
              <Gift size={23} className="text-[#f4cf72]" />
            </div>

            <div>
              <div className="flex items-center gap-1">
                <Sparkles size={10} className="text-yellow-500" />
                <p className="text-[9px] font-bold uppercase tracking-[2px] text-[#c9a95c]">
                  Special Welcome Offer
                </p>
              </div>

              <h2 className="text-lg font-black text-[#f5e6b8]">
                FREE $10 PACKAGE
              </h2>
            </div>
          </div>

          <div className="mt-3 rounded-lg border border-[#b89545]/25 bg-[#11110e] p-3 text-center">
            <p className="text-[9px] font-bold uppercase tracking-wider text-gray-500">
              Package Value
            </p>
            <p className="mt-1 text-3xl font-black text-[#f4cf72]">
              $10
            </p>
          </div>

          {/* Package not claimed */}
          {!claimed && eligible && (
            <button
              type="button"
              onClick={claimOffer}
              disabled={claiming}
              className="mt-3 w-full rounded-lg border border-yellow-300/50 bg-gradient-to-r from-[#b88a25] via-[#f0ce75] to-[#b88a25] px-4 py-3 text-xs font-black uppercase tracking-wider text-[#171006] transition hover:brightness-110 disabled:opacity-50"
            >
              {claiming ? "CLAIMING..." : "CLAIM FREE $10 PACKAGE"}
            </button>
          )}

          {/* Package claimed */}
          {claimed && (
            <>
              <div className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 p-3">
                <CheckCircle size={17} className="text-green-400" />
                <span className="text-xs font-bold text-green-400">
                  FREE PACKAGE CLAIMED
                </span>
              </div>

              <div className="mt-3 rounded-lg border border-green-500/20 bg-green-500/5 p-3">
                <div className="flex items-center gap-2">
                  <CheckCircle size={16} className="text-green-400" />
                  <p className="text-xs font-bold text-green-400">
                    Package Active
                  </p>
                </div>

                <p className="mt-1 text-[10px] leading-4 text-gray-400">
                  Your Free Package is active for Direct Income and Level Income.
                </p>
              </div>

              {/* ROI qualification status */}
              <div className="mt-3 rounded-lg border border-yellow-500/20 bg-[#11110e] p-3">

                <div className="flex items-center gap-2">
                  {roiEligible ? (
                    <CheckCircle size={16} className="text-green-400" />
                  ) : (
                    <Lock size={16} className="text-yellow-400" />
                  )}

                  <p className={`text-xs font-bold ${
                    roiEligible ? "text-green-400" : "text-yellow-400"
                  }`}>
                    {roiEligible
                      ? "ROI Qualification Completed"
                      : "ROI Qualification Pending"}
                  </p>
                </div>

                <div className="mt-3 space-y-2">

                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-gray-400">
                      Personal Topup $50+
                    </span>

                    <span className={personalQualified ? "font-bold text-green-400" : "text-yellow-400"}>
                      {personalQualified ? "Completed" : "Pending"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-gray-400">
                      Strong Leg $50+
                    </span>

                    <span className={strong >= 50 ? "font-bold text-green-400" : "text-yellow-400"}>
                      {strong >= 50 ? "Completed" : "Pending"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-gray-400">
                      Other Leg $50+
                    </span>

                    <span className={other >= 50 ? "font-bold text-green-400" : "text-yellow-400"}>
                      {other >= 50 ? "Completed" : "Pending"}
                    </span>
                  </div>

                </div>

                <p className="mt-3 border-t border-white/10 pt-2 text-[10px] leading-4 text-gray-500">
                  ROI qualification: Personal Topup $50+ OR Strong Leg $50+ AND Other Leg $50+.
                </p>
              </div>
            </>
          )}

        </div>
      </section>

      {/* SAME MESSAGE POPUP AS TOPUP MODAL */}
      <div className="relative z-[999999]">
        <MessageModal
          isOpen={messageModal.open}
          onClose={handleMessageClose}
          title={messageModal.title}
          message={messageModal.message}
          type={messageModal.type}
          receiverName=""
          successNote=""
        />
      </div>
    </>
  );
};

export default FreeOfferCard;
