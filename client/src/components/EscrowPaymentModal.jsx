import React, { useState } from 'react';
import { ShieldCheck, X, Clock, RefreshCw } from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function EscrowPaymentModal({ contract, onClose, onSuccess }) {
  const [amount, setAmount] = useState('');
  const [provider, setProvider] = useState('MTN MoMo');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [pendingPrompt, setPendingPrompt] = useState(null);

  const agreedAmount = Number(contract?.agreedAmount || 0);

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
      if (!res.ok) throw new Error(data.error || 'Could not initiate escrow payment.');

      if (res.status === 202 || data.status === 'pending_prompt') {
        setPendingPrompt({
          txRef: data.txRef,
          amount: numericAmount,
          provider,
          phone: phone.trim(),
          message: data.message || 'Payment prompt sent. Approve on your phone to lock funds in escrow.',
          contract: data.contract || contract
        });
        return;
      }

      onSuccess?.(data.contract || data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRefreshStatus = async () => {
    if (!contract?._id) return;
    setChecking(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/contracts/${contract._id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not refresh contract status.');
      const updated = data.contract || data;
      const prevEscrow = Number(contract?.escrowBalance || 0);
      const nextEscrow = Number(updated?.escrowBalance || 0);

      if (nextEscrow > prevEscrow || updated?.escrowStatus === 'Funded in Escrow') {
        onSuccess?.(updated);
      } else {
        setPendingPrompt((prev) =>
          prev
            ? {
                ...prev,
                contract: updated,
                message: 'Still awaiting confirmation. Approve the prompt on your phone, then check again.'
              }
            : prev
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setChecking(false);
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

        <div className="bg-[#0A0D14] border border-slate-800 rounded-2xl p-3 space-y-1 text-xs">
          <p className="text-slate-400">
            Project: <strong className="text-slate-200">{contract?.projectTitle}</strong>
          </p>
          <p className="text-slate-400">
            Agreed Amount (Pro):{' '}
            <strong className="text-emerald-400">
              {agreedAmount > 0 ? `${agreedAmount.toLocaleString()} XAF` : 'Not set yet'}
            </strong>
          </p>
        </div>

        {pendingPrompt ? (
          <div className="space-y-3">
            <div className="bg-amber-500/10 border border-amber-400/40 rounded-2xl p-4 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-amber-300 font-bold">
                <Clock className="h-4 w-4 shrink-0" />
                <span>Awaiting Phone Approval</span>
              </div>
              <p className="text-slate-200 leading-relaxed">{pendingPrompt.message}</p>
              <div className="text-slate-400 space-y-0.5 pt-1">
                <p>Amount: <strong className="text-white">{Number(pendingPrompt.amount).toLocaleString()} XAF</strong></p>
                <p>Method: <strong className="text-white">{pendingPrompt.provider}</strong> ({pendingPrompt.phone})</p>
                <p>Reference: <span className="font-mono text-slate-300">{pendingPrompt.txRef}</span></p>
              </div>
            </div>

            {error && <p className="text-xs text-red-300">{error}</p>}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleRefreshStatus}
                disabled={checking}
                className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-extrabold py-2.5 rounded-xl text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
                {checking ? 'Checking...' : 'Check Payment Status'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSuccess?.(pendingPrompt.contract);
                  onClose?.();
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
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
                placeholder={agreedAmount > 0 ? `Agreed: ${agreedAmount.toLocaleString()} XAF` : 'Enter amount in XAF'}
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
              {saving ? 'Sending Prompt...' : 'Send Mobile Money Prompt'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}