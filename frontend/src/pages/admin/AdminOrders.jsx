import { ClipboardList } from 'lucide-react';

export default function AdminOrders() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">Orders</h1>
        <p className="mt-1 text-sm text-gray-500">Platform order monitoring</p>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm max-w-2xl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-[#dc5318]">
          <ClipboardList className="h-7 w-7" />
        </div>
        <h2 className="text-lg font-bold text-gray-900">Global Admin Orders Endpoint Not Configured</h2>
        <p className="mt-2 text-sm text-gray-500 leading-relaxed">
          Orders are currently viewed per restaurant in each owner&apos;s dashboard and tracked live
          by customers on their order status page. A global admin orders listing endpoint is not
          present in the current backend API.
        </p>
      </div>
    </div>
  );
}
