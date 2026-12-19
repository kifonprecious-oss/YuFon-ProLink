import React, { useState, useEffect, useCallback } from 'react';
import { Lock, Receipt, Printer, CheckCircle2, Pencil } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import Footer from '../components/Footer';
import EscrowPaymentModal from '../components/EscrowPaymentModal';
import ReceiptModal from '../components/ReceiptModal';
import { API_BASE_URL } from '../config';

const formatLogLabel = (action = '') => {
  const map = {
    PROPOSAL_SUBMITTED: 'Proposal sent',
    CONTRACT_AWARDED: 'Job offered & project started',
    AGREED_AMOUNT_UPDATED: 'Agreed amount updated',
    PROJECT_STATUS_UPDATED: 'Status updated',
    ESCROW_PROMPT_SENT: 'Mobile money prompt sent',
    ESCROW_FUNDED: 'Escrow funded',
    ESCROW_RELEASED_RECEIPT_ISSUED: 'Money released & receipt saved',
    DISPUTE_RAISED: 'Dispute opened',
    DISPUTE_RESOLVED: 'Dispute resolved'
  };
  return map[action] || action.replace(/_/g, ' ').toLowerCase();
};

export default function ContractPage() {
  const location = useLocation();
  const initialContractId = location.state?.contractId || '';

  const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
  const userId = user?._id || user?.id || '';
  const userName = user?.name || 'User';

  const [contracts, setContracts] = useState([]);
  const [selectedId, setSelectedId] = useState(initialContractId);
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFundModal, setShowFundModal] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const [editingAmount, setEditingAmount] = useState(false);
  const [agreedInput, setAgreedInput] = useState('');
  const [releaseInput, setReleaseInput] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [busy, setBusy] = useState(false);

  const project = contracts.find((c) => c._id === selectedId) || contracts[0] || null;

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const cUrl = userId
        ? `${API_BASE_URL}/api/contracts?userId=${encodeURIComponent(userId)}`
        : `${API_BASE_URL}/api/contracts`;
      const [cRes, rRes] = await Promise.all([
        fetch(cUrl),
        userId
          ? fetch(`${API_BASE_URL}/api/receipts?userId=${encodeURIComponent(userId)}`)
          : Promise.resolve(null)
      ]);

      const cList = cRes.ok ? await cRes.json() : [];
      const rList = rRes && rRes.ok ? await rRes.json() : [];

      setContracts(Array.isArray(cList) ? cList : []);
      setReceipts(Array.isArray(rList) ? rList : []);

      if (Array.isArray(cList) && cList.length > 0) {
        setSelectedId((prev) => {
          const target = initialContractId || prev;
          return cList.some((c) => c._id === target) ? target : cList[0]._id;
        });
      }
    } finally {
      setLoading(false);
    }
  }, [userId, initialContractId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (project) {
      setAgreedInput(String(project.agreedAmount ?? ''));
      setStatusNote(project.lastStatusNote || '');
      setReleaseInput('');
      setEditingAmount(false);
    }
  }, [project?._id, project?.agreedAmount, project?.lastStatusNote]);

  const saveAgreedAmount = async (e) => {
    e.preventDefault();
    const val = Number(agreedInput);
    if (!project?._id || !val || val <= 0) return;
    setBusy(true);
    try {
      await fetch(`${API_BASE_URL}/api/contracts/${project._id}/agreed-amount`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agreedAmount: val, actorId: userId, actorName: userName })
      });
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  const updateStatus = async (workStatus) => {
    if (!project?._id) return;
    setBusy(true);
    try {
      await fetch(`${API_BASE_URL}/api/contracts/${project._id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workStatus,
          statusNote: statusNote.trim(),
          actorId: userId,
          actorName: userName
        })
      });
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  const releaseMoney = async (e) => {
    e.preventDefault();
    const val = Number(releaseInput);
    if (!project?._id || !val || val <= 0) return;
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/contracts/${project._id}/release-escrow`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: val })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Release failed');
      await loadData();
      if (data.receipt) {
        setSelectedReceipt(data.receipt);
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy(false);
    }
  };

  const projectReceipts = project
    ? receipts.filter((r) => r.contractId === project._id)
    : [];

  return (
    <div className="flex flex-col flex-grow bg-[#0A0D14] text-slate-100 justify-between min-h-screen">
      <div className="max-w-4xl mx-auto px-4 py-10 w-full space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-black text-white">Projects</h1>
          {contracts.length > 1 && (
            <select
              value={project?._id || ''}
              onChange={(e) => setSelectedId(e.target.value)}
              className="bg-[#111622] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            >
              {contracts.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.projectTitle} — {c.workStatus || 'Ongoing'}
                </option>
              ))}
            </select>
          )}
        </div>

        {loading ? (
          <div className="text-center py-16 text-slate-400 text-sm">Loading...</div>
        ) : !project ? (
          <div className="bg-[#111622] border border-slate-800 rounded-3xl p-10 text-center text-sm text-slate-400">
            No projects yet. Offer a job on a proposal to start one.
          </div>
        ) : (
          <>
            <div className="bg-[#111622] border border-slate-800 rounded-3xl p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-xl font-black text-white">{project.projectTitle}</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Client: <span className="text-slate-200">{project.clientName}</span> · Pro:{' '}
                    <span className="text-emerald-300">{project.professionalName}</span>
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {project.workStatus || 'Ongoing'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-[#0A0D14] border border-slate-800 rounded-2xl p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                    <span>Agreed Amount</span>
                    {!editingAmount && (
                      <button
                        type="button"
                        onClick={() => setEditingAmount(true)}
                        className="text-emerald-400 inline-flex items-center gap-1"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                    )}
                  </div>
                  {editingAmount ? (
                    <form onSubmit={saveAgreedAmount} className="flex gap-2">
                      <input
                        type="number"
                        min="1"
                        step="any"
                        value={agreedInput}
                        onChange={(e) => setAgreedInput(e.target.value)}
                        className="w-full bg-[#111622] border border-slate-700 rounded-lg px-2.5 py-1.5 text-sm font-bold text-white"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="bg-emerald-500 text-slate-950 font-bold px-3 rounded-lg text-xs"
                      >
                        Save
                      </button>
                    </form>
                  ) : (
                    <p className="text-lg font-black text-emerald-400">
                      {Number(project.agreedAmount || 0).toLocaleString()} XAF
                    </p>
                  )}
                </div>

                <div className="bg-[#0A0D14] border border-slate-800 rounded-2xl p-4">
                  <p className="text-xs text-slate-400 mb-1">In Escrow</p>
                  <p className="text-lg font-black text-cyan-300">
                    {Number(project.escrowBalance || 0).toLocaleString()} XAF
                  </p>
                </div>

                <div className="bg-[#0A0D14] border border-slate-800 rounded-2xl p-4">
                  <p className="text-xs text-slate-400 mb-1">Released</p>
                  <p className="text-lg font-black text-white">
                    {Number(project.releasedAmount || 0).toLocaleString()} XAF
                  </p>
                </div>
              </div>

              {/* Project status (Ongoing / Finished) */}
              <div className="bg-[#0A0D14] border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Optional update note..."
                  className="flex-grow bg-[#111622] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => updateStatus('Ongoing')}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30"
                >
                  Ongoing
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => updateStatus('Completed')}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 text-slate-950 font-extrabold"
                >
                  Finished
                </button>
              </div>

              {/* Escrow funding & release */}
              <div className="bg-[#0A0D14] border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">Escrow</span>
                  <button
                    type="button"
                    onClick={() => setShowFundModal(true)}
                    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
                  >
                    <Lock className="h-3.5 w-3.5" /> Fund Escrow
                  </button>
                </div>

                <form onSubmit={releaseMoney} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={releaseInput}
                    onChange={(e) => setReleaseInput(e.target.value)}
                    placeholder="Amount to release (XAF)"
                    className="flex-grow bg-[#111622] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={busy || Number(project.escrowBalance || 0) <= 0}
                    className="bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-extrabold px-4 py-2 rounded-xl text-xs"
                  >
                    Release Money
                  </button>
                </form>
              </div>

              {/* Simple activity log */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Activity</h3>
                {(project.auditTrail || []).map((item, i) => (
                  <div key={i} className="text-xs bg-[#0A0D14] border border-slate-800/80 rounded-xl px-3.5 py-2.5 flex justify-between gap-3">
                    <span className="text-slate-200">
                      <strong className="text-emerald-300">{formatLogLabel(item.action)}:</strong> {item.details}
                    </span>
                    <span className="text-[11px] text-slate-500 shrink-0">
                      {item.timestamp ? new Date(item.timestamp).toLocaleDateString() : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Receipts */}
            <div className="bg-[#111622] border border-slate-800 rounded-3xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-white inline-flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-emerald-400" /> Receipts
                </h3>
                {projectReceipts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedReceipt(projectReceipts[0])}
                    className="text-xs text-slate-300 hover:text-white inline-flex items-center gap-1"
                  >
                    <Printer className="h-3.5 w-3.5" /> Latest Receipt
                  </button>
                )}
              </div>

              {projectReceipts.length === 0 ? (
                <p className="text-xs text-slate-400">No receipts yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {projectReceipts.map((r) => (
                    <div key={r.receiptNumber} className="bg-[#0A0D14] border border-slate-800 rounded-2xl p-4 text-xs space-y-2">
                      <div className="flex justify-between font-bold text-emerald-400">
                        <span>{r.receiptNumber}</span>
                        <span className="text-slate-400 font-normal">
                          {r.issuedAt ? new Date(r.issuedAt).toLocaleDateString() : ''}
                        </span>
                      </div>
                      <p className="text-white font-bold">{Number(r.amountReleased).toLocaleString()} XAF</p>
                      <p className="text-slate-400">{r.clientName} → {r.professionalName}</p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-emerald-300/80 inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Saved for both parties
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedReceipt(r)}
                          className="text-emerald-300 hover:text-emerald-200 font-bold inline-flex items-center gap-1"
                        >
                          <Printer className="h-3.5 w-3.5" /> Print / Save
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <Footer />

      {showFundModal && project && (
        <EscrowPaymentModal
          contract={project}
          onClose={() => setShowFundModal(false)}
          onSuccess={async () => {
            setShowFundModal(false);
            await loadData();
          }}
        />
      )}

      <ReceiptModal
        receipt={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />
    </div>
  );
}