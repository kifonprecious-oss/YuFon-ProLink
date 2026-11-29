import React, { useState, useEffect } from 'react';
import { FileText, ShieldCheck, DollarSign, Calendar, CheckCircle2, Lock, FolderKanban, PlusCircle } from 'lucide-react';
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
  const targetProId = professionalId || location.state?.professionalId || statePro?._id || statePro?.id || '';

  const [activeProject, setActiveProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [signed, setSigned] = useState(false);
  const [escrowPaid, setEscrowPaid] = useState(false);
  const [showEscrowModal, setShowEscrowModal] = useState(false);

  // New contract draft state when hiring a specific professional
  const [hireTarget, setHireTarget] = useState(statePro);
  const [contractForm, setContractForm] = useState({
    projectTitle: '',
    agreedAmount: '50000',
    timeline: '2 Weeks',
    scope: ''
  });
  const [creatingContract, setCreatingContract] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // If a specific professional ID was passed and we don't have their object in state yet, fetch them
        if (targetProId && !statePro) {
          const proRes = await fetch(`${API_BASE_URL}/api/users/${targetProId}`);
          if (proRes.ok) {
            const proData = await proRes.json();
            setHireTarget(proData);
          }
        } else if (statePro) {
          setHireTarget(statePro);
        }

        const storedUser = JSON.parse(localStorage.getItem('currentUser')) || {};
        const currentUserId = storedUser?._id || storedUser?.id || '';

        const res = await fetch(`${API_BASE_URL}/api/contracts`);
        const data = res.ok ? await res.json() : [];

        if (Array.isArray(data) && data.length > 0) {
          const found = data.find(c =>
            (c.clientId === currentUserId || c.professionalId === currentUserId || (targetProId && c.professionalId === targetProId)) &&
            (c.status === 'active' || c.status === 'In Progress' || c.status === 'pending' || c.status === 'Active')
          );
          if (found) {
            setActiveProject(found);
            setSigned(found.signed || found.escrowStatus === 'Funded in Escrow' || false);
            setEscrowPaid(found.escrowPaid || found.escrowStatus === 'Funded in Escrow' || found.escrowStatus === 'Released to Pro' || false);
            setLoading(false);
            return;
          }
        }

        const localActive = JSON.parse(localStorage.getItem('activeContract'));
        if (localActive && (!targetProId || localActive.professionalId === targetProId)) {
          setActiveProject(localActive);
          setSigned(localActive.signed || false);
          setEscrowPaid(localActive.escrowPaid || false);
        } else {
          setActiveProject(null);
        }
      } catch (err) {
        console.error('Failed to fetch active contract:', err);
        const localActive = JSON.parse(localStorage.getItem('activeContract'));
        setActiveProject(localActive || null);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [targetProId, statePro]);

  const handleCreateContract = async (e) => {
    e.preventDefault();
    if (!contractForm.projectTitle.trim()) return;

    setCreatingContract(true);
    const storedUser = JSON.parse(localStorage.getItem('currentUser')) || {};
    const proName = hireTarget?.name || (lang === 'fr' ? 'Professionnel Vérifié' : 'Verified Professional');

    const newContractPayload = {
      projectTitle: contractForm.projectTitle.trim(),
      title: contractForm.projectTitle.trim(),
      clientId: storedUser?._id || storedUser?.id || null,
      clientName: storedUser?.name || 'Client',
      professionalId: targetProId || null,
      professionalName: proName,
      agreedAmount: Number(contractForm.agreedAmount) || 50000,
      timeline: contractForm.timeline || '2 Weeks',
      scope: contractForm.scope.trim(),
      status: 'active',
      escrowStatus: 'Pending Funding',
      signed: false,
      escrowPaid: false
    };

    try {
      const res = await fetch(`${API_BASE_URL}/api/contracts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newContractPayload)
      });

      let savedContract = newContractPayload;
      if (res.ok) {
        const text = await res.text();
        try {
          const parsed = JSON.parse(text);
          savedContract = parsed.contract || parsed._id ? { ...newContractPayload, ...parsed } : newContractPayload;
        } catch {
          savedContract = newContractPayload;
        }
      }

      setActiveProject(savedContract);
      setSigned(false);
      setEscrowPaid(false);
      localStorage.setItem('activeContract', JSON.stringify(savedContract));
    } catch (err) {
      console.error('Error creating contract:', err);
      setActiveProject(newContractPayload);
      localStorage.setItem('activeContract', JSON.stringify(newContractPayload));
    } finally {
      setCreatingContract(false);
    }
  };

  const handleSignContract = () => {
    setSigned(true);
    if (activeProject) {
      const updated = { ...activeProject, signed: true };
      setActiveProject(updated);
      localStorage.setItem('activeContract', JSON.stringify(updated));
    }
    alert(
      lang === 'fr'
        ? 'Contrat numérique signé avec succès ! Veuillez approvisionner le compte séquestre pour démarrer le projet.'
        : 'Digital contract successfully signed! Please fund the escrow milestone to initiate project execution.'
    );
  };

  const handleEscrowSuccess = (updatedContract) => {
    setEscrowPaid(true);
    const merged = { ...(activeProject || {}), ...(updatedContract || {}), escrowPaid: true, escrowStatus: 'Funded in Escrow' };
    setActiveProject(merged);
    localStorage.setItem('activeContract', JSON.stringify(merged));
    setShowEscrowModal(false);
    alert(
      lang === 'fr'
        ? 'Fonds bloqués en toute sécurité dans l’espace séquestre (Escrow) via Mobile Money.'
        : 'Funds securely locked in YuFon-ProLink escrow via Mobile Money.'
    );
  };

  return (
    <div className="flex flex-col flex-grow bg-[#0A0D14] text-slate-100 justify-between relative min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full z-20">

        {/* Header */}
        <div className="bg-[#111622]/80 border border-slate-800 p-6 rounded-3xl shadow-2xl mb-8 backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold px-3 py-1 rounded-full flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              {lang === 'fr' ? 'Contrat & Suivi de Projet en Cours' : 'Active Project Agreement & Milestone Tracking'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            {lang === 'fr' ? 'Gestion des Projets & Contrats' : 'Project Contracts & Escrow Workspace'}
          </h1>
          <p className="text-slate-300 text-xs mt-1">
            {lang === 'fr'
              ? 'Créez un contrat, suivez l’avancement et protégez vos paiements via l’escrow entre clients et professionnels.'
              : 'Create a contract, track milestones, and protect payments with escrow between clients and professionals on YuFon-ProLink.'}
          </p>
        </div>

        {loading ? (
          <div className="text-center py-20 text-slate-400 text-sm bg-[#111622]/40 rounded-3xl border border-slate-800">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-400 mx-auto mb-3"></div>
            {lang === 'fr' ? 'Vérification de vos contrats en cours...' : 'Checking for active project contracts...'}
          </div>
        ) : activeProject ? (
          /* Active Contract & Project Progress Card */
          <div className="bg-[#111622]/60 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 mb-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-6 border-b border-slate-800 gap-4">
              <div>
                <span className="text-xs text-emerald-400 font-bold uppercase tracking-wider">
                  {lang === 'fr' ? `Référence # ${activeProject._id || 'YFP-2026-PRO'}` : `Project Ref # ${activeProject._id || 'YFP-2026-PRO'}`}
                </span>
                <h2 className="text-xl font-black text-white mt-1">{activeProject.title || activeProject.projectTitle}</h2>
                {activeProject.professionalName && (
                  <p className="text-xs text-slate-400 mt-1">
                    {lang === 'fr' ? 'Professionnel :' : 'Professional:'} <span className="text-emerald-300 font-semibold">{activeProject.professionalName}</span>
                  </p>
                )}
              </div>
              <span className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-3 py-1.5 rounded-xl text-xs font-bold">
                Status: {activeProject.escrowStatus || activeProject.status || 'In Progress'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="bg-[#0A0D14] p-4 rounded-2xl border border-slate-800">
                <span className="text-slate-400 block mb-1">{lang === 'fr' ? 'Budget du Contrat' : 'Contract Budget'}</span>
                <div className="text-emerald-400 font-black text-base flex items-center gap-1">
                  <DollarSign className="h-4 w-4 text-slate-400" /> {activeProject.agreedAmount ? `${Number(activeProject.agreedAmount).toLocaleString()} XAF` : activeProject.budget || '150,000 XAF'}
                </div>
              </div>
              <div className="bg-[#0A0D14] p-4 rounded-2xl border border-slate-800">
                <span className="text-slate-400 block mb-1">{lang === 'fr' ? 'Délai d’Exécution' : 'Timeline'}</span>
                <div className="text-white font-black text-base flex items-center gap-1">
                  <Calendar className="h-4 w-4 text-slate-400" /> {activeProject.timeline || '3 Weeks'}
                </div>
              </div>
              <div className="bg-[#0A0D14] p-4 rounded-2xl border border-slate-800">
                <span className="text-slate-400 block mb-1">{lang === 'fr' ? 'Protection Escrow' : 'Escrow Security'}</span>
                <div className="text-teal-400 font-black text-base flex items-center gap-1">
                  <Lock className="h-4 w-4" /> {escrowPaid ? '100% Secured' : 'Pending Funding'}
                </div>
              </div>
            </div>

            {activeProject.scope && (
              <div className="bg-[#0A0D14] p-4 rounded-2xl border border-slate-800 text-xs text-slate-300">
                <span className="font-bold text-white block mb-1">{lang === 'fr' ? 'Détails du Contrat :' : 'Scope of Work:'}</span>
                <p className="leading-relaxed">{activeProject.scope}</p>
              </div>
            )}

            <div className="space-y-3 text-xs text-slate-300 leading-relaxed bg-[#0A0D14] p-5 rounded-2xl border border-slate-800">
              <h3 className="font-bold text-white text-sm">{lang === 'fr' ? 'Progression & Jalons du Projet :' : 'Project Progress & Milestones:'}</h3>
              <p>• {lang === 'fr' ? 'Étape 1 : Analyse des besoins et spécifications techniques.' : 'Milestone 1: Requirements analysis & technical specs.'}</p>
              <p>• {lang === 'fr' ? 'Étape 2 : Exécution et livrables validés.' : 'Milestone 2: Execution & deliverable submission.'}</p>
              <p>• {lang === 'fr' ? 'Étape 3 : Validation finale et libération des fonds escrow.' : 'Milestone 3: Final approval & escrow release.'}</p>
            </div>

            {/* Workflow Actions */}
            <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs">
                <CheckCircle2 className={`h-5 w-5 ${signed ? 'text-emerald-400' : 'text-slate-500'}`} />
                <span className={signed ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
                  {signed ? (lang === 'fr' ? 'Contrat Signé' : 'Contract Signed') : (lang === 'fr' ? 'En attente de signature' : 'Awaiting Signature')}
                </span>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                {!signed ? (
                  <button
                    onClick={handleSignContract}
                    className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-6 py-3 rounded-2xl text-xs transition shadow-lg flex items-center justify-center gap-2"
                  >
                    <FileText className="h-4 w-4" /> {lang === 'fr' ? 'Signer le Contrat' : 'Sign Contract'}
                  </button>
                ) : !escrowPaid ? (
                  <button
                    onClick={() => setShowEscrowModal(true)}
                    className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-6 py-3 rounded-2xl text-xs transition shadow-lg flex items-center justify-center gap-2"
                  >
                    <Lock className="h-4 w-4" /> {lang === 'fr' ? 'Approvisionner l’Escrow (MoMo/Orange)' : 'Fund Escrow (MoMo/Orange)'}
                  </button>
                ) : (
                  <div className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold px-5 py-3 rounded-2xl flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" /> {lang === 'fr' ? 'Projet en cours & Fonds en Escrow' : 'Project In Progress & Escrow Active'}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : targetProId || hireTarget ? (
          /* Create Contract Form when hiring a specific professional */
          <form onSubmit={handleCreateContract} className="bg-[#111622]/70 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 max-w-2xl mx-auto">
            <div className="border-b border-slate-800 pb-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                {lang === 'fr' ? 'Nouveau Contrat Direct' : 'New Direct Hire Contract'}
              </span>
              <h2 className="text-xl font-black text-white mt-1">
                {lang === 'fr' ? 'Engager :' : 'Hire Professional:'}{' '}
                <span className="text-emerald-400">{hireTarget?.name || (lang === 'fr' ? 'Professionnel Vérifié' : 'Verified Professional')}</span>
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
                placeholder={lang === 'fr' ? 'Ex: Peinture intérieure et rénovation salon' : 'e.g., Interior house painting & finishing'}
                className="w-full bg-[#0A0D14] border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-400"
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
                  className="w-full bg-[#0A0D14] border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-400"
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
                  placeholder="2 Weeks"
                  className="w-full bg-[#0A0D14] border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-400"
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
                placeholder={lang === 'fr' ? 'Décrivez les tâches attendues...' : 'Describe the work expected and milestones...'}
                className="w-full bg-[#0A0D14] border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-400"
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
          /* Empty State when no actual project is ongoing */
          <div className="bg-[#111622]/60 border border-slate-800 rounded-3xl p-12 text-center max-w-xl mx-auto space-y-4 shadow-2xl">
            <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/30 rounded-3xl flex items-center justify-center text-emerald-400 mx-auto">
              <FolderKanban className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-black text-white">
              {lang === 'fr' ? 'Aucun projet en cours pour le moment' : 'No ongoing projects at the moment'}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed max-w-md mx-auto">
              {lang === 'fr'
                ? 'Vous n’avez actuellement aucun contrat ou projet actif en cours entre client et professionnel. Publiez une offre ou postulez à une mission pour démarrer une collaboration.'
                : 'You currently have no active contracts or projects running between a client and a professional. Post a job or apply for an open gig to initiate a verified collaboration.'}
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

      {/* Escrow Mobile Money Payment Modal */}
      {showEscrowModal && activeProject && (
        <EscrowPaymentModal
          contract={{
            _id: activeProject._id,
            projectTitle: activeProject.title || activeProject.projectTitle || 'Assigned Project',
            professionalName: activeProject.professionalName || 'Professional',
            agreedAmount: activeProject.agreedAmount || parseInt(String(activeProject.budget).replace(/[^0-9]/g, '')) || 50000
          }}
          onClose={() => setShowEscrowModal(false)}
          onSuccess={handleEscrowSuccess}
        />
      )}
    </div>
  );
}