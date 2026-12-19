import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function EscrowPaymentModal({ contract, onClose, onSuccess }) {
  const [amount, setAmount] = useState('');
  const [provider, setProvider] = useState('MTN MoMo');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleFund = async (e) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setError('Enter the amount in XAF you want to fund.');
      return;
    }
    if (!phone.trim()) {
      setError('Enter your Mobile Money number.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/contracts/${contract._id}/fund-escrow`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod: provider,
          paymentPhone: phone.trim(),
          amount: numericAmount
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not fund escrow.');
      onSuccess?.(data.contract || data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#111622] border border-slate-800 rounded-3xl max-w-md w-full p-6 relative space-y-4">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1.5"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <h2 className="text-lg font-black text-white">Fund Escrow</h2>
        </div>

        <p className="text-xs text-slate-400">
          Project: <strong className="text-slate-200">{contract?.projectTitle}</strong>
        </p>

        <form onSubmit={handleFund} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Amount (XAF)</label>
            <input
              type="number"
              min="1"
              step="any"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Type any amount, e.g. 10000000"
              className="w-full bg-[#0A0D14] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-bold text-emerald-400 focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            {['MTN MoMo', 'Orange Money'].map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => setProvider(method)}
                className={`py-2.5 rounded-xl text-xs font-bold border ${
                  provider === method
                    ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300'
                    : 'bg-[#0A0D14] border-slate-800 text-slate-400'
                }`}
              >
                {method}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Phone Number</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 671236011"
              className="w-full bg-[#0A0D14] border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-400"
            />
          </div>

          {error && <p className="text-xs text-red-300">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-extrabold py-3 rounded-xl text-xs"
          >
            {saving ? 'Funding...' : 'Fund Escrow'}
          </button>
        </form>
      </div>
    </div>
  );
}