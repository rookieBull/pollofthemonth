import React, { useState, useEffect } from 'react';
import { pollService } from '../services/api';

export default function PollHistory() {
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadPollHistory();
  }, []);

  const loadPollHistory = async () => {
    try {
      setLoading(true);
      const data = await pollService.getPollHistory();
      setPolls(data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load poll history');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
  };

  const getWinner = (options) => {
    if (!options || options.length === 0) return null;
    return options.reduce((prev, current) =>
      (current.votes > prev.votes) ? current : prev
    );
  };

  const getTotalVotes = (options) => {
    if (!options || options.length === 0) return 0;
    return options.reduce((sum, option) => sum + option.votes, 0);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[200px]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/20 border border-red-700 rounded-lg p-4 text-center">
        <p className="text-red-400 text-sm">{error}</p>
      </div>
    );
  }

  if (polls.length === 0) {
    return (
      <div className="bg-dark-surface border border-dark-border rounded-lg p-6 text-center">
        <p className="text-dark-text-muted">No previous polls yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white mb-4">Previous Polls</h2>

      {polls.map((poll) => {
        const winner = getWinner(poll.options);
        const totalVotes = getTotalVotes(poll.options);

        return (
          <div
            key={poll.id}
            className="bg-dark-surface border border-dark-border rounded-lg p-6 hover:border-primary-700 transition"
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-semibold text-white mb-1">{poll.question}</h3>
                <p className="text-sm text-dark-text-muted">
                  {formatDate(poll.end_date)} • {totalVotes} total votes
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {poll.options && poll.options.map((option) => {
                const percentage = totalVotes > 0
                  ? ((option.votes / totalVotes) * 100).toFixed(1)
                  : 0;
                const isWinner = option.id === winner?.id;

                return (
                  <div key={option.id} className="relative">
                    <div className="flex justify-between items-center mb-1">
                      <span className={`text-sm ${isWinner ? 'text-primary-400 font-semibold' : 'text-dark-text'}`}>
                        {option.text}
                        {isWinner && ' 🏆'}
                      </span>
                      <span className="text-sm text-dark-text-muted">
                        {option.votes} ({percentage}%)
                      </span>
                    </div>
                    <div className="h-2 bg-dark-bg rounded-full overflow-hidden">
                      <div
                        className={`h-full ${isWinner ? 'bg-primary-500' : 'bg-gray-600'} transition-all duration-500`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
