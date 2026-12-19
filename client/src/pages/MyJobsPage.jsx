import React, { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '../context/LanguageContext';
import Footer from '../components/Footer';
import {
  Briefcase, FileText, DollarSign, Clock, ArrowRight, Search,
  PlusCircle, Calendar, Check, X, FolderKanban, MessageSquare
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../config';

function extractNumericAmount(raw) {
  if (!raw) return '';
  const digits = String(raw).replace(/[^0-9]/g, '');
  return digits || '';
}

export default function MyJobsPage() {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('posted');
  const [postedJobs, setPostedJobs] = useState([]);
  const [incomingProposals, setIncomingProposals] = useState([]);
  const [appliedGigs, setAppliedGigs] = useState([]);
  const [offerAmounts, setOfferAmounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState('');

  const storedUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
  const currentUserId = storedUser._id || storedUser.id || '';
  const currentUserName = storedUser.name || 'Client';

  const loadJobRecords = useCallback(async () => {
    setLoading(true);
    try {
      const [requestsRes, proposalsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/client-requests`),
        fetch(`${API_BASE_URL}/api/proposals`)
      ]);

      const requestsData = requestsRes.ok ? await requestsRes.json() : [];
      const proposalsData = proposalsRes.ok ? await proposalsRes.json() : [];

      const allRequests = Array.isArray(requestsData)
        ? requestsData
        : requestsData?.requests || requestsData?.data || [];
      const allProposals = Array.isArray(proposalsData)
        ? proposalsData
        : proposalsData?.proposals || proposalsData?.data || [];

      const myPosted = currentUserId
        ? allRequests.filter((r) => !r.clientId || r.clientId === currentUserId)
        : allRequests;

      const myPostedIds = new Set(myPosted.map((r) => String(r._id || r.id)));

      const receivedForMyJobs = allProposals.filter(
        (p) =>
          (currentUserId && p.clientId === currentUserId) ||
          (p.jobId && myPostedIds.has(String(p.jobId)))
      );

      const initialAmounts = {};
      receivedForMyJobs.forEach((p) => {
        const pid = p._id || p.id;
        if (pid) {
          initialAmounts[pid] = extractNumericAmount(p.bidAmount);
        }
      });
      setOfferAmounts((prev) => ({ ...initialAmounts, ...prev }));

      const mySubmitted = allProposals.filter(
        (p) => currentUserId && p.professionalId === currentUserId
      );

      setPostedJobs(myPosted);
      setIncomingProposals(receivedForMyJobs);
      setAppliedGigs(mySubmitted);
    } catch (err) {
      console.error('Error loading job records:', err);
      setPostedJobs([]);
      setIncomingProposals([]);
      setAppliedGigs([]);
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    loadJobRecords();
  }, [loadJobRecords]);

  const handleOfferJob = async (proposal) => {
    const pid = proposal._id || proposal.id;
    if (!pid) return;

    if (proposal.status === 'Accepted' || proposal.status === 'Offered') {
      navigate('/projects', { state: { contractId: proposal.contractId || '' } });
      return;
    }

    const enteredAmount = Number(offerAmounts[pid]);
    if (!enteredAmount || enteredAmount <= 0) {
      alert(
        lang === 'fr'
          ? 'Veuillez saisir le montant convenu (en XAF) avant d’offrir le poste.'
          : 'Please enter the agreed amount (in XAF) before offering the job.'
      );
      return;
    }

    setActionId(pid);
    try {
      const res = await fetch(`${API_BASE_URL}/api/proposals/${pid}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: currentUserId || proposal.clientId,
          clientName: currentUserName,
          agreedAmount: enteredAmount
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to offer job');

      navigate('/projects', {
        state: { contractId: data.contract?._id || data.contract?.id || '' }
      });
    } catch (err) {
      alert(err.message);
    } finally {
      setActionId('');
    }
  };

  const handleRejectProposal = async (proposal) => {
    const pid = proposal._id || proposal.id;
    if (!pid) return;
    setActionId(pid);
    try {
      const res = await fetch(`${API_BASE_URL}/api/proposals/${pid}/decision`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision: 'Rejected' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reject proposal');

      await loadJobRecords();
    } catch (err) {
      alert(err.message);
    } finally {
      setActionId('');
    }
  };

  return (
    <div className="flex flex-col flex-grow bg-[#0A0D14] text-slate-100 justify-between relative min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full z-20 space-y-8">

        {/* Header Title & Description */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-emerald-950/60 via-emerald-950/30 to-slate-900/80 border border-emerald-700/30 p-8 rounded-3xl shadow-2xl backdrop-blur-md">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {lang === 'fr' ? 'Mes Emplois, Propositions & Missions' : 'My Jobs, Proposals & Applications'}
            </h1>
            <p className="text-slate-300 text-xs mt-1.5 max-w-xl leading-relaxed">
              {lang === 'fr'
                ? 'Consultez les candidatures reçues, fixez le montant convenu et attribuez le projet.'
                : 'Review proposals on jobs you posted, set the agreed amount, and offer the job to go straight to your project.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/post-request"
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-4 py-2.5 rounded-2xl text-xs flex items-center gap-2 shadow-lg transition"
            >
              <PlusCircle className="h-4 w-4" /> {lang === 'fr' ? 'Publier un Emploi' : 'Post New Job'}
            </Link>
            <Link
              to="/projects"
              className="bg-[#111622] hover:bg-slate-800 text-emerald-300 font-bold px-4 py-2.5 rounded-2xl text-xs flex items-center gap-2 border border-slate-700 transition"
            >
              <FolderKanban className="h-4 w-4" /> {lang === 'fr' ? 'Projets Actifs' : 'Active Projects'}
            </Link>
            <Link
              to="/find-jobs"
              className="bg-[#111622] hover:bg-slate-800 text-white font-bold px-4 py-2.5 rounded-2xl text-xs flex items-center gap-2 border border-slate-700 transition"
            >
              <Search className="h-4 w-4 text-emerald-400" /> {lang === 'fr' ? 'Trouver des Missions' : 'Explore Gigs'}
            </Link>
          </div>
        </div>

        {/* Tab Navigation Switches */}
        <div className="flex border-b border-slate-800 gap-6">
          <button
            onClick={() => setActiveTab('posted')}
            className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition ${
              activeTab === 'posted'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="h-4 w-4" />
            {lang === 'fr' ? 'Emplois Publiés & Candidatures' : 'Posted Jobs & Proposals'}
            <span className="bg-[#111622] border border-slate-700 text-xs px-2 py-0.5 rounded-full text-emerald-300 ml-1">
              {incomingProposals.length} {lang === 'fr' ? 'offres' : 'proposals'}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('applied')}
            className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition ${
              activeTab === 'applied'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Briefcase className="h-4 w-4" />
            {lang === 'fr' ? 'Missions Postulées (Pro)' : 'Gigs Applied as Professional'}
            <span className="bg-[#111622] border border-slate-700 text-xs px-2 py-0.5 rounded-full text-teal-300 ml-1">
              {appliedGigs.length}
            </span>
          </button>
        </div>

        {loading ? (
          <div className="text-center py-20 text-slate-400 text-sm bg-[#111622]/40 rounded-3xl border border-slate-800">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-400 mx-auto mb-3"></div>
            {lang === 'fr' ? 'Chargement de vos emplois et propositions...' : 'Loading your jobs and proposals...'}
          </div>
        ) : (
          <div className="space-y-8">
            {activeTab === 'posted' && (
              <div className="space-y-8">
                {/* Incoming Proposals Inbox */}
                <div className="bg-[#111622]/70 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
                  <h2 className="text-base font-black text-white">
                    {lang === 'fr' ? 'Propositions Reçues des Professionnels' : 'Proposals Submitted by Professionals'}
                  </h2>

                  {incomingProposals.length > 0 ? (
                    <div className="space-y-3">
                      {incomingProposals.map((prop) => {
                        const pid = prop._id || prop.id;
                        const busy = actionId === pid;
                        const isDecided = prop.status && prop.status !== 'Pending';
                        return (
                          <div
                            key={pid}
                            className="bg-[#0A0D14] border border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-black text-white">{prop.jobTitle || 'Job Post'}</span>
                                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                                  {prop.status || 'Pending'}
                                </span>
                              </div>
                              <p className="text-xs text-slate-300">
                                {lang === 'fr' ? 'Professionnel :' : 'Professional:'}{' '}
                                <strong className="text-emerald-300">{prop.professionalName || 'Professional'}</strong> •{' '}
                                {lang === 'fr' ? 'Offre proposée :' : 'Pro Bid:'}{' '}
                                <strong className="text-white">{prop.bidAmount}</strong> •{' '}
                                {prop.deliveryTime}
                              </p>
                              <p className="text-xs text-slate-400 italic">“{prop.coverLetter}”</p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                              {prop.professionalId && (
                                <Link
                                  to={`/chat/${prop.professionalId}?proName=${encodeURIComponent(prop.professionalName || 'Professional')}`}
                                  className="bg-[#111622] hover:bg-slate-800 text-slate-200 border border-slate-700 px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1"
                                >
                                  <MessageSquare className="h-3.5 w-3.5 text-emerald-400" />
                                  {lang === 'fr' ? 'Discuter' : 'Chat'}
                                </Link>
                              )}

                              {!isDecided ? (
                                <>
                                  <input
                                    type="number"
                                    min="1"
                                    value={offerAmounts[pid] ?? ''}
                                    onChange={(e) =>
                                      setOfferAmounts((prev) => ({ ...prev, [pid]: e.target.value }))
                                    }
                                    placeholder={lang === 'fr' ? 'Montant convenu (XAF)' : 'Agreed Amount (XAF)'}
                                    className="w-44 bg-[#111622] border border-slate-700 focus:border-emerald-400 focus:outline-none rounded-xl px-3 py-2 text-xs text-white"
                                  />
                                  <button
                                    disabled={busy}
                                    onClick={() => handleOfferJob(prop)}
                                    className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold px-4 py-2 rounded-xl text-xs transition inline-flex items-center gap-1"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    {busy
                                      ? (lang === 'fr' ? 'Attribution...' : 'Offering...')
                                      : (lang === 'fr' ? 'Offrir le Poste' : 'Offer Job')}
                                  </button>
                                  <button
                                    disabled={busy}
                                    onClick={() => handleRejectProposal(prop)}
                                    className="bg-red-500/10 hover:bg-red-500/20 disabled:opacity-50 text-red-300 border border-red-500/30 font-bold px-3.5 py-2 rounded-xl text-xs transition inline-flex items-center gap-1"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    {lang === 'fr' ? 'Rejeter' : 'Reject'}
                                  </button>
                                </>
                              ) : (
                                <Link
                                  to="/projects"
                                  state={{ contractId: prop.contractId || '' }}
                                  className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1"
                                >
                                  {lang === 'fr' ? 'Voir Projet' : 'View Project'} <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">
                      {lang === 'fr'
                        ? 'Aucune proposition reçue pour le moment.'
                        : 'No proposals received yet. When a professional applies to one of your posted jobs, their proposal will appear here.'}
                    </p>
                  )}
                </div>

                {/* Posted Jobs List */}
                {postedJobs.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {postedJobs.map((job, idx) => {
                      const jid = String(job._id || job.id || idx);
                      const jobProposalsCount = incomingProposals.filter(
                        (p) => String(p.jobId) === jid
                      ).length;

                      return (
                        <div key={jid} className="bg-[#111622]/70 border border-slate-800 hover:border-emerald-600/50 transition p-6 rounded-3xl shadow-xl flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-start gap-3 mb-3">
                              <span className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold px-3 py-1 rounded-full">
                                {job.category || 'General'}
                              </span>
                              <span className="bg-teal-500/10 text-teal-300 border border-teal-500/30 text-[11px] font-semibold px-3 py-1 rounded-full flex items-center gap-1">
                                <Clock className="h-3 w-3" /> {job.status || 'Active'}
                              </span>
                            </div>
                            <h3 className="text-lg font-bold text-white">{job.title || job.projectTitle}</h3>
                            <p className="text-xs text-slate-300 mt-2 line-clamp-3 leading-relaxed">{job.description}</p>
                          </div>

                          <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs">
                            <span className="text-emerald-400 font-extrabold flex items-center gap-1">
                              <DollarSign className="h-4 w-4 text-slate-400" /> {job.budget}
                            </span>
                            <span className="text-slate-300 font-bold">
                              {jobProposalsCount} {lang === 'fr' ? 'proposition(s)' : 'proposal(s)'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-[#111622]/50 border border-slate-800 rounded-3xl p-12 text-center max-w-lg mx-auto">
                    <FileText className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-white">No jobs posted yet</h3>
                    <p className="text-xs text-slate-400 mt-1 mb-6">Post your service requirements to start receiving quotes from verified professionals.</p>
                    <Link to="/post-request" className="bg-emerald-500 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-xs hover:bg-emerald-400 transition inline-flex items-center gap-2">
                      <PlusCircle className="h-4 w-4" /> Post Your First Job
                    </Link>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'applied' && (
              <div>
                {appliedGigs.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {appliedGigs.map((gig, idx) => (
                      <div key={gig._id || idx} className="bg-[#111622]/70 border border-slate-800 hover:border-teal-600/50 transition p-6 rounded-3xl shadow-xl flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start gap-3 mb-3">
                            <span className="bg-teal-500/10 text-teal-300 border border-teal-500/30 text-[11px] font-bold px-3 py-1 rounded-full">
                              Client: {gig.clientName || 'Client'}
                            </span>
                            <span className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold px-3 py-1 rounded-full">
                              {gig.status || 'Submitted'}
                            </span>
                          </div>
                          <h3 className="text-lg font-bold text-white">{gig.jobTitle || gig.projectTitle}</h3>
                          <p className="text-xs text-slate-300 mt-2 leading-relaxed italic">
                            “{gig.coverLetter}”
                          </p>
                        </div>

                        <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs">
                          <span className="text-emerald-400 font-extrabold flex items-center gap-1">
                            <DollarSign className="h-4 w-4 text-slate-400" /> {gig.budget || gig.bidAmount}
                          </span>
                          <span className="text-slate-400 flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-slate-500" /> {gig.timeline || gig.deliveryTime}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-[#111622]/50 border border-slate-800 rounded-3xl p-12 text-center max-w-lg mx-auto">
                    <Briefcase className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-white">No professional applications yet</h3>
                    <p className="text-xs text-slate-400 mt-1 mb-6">Explore available client jobs on the board and submit your proposals.</p>
                    <Link to="/find-jobs" className="bg-teal-600 text-white font-bold px-5 py-2.5 rounded-xl text-xs hover:bg-teal-500 transition inline-flex items-center gap-2">
                      <Search className="h-4 w-4" /> Find Jobs to Apply
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

      </div>
      <Footer />
    </div>
  );
}