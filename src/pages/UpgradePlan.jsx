import { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import Layout from '../components/Layout';
import Button from '../components/Button';
import { getStoredUser } from '../utils/storage';

const PLANS = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    description: 'Everything you need to manage personal tasks.',
    features: [
      'Unlimited personal tasks',
      'Priority & status filters',
      'Monthly calendar view',
      'Live reports & analytics',
      'Smart deadline notifications',
    ],
    current: true,
  },
  {
    name: 'Pro',
    price: '$9',
    period: 'per month',
    description: 'Built for power users who want deeper planning.',
    features: [
      'Everything in Free',
      'Custom recurring task rules',
      'CSV / PDF report exports',
      'Email deadline digests',
      'Priority email support',
    ],
    highlighted: true,
  },
  {
    name: 'Team',
    price: '$19',
    period: 'per user / month',
    description: 'Shared workspaces and collaboration for teams.',
    features: [
      'Everything in Pro',
      'Shared team project boards',
      'Role-based access controls',
      'Activity logs & audit history',
      'Dedicated onboarding',
    ],
  },
];

const UpgradePlan = () => {
  const [user] = useState(getStoredUser);
  const [selectedNotice, setSelectedNotice] = useState('');

  return (
    <Layout user={user}>
      <div className="space-y-6 p-3 pb-20 sm:p-6 lg:pb-6">
        <div className="text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#1d5335]/10 px-3 py-1 text-xs font-medium text-[#1d5335]">
            <Sparkles className="h-3.5 w-3.5" />
            Plans & Pricing
          </div>
          <h1 className="mt-3 text-xl font-bold text-neutral-900 sm:text-2xl">
            Choose the plan that fits your workflow
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            All core task management features are included free right now.
          </p>
        </div>

        {selectedNotice && (
          <div
            role="status"
            className="rounded-[16px] border border-[#1d5335]/20 bg-[#1d5335]/5 px-4 py-3 text-sm text-[#1d5335]"
          >
            {selectedNotice}
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <section
              key={plan.name}
              className={`flex flex-col rounded-[20px] border bg-white p-6 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] ${
                plan.highlighted ? 'border-[#1d5335] ring-2 ring-[#1d5335]/10' : 'border-neutral-200/80'
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-neutral-900">{plan.name}</h2>
                {plan.current && (
                  <span className="rounded-full bg-[#1d5335]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1d5335]">
                    Current Plan
                  </span>
                )}
                {plan.highlighted && (
                  <span className="rounded-full bg-[#1d5335] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Popular
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-3xl font-bold text-neutral-900">{plan.price}</span>
                <span className="text-xs text-neutral-500">/ {plan.period}</span>
              </div>
              <p className="mt-2 text-sm text-neutral-500">{plan.description}</p>

              <ul className="mt-6 flex-1 space-y-2.5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-neutral-700">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1d5335]" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                variant={plan.current ? 'outline' : 'primary'}
                fullWidth
                disabled={plan.current}
                onClick={() =>
                  setSelectedNotice(
                    `${plan.name} plan billing is not enabled yet. You currently have full access on the Free plan.`
                  )
                }
                className="mt-6 h-10 text-xs"
              >
                {plan.current ? 'Active Plan' : `Select ${plan.name}`}
              </Button>
            </section>
          ))}
        </div>
      </div>
    </Layout>
  );
};

export default UpgradePlan;
