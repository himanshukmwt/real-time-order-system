import {
  Clock,
  CreditCard,
  ChefHat,
  Truck,
  CheckCircle2,
  XCircle,
  Ban,
} from 'lucide-react';

const STEPS = [
  { key: 'PENDING', label: 'Pending', icon: Clock },
  { key: 'PAYMENT_CONFIRMED', label: 'Payment Confirmed', icon: CreditCard },
  { key: 'PREPARING', label: 'Preparing', icon: ChefHat },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', icon: Truck },
  { key: 'DELIVERED', label: 'Delivered', icon: CheckCircle2 },
];

export default function OrderStatusStepper({ status }) {
  const currentStepIndex = STEPS.findIndex((s) => s.key === status);

  return (
    <div className="w-full">
      {/* Stepper */}
      <div className="flex items-center justify-between">
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          const isDelivered = status === 'DELIVERED';

          const isCompleted = index < currentStepIndex || isDelivered;
          const isCurrent = index === currentStepIndex && !isDelivered;
          const isFuture = index > currentStepIndex;
          return (
            <div key={step.key} className="flex flex-1 items-center">
              {/* Step node */}
              <div className="flex flex-col items-center relative">
                <div
                  className={`
                    flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all
                    ${isCompleted ? 'border-green-600 bg-green-600 text-white' : ''}
                    ${isCurrent ? 'border-green-600 bg-brand-50 text-green-600 animate-pulse' : ''}
                    ${isFuture ? 'border-gray-300 bg-white text-gray-300' : ''}
                  `}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <Icon className="h-5 w-5" />
                  )}
                </div>
                <span
                  className={`
                    mt-2 text-[11px] font-medium text-center leading-tight w-20 sm:w-24
                    ${isCompleted || isCurrent ? 'text-green-600' : 'text-gray-400'}
                  `}
                >
                  {step.label}
                </span>
              </div>

              {/* Connecting line (not after the last step) */}
              {index < STEPS.length - 1 && (
                <div className="flex-1 mx-1 mb-6">
                  <div
                    className={`h-0.5 w-full rounded transition-colors ${index < currentStepIndex ? 'bg-green-600' : 'bg-gray-300'
                      }`}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

    </div>
  );
}
