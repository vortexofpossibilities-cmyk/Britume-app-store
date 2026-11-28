
import React from "react";
import StorageDashboard from "./StorageDashboard";
import SubscriptionPlans, {
  SubscriptionPlan,
} from "./SubscriptionPlans";
import BillingHistory, {
  BillingRecord,
} from "./BillingHistory";

interface Props {
  usedGB: number;
  totalGB: number;
  plans: SubscriptionPlan[];
  currentPlanId: string;
  billingRecords: BillingRecord[];
  onChoosePlan: (plan: SubscriptionPlan) => void;
}

export default function StorageSubscriptionCentre({
  usedGB,
  totalGB,
  plans,
  currentPlanId,
  billingRecords,
  onChoosePlan,
}: Props) {
  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4">
      <header>
        <p className="font-semibold tracking-widest text-blue-600">
          BRITUME
        </p>
        <h1 className="text-3xl font-bold">
          Storage & Subscription Centre
        </h1>
        <p className="text-sm text-gray-500">
          Manage your storage, plans and billing.
        </p>
      </header>

      <StorageDashboard usedGB={usedGB} totalGB={totalGB} />

      <SubscriptionPlans
        plans={plans}
        currentPlanId={currentPlanId}
        onChoosePlan={onChoosePlan}
      />

      <BillingHistory records={billingRecords} />
    </main>
  );
}
