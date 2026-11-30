import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { ArrowLeft, Send, ShieldCheck, MapPin, DollarSign, Calendar } from 'lucide-react';
import Footer from '../components/Footer';
import { useLanguage } from '../context/LanguageContext';
import { API_BASE_URL } from '../config';

export default function SubmitProposalPage() {
  const { lang } = useLanguage();
  const { jobId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const storedUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
  const currentUserId = storedUser?._id || storedUser?.id || '';
  const currentUserName = storedUser?.name || 'Verified Professional';

  const [job, setJob] = useState(location.state?.job || null);
  const [loadingJob, setLoadingJob] = useState(!location.state?.job);
  const [coverLetter, setCoverLetter] = useState('');
  const [bidAmount, setBidAmount] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('3 - 5 Days');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (job) {
      if (job.budget && job.budget !== 'Discussed via Chat' && !bidAmount) {
        setBidAmount(job.budget);
      }
      return;
    }

    const fetchJobDetails = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/requests`);
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : data?.requests || data?.data || [];
          const matched = list.find((item) => (item._id || item.id) === jobId);
          if (matched) {
            setJob(matched);
            if (matched.budget && matched.budget !== 'Discussed via Chat') {
              setBidAmount(matched.budget);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load job details:', err);
      } finally {
        setLoadingJob(false);
      }
    };

    fetchJobDetails();
  }, [job, jobId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!coverLetter.trim()) return;

    setSubmitting(true);
    setErrorMsg('');
    setFeedback('');

    const jobTitle = job?.title || job?.projectTitle || 'Service Request';
    const payload = {
      jobId: job?._id || job?.id || jobId || 'direct-job',
      jobTitle,
      clientId: job?.clientId || '',
      clientName: job?.clientName || 'Client',
      professionalId: currentUserId || 'guest-pro',
      professionalName: currentUserName,
      coverLetter: coverLetter.trim(),
      bidAmount: bidAmount.trim() || 'Negotiated',
      deliveryTime: deliveryTime.trim() || 'Flexible'
    };

    try {
      const res = await fetch(`${API_BASE_URL}/api/proposals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not submit proposal');
      }

      const existing = JSON.parse(localStorage.getItem('jobProposals') || '[]');
      localStorage.setItem('jobProposals', JSON.stringify([data.proposal || payload, ...existing]));

      setFeedback(
        lang === 'fr'
          ? 'Votre proposition a été envoyée et le client a reçu une notification !'
          : 'Your proposal has been sent and the client has been notified!'
      );

      setTimeout(() => {
        navigate('/my-jobs');
      }, 1300);
    } catch (err) {
      setErrorMsg(err.message || 'Error submitting proposal');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col flex-grow bg-[#0A0D14] text-slate-100 justify-between relative min-h-screen">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full z-20 space-y-6">
        <Link
          to="/find-jobs"
          className="inline-flex items-center gap-2 text-xs font-bold text-emerald-400 hover:text-emerald-300"
        >
          <ArrowLeft className="h-4 w-4" />
          {lang === 'fr' ? 'Retour aux offres d’emploi' : 'Back to Find Jobs'}
        </Link>

        <div className="bg-[#111622]/80 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold px-3 py-1 rounded-full mb-2">
              <ShieldCheck className="h-3.5 w-3.5" />
              {lang === 'fr' ? 'Soumettre une Proposition' : 'Submit Job Proposal'}
            </span>
            <h1 className="text-2xl font-black text-white">
              {loadingJob
                ? (lang === 'fr' ? 'Chargement de la mission...' : 'Loading job details...')
                : (job?.title || job?.projectTitle || (lang === 'fr' ? 'Candidature pour la mission' : 'Job Application'))}
            </h1>
            {job && (
              <div className="mt-3 bg-[#0A0D14] border border-slate-800 rounded-2xl p-4 space-y-2 text-xs text-slate-300">
                <p>{job.description || (lang === 'fr' ? 'Aucune description détaillée.' : 'No detailed description provided.')}</p>
                <div className="flex flex-wrap gap-4 pt-1 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                    {job.location || 'Cameroon'}
                  </span>
                  <span className="flex items-center gap-1">
                    <DollarSign className="h-3.5 w-3.5 text-emerald-400" />
                    {job.budget || 'Negotiated'}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-emerald-400" />
                    {job.timeline || 'Flexible'}
                  </span>
                  <span>
                    {lang === 'fr' ? 'Client :' : 'Client:'} <strong className="text-white">{job.clientName || 'Client'}</strong>
                  </span>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-200 mb-1.5">
                {lang === 'fr'
                  ? 'Convainquez le client : pourquoi devez-vous obtenir ce poste ?'
                  : 'Why should the client offer you this job?'}
              </label>
              <textarea
                rows={5}
                required
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder={
                  lang === 'fr'
                    ? 'Présentez votre expérience, vos compétences clés et comment vous allez mener ce projet à bien...'
                    : 'Share your relevant experience, approach, and why you are the right professional for this job...'
                }
                className="w-full bg-[#0A0D14] border border-slate-700 rounded-2xl p-3.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  {lang === 'fr' ? 'Votre Tarif Proposé (XAF)' : 'Proposed Amount (XAF)'}
                </label>
                <input
                  type="text"
                  required
                  value={bidAmount}
                  onChange={(e) => setBidAmount(e.target.value)}
                  placeholder="e.g. 50,000 XAF"
                  className="w-full bg-[#0A0D14] border border-slate-700 rounded-2xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  {lang === 'fr' ? 'Délai de Livraison' : 'Estimated Delivery Time'}
                </label>
                <input
                  type="text"
                  required
                  value={deliveryTime}
                  onChange={(e) => setDeliveryTime(e.target.value)}
                  placeholder="e.g. 5 Days"
                  className="w-full bg-[#0A0D14] border border-slate-700 rounded-2xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs font-semibold text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl p-3">
                {errorMsg}
              </p>
            )}

            {feedback && (
              <p className="text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3">
                {feedback}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <Link
                to="/find-jobs"
                className="px-4 py-2.5 rounded-2xl text-xs font-bold text-slate-300 bg-[#0A0D14] border border-slate-700 hover:bg-slate-800 transition"
              >
                {lang === 'fr' ? 'Annuler' : 'Cancel'}
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-extrabold px-6 py-2.5 rounded-2xl text-xs transition shadow-lg inline-flex items-center gap-2"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting
                  ? (lang === 'fr' ? 'Envoi en cours...' : 'Sending Proposal...')
                  : (lang === 'fr' ? 'Envoyer la Proposition' : 'Send Proposal')}
              </button>
            </div>
          </form>
        </div>
      </div>
      <Footer />
    </div>
  );
}