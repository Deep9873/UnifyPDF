"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { adminJsonHeaders } from "@/lib/admin/client";

type SubscriptionRow = {
  id: string;
  status: string;
  plan: "FREE" | "PRO";
  amountCents: number;
  currency: string;
  startsAt: string;
  endsAt: string | null;
  daysLeft: number | null;
  createdAt: string;
  user: { email: string; name: string | null; plan: "FREE" | "PRO"; proExpiresAt: string | null };
};

type ProTimerRow = {
  id: string;
  email: string;
  name: string | null;
  proExpiresAt: string | null;
  daysLeft: number | null;
  updatedAt: string;
};

type PaymentRow = {
  id: string;
  status: string;
  amountCents: number;
  createdAt: string;
  failureReason: string | null;
};

type PricingPlanRow = {
  id?: string;
  plan: "FREE" | "PRO";
  amountCents: number;
  currency: string;
  interval: string;
  active: boolean;
};

type PricingPlanContent = {
  FREE: { description: string; features: string[] };
  PRO: { description: string; features: string[] };
  customPlans: Array<{
    id: string;
    name: string;
    priceLabel: string;
    description: string;
    features: string[];
    active: boolean;
  }>;
};

export default function AdminSubscriptionsPage() {
  const supportedCurrencies = ["usd", "inr", "eur", "gbp", "aed"];
  const [status, setStatus] = useState("");
  const [expiryFilter, setExpiryFilter] = useState("all");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [subscriptions, setSubscriptions] = useState<SubscriptionRow[]>([]);
  const [proTimers, setProTimers] = useState<ProTimerRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [pricingPlans, setPricingPlans] = useState<PricingPlanRow[]>([]);
  const [pricingContent, setPricingContent] = useState<PricingPlanContent>({
    FREE: { description: "", features: [] },
    PRO: { description: "", features: [] },
    customPlans: [],
  });
  const [loading, setLoading] = useState(true);
  const [savingPricing, setSavingPricing] = useState(false);
  const [manualEmail, setManualEmail] = useState("");
  const [manualAmount, setManualAmount] = useState("9.99");
  const [manualCurrency, setManualCurrency] = useState("usd");
  const [manualDurationDays, setManualDurationDays] = useState("30");
  const [timelineDrafts, setTimelineDrafts] = useState<
    Record<string, { startsAt: string; endsAt: string }>
  >({});

  const toAmountCents = (amount: string | number) => {
    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed < 0) return 0;
    return Math.round(parsed * 100);
  };

  const formatMoney = (amountCents: number, currency?: string) => {
    const code = (currency || "usd").toUpperCase();
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: code,
      }).format(amountCents / 100);
    } catch {
      return `${(amountCents / 100).toFixed(2)} ${code}`;
    }
  };

  const toInputDate = (value: string | null) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toISOString().slice(0, 10);
  };

  const daysLeftLabel = (daysLeft: number | null) => {
    if (daysLeft === null) return "No expiry";
    if (daysLeft <= 0) return "Expired";
    return `${daysLeft} day${daysLeft === 1 ? "" : "s"}`;
  };

  const fetchData = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (expiryFilter) params.set("expiryFilter", expiryFilter);
    if (sortBy) params.set("sortBy", sortBy);
    if (sortOrder) params.set("sortOrder", sortOrder);
    const qs = params.toString();
    const res = await fetch(`/api/admin/subscriptions${qs ? `?${qs}` : ""}`, {
      cache: "no-store",
      credentials: "include",
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error || "Failed to load subscriptions");
      setLoading(false);
      return;
    }
    const nextSubs = (json.items || []) as SubscriptionRow[];
    setSubscriptions(nextSubs);
    setProTimers((json.proUsers || []) as ProTimerRow[]);
    setTimelineDrafts(
      nextSubs.reduce((acc, sub) => {
        acc[sub.id] = {
          startsAt: toInputDate(sub.startsAt),
          endsAt: toInputDate(sub.endsAt),
        };
        return acc;
      }, {} as Record<string, { startsAt: string; endsAt: string }>)
    );
    setPayments(json.payments || []);
    setPricingPlans((json.pricingPlans || []) as PricingPlanRow[]);
    const content = (json.pricingContent || {}) as Partial<PricingPlanContent>;
    setPricingContent({
      FREE: {
        description: content?.FREE?.description || "",
        features: content?.FREE?.features || [],
      },
      PRO: {
        description: content?.PRO?.description || "",
        features: content?.PRO?.features || [],
      },
      customPlans: content?.customPlans || [],
    });
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateSubscription = async (subscriptionId: string, newStatus: string) => {
    const res = await fetch("/api/admin/subscriptions", {
      method: "PUT",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({ subscriptionId, status: newStatus }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error || "Update failed");
      return;
    }
    toast.success("Subscription updated");
    fetchData();
  };

  const refundPayment = async (paymentId: string, amountCents: number) => {
    const res = await fetch("/api/admin/subscriptions", {
      method: "PUT",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({ refundPaymentId: paymentId, refundedAmountCents: amountCents }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error || "Refund failed");
      return;
    }
    toast.success("Refund marked");
    fetchData();
  };

  const manualActivate = async () => {
    const amountCents = toAmountCents(manualAmount);
    const durationDays = Math.max(1, Math.min(3650, Number(manualDurationDays) || 30));
    const res = await fetch("/api/admin/subscriptions", {
      method: "PUT",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({
        action: "manual_activate",
        email: manualEmail,
        amountCents,
        currency: manualCurrency,
        durationDays,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error || "Manual activation failed");
      return;
    }
    toast.success("Subscription activated");
    setManualEmail("");
    setManualAmount("9.99");
    setManualDurationDays("30");
    fetchData();
  };

  const updateTimeline = async (subscriptionId: string) => {
    const draft = timelineDrafts[subscriptionId];
    if (!draft) return;
    const res = await fetch("/api/admin/subscriptions", {
      method: "PUT",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({
        action: "update_timeline",
        subscriptionId,
        startsAt: draft.startsAt || null,
        endsAt: draft.endsAt || null,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error || "Failed to update subscription timeline");
      return;
    }
    toast.success("Subscription timeline updated");
    fetchData();
  };

  const updatePricingPlanField = (
    planKey: "FREE" | "PRO",
    field: keyof Omit<PricingPlanRow, "plan" | "id">,
    value: string | number | boolean
  ) => {
    setPricingPlans((prev) =>
      prev.map((p) => (p.plan === planKey ? { ...p, [field]: value } : p))
    );
  };

  const savePricingPlan = async (plan: PricingPlanRow) => {
    setSavingPricing(true);
    const res = await fetch("/api/admin/subscriptions", {
      method: "PUT",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({
        action: "upsert_pricing_plan",
        plan: plan.plan,
        amountCents: Number(plan.amountCents || 0),
        currency: plan.currency || "usd",
        interval: plan.interval || "month",
        active: plan.active,
      }),
    });
    const json = await res.json();
    setSavingPricing(false);
    if (!res.ok) {
      toast.error(json?.error || `Failed to save ${plan.plan} plan`);
      return;
    }
    toast.success(`${plan.plan} pricing updated`);
    fetchData();
  };

  const setDefaultPlanContent = (plan: "FREE" | "PRO", description: string) => {
    setPricingContent((prev) => ({
      ...prev,
      [plan]: {
        ...prev[plan],
        description,
      },
    }));
  };

  const setDefaultPlanFeatures = (plan: "FREE" | "PRO", value: string) => {
    setPricingContent((prev) => ({
      ...prev,
      [plan]: {
        ...prev[plan],
        features: value
          .split("\n")
          .map((v) => v.trim())
          .filter(Boolean),
      },
    }));
  };

  const addCustomPlan = () => {
    setPricingContent((prev) => ({
      ...prev,
      customPlans: [
        ...(prev.customPlans || []),
        {
          id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          name: "Enterprise",
          priceLabel: "$99/mo",
          description: "Custom plan details",
          features: ["Priority support"],
          active: true,
        },
      ],
    }));
  };

  const removeCustomPlan = (id: string) => {
    setPricingContent((prev) => ({
      ...prev,
      customPlans: (prev.customPlans || []).filter((p) => p.id !== id),
    }));
  };

  const updateCustomPlan = (
    id: string,
    field: "name" | "priceLabel" | "description" | "active",
    value: string | boolean
  ) => {
    setPricingContent((prev) => ({
      ...prev,
      customPlans: (prev.customPlans || []).map((plan) =>
        plan.id === id ? { ...plan, [field]: value } : plan
      ),
    }));
  };

  const updateCustomPlanFeatures = (id: string, value: string) => {
    setPricingContent((prev) => ({
      ...prev,
      customPlans: (prev.customPlans || []).map((plan) =>
        plan.id === id
          ? {
              ...plan,
              features: value
                .split("\n")
                .map((v) => v.trim())
                .filter(Boolean),
            }
          : plan
      ),
    }));
  };

  const savePricingContent = async () => {
    setSavingPricing(true);
    const res = await fetch("/api/admin/subscriptions", {
      method: "PUT",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({
        action: "save_pricing_content",
        content: pricingContent,
      }),
    });
    const json = await res.json();
    setSavingPricing(false);
    if (!res.ok) {
      toast.error(json?.error || "Failed to save pricing content");
      return;
    }
    toast.success("Pricing descriptions updated");
    fetchData();
  };

  const savePlanAndDetails = async (plan: PricingPlanRow) => {
    await savePricingPlan(plan);
    await savePricingContent();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="CANCELED">Cancelled</option>
          <option value="PAST_DUE">Failed</option>
        </select>
        <select
          value={expiryFilter}
          onChange={(e) => setExpiryFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="all">All expiry</option>
          <option value="active">Active/valid</option>
          <option value="expiring">Expiring in 7 days</option>
          <option value="expired">Expired</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="createdAt">Sort: Created</option>
          <option value="startsAt">Sort: Starts</option>
          <option value="endsAt">Sort: Ends / Days Left</option>
          <option value="amountCents">Sort: Amount</option>
          <option value="status">Sort: Status</option>
        </select>
        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="desc">Desc</option>
          <option value="asc">Asc</option>
        </select>
        <button
          onClick={fetchData}
          className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-4 py-2 text-sm font-semibold text-white"
        >
          Filter
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80 xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Pricing Plan Management</h3>
            <button
              onClick={savePricingContent}
              disabled={savingPricing}
              className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
            >
              Save Plan Descriptions
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {(["FREE", "PRO"] as const).map((planKey) => {
              const plan =
                pricingPlans.find((p) => p.plan === planKey) ||
                ({
                  plan: planKey,
                  amountCents: 0,
                  currency: "usd",
                  interval: "month",
                  active: true,
                } as PricingPlanRow);
              const content = pricingContent[planKey] || { description: "", features: [] };

              return (
                <div
                  key={planKey}
                  className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-950"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="font-semibold">{planKey} Plan</h4>
                    <button
                      onClick={() => savePlanAndDetails(plan)}
                      disabled={savingPricing}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
                    >
                      Save Plan
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    <label className="text-xs text-slate-500">
                      Amount
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={(plan.amountCents / 100).toFixed(2)}
                        onChange={(e) =>
                          updatePricingPlanField(planKey, "amountCents", toAmountCents(e.target.value))
                        }
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                      />
                    </label>
                    <label className="text-xs text-slate-500">
                      Currency
                      <select
                        value={plan.currency}
                        onChange={(e) => updatePricingPlanField(planKey, "currency", e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm uppercase dark:border-slate-700 dark:bg-slate-950"
                      >
                        {supportedCurrencies.map((curr) => (
                          <option key={curr} value={curr}>
                            {curr.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs text-slate-500">
                      Interval
                      <select
                        value={plan.interval}
                        onChange={(e) => updatePricingPlanField(planKey, "interval", e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                      >
                        <option value="month">Monthly</option>
                        <option value="year">Yearly</option>
                        <option value="one_time">One-time</option>
                      </select>
                    </label>
                    <label className="mt-5 flex items-center gap-2 text-xs text-slate-500">
                      <input
                        type="checkbox"
                        checked={Boolean(plan.active)}
                        onChange={(e) => updatePricingPlanField(planKey, "active", e.target.checked)}
                      />
                      Active
                    </label>
                  </div>
                  <div className="mt-3 space-y-2">
                    <label className="text-xs text-slate-500">
                      Description
                      <input
                        value={content.description}
                        onChange={(e) => setDefaultPlanContent(planKey, e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                      />
                    </label>
                    <label className="text-xs text-slate-500">
                      Features (one per line)
                      <textarea
                        value={(content.features || []).join("\n")}
                        onChange={(e) => setDefaultPlanFeatures(planKey, e.target.value)}
                        rows={4}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-950">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="font-semibold">Custom Plan Cards</h4>
              <button
                onClick={addCustomPlan}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold dark:border-slate-700"
              >
                Add Plan Card
              </button>
            </div>

            {(pricingContent.customPlans || []).length === 0 ? (
              <p className="text-sm text-slate-500">No custom plan cards configured.</p>
            ) : (
              <div className="space-y-3">
                {(pricingContent.customPlans || []).map((plan) => (
                  <div
                    key={plan.id}
                    className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700 md:grid-cols-2"
                  >
                    <input
                      value={plan.name}
                      onChange={(e) => updateCustomPlan(plan.id, "name", e.target.value)}
                      placeholder="Plan name"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                    <input
                      value={plan.priceLabel}
                      onChange={(e) => updateCustomPlan(plan.id, "priceLabel", e.target.value)}
                      placeholder="Price label (e.g. $49/mo)"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                    <input
                      value={plan.description}
                      onChange={(e) => updateCustomPlan(plan.id, "description", e.target.value)}
                      placeholder="Description"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 md:col-span-2"
                    />
                    <textarea
                      value={(plan.features || []).join("\n")}
                      onChange={(e) => updateCustomPlanFeatures(plan.id, e.target.value)}
                      rows={3}
                      placeholder="Features (one per line)"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 md:col-span-2"
                    />
                    <label className="flex items-center gap-2 text-xs text-slate-500">
                      <input
                        type="checkbox"
                        checked={Boolean(plan.active)}
                        onChange={(e) => updateCustomPlan(plan.id, "active", e.target.checked)}
                      />
                      Active
                    </label>
                    <div className="text-right">
                      <button
                        onClick={() => removeCustomPlan(plan.id)}
                        className="rounded-lg border border-rose-300 px-2 py-1 text-xs text-rose-700 dark:border-rose-900 dark:text-rose-200"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80 xl:col-span-2">
          <div className="grid grid-cols-1 gap-2 md:grid-cols-5">
            <input
              value={manualEmail}
              onChange={(e) => setManualEmail(e.target.value)}
              placeholder="user email"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              value={manualAmount}
              onChange={(e) => setManualAmount(e.target.value)}
              placeholder="amount (e.g. 9.99)"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            <select
              value={manualCurrency}
              onChange={(e) => setManualCurrency(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm uppercase dark:border-slate-700 dark:bg-slate-950"
            >
              {supportedCurrencies.map((curr) => (
                <option key={curr} value={curr}>
                  {curr.toUpperCase()}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={manualDurationDays}
              onChange={(e) => setManualDurationDays(e.target.value)}
              placeholder="duration days"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            <button
              onClick={manualActivate}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold dark:border-slate-700"
            >
              Manual Activate Pro
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white/90 dark:border-slate-800 dark:bg-slate-900/80 xl:col-span-2">
          <div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold dark:border-slate-800">
            Pro Expiry Timers
          </div>
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-950/50">
              <tr>
                <th className="px-4 py-2">User</th>
                <th className="px-4 py-2">Plan Expiry</th>
                <th className="px-4 py-2">Days Left</th>
                <th className="px-4 py-2">Last Updated</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                    Loading...
                  </td>
                </tr>
              ) : proTimers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                    No Pro users found.
                  </td>
                </tr>
              ) : (
                proTimers.map((row) => (
                  <tr key={row.id} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="px-4 py-3">
                      <p className="font-medium">{row.name || row.email}</p>
                      <p className="text-xs text-slate-500">{row.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      {row.proExpiresAt ? new Date(row.proExpiresAt).toLocaleString() : "No expiry"}
                    </td>
                    <td className="px-4 py-3">{daysLeftLabel(row.daysLeft)}</td>
                    <td className="px-4 py-3">{new Date(row.updatedAt).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white/90 dark:border-slate-800 dark:bg-slate-900/80">
          <div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold dark:border-slate-800">
            Subscriptions
          </div>
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-950/50">
              <tr>
                <th className="px-4 py-2">User</th>
                <th className="px-4 py-2">Plan</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Amount</th>
                <th className="px-4 py-2">Start</th>
                <th className="px-4 py-2">End</th>
                <th className="px-4 py-2">Days Left</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                    Loading...
                  </td>
                </tr>
              ) : (
                subscriptions.map((sub) => (
                  <tr key={sub.id} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="px-4 py-3">
                      <p className="font-medium">{sub.user.name || sub.user.email}</p>
                      <p className="text-xs text-slate-500">{sub.user.email}</p>
                    </td>
                    <td className="px-4 py-3">{sub.user.plan}</td>
                    <td className="px-4 py-3">{sub.status}</td>
                    <td className="px-4 py-3">{formatMoney(sub.amountCents, sub.currency)}</td>
                    <td className="px-4 py-3">
                      <input
                        type="date"
                        value={timelineDrafts[sub.id]?.startsAt || ""}
                        onChange={(e) =>
                          setTimelineDrafts((prev) => ({
                            ...prev,
                            [sub.id]: {
                              ...(prev[sub.id] || { startsAt: "", endsAt: "" }),
                              startsAt: e.target.value,
                            },
                          }))
                        }
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="date"
                        value={timelineDrafts[sub.id]?.endsAt || ""}
                        onChange={(e) =>
                          setTimelineDrafts((prev) => ({
                            ...prev,
                            [sub.id]: {
                              ...(prev[sub.id] || { startsAt: "", endsAt: "" }),
                              endsAt: e.target.value,
                            },
                          }))
                        }
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    </td>
                    <td className="px-4 py-3">{daysLeftLabel(sub.daysLeft)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() =>
                            updateSubscription(sub.id, sub.status === "ACTIVE" ? "CANCELED" : "ACTIVE")
                          }
                          className="rounded-lg border border-slate-300 px-2 py-1 text-xs dark:border-slate-700"
                        >
                          {sub.status === "ACTIVE" ? "Cancel" : "Activate"}
                        </button>
                        <button
                          onClick={() => updateTimeline(sub.id)}
                          className="rounded-lg border border-brand-primary/40 bg-brand-primary/5 px-2 py-1 text-xs text-brand-primary"
                        >
                          Save Dates
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white/90 dark:border-slate-800 dark:bg-slate-900/80">
          <div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold dark:border-slate-800">
            Payments & Refunds
          </div>
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-950/50">
              <tr>
                <th className="px-4 py-2">ID</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Amount</th>
                <th className="px-4 py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((pay) => (
                <tr key={pay.id} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="px-4 py-3">{pay.id.slice(0, 8)}...</td>
                  <td className="px-4 py-3">{pay.status}</td>
                  <td className="px-4 py-3">{formatMoney(pay.amountCents, "usd")}</td>
                  <td className="px-4 py-3">
                    {pay.status === "SUCCEEDED" ? (
                      <button
                        onClick={() => refundPayment(pay.id, pay.amountCents)}
                        className="rounded-lg border border-rose-300 px-2 py-1 text-xs text-rose-700 dark:border-rose-900 dark:text-rose-200"
                      >
                        Refund
                      </button>
                    ) : (
                      "-"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

