'use client'

import { useState, useEffect } from 'react'
import useAuth from '@/hooks/useAuth'
import { toast } from 'sonner'
import { getCredits } from '@/lib/credits'
import { motion } from 'framer-motion'
import Layout from '@/components/Layout'
import { loadStripe } from '@stripe/stripe-js'

export default function BillingPage() {
    const { user, loading: authLoading } = useAuth()
    const [credits, setCredits] = useState(null)
    const [tokenBalance, setTokenBalance] = useState(0)
    const [subscription, setSubscription] = useState(null)
    const [transactions, setTransactions] = useState([])
    const [subscriptionEndDate, setSubscriptionEndDate] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (user) {
            const params = new URLSearchParams(window.location.search);
            const sessionId = params.get('session_id');
            const success = params.get('success');

            const init = async () => {
                // If returning from checkout, sync the session first
                if (success && sessionId) {
                    await syncCheckoutSession(sessionId);

                    // Clear the URL parameters so this doesn't run again on reload
                    if (typeof window !== 'undefined') {
                        const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
                        window.history.replaceState({ path: newUrl }, '', newUrl);
                    }
                }

                // Always refresh subscription status from Stripe (catches cancellations, upgrades, etc.)
                await refreshSubscriptionStatus();
                // Then load all billing data
                await loadBillingData();
            };

            init();

            // Set up a visibility listener so if they go to Stripe Portal in another tab 
            // and come back, it auto-refreshes the billing state without a full reload.
            const handleVisibilityChange = async () => {
                if (document.visibilityState === 'visible') {
                    console.log('[Billing] Window visible, checking for subscription updates...');
                    await refreshSubscriptionStatus();
                    await loadBillingData();
                }
            };

            document.addEventListener('visibilitychange', handleVisibilityChange);
            return () => {
                document.removeEventListener('visibilitychange', handleVisibilityChange);
            };
        }
    }, [user])

    const syncCheckoutSession = async (sessionId) => {
        try {
            console.log('[Billing] Syncing checkout session:', sessionId);
            const res = await fetch('/api/checkout/sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ sessionId })
            });
            const data = await res.json();
            if (data.success) {
                console.log('[Billing] Checkout synced:', data.alreadySynced ? 'already synced' : `${data.plan} +${data.credits} credits`);
            } else if (data.error) {
                console.warn('[Billing] Sync warning:', data.error);
            }
        } catch (err) {
            console.error('[Billing] Sync error:', err);
        }
    }

    const refreshSubscriptionStatus = async () => {
        try {
            const res = await fetch('/api/subscription/refresh', {
                method: 'POST',
                credentials: 'include',
            });
            const data = await res.json();
            if (data.updated || data.status === 'canceling') {
                console.log(`[Billing] Subscription refreshed: status=${data.status}, tier=${data.tier}`);
                if (data.current_period_end && data.status === 'canceling') {
                    setSubscriptionEndDate(new Date(data.current_period_end * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }));
                }
            }
        } catch (err) {
            console.error('[Billing] Refresh error:', err);
        }
    }

    const loadBillingData = async () => {
        setLoading(true)
        try {
            const [creditsData, subRes, creditsRes, txRes] = await Promise.all([
                getCredits(user.id),
                fetch(`/api/subscription?userId=${user.id}`),
                fetch(`/api/credits?userId=${user.id}`),
                fetch(`/api/transactions?userId=${user.id}`)
            ])
            setCredits(creditsData)

            // Subscription
            const subJson = await subRes.json();
            if (subJson.subscription) {
                setSubscription(subJson.subscription);

                // If subscription is canceling, show the end date from DB
                if (subJson.subscription.status === 'canceling' && subJson.subscription.current_period_end) {
                    setSubscriptionEndDate(new Date(subJson.subscription.current_period_end).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }));
                } else if (subJson.subscription.status === 'canceled') {
                    setSubscriptionEndDate(null); // Clear it
                }
            }

            // Credit balance
            const creditsJson = await creditsRes.json();
            if (creditsJson.balance !== undefined) {
                setTokenBalance(creditsJson.balance);
            } else if (creditsData) {
                setTokenBalance(creditsData.balance);
            }

            // Transaction history from credit_transactions table
            const txJson = await txRes.json();
            setTransactions(txJson.transactions || []);

        } catch (error) {
            console.error('Error loading billing data:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleUpgrade = async (planName, price) => {
        try {
            const response = await fetch('/api/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    planName,
                    price,
                    userId: user.id
                })
            });

            const { url, error } = await response.json();
            if (error) throw new Error(error);
            if (url) window.location.href = url;

        } catch (err) {
            console.error('Checkout error:', err);
            toast.error('Failed to start checkout. Please try again.');
        }
    };

    const handleManageSubscription = async () => {
        try {
            const response = await fetch('/api/billing-portal', {
                method: 'POST',
                credentials: 'include',
            });

            const { url, error } = await response.json();
            if (error) throw new Error(error);
            if (url) window.location.href = url;

        } catch (err) {
            console.error('Billing portal error:', err);
            toast.error('Failed to open billing portal. Please try again.');
        }
    };

    if (authLoading || loading) {
        return (
            <Layout currentView="billing">
                <div className="view-container">
                    <div className="dashboard-container">
                        {/* Header - Always visible */}
                        <header className="welcome-header">
                            <h1 className="dashboard-title">
                                Billing & Usage
                            </h1>
                            <p className="dashboard-subtitle">Manage your subscription and credits</p>
                        </header>

                        {/* Balance Cards Skeleton */}
                        <div className="action-cards-row" style={{ marginBottom: '48px' }}>
                            {[1, 2].map(i => (
                                <div key={i} className="skeleton-pulse" style={{ height: '160px', background: '#e5e7eb', borderRadius: '16px' }} />
                            ))}
                        </div>

                        {/* Plan Cards Skeleton */}
                        <section style={{ marginBottom: '64px' }}>
                            <div className="skeleton-pulse" style={{ height: '32px', width: '200px', marginBottom: '24px', background: '#e5e7eb', borderRadius: '8px' }} />
                            <div className="action-cards-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
                                {[1, 2, 3, 4].map(i => (
                                    <div key={i} className="skeleton-pulse" style={{ height: '400px', background: '#e5e7eb', borderRadius: '16px' }} />
                                ))}
                            </div>
                        </section>
                    </div>
                </div>
            </Layout>
        )
    }

    // Approach 3 – Hybrid: nice labels + metadata context where available
    const ACTION_LABELS = {
        ANALYSE_VIDEO: 'Video Analysis',
        DISCOVERY_SEARCH: 'Discovery Search',
        SCRIPT_GENERATE: 'Script Generated',
        SCRIPT_RESEARCH: 'Script Research',
        GENERATE_HOOK: 'Hook Generated',
        HOOK_FLOW: 'Hook & Flow Analysis',
        ADD_CREATOR: 'Channel Added',
        CHAT_USAGE: 'Content Studio Chat',
        SUBSCRIPTION: 'Subscription',
        REFILL: 'Credit Refill',
        PURCHASE: 'Credit Purchase',
    }

    // Actions where metadata.title is the meaningful subtitle
    const TITLE_METADATA_ACTIONS = new Set([
        'ANALYSE_VIDEO', 'HOOK_FLOW', 'SCRIPT_GENERATE', 'SCRIPT_RESEARCH', 'GENERATE_HOOK'
    ])

    const getActionDisplay = (tx) => {
        const label = ACTION_LABELS[tx.action] ?? tx.action.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

        // Build subtitle from metadata when available
        let subtitle = ''
        if (tx.action === 'ADD_CREATOR' && tx.metadata?.name) {
            subtitle = tx.metadata.name
            if (tx.metadata.platform) {
                subtitle += ` (${tx.metadata.platform.charAt(0).toUpperCase() + tx.metadata.platform.slice(1)})`
            }
        } else if (tx.action === 'CHAT_USAGE') {
            subtitle = tx.metadata?.chatTitle || 'Content Studio'
        } else if (TITLE_METADATA_ACTIONS.has(tx.action) && tx.metadata?.title) {
            subtitle = tx.metadata.title
        } else if (tx.action === 'DISCOVERY_SEARCH' && tx.metadata?.query) {
            subtitle = tx.metadata.query
        } else if (tx.description && !/^Used \d+ tokens? for /i.test(tx.description)) {
            // Skip the generic "Used N tokens for ACTION" auto-description
            subtitle = tx.description
        }

        // Strip any trailing "(mode: ...)" noise from stored descriptions
        subtitle = subtitle.replace(/\s*\(mode:[^)]*\)/gi, '').trim()

        return { label, subtitle }
    }

    const plans = [
        {
            name: 'Free',
            price: '$0',
            credits: '20 free credits',
            features: ['Basic Analysis', 'Standard Support', 'Public Transcripts'],
            current: subscription?.tier === 'free' || !subscription?.tier,
            color: '#6b7280'
        },
        {
            name: 'Starter',
            price: '$29',
            credits: '175 credits/mo',
            features: ['Advanced Analytics', 'Priority Support', 'Private Transcripts', 'Export Data'],
            current: subscription?.tier === 'starter',
            color: '#3b82f6'
        },
        {
            name: 'Pro',
            price: '$79',
            credits: '500 credits/mo',
            features: ['Everything in Starter', 'Bulk Processing', 'Custom Brand Kits', 'API Access'],
            current: subscription?.tier === 'pro',
            color: '#8b5cf6',
            popular: true
        },
        {
            name: 'Agency',
            price: '$199',
            credits: '1500 credits/mo',
            features: ['Everything in Pro', 'Team Collaboration', 'White-label Reports', 'Dedicated Account Manager'],
            current: subscription?.tier === 'agency',
            color: '#db2777'
        }
    ]

    return (
        <Layout currentView="billing">
            <div className="view-container">
                <div className="dashboard-container">
                    <header className="welcome-header">
                        <h1 className="dashboard-title">
                            Billing & Usage
                        </h1>
                        <p className="dashboard-subtitle">Manage your subscription and credits</p>
                    </header>

                    {/* Status Messages */}
                    {typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('success') && (
                        <div style={{ background: '#ecfdf5', color: '#065f46', padding: '16px', borderRadius: '8px', marginBottom: '24px', border: '1px solid #a7f3d0' }}>
                            <i className="fa-solid fa-circle-check" style={{ marginRight: '8px' }} />
                            Payment successful! Your credits will be updated shortly.
                        </div>
                    )}
                    {typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('canceled') && (
                        <div style={{ background: '#fef2f2', color: '#991b1b', padding: '16px', borderRadius: '8px', marginBottom: '24px', border: '1px solid #fecaca' }}>
                            <i className="fa-solid fa-circle-xmark" style={{ marginRight: '8px' }} />
                            Payment canceled. No charges were made.
                        </div>
                    )}

                    {/* Usage Overview */}
                    <div className="action-cards-row" style={{ marginBottom: '48px' }}>
                        <div className="action-card">
                            <div className="action-icon" style={{ background: 'rgba(109, 40, 217, 0.08)', color: '#7c3aed' }}>
                                <i className="fa-solid fa-coins" />
                            </div>
                            <h3>Current Balance</h3>
                            <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#111827', margin: '8px 0' }}>
                                {tokenBalance ?? 0} Credits
                            </p>
                        </div>

                        <div className="action-card">
                            <div className="action-icon" style={{ background: '#faf5ff', color: '#8b5cf6' }}>
                                <i className="fa-solid fa-crown" />
                            </div>
                            <h3>Active Plan</h3>
                            <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#111827', margin: '8px 0' }}>
                                {subscription?.tier ? subscription.tier.charAt(0).toUpperCase() + subscription.tier.slice(1) : 'Free'}
                            </p>
                            <p>
                                Status: <span style={{
                                    color: subscription?.status === 'canceled' ? '#ef4444' :
                                        subscription?.status === 'canceling' ? '#f59e0b' :
                                            subscription?.status === 'expired' ? '#ef4444' : '#10b981',
                                    fontWeight: 600
                                }}>
                                    {subscription?.status === 'canceling' ? 'Canceled' :
                                        subscription?.status ? subscription.status.charAt(0).toUpperCase() + subscription.status.slice(1) : 'Active'}
                                </span>
                            </p>
                            {subscription?.status === 'canceling' && subscriptionEndDate && (
                                <div style={{ marginTop: '12px', padding: '8px 12px', background: '#fffbeb', color: '#b45309', borderRadius: '6px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px', border: '1px solid #fde68a' }}>
                                    <i className="fa-solid fa-clock" />
                                    <span>Plan active until <strong>{subscriptionEndDate}</strong></span>
                                </div>
                            )}
                        </div>

                        {/* <div className="action-card">
                            <div className="action-icon" style={{ background: '#f0fdf4', color: '#10b981' }}>
                                <i className="fa-solid fa-calendar-check" />
                            </div>
                            <h3>Next Refill</h3>
                            <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#111827', margin: '8px 0' }}>
                                {credits?.last_refill_at ? new Date(new Date(credits.last_refill_at).getTime() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString() : 'N/A'}
                            </p>
                            <p>Automatically resets monthly</p>
                        </div> */}
                    </div>

                    {/* Manage Subscription Button (paid users only) */}
                    {subscription?.tier && subscription.tier !== 'free' && subscription.stripe_customer_id && (
                        <div style={{ marginBottom: '32px', textAlign: 'center' }}>
                            <button
                                className="btn-discover"
                                onClick={handleManageSubscription}
                                style={{
                                    padding: '12px 24px',
                                    fontSize: '14px',
                                    fontWeight: 600,
                                    gap: '8px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                }}
                            >
                                <i className="fa-solid fa-gear" />
                                Manage Subscription
                            </button>
                            <p style={{ fontSize: '13px', color: '#6b7280', marginTop: '8px' }}>
                                Update payment method, change plan, or cancel your subscription
                            </p>
                        </div>
                    )}

                    {/* Pricing Table */}
                    <section style={{ marginBottom: '64px' }}>
                        <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '24px', color: '#111827' }}>Choose a Plan</h2>
                        <div className="action-cards-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
                            {plans.map((plan) => (
                                <motion.div
                                    key={plan.name}
                                    className={`action-card ${plan.current ? 'active-plan' : ''}`}
                                    whileHover={{ scale: 1.02 }}
                                    style={{
                                        position: 'relative',
                                        border: plan.current ? `2px solid ${plan.color}` : '1px solid #e5e7eb',
                                        display: 'flex',
                                        flexDirection: 'column'
                                    }}
                                >
                                    {plan.popular && (
                                        <span style={{
                                            position: 'absolute',
                                            top: '-12px',
                                            left: '50%',
                                            transform: 'translateX(-50%)',
                                            background: plan.color,
                                            color: 'white',
                                            padding: '4px 12px',
                                            borderRadius: '20px',
                                            fontSize: '12px',
                                            fontWeight: 700
                                        }}>
                                            MOST POPULAR
                                        </span>
                                    )}
                                    <h3 style={{ color: plan.color }}>{plan.name}</h3>
                                    <div style={{ margin: '16px 0' }}>
                                        <span style={{ fontSize: '32px', fontWeight: 800, color: '#111827' }}>{plan.price}</span>
                                        <span style={{ color: '#6b7280' }}>/month</span>
                                    </div>
                                    <p style={{ fontWeight: 600, color: '#111827', marginBottom: '16px' }}>{plan.credits}</p>
                                    <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px 0', flex: 1 }}>
                                        {plan.features.map(feature => (
                                            <li key={feature} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', fontSize: '14px', color: '#4b5563' }}>
                                                <i className="fa-solid fa-check" style={{ color: '#10b981', fontSize: '12px' }} />
                                                {feature}
                                            </li>
                                        ))}
                                    </ul>
                                    {plan.name !== 'Free' ? (
                                        <button
                                            className={plan.current ? 'btn-secondary' : 'btn-discover'}
                                            disabled={plan.current}
                                            onClick={() => !plan.current && handleUpgrade(plan.name, plan.price)}
                                            style={{ width: '100%', justifyContent: 'center' }}
                                        >
                                            {plan.current ? 'Current Plan' : 'Upgrade Now'}
                                        </button>
                                    ) : plan.current ? (
                                        <button
                                            className='btn-secondary'
                                            disabled={true}
                                            style={{ width: '100%', justifyContent: 'center' }}
                                        >
                                            Current Plan
                                        </button>
                                    ) : null}
                                </motion.div>
                            ))}
                        </div>
                    </section>

                    {/* Transaction History */}
                    <section>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                            <h2 style={{ fontSize: '24px', fontWeight: 700, color: '#111827' }}>Transaction History</h2>
                            {/* <button className="btn-secondary" style={{ padding: '8px 16px', fontSize: '13px' }}>
                                <i className="fa-solid fa-download" /> Download Invoices
                            </button> */}
                        </div>
                        <div style={{ background: 'white', borderRadius: '12px', border: '1px solid #e5e7eb', overflow: 'hidden' }}>
                            {transactions.length > 0 ? (
                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                    <thead>
                                        <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                                            <th style={{ padding: '16px', fontWeight: 600, fontSize: '14px', color: '#4b5563' }}>Date</th>
                                            <th style={{ padding: '16px', fontWeight: 600, fontSize: '14px', color: '#4b5563' }}>Action</th>
                                            <th style={{ padding: '16px', fontWeight: 600, fontSize: '14px', color: '#4b5563' }}>Amount</th>
                                            <th style={{ padding: '16px', fontWeight: 600, fontSize: '14px', color: '#4b5563' }}>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {transactions.map((tx, idx) => (
                                            <tr key={tx.id || idx} style={{ borderBottom: idx === transactions.length - 1 ? 'none' : '1px solid #f3f4f6' }}>
                                                <td style={{ padding: '16px', fontSize: '14px', color: '#111827' }}>
                                                    {new Date(tx.created_at).toLocaleDateString()}
                                                </td>
                                                <td style={{ padding: '16px', fontSize: '14px', color: '#111827' }}>
                                                    {(() => {
                                                        const { label, subtitle } = getActionDisplay(tx)
                                                        return (
                                                            <>
                                                                <div style={{ fontWeight: 500 }}>{label}</div>
                                                                {subtitle && (
                                                                    <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
                                                                        {subtitle}
                                                                    </div>
                                                                )}
                                                            </>
                                                        )
                                                    })()}
                                                </td>
                                                <td style={{ padding: '16px', fontSize: '14px', fontWeight: 600, color: tx.amount < 0 ? '#ef4444' : '#10b981' }}>
                                                    {tx.amount > 0 ? '+' : ''}{tx.amount} Credits
                                                </td>
                                                <td style={{ padding: '16px' }}>
                                                    <span style={{
                                                        padding: '4px 8px',
                                                        borderRadius: '12px',
                                                        fontSize: '12px',
                                                        fontWeight: 500,
                                                        background: '#ecfdf5',
                                                        color: '#065f46'
                                                    }}>
                                                        Completed
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <div style={{ padding: '48px', textAlign: 'center', color: '#6b7280' }}>
                                    <i className="fa-solid fa-receipt" style={{ fontSize: '32px', marginBottom: '16px', opacity: 0.5 }} />
                                    <p>No transactions found</p>
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>

            <style jsx>{`
        .active-plan {
          box-shadow: 0 10px 15px -3px rgba(37, 99, 235, 0.1), 0 4px 6px -2px rgba(37, 99, 235, 0.05) !important;
        }
      `}</style>
        </Layout>
    )
}
