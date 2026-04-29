import { useState, useEffect } from 'react';
import { Tv, Zap, ArrowLeft, CheckCircle2, Smartphone, DollarSign, Loader2, AlertCircle, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { products as productsApi, payment, formatNaira, type Product } from '../lib/api';

const TV_PROVIDERS = [
  { id: 'dstv',      name: 'DStv',       logo: 'D', bg: 'bg-blue-700' },
  { id: 'gotv',      name: 'GOtv',       logo: 'G', bg: 'bg-orange-500' },
  { id: 'startimes', name: 'StarTimes',  logo: 'S', bg: 'bg-red-700' },
];

const ELEC_PROVIDERS = [
  { id: 'ikedc', name: 'Ikeja Electric',       logo: 'I', bg: 'bg-orange-600' },
  { id: 'ekedc', name: 'Eko Electric',         logo: 'E', bg: 'bg-orange-600' },
  { id: 'aedc',  name: 'Abuja Electric',       logo: 'A', bg: 'bg-orange-600' },
  { id: 'phden', name: 'Port Harcourt PHED',   logo: 'P', bg: 'bg-orange-600' },
  { id: 'ibedc', name: 'Ibadan Disco',         logo: 'I', bg: 'bg-orange-600' },
  { id: 'kedco', name: 'Kano Disco',           logo: 'K', bg: 'bg-orange-600' },
];

const ELEC_AMOUNTS = [1000, 2000, 5000, 10000, 20000, 50000];

export default function UtilityBills() {
  const { user } = useAuth();
  const location = useLocation();
  const isElectricity = location.pathname.includes('electricity');
  const type = isElectricity ? 'electricity' : 'tv';

  const accentClass = isElectricity ? 'bg-orange-600 shadow-orange-100' : 'bg-purple-600 shadow-purple-100';
  const ringClass   = isElectricity ? 'focus:ring-orange-400' : 'focus:ring-purple-400';

  const [step, setStep] = useState(0);
  const [providerId, setProviderId] = useState('');
  const [smartcard, setSmartcard] = useState('');
  const [amount, setAmount] = useState('');
  const [cablePlans, setCablePlans] = useState<Product[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<Product | null>(null);
  const [isLoadingPlans, setIsLoadingPlans] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  const providers = isElectricity ? ELEC_PROVIDERS : TV_PROVIDERS;
  const activeProvider = providers.find((p) => p.id === providerId);

  // Load cable plans when a TV provider is selected
  const loadCablePlans = async (prov: string) => {
    if (isElectricity) return;
    setIsLoadingPlans(true);
    setError('');
    try {
      const res = await productsApi.list();
      const plans = res.products.filter(
        (p) => p.cat === 'cable' && p.prov.toLowerCase() === prov.toLowerCase(),
      );
      setCablePlans(plans);
    } catch (err: any) {
      setError(err.message || 'Failed to load cable plans');
    } finally {
      setIsLoadingPlans(false);
    }
  };

  const handleProviderSelect = async (prov: string) => {
    setProviderId(prov);
    setSelectedPlan(null);
    setSmartcard('');
    setAmount('');
    await loadCablePlans(prov);
    setStep(1);
  };

  const handlePay = async () => {
    if (!user?.email) return;
    setError('');
    setIsProcessing(true);

    try {
      if (!isElectricity) {
        // Cable TV — we need a product from backend
        if (!selectedPlan) throw new Error('Please select a package first.');
        const res = await payment.initiate({
          productId: selectedPlan.id,
          recipient: smartcard,
          customerEmail: user.email,
        });
        window.location.href = res.paymentUrl;
      } else {
        // Electricity — your backend may not have this fully wired yet.
        // We redirect to Paystack and backend must handle delivery.
        // If you don't have electricity products yet, this shows a friendly message.
        const res = await productsApi.list();
        const elecProduct = res.products.find(
          (p) => p.cat === 'bills' || (p.cat as string) === 'electricity',
        );
        if (!elecProduct) {
          throw new Error('Electricity payment is coming soon. Contact support to pay manually.');
        }
        const payRes = await payment.initiate({
          productId: elecProduct.id,
          recipient: smartcard,
          customerEmail: user.email,
        });
        window.location.href = payRes.paymentUrl;
      }
    } catch (err: any) {
      setError(err.message || 'Payment failed. Please try again.');
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setStep(0);
    setProviderId('');
    setSmartcard('');
    setAmount('');
    setSelectedPlan(null);
    setError('');
  };

  const isValidSmartcard = smartcard.trim().length >= 8;
  const isValidAmount = Number(amount) >= 500;

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12">
      {/* Header */}
      <header className="flex items-center gap-4">
        <Link to="/app" className="p-2 hover:bg-white rounded-full transition-colors border border-transparent hover:border-gray-100">
          <ArrowLeft size={20} className="text-gray-600" />
        </Link>
        <div className={cn('w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-xl', accentClass)}>
          {isElectricity ? <Zap size={24} /> : <Tv size={24} />}
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            {isElectricity ? 'Electricity Bills' : 'TV Subscription'}
          </h1>
          <p className="text-gray-500 text-sm">
            {isElectricity ? 'Pay utility bills instantly via Paystack.' : 'Renew DStv, GOtv, StarTimes instantly.'}
          </p>
        </div>
      </header>

      {/* Progress bar */}
      {step < 3 && (
        <div className="flex gap-2">
          {(isElectricity ? [0, 1, 2] : [0, 1, 2]).map((s) => (
            <div
              key={s}
              className={cn(
                'h-1.5 flex-1 rounded-full transition-all duration-500',
                step > s ? accentClass.split(' ')[0] :
                step === s ? (isElectricity ? 'bg-orange-300' : 'bg-purple-300') : 'bg-gray-100',
              )}
            />
          ))}
        </div>
      )}

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 text-sm text-red-700"
          >
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            {error}
            <button onClick={() => setError('')} className="ml-auto font-bold">✕</button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 md:p-10">
        <AnimatePresence mode="wait">

          {/* STEP 0: Provider select */}
          {step === 0 && (
            <motion.div key="s0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <h2 className="text-lg font-extrabold text-gray-900 mb-6">
                {isElectricity ? 'Select Disco / PHCN' : 'Select TV Provider'}
              </h2>
              <div className="grid grid-cols-2 gap-4">
                {providers.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleProviderSelect(p.id)}
                    className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-gray-100 hover:border-blue-200 hover:bg-blue-50 transition-all group"
                  >
                    <div className={cn('w-14 h-14 rounded-2xl flex items-center justify-center text-white font-black text-2xl mb-4 group-hover:scale-110 transition-transform', p.bg)}>
                      {p.logo}
                    </div>
                    <span className="font-bold text-gray-900 text-sm text-center">{p.name}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* STEP 1: Plan/Amount + Smartcard */}
          {step === 1 && activeProvider && (
            <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="flex items-center gap-3 mb-8">
                <button onClick={() => setStep(0)} className="p-2 hover:bg-gray-50 rounded-xl">
                  <ArrowLeft size={18} className="text-gray-500" />
                </button>
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center text-white font-black', activeProvider.bg)}>
                  {activeProvider.logo}
                </div>
                <h2 className="text-lg font-extrabold text-gray-900">{activeProvider.name}</h2>
              </div>

              <div className="space-y-6">
                {/* Smartcard / Meter Number */}
                <div className="space-y-2">
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest block">
                    {isElectricity ? 'Meter Number' : 'IUC / SmartCard Number'}
                  </label>
                  <div className="relative">
                    <Smartphone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder={isElectricity ? 'Enter Meter No.' : 'Enter IUC / Smartcard No.'}
                      value={smartcard}
                      onChange={(e) => setSmartcard(e.target.value.replace(/[^0-9]/g, '').slice(0, 16))}
                      className={cn('w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 transition-all font-mono tracking-widest', ringClass)}
                    />
                  </div>
                </div>

                {/* TV: Pick a package */}
                {!isElectricity && (
                  <div className="space-y-3">
                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest block">
                      Select Package
                    </label>
                    {isLoadingPlans ? (
                      <div className="flex items-center gap-3 text-gray-400 text-sm py-4">
                        <Loader2 className="animate-spin" size={18} /> Loading packages...
                      </div>
                    ) : cablePlans.length === 0 ? (
                      <p className="text-sm text-gray-400 italic py-2">
                        No packages found for {activeProvider.name}. Please contact support.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {cablePlans.map((plan) => (
                          <button
                            key={plan.id}
                            onClick={() => setSelectedPlan(plan)}
                            className={cn(
                              'w-full flex justify-between items-center p-4 rounded-xl border-2 transition-all text-left',
                              selectedPlan?.id === plan.id
                                ? 'border-purple-500 bg-purple-50'
                                : 'border-gray-100 hover:border-purple-200',
                            )}
                          >
                            <span className="font-bold text-sm text-gray-900">{plan.name}</span>
                            <span className="font-extrabold text-purple-600">{formatNaira(plan.price)}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Electricity: Enter amount */}
                {isElectricity && (
                  <div className="space-y-3">
                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest block">Amount (₦)</label>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {ELEC_AMOUNTS.map((a) => (
                        <button
                          key={a}
                          onClick={() => setAmount(String(a))}
                          className={cn(
                            'px-3 py-1.5 rounded-xl text-sm font-bold border-2 transition-all',
                            amount === String(a) ? 'border-orange-500 bg-orange-50 text-orange-700' : 'border-gray-100 text-gray-700 hover:border-orange-200',
                          )}
                        >
                          {formatNaira(a)}
                        </button>
                      ))}
                    </div>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input
                        type="number"
                        placeholder="Or enter custom amount (min ₦500)"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        min="500"
                        className={cn('w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 transition-all', ringClass)}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-8 p-4 bg-gray-50 rounded-xl flex items-start gap-3 text-xs text-gray-500">
                <ExternalLink size={14} className="shrink-0 mt-0.5" />
                You'll be redirected to Paystack to complete payment securely.
              </div>

              <button
                onClick={() => setStep(2)}
                disabled={
                  !isValidSmartcard ||
                  (!isElectricity && !selectedPlan) ||
                  (isElectricity && !isValidAmount)
                }
                className={cn(
                  'mt-6 w-full py-4 text-white rounded-2xl font-bold text-lg shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2',
                  accentClass,
                )}
              >
                Preview Order
              </button>
            </motion.div>
          )}

          {/* STEP 2: Confirm */}
          {step === 2 && activeProvider && (
            <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="flex items-center gap-3 mb-8">
                <button onClick={() => setStep(1)} className="p-2 hover:bg-gray-50 rounded-xl">
                  <ArrowLeft size={18} className="text-gray-500" />
                </button>
                <h2 className="text-lg font-extrabold text-gray-900">Confirm Order</h2>
              </div>

              <div className={cn('rounded-2xl p-5 mb-6 border', isElectricity ? 'bg-orange-50 border-orange-100' : 'bg-purple-50 border-purple-100')}>
                <p className="text-xs font-black uppercase tracking-widest mb-4 text-gray-400">Order Summary</p>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Service</span>
                    <span className="font-bold">{activeProvider.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">{isElectricity ? 'Meter No.' : 'SmartCard'}</span>
                    <span className="font-mono font-bold">{smartcard}</span>
                  </div>
                  {!isElectricity && selectedPlan && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Package</span>
                      <span className="font-bold">{selectedPlan.name}</span>
                    </div>
                  )}
                  <div className="pt-3 border-t border-current/10 flex justify-between items-center">
                    <span className="font-bold text-gray-900">Total</span>
                    <span className="text-2xl font-extrabold text-blue-600">
                      {isElectricity ? formatNaira(Number(amount)) : formatNaira(selectedPlan?.price ?? 0)}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={handlePay}
                disabled={isProcessing}
                className={cn(
                  'w-full py-4 text-white rounded-2xl font-bold text-lg shadow-xl transition-all disabled:opacity-60 flex items-center justify-center gap-2',
                  accentClass,
                )}
              >
                {isProcessing ? (
                  <><Loader2 className="animate-spin" size={20} /> Redirecting to Paystack...</>
                ) : (
                  <>Pay via Paystack</>
                )}
              </button>

              <button onClick={reset} className="w-full mt-3 text-sm text-gray-400 hover:text-gray-600 py-2 transition-colors">
                Cancel
              </button>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
