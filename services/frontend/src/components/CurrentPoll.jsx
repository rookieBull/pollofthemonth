import React, { useState, useEffect } from 'react';
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3';
import { pollService } from '../services/api';

export default function CurrentPoll() {
  const [poll, setPoll] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const { executeRecaptcha } = useGoogleReCaptcha();

  useEffect(() => {
    loadCurrentPoll();
  }, []);

  const loadCurrentPoll = async () => {
    try {
      setLoading(true);
      const data = await pollService.getCurrentPoll();
      setPoll(data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load poll');
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (e) => {
    e.preventDefault();

    if (!selectedOption) {
      setError('Please select an option');
      return;
    }

    if (!executeRecaptcha) {
      setError('reCAPTCHA not ready');
      return;
    }

    try {
      setVoting(true);
      setError(null);

      // Generate reCAPTCHA token
      const recaptchaToken = await executeRecaptcha('vote');

      // Submit vote with reCAPTCHA token
      await pollService.submitVote(poll.id, selectedOption, recaptchaToken);

      setSuccess(true);
      setSelectedOption(null);

      // Reload poll to show updated results
      await loadCurrentPoll();
    } catch (err) {
      const errorData = err.response?.data;

      if (errorData?.code === 'RECAPTCHA_LOW_SCORE') {
        setError('Your vote was flagged as suspicious. Please try again later.');
      } else if (errorData?.error) {
        setError(errorData.error);
      } else {
        setError('Failed to submit vote');
      }
    } finally {
      setVoting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (error && !poll) {
    return (
      <div className="bg-red-900/20 border border-red-700 rounded-lg p-6 text-center">
        <p className="text-red-400">{error}</p>
        <button
          onClick={loadCurrentPoll}
          className="mt-4 px-4 py-2 bg-primary-600 hover:bg-primary-700 rounded-lg transition"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!poll) {
    return (
      <div className="bg-dark-surface border border-dark-border rounded-lg p-8 text-center">
        <p className="text-dark-text-muted text-lg">No active poll at the moment</p>
      </div>
    );
  }

  return (
    <div className="bg-dark-surface border border-dark-border rounded-xl p-8 shadow-xl">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-white mb-2">{poll.question}</h2>
        {poll.description && (
          <p className="text-dark-text-muted">{poll.description}</p>
        )}
      </div>

      {success ? (
        <div className="bg-green-900/20 border border-green-700 rounded-lg p-6 text-center">
          <svg
            className="mx-auto h-12 w-12 text-green-500 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
          <p className="text-green-400 text-lg font-semibold">Vote submitted successfully!</p>
          <p className="text-dark-text-muted mt-2">Thank you for participating</p>
        </div>
      ) : (
        <form onSubmit={handleVote}>
          <div className="space-y-3 mb-6">
            {poll.options && poll.options.map((option) => (
              <label
                key={option.id}
                className={`flex items-center p-4 rounded-lg border-2 cursor-pointer transition ${
                  selectedOption === option.id
                    ? 'border-primary-500 bg-primary-500/10'
                    : 'border-dark-border hover:border-primary-600 hover:bg-dark-bg'
                }`}
              >
                <input
                  type="radio"
                  name="poll-option"
                  value={option.id}
                  checked={selectedOption === option.id}
                  onChange={() => setSelectedOption(option.id)}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500"
                />
                <span className="ml-3 text-lg text-white">{option.text}</span>
                <span className="ml-auto text-dark-text-muted">{option.votes} votes</span>
              </label>
            ))}
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-900/20 border border-red-700 rounded-lg">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={voting || !selectedOption}
            className="w-full py-3 px-6 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition shadow-lg"
          >
            {voting ? 'Submitting...' : 'Submit Vote'}
          </button>

          <p className="text-xs text-dark-text-muted mt-4 text-center">
            Protected by reCAPTCHA v3 to prevent bot voting
          </p>
        </form>
      )}
    </div>
  );
}
