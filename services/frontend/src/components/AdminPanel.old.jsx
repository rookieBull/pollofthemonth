import React, { useState, useEffect } from 'react';
import { adminService } from '../services/api';

export default function AdminPanel() {
  const [adminSecret, setAdminSecret] = useState(localStorage.getItem('adminSecret') || '');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    question: '',
    description: '',
    options: ['', ''],
    startDate: '',
    endDate: '',
  });

  useEffect(() => {
    if (adminSecret) {
      handleLogin();
    }
  }, []);

  const handleLogin = async (e) => {
    if (e) e.preventDefault();

    try {
      setLoading(true);
      setError(null);
      await adminService.login(adminSecret);
      localStorage.setItem('adminSecret', adminSecret);
      setIsAuthenticated(true);
      await loadPolls();
    } catch (err) {
      setError('Invalid admin credentials');
      setIsAuthenticated(false);
      localStorage.removeItem('adminSecret');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setAdminSecret('');
    setIsAuthenticated(false);
    localStorage.removeItem('adminSecret');
  };

  const loadPolls = async () => {
    try {
      setLoading(true);
      const data = await adminService.getAllPolls(adminSecret);
      setPolls(data);
    } catch (err) {
      setError('Failed to load polls');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePoll = async (e) => {
    e.preventDefault();

    // Validate
    if (!formData.question || !formData.startDate || !formData.endDate) {
      setError('Please fill in all required fields');
      return;
    }

    const validOptions = formData.options.filter(opt => opt.trim() !== '');
    if (validOptions.length < 2) {
      setError('Please provide at least 2 options');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await adminService.createPoll(adminSecret, {
        question: formData.question,
        description: formData.description,
        options: validOptions,
        startDate: formData.startDate,
        endDate: formData.endDate,
      });

      // Reset form
      setFormData({
        question: '',
        description: '',
        options: ['', ''],
        startDate: '',
        endDate: '',
      });

      setShowCreateForm(false);
      await loadPolls();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create poll');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePollStatus = async (pollId, newStatus) => {
    try {
      setLoading(true);
      await adminService.updatePoll(adminSecret, pollId, { status: newStatus });
      await loadPolls();
    } catch (err) {
      setError('Failed to update poll');
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePoll = async (pollId) => {
    if (!window.confirm('Are you sure you want to delete this poll?')) {
      return;
    }

    try {
      setLoading(true);
      await adminService.deletePoll(adminSecret, pollId);
      await loadPolls();
    } catch (err) {
      setError('Failed to delete poll');
    } finally {
      setLoading(false);
    }
  };

  const addOption = () => {
    setFormData({ ...formData, options: [...formData.options, ''] });
  };

  const removeOption = (index) => {
    const newOptions = formData.options.filter((_, i) => i !== index);
    setFormData({ ...formData, options: newOptions });
  };

  const updateOption = (index, value) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData({ ...formData, options: newOptions });
  };

  // Login Form
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-dark-surface border border-dark-border rounded-xl p-8 w-full max-w-md shadow-xl">
          <h2 className="text-2xl font-bold text-white mb-6">Admin Login</h2>

          <form onSubmit={handleLogin}>
            <div className="mb-4">
              <label className="block text-sm font-medium text-dark-text mb-2">
                Admin Secret
              </label>
              <input
                type="password"
                value={adminSecret}
                onChange={(e) => setAdminSecret(e.target.value)}
                className="w-full px-4 py-2 bg-dark-bg border border-dark-border rounded-lg text-white focus:outline-none focus:border-primary-500"
                placeholder="Enter admin secret"
                required
              />
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-900/20 border border-red-700 rounded-lg">
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-600 text-white font-semibold rounded-lg transition"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Admin Dashboard
  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
        <button
          onClick={handleLogout}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
        >
          Logout
        </button>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-900/20 border border-red-700 rounded-lg">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {/* Create Poll Button */}
      {!showCreateForm && (
        <button
          onClick={() => setShowCreateForm(true)}
          className="mb-6 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-lg transition"
        >
          + Create New Poll
        </button>
      )}

      {/* Create Poll Form */}
      {showCreateForm && (
        <div className="bg-dark-surface border border-dark-border rounded-xl p-6 mb-8">
          <h2 className="text-xl font-bold text-white mb-4">Create New Poll</h2>

          <form onSubmit={handleCreatePoll}>
            <div className="mb-4">
              <label className="block text-sm font-medium text-dark-text mb-2">
                Question *
              </label>
              <input
                type="text"
                value={formData.question}
                onChange={(e) => setFormData({ ...formData, question: e.target.value })}
                className="w-full px-4 py-2 bg-dark-bg border border-dark-border rounded-lg text-white focus:outline-none focus:border-primary-500"
                placeholder="What's your poll question?"
                required
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-dark-text mb-2">
                Description (Optional)
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-2 bg-dark-bg border border-dark-border rounded-lg text-white focus:outline-none focus:border-primary-500"
                placeholder="Additional context..."
                rows="2"
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-dark-text mb-2">
                Options * (min 2)
              </label>
              {formData.options.map((option, index) => (
                <div key={index} className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={option}
                    onChange={(e) => updateOption(index, e.target.value)}
                    className="flex-1 px-4 py-2 bg-dark-bg border border-dark-border rounded-lg text-white focus:outline-none focus:border-primary-500"
                    placeholder={`Option ${index + 1}`}
                  />
                  {formData.options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOption(index)}
                      className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={addOption}
                className="mt-2 px-4 py-2 bg-dark-border hover:bg-gray-700 text-white rounded-lg transition text-sm"
              >
                + Add Option
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-dark-text mb-2">
                  Start Date *
                </label>
                <input
                  type="datetime-local"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  className="w-full px-4 py-2 bg-dark-bg border border-dark-border rounded-lg text-white focus:outline-none focus:border-primary-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-dark-text mb-2">
                  End Date *
                </label>
                <input
                  type="datetime-local"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  className="w-full px-4 py-2 bg-dark-bg border border-dark-border rounded-lg text-white focus:outline-none focus:border-primary-500"
                  required
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-600 text-white font-semibold rounded-lg transition"
              >
                {loading ? 'Creating...' : 'Create Poll'}
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white font-semibold rounded-lg transition"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Polls List */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-white mb-4">All Polls</h2>

        {loading && polls.length === 0 ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500"></div>
          </div>
        ) : polls.length === 0 ? (
          <p className="text-dark-text-muted text-center py-8">No polls created yet</p>
        ) : (
          polls.map((poll) => (
            <div
              key={poll.id}
              className="bg-dark-surface border border-dark-border rounded-lg p-6"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <h3 className="text-xl font-semibold text-white mb-1">{poll.question}</h3>
                  <p className="text-sm text-dark-text-muted">
                    {new Date(poll.start_date).toLocaleDateString()} - {new Date(poll.end_date).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    poll.status === 'active'
                      ? 'bg-green-900/30 text-green-400'
                      : poll.status === 'closed'
                      ? 'bg-gray-700 text-gray-300'
                      : 'bg-yellow-900/30 text-yellow-400'
                  }`}
                >
                  {poll.status}
                </span>
              </div>

              {poll.options && (
                <div className="mb-4 space-y-1">
                  {poll.options.map((option) => (
                    <div key={option.id} className="text-sm text-dark-text-muted">
                      • {option.text} ({option.votes} votes)
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                {poll.status === 'active' && (
                  <button
                    onClick={() => handleUpdatePollStatus(poll.id, 'closed')}
                    className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition text-sm"
                  >
                    Close Poll
                  </button>
                )}
                {poll.status === 'closed' && (
                  <button
                    onClick={() => handleUpdatePollStatus(poll.id, 'active')}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition text-sm"
                  >
                    Reopen Poll
                  </button>
                )}
                <button
                  onClick={() => handleDeletePoll(poll.id)}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
