
// import React, { useCallback, useEffect, useState } from "react";
// import api from "../../api/axios";

// const GwTokenBalance = () => {
//   const [totalTokens, setTotalTokens] = useState(0);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");

//   const fetchGwTokenTotal = useCallback(async () => {
//     try {
//       setError("");

//       const response = await api.get("/user/gw-token-total");

//       if (response?.data?.success) {
//         setTotalTokens(
//           Math.max(0, Number(response.data.totalTokens) || 0)
//         );
//       } else {
//         throw new Error(
//           response?.data?.message || "Unable to fetch GW Tokens"
//         );
//       }
//     } catch (err) {
//       console.error("[GW TOKEN FETCH ERROR]", err);
//       setError("Unable to load");
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   useEffect(() => {
//     fetchGwTokenTotal();

//     const interval = setInterval(fetchGwTokenTotal, 30000);

//     return () => clearInterval(interval);
//   }, [fetchGwTokenTotal]);

//   return (
// <div className="flex min-h-[82px] w-full min-w-0 flex-col justify-center overflow-hidden rounded-2xl border border-purple-400/30 bg-gradient-to-br from-[#3b0764] to-[#160b2e] px-4 py-2.5 shadow-lg sm:min-h-[90px] sm:px-5">      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#bca878] sm:text-xs">
//         My Total GW Tokens
//       </p>

//       <h2 className="mt-1.5 break-words text-2xl font-black leading-tight text-[#f5d68e] sm:text-3xl">
//         {loading
//           ? "Loading..."
//           : error
//           ? "Unavailable"
//           : `${totalTokens.toLocaleString("en-US", {
//               maximumFractionDigits: 2
//             })} GW`}
//       </h2>

//       {error && (
//         <button
//           onClick={fetchGwTokenTotal}
//           className="mt-1 w-fit text-[10px] text-amber-400 underline"
//         >
//           Retry
//         </button>
//       )}
//     </div>
//   );
// };

// export default GwTokenBalance;


import React, { useCallback, useEffect, useState } from "react";
import api from "../../api/axios";

const GwTokenBalance = ({ user }) => {
  const [totalTokens, setTotalTokens] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [promoTokenOverride, setPromoTokenOverride] = useState(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editValue, setEditValue] = useState("");

  const isPromo = user?.role === "promo";
  const userId = user?.userId;

  const fetchGwTokenTotal = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/user/gw-token-total");

      if (response?.data?.success) {
        setTotalTokens(
          Math.max(0, Number(response.data.totalTokens) || 0)
        );
      } else {
        throw new Error(
          response?.data?.message || "Unable to fetch GW Tokens"
        );
      }
    } catch (err) {
      console.error("[GW TOKEN FETCH ERROR]", err);
      setError("Unable to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGwTokenTotal();

    const interval = setInterval(fetchGwTokenTotal, 30000);

    return () => clearInterval(interval);
  }, [fetchGwTokenTotal]);

  useEffect(() => {
    if (!userId) {
      setPromoTokenOverride(null);
      return;
    }

    const savedValue = localStorage.getItem(`promo_gw_tokens_${userId}`);
    setPromoTokenOverride(savedValue !== null ? savedValue : null);
  }, [userId]);

  const handleTripleClick = () => {
    if (!isPromo || !userId || loading || error) return;

    setEditValue(
      promoTokenOverride !== null
        ? promoTokenOverride
        : String(totalTokens)
    );
    setIsEditOpen(true);
  };

  const handleSave = () => {
    const numericValue = Number(editValue);

    if (
      !userId ||
      !editValue.trim() ||
      !Number.isFinite(numericValue) ||
      numericValue < 0
    ) {
      return;
    }

    const value = String(numericValue);
    localStorage.setItem(`promo_gw_tokens_${userId}`, value);
    setPromoTokenOverride(value);
    setIsEditOpen(false);
  };

  const handleReset = () => {
    if (!userId) return;

    localStorage.removeItem(`promo_gw_tokens_${userId}`);
    setPromoTokenOverride(null);
    setIsEditOpen(false);
  };

  const displayedTokens =
    promoTokenOverride !== null
      ? Math.max(0, Number(promoTokenOverride) || 0)
      : totalTokens;

  return (
    <>
      <div className="flex min-h-[82px] w-full min-w-0 flex-col justify-center overflow-hidden rounded-2xl border border-purple-400/30 bg-gradient-to-br from-[#3b0764] to-[#160b2e] px-4 py-2.5 shadow-lg sm:min-h-[90px] sm:px-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#bca878] sm:text-xs">
          My Total GW Tokens
        </p>

        <h2
          onClick={handleTripleClick}
          title={isPromo ? "Triple-click to edit" : undefined}
          className={`mt-1.5 break-words text-2xl font-black leading-tight text-[#f5d68e] sm:text-3xl ${
            isPromo ? "cursor-pointer select-none" : ""
          }`}
        >
          {loading
            ? "Loading..."
            : error
            ? "Unavailable"
            : `${displayedTokens.toLocaleString("en-US", {
                maximumFractionDigits: 2
              })} GW`}
        </h2>

        {error && (
          <button
            onClick={fetchGwTokenTotal}
            className="mt-1 w-fit text-[10px] text-amber-400 underline"
          >
            Retry
          </button>
        )}
      </div>

      {isEditOpen && isPromo && (
        <div
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsEditOpen(false);
            }
          }}
        >
          <div className="w-full max-w-[390px] overflow-hidden rounded-[22px] border border-[#d3b15d]/30 bg-[#0b1018] shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d7b65f]">
                  Promo controls
                </p>
                <h2 className="mt-1 text-lg font-semibold text-white">
                  Edit GW Tokens
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-400 transition hover:border-white/20 hover:text-white"
                aria-label="Close"
              >
                Close
              </button>
            </div>

            <div className="p-5">
              <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                Custom token amount
              </label>

              <div className="flex items-center rounded-xl border border-white/10 bg-[#111925] px-4 transition focus-within:border-[#d3b15d]/70">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editValue}
                  onChange={(event) => setEditValue(event.target.value)}
                  className="w-full bg-transparent py-3.5 text-lg font-semibold text-white outline-none placeholder:text-slate-600"
                  placeholder="0"
                  autoFocus
                />
                <span className="ml-2 text-sm font-semibold text-[#d9b960]">
                  GW
                </span>
              </div>

              <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
                This changes the displayed GW Token amount for this promo user
                on this browser only. It does not change the actual token
                balance in the database.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-xl border border-rose-500/25 bg-rose-500/[0.07] px-3 py-3 text-xs font-bold text-rose-300 transition hover:bg-rose-500/[0.13]"
                >
                  Reset original
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={
                    !editValue.trim() ||
                    !Number.isFinite(Number(editValue)) ||
                    Number(editValue) < 0
                  }
                  className="rounded-xl bg-gradient-to-r from-[#c5a04c] to-[#ecd58c] px-3 py-3 text-xs font-extrabold text-[#17130a] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Save amount
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default GwTokenBalance;
