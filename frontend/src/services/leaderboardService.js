import api from '../utils/api';

export const leaderboardService = {
  getLeaderboard: async () => {
    const response = await api.get('/leaderboard/');
    return response.data;
  }
};
