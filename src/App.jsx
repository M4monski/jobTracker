import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

function App() {
  const [jobs, setJobs] = useState([]); // This will be populated from Supabase
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [applicationDate, setApplicationDate] = useState('');
  const [deadline, setDeadline] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [isPhysical, setIsPhysical] = useState(false);
  const [status, setStatus] = useState('To Apply');
  const [notes, setNotes] = useState('');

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
      }));
      setJobs(formattedJobs);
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
        deadline: deadline || null,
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
    setJobUrl('');
    setIsPhysical(false);
    setStatus('To Apply');
    setNotes('');
  };

  const updateStatus = async (id, newStatus) => {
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

  const deleteJob = async (id) => {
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
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold text-gray-900">
            Job Application Tracker
          </h1>
        </div>
        <div className="bg-white p-8 rounded-lg shadow-lg">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 text-left">
            Add a New Job
          </h2>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <input
                type="text"
                placeholder="Job Title"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500"
                required
              />
              <input
                type="text"
                placeholder="Company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company Email</label>
                <input
                  type="email"
                  placeholder="Company Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium text-gray-700">Job URL</label>
                  <label className="flex items-center text-xs text-gray-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPhysical}
                      onChange={(e) => {
                        setIsPhysical(e.target.checked);
                        if (e.target.checked) setJobUrl('');
                      }}
                      className="mr-1.5 h-3 w-3 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500"
                    />
                    Physical / No URL
                  </label>
                </div>
                <input
                  type="url"
                  placeholder={isPhysical ? "Not applicable" : "https://example.com/job"}
                  value={jobUrl}
                  onChange={(e) => setJobUrl(e.target.value)}
                  disabled={isPhysical}
                  className={`w-full p-3 border rounded-md focus:ring-2 focus:ring-indigo-500 transition-colors ${
                    isPhysical 
                      ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed' 
                      : 'border-gray-300 bg-white'
                  }`}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Application Date</label>
                <input
                  type="date"
                  value={applicationDate}
                  onChange={(e) => setApplicationDate(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Deadline Date</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 bg-white"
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
                placeholder="Any additional notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows="3"
                className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-md transition duration-300"
            >
              Add Job
            </button>
          </form>
        </div>

        <div className="bg-white p-8 rounded-lg shadow-lg overflow-x-auto">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 text-left">
            My Job Applications
          </h2>
          {jobs.length > 0 ? (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Job Info
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Company Info
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Dates
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Notes
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{job.title}</div>
                      {job.jobUrl && job.jobUrl !== 'Physical Application' ? (
                        <a href={job.jobUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-600 hover:text-indigo-900">
                          View Listing
                        </a>
                      ) : job.jobUrl === 'Physical Application' ? (
                        <span className="text-xs text-gray-500 italic">Physical/No URL</span>
                      ) : null}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{job.company}</div>
                      <div className="text-xs text-gray-500">{job.email || 'No email provided'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-xs text-gray-500">
                        <span className="font-semibold">Applied: </span> {job.applicationDate || 'N/A'}
                      </div>
                      <div className="text-xs text-gray-500">
                        <span className="font-semibold">Deadline: </span> {job.deadline || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <select
                        value={job.status}
                        onChange={(e) => updateStatus(job.id, e.target.value)}
                        className={`text-xs font-semibold rounded-full px-3 py-1 border-0 ring-1 ring-inset focus:ring-2 focus:ring-inset focus:ring-indigo-600 
                          ${job.status === 'Applied' ? 'bg-blue-50 text-blue-700 ring-blue-600/20' : 
                            job.status === 'Interviewing' ? 'bg-purple-50 text-purple-700 ring-purple-600/20' : 
                            job.status === 'Offer' ? 'bg-green-50 text-green-700 ring-green-600/20' : 
                            job.status === 'Rejected' ? 'bg-red-50 text-red-700 ring-red-600/20' : 
                            job.status === 'Ghosted' ? 'bg-gray-50 text-gray-700 ring-gray-600/20' : 
                            'bg-yellow-50 text-yellow-700 ring-yellow-600/20'
                          }`}
                      >
                        <option value="To Apply" className="text-gray-900 bg-white">To Apply</option>
                        <option value="Applied" className="text-gray-900 bg-white">Applied</option>
                        <option value="Interviewing" className="text-gray-900 bg-white">Interviewing</option>
                        <option value="Offer" className="text-gray-900 bg-white">Offer</option>
                        <option value="Rejected" className="text-gray-900 bg-white">Rejected</option>
                        <option value="Ghosted" className="text-gray-900 bg-white">Ghosted</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate" title={job.notes}>
                      {job.notes || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => deleteJob(job.id)}
                        className="text-red-500 hover:text-red-700 focus:outline-none transition duration-150"
                        title="Delete Job"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 inline-block" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-gray-500 text-center py-4">
              No jobs added yet. Add one above!
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
