import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText, ShieldCheck, DollarSign, Calendar, CheckCircle2, Lock,
  FolderKanban, PlusCircle, Inbox, Check, X, RefreshCw, Receipt,
  History, AlertTriangle, Printer, Send
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import Footer from '../components/Footer';
import { Link, useParams, useLocation } from 'react-router-dom';
import { API_BASE_URL } from '../config';
import EscrowPaymentModal from '../components/EscrowPaymentModal';

export default function ContractPage() {
  const { lang } = useLanguage();
  const { professionalId } = useParams();
  const location = useLocation();

  const statePro = location.state?.professional || null;
  const targetProId =
    professionalId ||
    location.state?.professionalId ||
    statePro?._id ||
    statePro?.id ||
    '';

  const storedUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
  const currentUserId = storedUser?._id || storedUser?.id || '';
  const currentUserName = storedUser?.name || 'User';
  const currentUserRole = storedUser?.role || 'client';

  const [contracts, setContracts] = useState([]);
  const [selectedContractId, setSelectedContractId] = useState('');
  const [proposals, setProposals] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEscrowModal, setShowEscrowModal] = useState(false);

  // Release money state (supports partial or full release)
  const [releaseAmountInput, setReleaseAmountInput] = useState('');
  const [releaseNoteInput, setReleaseNoteInput] = useState('');
  const [releasingFunds, setReleasingFunds] = useState(false);

  // Professional work status update state
  const [statusNoteInput, setStatusNoteInput] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Proposal decision loading state
  const [processingProposalId, setProcessingProposalId] = useState('');

  // New direct contract draft state when hiring a specific professional
  const [hireTarget, setHireTarget] = useState(statePro);
  const [contractForm, setContractForm] = useState({
    projectTitle: '',
    agreedAmount: '50000',
    timeline: '2 Weeks',
    scope: ''
  });
  const [creatingContract, setCreatingContract] = useState(false);

  const activeProject =
    contracts.find((c) => (c._id || c.id) === selectedContractId) || contracts[0] || null;

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    try {
      if (targetProId && !statePro) {
        const proRes = await fetch(`${API_BASE_URL}/api/users/${targetProId}`);
        if (proRes.ok) {
          const proData = await proRes.json();
          setHireTarget(proData);
        }
      } else if (statePro) {
        setHireTarget(statePro);
      }

      const contractsUrl = currentUserId
        ? `${API_BASE_URL}/api/contracts?userId=${encodeURIComponent(currentUserId)}`
        : `${API_BASE_URL}/api/contracts`;
      const cRes = await fetch(contractsUrl);
      const cData = cRes.ok ? await cRes.json() : [];
      const contractList = Array.isArray(cData) ? cData : [];

      setContracts(contractList);
      if (contractList.length > 0) {
        setSelectedContractId((prev) =>
          prev && contractList.some((c) => (c._id || c.id) === prev)
            ? prev
            : contractList[0]._id || contractList[0].id
        );
      }

      if (currentUserId) {
        const propUrl =
          currentUserRole === 'professional'
            ? `${API_BASE_URL}/api/proposals?professionalId=${encodeURIComponent(currentUserId)}`
            : `${API_BASE_URL}/api/proposals?clientId=${encodeURIComponent(currentUserId)}`;
        const pRes = await fetch(propUrl);
        const pData = pRes.ok ? await pRes.json() : [];
        setProposals(Array.isArray(pData) ? pData : []);

        const rRes = await fetch(`${API_BASE_URL}/api/receipts?userId=${encodeURIComponent(currentUserId)}`);
        const rData = rRes.ok ? await rRes.json() : [];
        setReceipts(Array.isArray(rData) ? rData : []);
      }
    } catch (err) {
      console.error('Failed to load contract workspace:', err);
    } finally {
      setLoading(false);
    }
  }, [targetProId, statePro, currentUserId, currentUserRole]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  useEffect(() => {
    if (activeProject) {
      setReleaseAmountInput(String(activeProject.escrowBalance ?? activeProject.agreedAmount ?? ''));
      setStatusNoteInput(activeProject.lastStatusNote || '');
    }
  }, [activeProject?._id, activeProject?.escrowBalance, activeProject?.lastStatusNote]);

  const handleApproveProposal = async (proposal) => {
    const propId = proposal._id || proposal.id;
    if (!propId) return;
    setProcessingProposalId(propId);
    try {
      const res = await fetch(`${API_BASE_URL}/api/proposals/${propId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: currentUserId,
          clientName: currentUserName
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not approve proposal');
      await loadWorkspaceData();
      if (data.contract?._id) {
        setSelectedContractId(data.contract._id);
      }
      alert(
        lang === 'fr'
          ? 'Proposition approuvée ! Le contrat est maintenant actif dans vos Projets en Cours.'
          : 'Proposal approved! The contract is now active under Ongoing Projects.'
      );
    } catch (err) {
      alert(err.message);
    } finally {
      setProcessingProposalId('');
    }
  };

  const handleRejectProposal = async (proposal) => {
    const propId = proposal._id || proposal.id;
    if (!propId) return;
    setProcessingProposalId(propId);
    try {
      const res = await fetch(`${API_BASE_URL}/api/proposals/${propId}/decision`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision: 'Rejected' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not reject proposal');
      await loadWorkspaceData();
    } catch (err) {
      alert(err.message);
    } finally {
      setProcessingProposalId('');
    }
  };

  const handleCreateContract = async (e) => {
    e.preventDefault();
    if (!contractForm.projectTitle.trim()) return;
    setCreatingContract(true);

    const proName = hireTarget?.name || (lang === 'fr' ? 'Professionnel Vérifié' : 'Verified Professional');
    const payload = {
      projectTitle: contractForm.projectTitle.trim(),
      projectDescription: contractForm.scope.trim(),
      clientId: currentUserId || 'guest-client',
      clientName: currentUserName,
      professionalId: targetProId || 'assigned-pro',
      professionalName: proName,
      agreedAmount: Number(contractForm.agreedAmount) || 50000,
      workStatus: 'Ongoing',
      status: 'Active'
    };

    try {
      const res = await fetch(`${API_BASE_URL}/api/contracts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create contract');
      await loadWorkspaceData();
      if (data.contract?._id) setSelectedContractId(data.contract._id);
      setContractForm({ projectTitle: '', agreedAmount: '50000', timeline: '2 Weeks', scope: '' });
    } catch (err) {
      alert(err.message);
    } finally {
      setCreatingContract(false);
    }
  };

  const handleUpdateWorkStatus = async (nextWorkStatus) => {
    if (!activeProject?._id) return;
    setUpdatingStatus(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/contracts/${activeProject._id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workStatus: nextWorkStatus,
          statusNote: statusNoteInput.trim(),
          actorId: currentUserId,
          actorName: currentUserName
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update project status');
      await loadWorkspaceData();
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleEscrowSuccess = async () => {
    setShowEscrowModal(false);
    await loadWorkspaceData();
    alert(
      lang === 'fr'
        ? 'Fonds enregistrés dans l’escrow avec traçabilité complète.'
        : 'Escrow funds recorded with full transaction history.'
    );
  };

  const handleReleaseEscrowFunds = async (e) => {
    e.preventDefault();
    if (!activeProject?._id) return;
    setReleasingFunds(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/contracts/${activeProject._id}/release-escrow`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: releaseAmountInput,
          notes: releaseNoteInput.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to release escrow funds');
      setReleaseNoteInput('');
      await loadWorkspaceData();
      alert(
        lang === 'fr'
          ? `Fonds libérés ! Reçu ${data.receipt?.receiptNumber || ''} enregistré pour le client et le professionnel.`
          : `Funds released! Receipt ${data.receipt?.receiptNumber || ''} saved for both client and professional.`
      );
    } catch (err) {
      alert(err.message);
    } finally {
      setReleasingFunds(false);
    }
  };

  const activeContractReceipts = activeProject
    ? receipts.filter((r) => r.contractId === activeProject._id)
    : receipts;

  const isAssignedPro =
    activeProject && currentUserId && activeProject.professionalId === currentUserId;
  const isAssignedClient =
    activeProject && currentUserId && activeProject.clientId === currentUserId;

  return (
    <div className="flex flex-col flex-grow bg-[#0A0D14] text-slate-100 justify-between relative min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full z-20 space-y-8">

        {/* Header */}
        <div className="bg-[#111622]/80 border border-slate-800 p-6 rounded-3xl shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold px-3 py-1 rounded-full flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              {lang === 'fr' ? 'Propositions, Contrats, Escrow & Reçus' : 'Proposals, Contracts, Escrow & Receipts'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            {lang === 'fr' ? 'Gestion des Projets & Contrats' : 'Project Contracts & Escrow Workspace'}
          </h1>
          <p className="text-slate-300 text-xs mt-1">
            {lang === 'fr'
              ? 'Examinez les candidatures, attribuez des contrats, suivez l’avancement, libérez l’escrow et conservez les reçus.'
              : 'Review proposals, award contracts, update project status, release escrow funds, and save receipts for both parties.'}
          </p>
        </div>

        {/* Client / Pro Proposals Section */}
        {currentUserId && (
          <div className="bg-[#111622]/70 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <Inbox className="h-4 w-4 text-emerald-400" />
                {currentUserRole === 'professional'
                  ? (lang === 'fr' ? 'Mes Candidatures Envoyées' : 'My Submitted Proposals')
                  : (lang === 'fr' ? 'Propositions Reçues sur Vos Offres' : 'Proposals Received on Your Jobs')}
              </h2>
              <span className="text-xs text-slate-400">{proposals.length} total</span>
            </div>

            {proposals.length > 0 ? (
              <div className="space-y-3">
                {proposals.map((prop) => {
                  const pId = prop._id || prop.id;
                  const isBusy = processingProposalId === pId;
                  return (
                    <div
                      key={pId}
                      className="bg-[#0A0D14] border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-black text-white">{prop.jobTitle || 'Job Post'}</span>
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                            {prop.status || 'Pending'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300">
                          <strong>{prop.professionalName}</strong> • {lang === 'fr' ? 'Offre :' : 'Bid:'}{' '}
                          <span className="text-emerald-400 font-bold">{prop.bidAmount}</span> •{' '}
                          {prop.deliveryTime}
                        </p>
                        <p className="text-xs text-slate-400 italic">“{prop.coverLetter}”</p>
                      </div>

                      {currentUserRole !== 'professional' && prop.status === 'Pending' && (
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            disabled={isBusy}
                            onClick={() => handleApproveProposal(prop)}
                            className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold px-4 py-2 rounded-xl text-xs transition flex items-center gap-1"
                          >
                            <Check className="h-3.5 w-3.5" />
                            {lang === 'fr' ? 'Approuver & Attribuer' : 'Approve & Offer'}
                          </button>
                          <button
                            disabled={isBusy}
                            onClick={() => handleRejectProposal(prop)}
                            className="bg-red-500/10 hover:bg-red-500/20 disabled:opacity-50 text-red-300 border border-red-500/30 font-bold px-3.5 py-2 rounded-xl text-xs transition flex items-center gap-1"
                          >
                            <X className="h-3.5 w-3.5" />
                            {lang === 'fr' ? 'Rejeter' : 'Reject'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                {currentUserRole === 'professional'
                  ? (lang === 'fr' ? 'Vous n’avez pas encore soumis de proposition.' : 'You have not submitted any job proposals yet.')
                  : (lang === 'fr' ? 'Aucune proposition reçue pour le moment.' : 'No proposals received on your posted jobs yet.')}
              </p>
            )}
          </div>
        )}

        {/* Ongoing Projects Selector */}
        {contracts.length > 0 && (
          <div className="bg-[#111622]/60 border border-slate-800 rounded-3xl p-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-300 mr-2">
              {lang === 'fr' ? 'Projets / Contrats :' : 'Your Projects:'}
            </span>
            {contracts.map((c) => {
              const cid = c._id || c.id;
              const selected = activeProject && (activeProject._id || activeProject.id) === cid;
              return (
                <button
                  key={cid}
                  onClick={() => setSelectedContractId(cid)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                    selected
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-[#0A0D14] text-slate-300 border border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {c.projectTitle} ({c.workStatus || 'Ongoing'})
                </button>
              );
            })}
          </div>
        )}

        {loading ? (
          <div className="text-center py-20 text-slate-400 text-sm bg-[#111622]/40 rounded-3xl border border-slate-800">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-400 mx-auto mb-3"></div>
            {lang === 'fr' ? 'Chargement des projets...' : 'Loading project contracts...'}
          </div>
        ) : activeProject ? (
          <div className="space-y-6">
            {/* Active Contract Card */}
            <div className="bg-[#111622]/60 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-6 border-b border-slate-800 gap-4">
                <div>
                  <span className="text-xs text-emerald-400 font-bold uppercase tracking-wider">
                    Contract Ref #{activeProject._id}
                  </span>
                  <h2 className="text-xl font-black text-white mt-1">{activeProject.projectTitle}</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    {lang === 'fr' ? 'Client :' : 'Client:'} <strong className="text-slate-200">{activeProject.clientName}</strong> •{' '}
                    {lang === 'fr' ? 'Professionnel :' : 'Professional:'}{' '}
                    <strong className="text-emerald-300">{activeProject.professionalName}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 px-3 py-1.5 rounded-xl text-xs font-bold">
                    Work: {activeProject.workStatus || 'Ongoing'}
                  </span>
                  <span className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-3 py-1.5 rounded-xl text-xs font-bold">
                    Escrow: {activeProject.escrowStatus || 'Unfunded'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="bg-[#0A0D14] p-4 rounded-2xl border border-slate-800">
                  <span className="text-slate-400 block mb-1">{lang === 'fr' ? 'Montant Convenu' : 'Agreed Amount'}</span>
                  <div className="text-emerald-400 font-black text-base flex items-center gap-1">
                    <DollarSign className="h-4 w-4 text-slate-400" />
                    {Number(activeProject.agreedAmount || 0).toLocaleString()} XAF
                  </div>
                </div>
                <div className="bg-[#0A0D14] p-4 rounded-2xl border border-slate-800">
                  <span className="text-slate-400 block mb-1">{lang === 'fr' ? 'Solde Escrow Disponible' : 'Escrow Balance'}</span>
                  <div className="text-teal-400 font-black text-base flex items-center gap-1">
                    <Lock className="h-4 w-4" />
                    {Number(activeProject.escrowBalance || 0).toLocaleString()} XAF
                  </div>
                </div>
                <div className="bg-[#0A0D14] p-4 rounded-2xl border border-slate-800">
                  <span className="text-slate-400 block mb-1">{lang === 'fr' ? 'Total Déjà Libéré' : 'Total Released'}</span>
                  <div className="text-white font-black text-base flex items-center gap-1">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    {Number(activeProject.releasedAmount || 0).toLocaleString()} XAF
                  </div>
                </div>
              </div>

              {/* Professional Status Update Controls */}
              {(isAssignedPro || currentUserRole === 'professional') && (
                <div className="bg-[#0A0D14] border border-slate-800 rounded-2xl p-4 space-y-3">
                  <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                    <RefreshCw className="h-3.5 w-3.5 text-emerald-400" />
                    {lang === 'fr' ? 'Mettre à Jour l’État du Projet (Professionnel)' : 'Update Project Status (Professional)'}
                  </h3>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={statusNoteInput}
                      onChange={(e) => setStatusNoteInput(e.target.value)}
                      placeholder={lang === 'fr' ? 'Note d’avancement (optionnel)...' : 'Progress note (optional)...'}
                      className="flex-grow bg-[#111622] border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
                    />
                    <button
                      disabled={updatingStatus}
                      onClick={() => handleUpdateWorkStatus('Ongoing')}
                      className="bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold px-4 py-2 rounded-xl text-xs transition"
                    >
                      {lang === 'fr' ? 'En Cours' : 'Mark Ongoing'}
                    </button>
                    <button
                      disabled={updatingStatus}
                      onClick={() => handleUpdateWorkStatus('Completed')}
                      className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-4 py-2 rounded-xl text-xs transition"
                    >
                      {lang === 'fr' ? 'Terminé' : 'Mark Completed'}
                    </button>
                  </div>
                </div>
              )}

              {/* Client Escrow Funding & Release Controls */}
              {(isAssignedClient || currentUserRole === 'client') && (
                <div className="bg-[#0A0D14] border border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-black text-white">
                        {lang === 'fr' ? 'Approvisionnement & Libération Escrow' : 'Escrow Funding & Money Release'}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {lang === 'fr'
                          ? 'Financez l’escrow puis libérez tout ou partie des fonds à la fin ou en cours de projet.'
                          : 'Fund escrow and release full or partial funds upon completion or when needed.'}
                      </p>
                    </div>
                    <button
                      onClick={() => setShowEscrowModal(true)}
                      className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold px-4 py-2.5 rounded-xl text-xs transition flex items-center gap-1.5 self-start sm:self-auto"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      {lang === 'fr' ? 'Approvisionner Escrow' : 'Fund Escrow'}
                    </button>
                  </div>

                  <form onSubmit={handleReleaseEscrowFunds} className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800">
                    <input
                      type="number"
                      min="1"
                      required
                      value={releaseAmountInput}
                      onChange={(e) => setReleaseAmountInput(e.target.value)}
                      placeholder="Amount (XAF)"
                      className="bg-[#111622] border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={releaseNoteInput}
                      onChange={(e) => setReleaseNoteInput(e.target.value)}
                      placeholder={lang === 'fr' ? 'Motif / Jalon (optionnel)' : 'Milestone / note (optional)'}
                      className="bg-[#111622] border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
                    />
                    <button
                      type="submit"
                      disabled={releasingFunds || Number(activeProject.escrowBalance || 0) <= 0}
                      className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold px-4 py-2 rounded-xl text-xs transition flex items-center justify-center gap-1.5"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {releasingFunds
                        ? (lang === 'fr' ? 'Libération...' : 'Releasing...')
                        : (lang === 'fr' ? 'Libérer & Générer Reçu' : 'Release & Save Receipt')}
                    </button>
                  </form>
                </div>
              )}

              {/* Saved Project Summary & Audit Trail for Dispute Protection */}
              <div className="bg-[#0A0D14] border border-slate-800 rounded-2xl p-5 space-y-3">
                <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                  <History className="h-3.5 w-3.5 text-emerald-400" />
                  {lang === 'fr' ? 'Résumé du Projet & Historique (Preuve Litige)' : 'Recorded Project Summary & Audit Trail'}
                </h3>
                {activeProject.projectSummary && (
                  <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3">
                    {activeProject.projectSummary}
                  </p>
                )}
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {(activeProject.auditTrail || []).map((entry, idx) => (
                    <div key={idx} className="text-xs border-l-2 border-emerald-500/50 pl-3 py-1">
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span className="font-bold text-emerald-300">{entry.action}</span>
                        <span>{entry.timestamp ? new Date(entry.timestamp).toLocaleString() : ''}</span>
                      </div>
                      <p className="text-slate-300 mt-0.5">{entry.details}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Saved Dual Receipts Section */}
            <div className="bg-[#111622]/70 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-emerald-400" />
                  {lang === 'fr' ? 'Reçus de Paiement Enregistrés (Client & Pro)' : 'Saved Payment Receipts (Client & Professional)'}
                </h3>
                <button
                  onClick={() => window.print()}
                  className="bg-[#0A0D14] hover:bg-slate-800 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <Printer className="h-3.5 w-3.5 text-emerald-400" />
                  {lang === 'fr' ? 'Imprimer / Sauvegarder' : 'Print / Save'}
                </button>
              </div>

              {activeContractReceipts.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activeContractReceipts.map((rcp) => (
                    <div key={rcp._id || rcp.receiptNumber} className="bg-[#0A0D14] border border-slate-800 rounded-2xl p-4 text-xs space-y-1.5">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <span className="font-black text-emerald-400">{rcp.receiptNumber}</span>
                        <span className="text-[10px] text-slate-400">
                          {rcp.issuedAt ? new Date(rcp.issuedAt).toLocaleString() : ''}
                        </span>
                      </div>
                      <p className="text-white font-bold">{rcp.projectTitle}</p>
                      <p className="text-slate-300">
                        {lang === 'fr' ? 'Montant libéré :' : 'Released:'}{' '}
                        <strong className="text-emerald-400">{Number(rcp.amountReleased || 0).toLocaleString()} {rcp.currency || 'XAF'}</strong> ({rcp.releaseType})
                      </p>
                      <p className="text-slate-400">
                        {lang === 'fr' ? 'Client :' : 'Client:'} {rcp.clientName} • {lang === 'fr' ? 'Pro :' : 'Pro:'} {rcp.professionalName}
                      </p>
                      <p className="text-slate-400">
                        Ref: <span className="text-slate-200">{rcp.transactionRef}</span> •{' '}
                        {lang === 'fr' ? 'Solde escrow restant :' : 'Remaining escrow:'}{' '}
                        <span className="text-slate-200">{Number(rcp.remainingEscrowBalance || 0).toLocaleString()} XAF</span>
                      </p>
                      <p className="text-[10px] text-emerald-300/90 flex items-center gap-1 pt-1">
                        <CheckCircle2 className="h-3 w-3" />
                        {lang === 'fr' ? 'Copie enregistrée pour le client et le professionnel' : 'Saved copy retained for both client & professional'}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-slate-500" />
                  {lang === 'fr'
                    ? 'Aucun reçu généré pour ce contrat pour le moment. Chaque libération de fonds crée un reçu daté.'
                    : 'No receipts generated for this contract yet. Each fund release saves a dated receipt for both parties.'}
                </p>
              )}
            </div>
          </div>
        ) : targetProId || hireTarget ? (
          <form onSubmit={handleCreateContract} className="bg-[#111622]/70 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 max-w-2xl mx-auto">
            <div className="border-b border-slate-800 pb-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                {lang === 'fr' ? 'Nouveau Contrat Direct' : 'New Direct Hire Contract'}
              </span>
              <h2 className="text-xl font-black text-white mt-1">
                {lang === 'fr' ? 'Engager :' : 'Hire Professional:'}{' '}
                <span className="text-emerald-400">{hireTarget?.name || 'Verified Professional'}</span>
              </h2>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                {lang === 'fr' ? 'Titre de la Mission / Projet' : 'Project / Job Title'}
              </label>
              <input
                type="text"
                required
                value={contractForm.projectTitle}
                onChange={(e) => setContractForm({ ...contractForm, projectTitle: e.target.value })}
                className="w-full bg-[#0A0D14] border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  {lang === 'fr' ? 'Budget Proposé (XAF)' : 'Agreed Budget (XAF)'}
                </label>
                <input
                  type="number"
                  min="1000"
                  required
                  value={contractForm.agreedAmount}
                  onChange={(e) => setContractForm({ ...contractForm, agreedAmount: e.target.value })}
                  className="w-full bg-[#0A0D14] border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  {lang === 'fr' ? 'Délai Estimé' : 'Estimated Timeline'}
                </label>
                <input
                  type="text"
                  value={contractForm.timeline}
                  onChange={(e) => setContractForm({ ...contractForm, timeline: e.target.value })}
                  className="w-full bg-[#0A0D14] border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                {lang === 'fr' ? 'Description des Livrables' : 'Scope & Deliverables'}
              </label>
              <textarea
                rows="3"
                value={contractForm.scope}
                onChange={(e) => setContractForm({ ...contractForm, scope: e.target.value })}
                className="w-full bg-[#0A0D14] border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              disabled={creatingContract}
              className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-extrabold py-3 px-6 rounded-2xl text-xs transition shadow-lg"
            >
              {creatingContract
                ? (lang === 'fr' ? 'Création du contrat...' : 'Creating Contract...')
                : (lang === 'fr' ? 'Créer le Contrat' : 'Create Contract')}
            </button>
          </form>
        ) : (
          <div className="bg-[#111622]/60 border border-slate-800 rounded-3xl p-12 text-center max-w-xl mx-auto space-y-4 shadow-2xl">
            <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/30 rounded-3xl flex items-center justify-center text-emerald-400 mx-auto">
              <FolderKanban className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-black text-white">
              {lang === 'fr' ? 'Aucun projet en cours pour le moment' : 'No ongoing projects at the moment'}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed max-w-md mx-auto">
              {lang === 'fr'
                ? 'Approuvez une proposition ou créez un contrat pour démarrer un projet suivi avec escrow et reçus.'
                : 'Approve a job proposal or create a contract to start a tracked project with escrow and receipts.'}
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/post-request"
                className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-5 py-3 rounded-2xl text-xs transition shadow-lg inline-flex items-center justify-center gap-2"
              >
                <PlusCircle className="h-4 w-4" /> {lang === 'fr' ? 'Publier une Offre (Client)' : 'Post a Job (Client)'}
              </Link>
              <Link
                to="/find-jobs"
                className="w-full sm:w-auto bg-[#0A0D14] hover:bg-slate-800 text-white font-bold px-5 py-3 rounded-2xl text-xs transition border border-slate-700 inline-flex items-center justify-center gap-2"
              >
                {lang === 'fr' ? 'Explorer les Missions (Pro)' : 'Find Gigs (Professional)'}
              </Link>
            </div>
          </div>
        )}

      </div>
      <Footer />

      {showEscrowModal && activeProject && (
        <EscrowPaymentModal
          contract={{
            _id: activeProject._id,
            projectTitle: activeProject.projectTitle || 'Assigned Project',
            professionalName: activeProject.professionalName || 'Professional',
            agreedAmount: Number(activeProject.agreedAmount) || 50000
          }}
          onClose={() => setShowEscrowModal(false)}
          onSuccess={handleEscrowSuccess}
        />
      )}
    </div>
  );
}