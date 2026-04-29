import { useState, useEffect } from 'react';
import { CreditCard, ArrowDownLeft, ShieldCheck, ExternalLink, Loader2, AlertCircle, RefreshCw, ShoppingCart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { transactions as txnApi, formatNaira, formatDate, type Transaction } from '../lib/api';

const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000, 20000];

// NOTE: The current DATAHUB backend doesn't support top-up wallet funding —
// purchases are paid directly per-transaction via Paystack.
// This page helps users understand their spending and initiate purchases.

export default function WalletPage() {
  const { user } = useAuth();
  const [txns, setTxns] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAmount, setSelectedAmount] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await txnApi.list();
        setTxns(res.transactions);
      } catch {}
      finally { setIsLoading(false); }
    })();
  }, []);

  const totalSpent = txns
    .filter((t) => t.deliveryStatus === 'delivered')
    .reduce((s, t) => s + Math.abs(t.amount), 0);

  const successCount = txns.filter((t) => t.deliveryStatus === 'delivered').length;
  const pendingCount = txns.filter((t) => t.deliveryStatus === 'pending').length;

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <header>
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Wallet & Payments</h1>
        <p className="text-gray-500 text-sm">Track your spending and manage purchases.</p>
      </header>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm relative overflow-hidden group">
          <p className="text-gray-400 text-xs font-black uppercase tracking-widest mb-2">Total Spent</p>
          <p className="text-3xl font-extrabold text-gray-900 tracking-tight">{formatNaira(totalSpent)}</p>
          <p className="text-xs text-gray-500 mt-1">Across {txns.length} transaction{txns.length !== 1 ? 's' : ''}</p>
          <div className="absolute -top-8 -right-8 w-24 h-24 bg-blue-100/40 rounded-full blur-2xl group-hover:scale-150 transition-all" />
        </div>
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
          <p className="text-gray-400 text-xs font-black uppercase tracking-widest mb-2">Successful</p>
          <p className="text-3xl font-extrabold text-green-600 tracking-tight">{successCount}</p>
          <p className="text-xs text-gray-500 mt-1">Delivered transactions</p>
        </div>
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
          <p className="text-gray-400 text-xs font-black uppercase tracking-widest mb-2">Pending</p>
          <p className="text-3xl font-extrabold text-orange-500 tracking-tight">{pendingCount}</p>
          <p className="text-xs text-gray-500 mt-1">Awaiting delivery</p>
        </div>
      </div>

      {/* Payment Model Info Card */}
      <div className="bg-blue-50 border border-blue-100 rounded-3xl p-8">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-blue-200">
            <ShieldCheck size={24} />
          </div>
          <div>
            <h3 className="font-bold text-blue-900 text-lg mb-2">How Payments Work on DATAHUB</h3>
            <p className="text-blue-700 text-sm leading-relaxed mb-4">
              Each purchase is paid securely and directly through <strong>Paystack</strong> — Nigeria's most trusted payment gateway.
              You pay for each transaction individually; no pre-funding required.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { step: '1', label: 'Choose a plan', desc: 'Pick data, airtime, or cable' },
                { step: '2', label: 'Pay via Paystack', desc: 'Card, USSD, or bank transfer' },
                { step: '3', label: 'Instant delivery', desc: 'Product delivered in seconds' },
              ].map((s) => (
                <div key={s.step} className="bg-white/70 backdrop-blur-sm rounded-2xl p-4 border border-blue-100">
                  <div className="w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-black mb-2">{s.step}</div>
                  <p className="text-sm font-bold text-blue-900">{s.label}</p>
                  <p className="text-xs text-blue-600 mt-0.5">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* CTA Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <a
          href="/app/buy-data"
          className="flex items-center gap-4 p-6 bg-blue-600 text-white rounded-2xl hover:bg-blue-700 transition-colors group"
        >
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
            <ShoppingCart size={22} />
          </div>
          <div>
            <p className="font-bold text-lg">Buy Data</p>
            <p className="text-blue-100 text-sm">MTN, Airtel, Glo, 9Mobile</p>
          </div>
          <ExternalLink size={16} className="ml-auto opacity-60" />
        </a>
        <a
          href="/app/buy-airtime"
          className="flex items-center gap-4 p-6 bg-green-600 text-white rounded-2xl hover:bg-green-700 transition-colors group"
        >
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
            <CreditCard size={22} />
          </div>
          <div>
            <p className="font-bold text-lg">Buy Airtime</p>
            <p className="text-green-100 text-sm">Top up any network</p>
          </div>
          <ExternalLink size={16} className="ml-auto opacity-60" />
        </a>
      </div>

      {/* Recent Transaction History */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 pb-0 flex items-center justify-between">
          <h3 className="font-bold text-gray-900">Payment History</h3>
          <a href="/app/transactions" className="text-xs text-blue-600 font-bold hover:underline">View All</a>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12 gap-3 text-gray-400">
            <Loader2 className="animate-spin" size={20} /> Loading history...
          </div>
        ) : txns.length === 0 ? (
          <div className="py-12 text-center text-gray-400">
            <ArrowDownLeft size={32} className="mx-auto mb-2 opacity-40" />
            <p className="font-medium">No transactions yet.</p>
          </div>
        ) : (
          <div className="mt-4 p-2">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 hidden md:table-cell text-right">Date</th>
                </tr>
              </thead>
              <tbody>
                {txns.slice(0, 8).map((tx) => {
                  const isSuccess = tx.deliveryStatus === 'delivered';
                  const isFailed = tx.deliveryStatus === 'failed';
                  return (
                    <tr key={tx.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-gray-900">{tx.product}</p>
                        <p className="text-xs text-gray-400">{tx.ref}</p>
                      </td>
                      <td className="px-4 py-3 font-bold text-gray-900">{formatNaira(Math.abs(tx.amount))}</td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          'px-2 py-1 rounded-full text-[10px] font-black uppercase',
                          isSuccess ? 'bg-green-100 text-green-700' :
                          isFailed ? 'bg-red-100 text-red-700' :
                          'bg-orange-100 text-orange-700'
                        )}>
                          {isSuccess ? 'Delivered' : isFailed ? 'Failed' : 'Pending'}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell text-right text-xs text-gray-400">
                        {formatDate(tx.date)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
