import React, { useEffect, useState } from 'react';
import { leaderboardService } from '../services/leaderboardService';

const Leaderboard = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const result = await leaderboardService.getLeaderboard();
        setData(result);
      } catch (error) {
        console.error("Failed to fetch leaderboard", error);
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
  }, []);

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-center text-gray-800">🏆 Leaderboard</h1>
      
      <div className="bg-white rounded-lg shadow-lg overflow-hidden border border-gray-200">
         <div className="bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-4">
             <div className="grid grid-cols-12 gap-4 text-white font-bold text-sm uppercase tracking-wider">
                 <div className="col-span-2 text-center">Rank</div>
                 <div className="col-span-6">User</div>
                 <div className="col-span-2 text-center">Points</div>
                 <div className="col-span-2 text-center">Lessons</div>
             </div>
         </div>
         
         {loading ? (
             <div className="p-8 text-center text-gray-500">Loading ranking...</div>
         ) : (
             <div className="divide-y divide-gray-100">
                 {data.length === 0 ? (
                     <div className="p-8 text-center text-gray-500">No active users yet. Start learning to earn points!</div>
                 ) : (
                     data.map((user, index) => (
                         <div key={index} className="grid grid-cols-12 gap-4 px-6 py-4 items-center hover:bg-gray-50 transition duration-150">
                             <div className="col-span-2 text-center flex justify-center">
                                 {index < 3 ? (
                                     <span className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-white shadow-md
                                        ${index === 0 ? 'bg-yellow-400' : index === 1 ? 'bg-gray-400' : 'bg-orange-400'}`}>
                                        {index + 1}
                                     </span>
                                 ) : (
                                     <span className="text-gray-500 font-semibold text-lg">#{index + 1}</span>
                                 )}
                             </div>
                             <div className="col-span-6 flex items-center">
                                 {user.avatar ? (
                                     <img src={user.avatar} className="w-10 h-10 rounded-full mr-3 border-2 border-white shadow-sm" />
                                 ) : (
                                     <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-500 flex items-center justify-center font-bold mr-3">
                                         {user.name?.charAt(0) || 'U'}
                                     </div>
                                 )}
                                 <span className="font-semibold text-gray-700">{user.name || 'Unknown User'}</span>
                             </div>
                             <div className="col-span-2 text-center font-bold text-indigo-600 text-lg">
                                 {user.points}
                             </div>
                             <div className="col-span-2 text-center text-gray-500">
                                 {user.lessons_completed}
                             </div>
                         </div>
                     ))
                 )}
             </div>
         )}
      </div>
    </div>
  );
};

export default Leaderboard;
