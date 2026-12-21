 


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
