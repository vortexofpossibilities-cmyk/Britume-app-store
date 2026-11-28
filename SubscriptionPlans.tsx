
import React from "react";

export interface SubscriptionPlan {
  id: string;
  name: string;
  storageGB: number;
  price: number;
  currency: string;
  description: string;
  billing: "free" | "one-time" | "monthly" | "yearly";
}

interface Props {
  plans: SubscriptionPlan[];
  currentPlanId: string;
  onChoosePlan: (plan: SubscriptionPlan) => void;
}

export default function SubscriptionPlans({
  plans,
  currentPlanId,
  onChoosePlan,
}: Props) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">Storage & Premium Plans</h2>
        <p className="text-sm text-gray-500">
          Choose the plan that suits your needs.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan) => {
          const current = plan.id === currentPlanId;

          return (
            <article
              key={plan.id}
              className={`rounded-2xl border bg-white p-5 ${
                current ? "border-blue-500 ring-1 ring-blue-500" : ""
              }`}
            >
              <h3 className="text-lg font-bold">{plan.name}</h3>
              <p className="mt-2 text-2xl font-bold">
                {plan.price === 0
                  ? "Free"
                  : `${plan.currency} ${plan.price.toFixed(2)}`}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                {plan.billing === "one-time"
                  ? "One-time payment"
                  : plan.billing === "monthly"
                  ? "Per month"
                  : plan.billing === "yearly"
                  ? "Per year"
                  : "No payment"}
              </p>

              <p className="mt-4 font-semibold">
                {plan.storageGB} GB storage
              </p>
              <p className="mt-2 text-sm text-gray-600">
                {plan.description}
              </p>

              <button
                type="button"
                disabled={current}
                onClick={() => onChoosePlan(plan)}
                className="mt-5 w-full rounded-xl bg-blue-600 p-3 font-semibold text-white disabled:bg-gray-300 disabled:text-gray-600"
              >
                {current ? "Current plan" : "Choose plan"}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
