import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

function App() {
  const [jobs, setJobs] = useState([]); // This will be populated from Supabase
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [applicationDate, setApplicationDate] = useState('');
  const [deadline, setDeadline] = useState('');
  const [hasNoDeadline, setHasNoDeadline] = useState(false);
  const [jobUrl, setJobUrl] = useState('');
  const [isPhysical, setIsPhysical] = useState(false);
  const [status, setStatus] = useState('To Apply');
  const [notes, setNotes] = useState('');

  // Modal and Edit states
  const [selectedJob, setSelectedJob] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState(null);

  useEffect(() => {
    fetchJobs();
  }, []);

  async function fetchJobs() {
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Error fetching jobs:', error);
      alert('Error fetching jobs. Check the console for details.');
    } else {
      // Map DB columns to state properties
      const formattedJobs = data.map((job) => ({
        id: job.id,
        title: job.job_Title,
        company: job.company,
        email: job.company_Email,
        status: job.status,
        applicationDate: job.application_date,
        deadline: job.deadline,
        jobUrl: job.job_url,
        notes: job.notes,
        isPhysical: job.job_url === 'Physical Application',
        hasNoDeadline: !job.deadline
      }));
      setJobs(formattedJobs);

      // If a job is currently selected (e.g. edited from outside or status changed), update it
      if (selectedJob) {
        const updatedSelectedJob = formattedJobs.find(j => j.id === selectedJob.id);
        if (updatedSelectedJob && !isEditing) {
          setSelectedJob(updatedSelectedJob);
        }
      }
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!jobTitle || !company) {
      alert('Please enter a job title and company name.');
      return;
    }

    const { error } = await supabase.from('jobs').insert([
      {
        job_Title: jobTitle,
        company: company,
        company_Email: email,
        status: status,
        application_date: applicationDate || null,
        deadline: hasNoDeadline ? null : (deadline || null),
        job_url: isPhysical ? 'Physical Application' : jobUrl,
        notes: notes,
      },
    ]);

    if (error) {
      console.error('Error adding job:', error);
      alert('Error adding job. Check the console for details.');
    } else {
      await fetchJobs(); // Refresh the list
    }

    setJobTitle('');
    setCompany('');
    setEmail('');
    setApplicationDate('');
    setDeadline('');
    setHasNoDeadline(false);
    setJobUrl('');
    setIsPhysical(false);
    setStatus('To Apply');
    setNotes('');
  };

  const handleUpdateJob = async (e) => {
    e.preventDefault();
    if (!editForm.title || !editForm.company) {
      alert('Please enter a job title and company name.');
      return;
    }

    const { error } = await supabase
      .from('jobs')
      .update({
        job_Title: editForm.title,
        company: editForm.company,
        company_Email: editForm.email,
        status: editForm.status,
        application_date: editForm.applicationDate || null,
        deadline: editForm.hasNoDeadline ? null : (editForm.deadline || null),
        job_url: editForm.isPhysical ? 'Physical Application' : editForm.jobUrl,
        notes: editForm.notes,
      })
      .eq('id', editForm.id);

    if (error) {
      console.error('Error updating job:', error);
      alert('Error updating job. Check the console for details.');
    } else {
      await fetchJobs(); // Refresh the list
      setSelectedJob({
        ...editForm,
        deadline: editForm.hasNoDeadline ? null : editForm.deadline,
        jobUrl: editForm.isPhysical ? 'Physical Application' : editForm.jobUrl
      });
      setIsEditing(false);
    }
  };

  const updateStatus = async (id, newStatus, e) => {
    if (e) e.stopPropagation(); // prevent modal from opening if status changed from card
    const { error } = await supabase
      .from('jobs')
      .update({ status: newStatus })
      .eq('id', id);

    if (error) {
      console.error('Error updating status:', error);
      alert('Error updating status. Check the console for details.');
    } else {
      await fetchJobs(); // Refresh the list
    }
  };

  const deleteJob = async (id, e) => {
    if (e) e.stopPropagation();
    const confirmDelete = window.confirm('Are you sure you want to delete this job application?');
    if (!confirmDelete) return;

    const { error } = await supabase
      .from('jobs')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting job:', error);
      alert('Error deleting job. Check the console for details.');
    } else {
      await fetchJobs(); // Refresh the list
      if (selectedJob && selectedJob.id === id) {
        setSelectedJob(null);
      }
    }
  };

  const openJobModal = (job) => {
    setSelectedJob(job);
    setIsEditing(false);
  };

  const startEditing = () => {
    setEditForm({ ...selectedJob });
    setIsEditing(true);
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'Applied': return 'bg-[#FFDBFD] text-pink-800 ring-pink-500/30';
      case 'Interviewing': return 'bg-[#C9BEFF] text-indigo-900 ring-indigo-500/30';
      case 'Offer': return 'bg-green-100 text-green-800 ring-green-600/30';
      case 'Rejected': return 'bg-red-50 text-red-800 ring-red-600/20';
      case 'Ghosted': return 'bg-gray-100 text-gray-800 ring-gray-600/20';
      default: return 'bg-blue-50 text-[#6367FF] ring-[#6367FF]/20';
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl w-full space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold text-teaching-dark ">
            Job Application Tracker
          </h1>
        </div>
        
        {/* ADD NEW JOB FORM */}
        <div className="bg-white/80 backdrop-blur-sm p-8 rounded-2xl shadow-xl shadow-teaching-mid/10 border border-teaching-light/50 relative overflow-hidden">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-gradient-to-br from-[#FFDBFD] to-[#C9BEFF] rounded-full opacity-50 blur-2xl pointer-events-none"></div>
          <h2 className="text-2xl font-bold text-teaching-dark mb-6 text-left relative z-10 flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-2 text-teaching-mid" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Add a New Application
          </h2>
          <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-teaching-dark mb-1.5 ml-1">Job Title / Position</label>
                <input
                  type="text"
                  placeholder="e.g. 3rd Grade Teacher"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className="w-full p-3.5 bg-white/90 border border-teaching-light rounded-xl focus:ring-2 focus:ring-teaching-mid focus:border-teaching-mid outline-none transition-all shadow-sm placeholder-gray-400"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-teaching-dark mb-1.5 ml-1">School / District Name</label>
                <input
                  type="text"
                  placeholder="e.g. Labangon Highschool"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full p-3.5 bg-white/90 border border-teaching-light rounded-xl focus:ring-2 focus:ring-teaching-mid focus:border-teaching-mid outline-none transition-all shadow-sm placeholder-gray-400"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-teaching-dark mb-1.5 ml-1">Contact Email</label>
                <input
                  type="email"
                  placeholder="principal@school.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-3.5 bg-white/90 border border-teaching-light rounded-xl focus:ring-2 focus:ring-teaching-mid focus:border-teaching-mid outline-none transition-all shadow-sm placeholder-gray-400"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5 ml-1">
                  <label className="block text-sm font-medium text-teaching-dark">Job Listing URL</label>
                  <label className="flex items-center text-xs font-semibold text-teaching-mid cursor-pointer hover:text-teaching-dark transition-colors">
                    <input
                      type="checkbox"
                      checked={isPhysical}
                      onChange={(e) => {
                        setIsPhysical(e.target.checked);
                        if (e.target.checked) setJobUrl('');
                      }}
                      className="mr-1.5 h-4 w-4 accent-teaching-dark rounded focus:ring-teaching-mid mix-blend-multiply"
                    />
                    Physical / No URL
                  </label>
                </div>
                <input
                  type="url"
                  placeholder={isPhysical ? "Not applicable for this job" : "https://edjoin.org/..."}
                  value={jobUrl}
                  onChange={(e) => setJobUrl(e.target.value)}
                  disabled={isPhysical}
                  className={`w-full p-3.5 border rounded-xl focus:ring-2 focus:ring-teaching-mid focus:border-teaching-mid outline-none transition-all shadow-sm ${
                    isPhysical 
                      ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed' 
                      : 'bg-white/90 border-teaching-light text-gray-800 placeholder-gray-400'
                  }`}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-teaching-dark mb-1.5 ml-1">Application Date</label>
                <input
                  type="date"
                  value={applicationDate}
                  onChange={(e) => setApplicationDate(e.target.value)}
                  className="w-full p-3.5 bg-white/90 border border-teaching-light rounded-xl focus:ring-2 focus:ring-teaching-mid focus:border-teaching-mid outline-none transition-all shadow-sm text-gray-700"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5 ml-1">
                  <label className="block text-sm font-medium text-teaching-dark">Deadline</label>
                  <label className="flex items-center text-xs font-semibold text-teaching-mid cursor-pointer hover:text-teaching-dark transition-colors">
                    <input
                      type="checkbox"
                      checked={hasNoDeadline}
                      onChange={(e) => {
                        setHasNoDeadline(e.target.checked);
                        if (e.target.checked) setDeadline('');
                      }}
                      className="mr-1.5 h-4 w-4 accent-teaching-dark rounded focus:ring-teaching-mid mix-blend-multiply"
                    />
                    No Deadline
                  </label>
                </div>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  disabled={hasNoDeadline}
                  className={`w-full p-3.5 border rounded-xl focus:ring-2 outline-none transition-all shadow-sm text-gray-700 ${
                    hasNoDeadline 
                      ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed' 
                      : 'bg-white/90 border-teaching-light focus:ring-teaching-mid focus:border-teaching-mid'
                  }`}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-teaching-dark mb-1.5 ml-1">Current Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full p-3.5 border border-teaching-light rounded-xl focus:ring-2 focus:ring-teaching-mid focus:border-teaching-mid outline-none bg-white/90 transition-all shadow-sm text-gray-800"
                >
                  <option value="To Apply">To Apply 📝</option>
                  <option value="Applied">Applied ✅</option>
                  <option value="Interviewing">Interviewing 🗣️</option>
                  <option value="Offer">Offer 🎉</option>
                  <option value="Rejected">Rejected ❌</option>
                  <option value="Ghosted">Ghosted 👻</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-teaching-dark mb-1.5 ml-1">Personal Notes</label>
              <textarea
                placeholder="e.g. Bring portfolio to interview, met the principal at the job fair..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows="3"
                className="w-full p-3.5 bg-white/90 border border-teaching-light rounded-xl focus:ring-2 focus:ring-teaching-mid focus:border-teaching-mid outline-none transition-all shadow-sm placeholder-gray-400"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-gradient-to-r from-teaching-mid to-teaching-dark hover:from-teaching-dark hover:to-[#4e51cc] text-white font-bold py-4 px-4 rounded-xl transition-all duration-300 shadow-lg shadow-teaching-mid/40 transform hover:-translate-y-0.5"
            >
              Add New Application
            </button>
          </form>
        </div>

        {/* JOB APPLICATIONS CARDS */}
        <div className="bg-transparent">
          <h2 className="text-2xl font-bold text-teaching-dark mb-6 text-left">
            My Job Applications
          </h2>
          {jobs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {jobs.map((job) => (
                <div 
                  key={job.id} 
                  onClick={() => openJobModal(job)}
                  className="bg-white p-6 rounded-2xl shadow-lg border border-teaching-light/40 hover:shadow-xl hover:border-teaching-mid/50 hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col h-full relative overflow-hidden group"
                >
                  <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-[#FFDBFD] to-[#C9BEFF] rounded-bl-full opacity-30 group-hover:opacity-60 transition-opacity"></div>
                  
                  <div className="flex justify-between items-start mb-4 relative z-10">
                    <div className="pr-4">
                      <h3 className="text-xl font-bold text-gray-900 leading-tight mb-1">{job.title}</h3>
                      <p className="text-sm font-medium text-teaching-dark">{job.company}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2 flex-grow mb-6 relative z-10">
                    <div className="flex items-center text-xs text-gray-500">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      Applied: <span className="ml-1 font-semibold text-gray-700">{job.applicationDate || 'N/A'}</span>
                    </div>
                    {job.deadline && (
                      <div className="flex items-center text-xs text-gray-500">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Deadline: <span className="ml-1 font-semibold text-red-600">{job.deadline}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between border-t border-gray-100 pt-4 mt-auto relative z-10">
                    <select
                      value={job.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => updateStatus(job.id, e.target.value, e)}
                      className={`text-xs font-semibold rounded-full px-3 py-1.5 border-0 ring-1 ring-inset outline-none cursor-pointer transition-colors ${getStatusColor(job.status)}`}
                    >
                      <option value="To Apply" className="text-gray-900 bg-white">To Apply</option>
                      <option value="Applied" className="text-gray-900 bg-white">Applied</option>
                      <option value="Interviewing" className="text-gray-900 bg-white">Interviewing</option>
                      <option value="Offer" className="text-gray-900 bg-white">Offer</option>
                      <option value="Rejected" className="text-gray-900 bg-white">Rejected</option>
                      <option value="Ghosted" className="text-gray-900 bg-white">Ghosted</option>
                    </select>
                    
                    <button
                      onClick={(e) => deleteJob(job.id, e)}
                      className="text-gray-400 hover:text-red-500 p-1.5 rounded-full hover:bg-red-50 transition-colors"
                      title="Delete Job"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-gray-100">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto text-gray-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              <p className="text-gray-500 text-lg">No job applications added yet.</p>
              <p className="text-gray-400 text-sm mt-1">Fill out the form above to track your first application!</p>
            </div>
          )}
        </div>
      </div>

      {/* MODAL */}
      {selectedJob && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl relative">
            <button 
              onClick={() => { setSelectedJob(null); setIsEditing(false); }}
              className="absolute top-6 right-6 text-gray-400 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-full p-2 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>

            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-8 pr-12">
              {isEditing ? 'Edit Job Application' : 'Job Application Details'}
            </h2>

            {isEditing ? (
              <form onSubmit={handleUpdateJob} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Job Title / Position <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      value={editForm.title}
                      onChange={(e) => setEditForm({...editForm, title: e.target.value})}
                      className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teaching-mid focus:border-teaching-mid outline-none transition-shadow"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">School / District <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      value={editForm.company}
                      onChange={(e) => setEditForm({...editForm, company: e.target.value})}
                      className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teaching-mid focus:border-teaching-mid outline-none transition-shadow"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Contact Email</label>
                    <input
                      type="email"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                      className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teaching-mid focus:border-teaching-mid outline-none transition-shadow"
                    />
                  </div>
                  <div>
                     <div className="flex items-center justify-between mb-1">
                        <label className="block text-sm font-medium text-gray-700">Job URL</label>
                        <label className="flex items-center text-xs font-medium text-gray-500 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editForm.isPhysical}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setEditForm({...editForm, isPhysical: checked, jobUrl: checked ? '' : editForm.jobUrl});
                            }}
                            className="mr-1.5 h-3.5 w-3.5 accent-teaching-dark rounded"
                          />
                          Physical/No URL
                        </label>
                      </div>
                    <input
                      type="url"
                      value={editForm.jobUrl || ''}
                      onChange={(e) => setEditForm({...editForm, jobUrl: e.target.value})}
                      disabled={editForm.isPhysical}
                      className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-teaching-mid outline-none transition-shadow ${editForm.isPhysical ? 'bg-gray-100 text-gray-400 border-gray-200' : 'border-gray-300'}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Application Date</label>
                    <input
                      type="date"
                      value={editForm.applicationDate || ''}
                      onChange={(e) => setEditForm({...editForm, applicationDate: e.target.value})}
                      className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teaching-mid focus:border-teaching-mid outline-none transition-shadow text-gray-700"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-sm font-medium text-gray-700">Deadline</label>
                      <label className="flex items-center text-xs font-medium text-gray-500 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editForm.hasNoDeadline}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setEditForm({...editForm, hasNoDeadline: checked, deadline: checked ? '' : editForm.deadline});
                          }}
                          className="mr-1.5 h-3.5 w-3.5 accent-teaching-dark rounded"
                        />
                        No Deadline
                      </label>
                    </div>
                    <input
                      type="date"
                      value={editForm.deadline || ''}
                      onChange={(e) => setEditForm({...editForm, deadline: e.target.value})}
                      disabled={editForm.hasNoDeadline}
                      className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-teaching-mid outline-none transition-shadow text-gray-700 ${editForm.hasNoDeadline ? 'bg-gray-100 text-gray-400 border-gray-200' : 'border-gray-300'}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                    <select
                      value={editForm.status}
                      onChange={(e) => setEditForm({...editForm, status: e.target.value})}
                      className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teaching-mid focus:border-teaching-mid outline-none transition-shadow text-gray-700 bg-white"
                    >
                      <option value="To Apply">To Apply</option>
                      <option value="Applied">Applied</option>
                      <option value="Interviewing">Interviewing</option>
                      <option value="Offer">Offer</option>
                      <option value="Rejected">Rejected</option>
                      <option value="Ghosted">Ghosted</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                  <textarea
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm({...editForm, notes: e.target.value})}
                    rows="3"
                    className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teaching-mid focus:border-teaching-mid outline-none transition-shadow"
                  ></textarea>
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-6 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-teaching-dark text-white font-bold hover:bg-[#4e51cc] transition-colors shadow-md shadow-teaching-dark/20"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                  <div className="flex justify-between items-start mb-6 border-b border-gray-200 pb-6">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-2">{selectedJob.title}</h3>
                      <p className="text-lg text-teaching-dark font-medium">{selectedJob.company}</p>
                    </div>
                    <span className={`px-4 py-1.5 rounded-full text-sm font-bold tracking-wide ${getStatusColor(selectedJob.status)}`}>
                      {selectedJob.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Email Contact</p>
                      <p className="text-gray-800 font-medium break-all">
                        {selectedJob.email ? (
                          <a href={`mailto:${selectedJob.email}`} className="text-teaching-dark hover:underline">{selectedJob.email}</a>
                        ) : 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Job Link</p>
                      <p className="text-gray-800 font-medium break-all">
                        {selectedJob.jobUrl && selectedJob.jobUrl !== 'Physical Application' ? (
                          <a href={selectedJob.jobUrl} target="_blank" rel="noopener noreferrer" className="text-teaching-dark hover:underline flex items-center">
                            Open Listing
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                            </svg>
                          </a>
                        ) : selectedJob.jobUrl === 'Physical Application' ? (
                          <span className="text-gray-500 italic">Physical / No URL</span>
                        ) : 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Date Applied</p>
                      <p className="text-gray-800 font-medium">{selectedJob.applicationDate || 'Not specified'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Application Deadline</p>
                      <p className="text-gray-800 font-medium">{selectedJob.deadline || <span className="text-gray-400 italic">No deadline</span>}</p>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-2">Personal Notes</p>
                  <div className="bg-white border border-gray-200 rounded-xl p-4 text-gray-700 min-h-[100px] whitespace-pre-wrap">
                    {selectedJob.notes || <span className="text-gray-400 italic">No notes added.</span>}
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-6 border-t border-gray-100">
                  <button
                    onClick={() => deleteJob(selectedJob.id)}
                    className="px-5 py-2.5 rounded-xl border border-red-200 text-red-600 font-medium hover:bg-red-50 flex items-center transition-colors mr-auto"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1.5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    Delete
                  </button>
                  <button
                    onClick={startEditing}
                    className="px-6 py-2.5 rounded-xl bg-teaching-dark text-white font-bold hover:bg-[#4e51cc] flex items-center transition-colors shadow-md shadow-teaching-dark/20"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1.5" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                    </svg>
                    Edit Details
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

export default App;
