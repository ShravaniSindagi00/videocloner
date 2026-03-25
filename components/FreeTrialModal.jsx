"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Storage } from "@/lib/storage";

const APP_NAME = "Emulaince";

const FREE_PLAN = {
  credits: "20 free credits",
  features: ["Basic Analysis", "Standard Support", "Public Transcripts"],
};

const PLANS = [
  {
    name: "Starter",
    monthlyPrice: 29,
    credits: "175 credits/mo",
    color: "#3b82f6",
    features: [
      "Advanced Analytics",
      "Priority Support",
      "Private Transcripts",
      "Export Data",
    ],
  },
  {
    name: "Pro",
    monthlyPrice: 79,
    credits: "500 credits/mo",
    color: "#8b5cf6",
    popular: true,
    features: [
      "Everything in Starter",
      "Bulk Processing",
      "Custom Brand Kits",
      "API Access",
    ],
  },
  {
    name: "Agency",
    monthlyPrice: 199,
    credits: "1500 credits/mo",
    color: "#db2777",
    features: [
      "Everything in Pro",
      "Team Collaboration",
      "White-label Reports",
      "Dedicated Account Manager",
    ],
  },
];

export default function FreeTrialModal({
  onStartTrial,
  creators = [],
  userId = null,
  userNiche = "general",
  variant = "trial", // 'trial' | 'expired'
  step = "feed",
  onStepChange,
}) {
  const isExpired = variant === "expired";
  const setStep = onStepChange || (() => {});
  const [loadingPlan, setLoadingPlan] = useState(null);
  const AVATAR_LIMIT = 10;
  const fallbackCreators = useMemo(() => [], []);
  const [featuredCreators, setFeaturedCreators] = useState([]);

  useEffect(() => {
    let isMounted = true;

    const normalizeCreators = (list) =>
      (Array.isArray(list) ? list : [])
        .filter((creator) => creator?.name || creator?.handle)
        .map((creator) => ({
          ...creator,
          avatar: creator?.avatar || creator?.avatar_url || null,
        }));

    const uniqByIdentity = (list) => {
      const seen = new Set();
      return list.filter((creator) => {
        const key =
          `${creator.id || ""}|${creator.handle || ""}|${creator.name || ""}`.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    };

    const shuffle = (list) => {
      const arr = [...list];
      for (let i = arr.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    };

    const loadFeaturedCreators = async () => {
      const fromProps = normalizeCreators(creators);
      const fromStorage = normalizeCreators(Storage.get("sa_creators", []));
      let pool = uniqByIdentity([...fromProps, ...fromStorage]);

      if (pool.length < AVATAR_LIMIT) {
        try {
          if (userId) {
            const userRes = await fetch(`/api/creators?userId=${userId}`);
            if (userRes.ok) {
              const userDbCreators = normalizeCreators(await userRes.json());
              pool = uniqByIdentity([...pool, ...userDbCreators]);
            }
          }
        } catch {
          // Keep existing pool/fallback on fetch failure.
        }
      }

      const picked = shuffle(pool).slice(0, AVATAR_LIMIT);
      const finalCreators =
        picked.length >= AVATAR_LIMIT
          ? picked
          : [...picked, ...fallbackCreators].slice(0, AVATAR_LIMIT);

      if (isMounted) setFeaturedCreators(finalCreators);
    };

    loadFeaturedCreators();

    return () => {
      isMounted = false;
    };
  }, [creators, fallbackCreators, userId]);

  const getAvatarSrc = (creator) => {
    const baseName = creator?.name || creator?.handle || "Creator";
    const fallback = `https://ui-avatars.com/api/?name=${encodeURIComponent(baseName)}&background=random&color=fff&size=88`;
    const avatar = creator?.avatar || creator?.avatar_url;
    if (!avatar || typeof avatar !== "string") return fallback;

    if (avatar.startsWith("/")) return avatar;
    if (
      avatar.includes("r2.dev") ||
      avatar.includes("cdn.emulaince.com")
    ) {
      return avatar;
    }
    return `/api/image-proxy?url=${encodeURIComponent(avatar)}`;
  };

  const handleStartTrial = async (plan) => {
    setLoadingPlan(plan.name);
    try {
      await onStartTrial(plan.name, plan.monthlyPrice, "month", true);
    } catch {
      setLoadingPlan(null);
    }
  };

  const FeedCard = isExpired ? 'div' : motion.div
  const PlansCard = isExpired ? 'div' : motion.div
  const feedMotionProps = isExpired ? {} : {
    key: "feed",
    initial: { opacity: 0, scale: 0.92, y: 30 },
    animate: { opacity: 1, scale: 1, y: 0 },
    exit: { opacity: 0, scale: 0.92, y: -20 },
    transition: { duration: 0.35, ease: [0.4, 0, 0.2, 1] },
  }
  const plansMotionProps = isExpired ? {} : {
    key: "plans",
    initial: { opacity: 0, scale: 0.92, y: 30 },
    animate: { opacity: 1, scale: 1, y: 0 },
    exit: { opacity: 0, scale: 0.92, y: -20 },
    transition: { duration: 0.35, ease: [0.4, 0, 0.2, 1] },
  }

  return (
    <div className="ftm-overlay">
      <AnimatePresence mode="wait">
        {step === "feed" ? (
          <FeedCard
            {...feedMotionProps}
            className="ftm-card ftm-card-feed"
          >
            <div className="ftm-card-gradient-bar" />

            <div className="ftm-card-content">
              <div className="ftm-header-block">
                <img
                  src="/icon.svg"
                  alt="Emulaince"
                  style={{ width: "72px", height: "72px", borderRadius: "16px", marginBottom: "12px", objectFit: "contain" }}
                />
                <h2 className="ftm-title">
                  {isExpired ? "Your subscription has expired" : "Your feed is ready!"}
                </h2>
                <p className="ftm-subtitle">
                  {isExpired
                    ? "Resubscribe to regain access to your creators and all features."
                    : "We found successful creators in your niche to get you started."}
                </p>
              </div>

              <div className="ftm-avatar-strip-wrap">
                <div className="ftm-avatar-strip">
                  {featuredCreators.map((creator, idx) => {
                    const name =
                      creator?.name || creator?.handle || `creator-${idx + 1}`;
                    return (
                      <div
                        key={`${name}-${idx}`}
                        className="ftm-avatar-chip"
                        style={{ zIndex: featuredCreators.length - idx }}
                        title={name}
                      >
                        <img
                          src={getAvatarSrc(creator)}
                          alt={name}
                          className="ftm-channel-avatar"
                          onError={(e) => {
                            e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff&size=88`;
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <p className="ftm-trial-note">
                {isExpired ? (
                  <>Purchase a plan to continue using <img src="/logos/1x/Asset 2.png" srcSet="/logos/1x/Asset 2.png 1x, /logos/2x/Asset 2@2x.png 2x" alt="Emulaince" style={{ height: "13px", display: "inline", verticalAlign: "middle", marginLeft: "2px" }} />.</>
                ) : (
                  `Start your free trial to unlock full ${APP_NAME} features.`
                )}
              </p>

              <button
                className="btn-discover ftm-cta-btn"
                onClick={() => setStep("plans")}
              >
                {!isExpired && <i className="fa-solid fa-rocket" />}
                {isExpired ? "View plans" : "Start free trial"}
              </button>
            </div>
          </FeedCard>
        ) : (
          <PlansCard
            {...plansMotionProps}
            className="ftm-card ftm-card-wide"
          >
            <div className="ftm-card-gradient-bar" />

            <div className="ftm-card-content ftm-card-content-plans">
              <div className="ftm-header-block">
                <img
                  src="/icon.svg"
                  alt="Emulaince"
                  style={{ width: "72px", height: "72px", borderRadius: "16px", marginBottom: "12px", objectFit: "contain" }}
                />

                <h2 className="ftm-title">
                  {isExpired
                    ? `Your subscription has expired`
                    : `To continue using ${APP_NAME}, start a free trial`}
                </h2>
                <p className="ftm-subtitle">
                  {isExpired ? (
                    <>Purchase a plan to continue using <img src="/logos/1x/Asset 2.png" srcSet="/logos/1x/Asset 2.png 1x, /logos/2x/Asset 2@2x.png 2x" alt="Emulaince" style={{ height: "14px", display: "inline", verticalAlign: "middle", marginLeft: "2px" }} />.</>
                  ) : (
                    "Your Free plan is valid for 30 days. Upgrade anytime."
                  )}
                </p>
              </div>
              <div className="ftm-free-plan-note">
                <div className="ftm-free-plan-header">
                  <span className="ftm-free-plan-badge">Current Plan</span>
                  <span className="ftm-free-plan-title">
                    Your Free plan includes
                  </span>
                </div>
                <div className="ftm-free-plan-credits">
                  <i className="fa-solid fa-bolt" />
                  <span>{FREE_PLAN.credits}</span>
                </div>
                <ul className="ftm-free-plan-features">
                  {FREE_PLAN.features.map((feature) => (
                    <li key={feature}>
                      <i className="fa-solid fa-check" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="ftm-plans-grid">
                {PLANS.map((plan) => {
                  const isLoading = loadingPlan === plan.name;

                  return (
                    <motion.div
                      key={plan.name}
                      className={`ftm-plan-card ${plan.popular ? "ftm-plan-popular" : ""}`}
                      whileHover={{ scale: 1.02 }}
                      transition={{ duration: 0.2 }}
                    >
                      {plan.popular && (
                        <span className="ftm-popular-badge">MOST POPULAR</span>
                      )}
                      <h3
                        className="ftm-plan-name"
                        style={{ color: plan.color }}
                      >
                        {plan.name}
                      </h3>
                      <div className="ftm-plan-price">
                        <span className="ftm-price-amount">
                          ${plan.monthlyPrice}
                        </span>
                        <span className="ftm-price-interval">/month</span>
                      </div>
                      <p className="ftm-plan-credits">{plan.credits}</p>
                      <ul className="ftm-plan-features">
                        {plan.features.map((feature) => (
                          <li key={feature}>
                            <i className="fa-solid fa-check" />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                      <button
                        className="btn-discover ftm-plan-cta"
                        onClick={() => handleStartTrial(plan)}
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <>
                            <i className="fa-solid fa-circle-notch fa-spin" />
                            Redirecting...
                          </>
                        ) : isExpired ? (
                          "Subscribe now"
                        ) : (
                          "Start free trial"
                        )}
                      </button>
                    </motion.div>
                  );
                })}
              </div>

              {!isExpired && (
                <button
                  className="ftm-not-now-btn"
                  onClick={() => setStep("feed")}
                >
                  Not now
                </button>
              )}
            </div>
          </PlansCard>
        )}
      </AnimatePresence>
    </div>
  );
}
