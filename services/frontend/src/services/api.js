import axios from 'axios';

const POLL_API_URL = process.env.REACT_APP_POLL_API_URL || 'http://localhost:3001';
const ADMIN_API_URL = process.env.REACT_APP_ADMIN_API_URL || 'http://localhost:3002';

// Poll API Client
const pollApi = axios.create({
  baseURL: `${POLL_API_URL}/api/polls`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Admin API Client
const adminApi = axios.create({
  baseURL: `${ADMIN_API_URL}/api/admin`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Poll API Methods
export const pollService = {
  getCurrentPoll: async () => {
    const response = await pollApi.get('/current');
    return response.data;
  },

  getPollHistory: async () => {
    const response = await pollApi.get('/history');
    return response.data;
  },

  submitVote: async (pollId, optionId, recaptchaToken) => {
    const response = await pollApi.post('/vote', {
      pollId,
      optionId,
      recaptchaToken,
    });
    return response.data;
  },
};

// Admin API Methods
export const adminService = {
  login: async (adminSecret) => {
    const response = await adminApi.post('/login', {}, {
      headers: {
        'x-admin-secret': adminSecret,
      },
    });
    return response.data;
  },

  verify2FA: async (adminSecret, token) => {
    const response = await adminApi.post('/verify-2fa', { token }, {
      headers: {
        'x-admin-secret': adminSecret,
      },
    });
    return response.data;
  },

  setup2FA: async (adminSecret) => {
    const response = await adminApi.post('/setup-2fa', {}, {
      headers: {
        'x-admin-secret': adminSecret,
      },
    });
    return response.data;
  },

  confirm2FASetup: async (adminSecret, token, secret, backupCodes) => {
    const response = await adminApi.post('/confirm-2fa-setup',
      { token, secret, backupCodes },
      {
        headers: {
          'x-admin-secret': adminSecret,
        },
      }
    );
    return response.data;
  },

  getAllPolls: async (adminSecret) => {
    const response = await adminApi.get('/polls', {
      headers: {
        'x-admin-secret': adminSecret,
      },
    });
    return response.data;
  },

  createPoll: async (adminSecret, pollData) => {
    const response = await adminApi.post('/polls', pollData, {
      headers: {
        'x-admin-secret': adminSecret,
      },
    });
    return response.data;
  },

  updatePoll: async (adminSecret, pollId, pollData) => {
    const response = await adminApi.put(`/polls/${pollId}`, pollData, {
      headers: {
        'x-admin-secret': adminSecret,
      },
    });
    return response.data;
  },

  deletePoll: async (adminSecret, pollId) => {
    const response = await adminApi.delete(`/polls/${pollId}`, {
      headers: {
        'x-admin-secret': adminSecret,
      },
    });
    return response.data;
  },
};
