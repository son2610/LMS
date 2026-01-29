import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { courseService } from '../services/courseService';
import { progressService } from '../services/progressService';
import { commentService } from '../services/commentService';
import { ratingService } from '../services/ratingService';
import useAuthStore from '../store/authStore';

const LessonDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  
  const [lesson, setLesson] = useState(null);
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [completedLessonIds, setCompletedLessonIds] = useState([]);
  const [comments, setComments] = useState([]);
  const [activeTab, setActiveTab] = useState('info'); // 'info' or 'comments'
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [replyContent, setReplyContent] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  
  // Rating states
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedRating, setSelectedRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [userRating, setUserRating] = useState(null);
  const [ratingStats, setRatingStats] = useState({ average_rating: 0, total_ratings: 0 });
  const [submittingRating, setSubmittingRating] = useState(false);

  useEffect(() => {
    loadLessonData();
  }, [id]);

  const loadLessonData = async () => {
    try {
      setLoading(true);
      const lessonData = await courseService.getLessonById(id);
      
      // Load course context (for sidebar)
      const [courseData, allLessons, progressData, commentsData, stats] = await Promise.all([
        courseService.getCourseById(lessonData.course_id),
        courseService.getLessonsByCourseId(lessonData.course_id),
        progressService.getCourseProgress(lessonData.course_id),
        commentService.getCommentsByLessonId(id),
        ratingService.getRatingStats(id)
      ]);
      
      // Calculate locking status
      const completedIds = progressData.completed_lesson_ids || [];
      const idx = allLessons.findIndex(l => l.id === lessonData.id);
      
      // If not first lesson and previous lesson not completed -> Locked
      if (idx > 0 && !completedIds.includes(allLessons[idx-1].id)) {
          alert("Lesson is locked! Please complete previous lessons first.");
          navigate(`/courses/${lessonData.course_id}`);
          return;
      }
      
      setLesson(lessonData);
      setCourse(courseData);
      setLessons(allLessons);
      setCompletedLessonIds(completedIds);
      setComments(commentsData);
      setRatingStats(stats);
      
      // Load user's existing rating if any
      try {
        const myRating = await ratingService.getMyRating(id);
        if (myRating) {
          setUserRating(myRating.rating);
          setSelectedRating(myRating.rating);
        }
      } catch (e) {
        // User hasn't rated yet, that's fine
      }
    } catch (error) {
      console.error("Error loading lesson:", error);
    } finally {
      setLoading(false);
    }
  };

  const markComplete = async () => {
    if (completedLessonIds.includes(lesson.id)) return;
    
    // 1. Optimistic Update
    setCompletedLessonIds(prev => [...prev, lesson.id]);
    
    try {
      // 2. Call API
      const result = await progressService.markLessonComplete(lesson.course_id, lesson.id);
      
      // 3. Show rating modal ONLY if course is completed and user hasn't rated yet
      if (result.course_completed && !userRating) {
        setShowRatingModal(true);
      }
      
      // Show course completion message if applicable
      if (result.course_completed) {
        alert('🎉 Chúc mừng! Bạn đã hoàn thành khóa học này và nhận được 100 điểm thưởng!');
      }
    } catch (error) {
      console.error("Error marking complete:", error);
      // 4. Revert if failed
      setCompletedLessonIds(prev => prev.filter(id => id !== lesson.id));
      alert("Failed to save progress. Please try again.");
    }
  };
  
  const handleSubmitRating = async () => {
    if (selectedRating === 0) return;
    
    try {
      setSubmittingRating(true);
      await ratingService.submitRating(lesson.id, selectedRating);
      setUserRating(selectedRating);
      setShowRatingModal(false);
      
      // Refresh rating stats
      const stats = await ratingService.getRatingStats(lesson.id);
      setRatingStats(stats);
    } catch (error) {
      console.error("Error submitting rating:", error);
      alert("Failed to submit rating. Please try again.");
    } finally {
      setSubmittingRating(false);
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    
    try {
      // Optimistic add (optional) or wait. Let's wait to ensure ID exists.
      await commentService.createComment(lesson.id, newComment);
      // Re-fetch to get consistent tree structure and user data including avatar
      const updatedComments = await commentService.getCommentsByLessonId(id);
      setComments(updatedComments);
      setNewComment('');
    } catch (error) {
      console.error("Error posting comment:", error);
      alert("Failed to post comment");
    }
  };
  
  const handlePostReply = async (parentId) => {
      if (!replyContent.trim()) return;
      try {
          const addedReply = await commentService.createComment(lesson.id, replyContent, parentId);
          // Refresh comments to get nested structure updated or manually update local state
          // For simplicity, re-fetch or manual update. Let's manual update if possible, but tree structure is complex.
          // Re-fetching is safer for tree consistancy
          const updatedComments = await commentService.getCommentsByLessonId(id);
          setComments(updatedComments);
          setReplyingTo(null);
          setReplyContent('');
      } catch(error) {
          console.error("Error replying:", error);
      }
  }

  const handleDeleteComment = async (commentId) => {
      if(!window.confirm("Delete this comment?")) return;
      try {
          await commentService.deleteComment(commentId);
          // Optimistic remove (might need to handle nested removal logic if it was a parent)
          const updatedComments = await commentService.getCommentsByLessonId(id);
          setComments(updatedComments);
      } catch(error) {
          console.error("Error deleting comment:", error);
      }
  }

  // Extract YouTube ID
  const getEnsureEmbedUrl = (url) => {
      if (!url) return '';
      // Simple parse for v= VIDEO_ID
      const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
      const match = url.match(regExp);
      return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : null;
  };

  // Check if lesson is locked
  const isLessonLocked = (index) => {
      if (index === 0) return false; // First lesson always open
      const prevLessonId = lessons[index-1].id;
      return !completedLessonIds.includes(prevLessonId);
  };

  if (loading) return <div className="p-8 text-center text-white">Loading lesson...</div>;
  if (!lesson) return <div className="p-8 text-center text-white">Lesson not found</div>;

  const currentLessonIndex = lessons.findIndex(l => l.id === lesson.id);
  const prevLesson = lessons[currentLessonIndex - 1];
  const nextLesson = lessons[currentLessonIndex + 1];
  const embedUrl = getEnsureEmbedUrl(lesson.video_url);

  return (
    <div className="flex h-screen bg-gray-900 text-gray-100 overflow-hidden">
      
      {/* Rating Modal */}
      {showRatingModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">
            <h2 className="text-2xl font-bold text-center mb-2">Đánh giá bài học</h2>
            <p className="text-gray-400 text-center mb-6">Bạn thấy bài học này thế nào?</p>
            
            <div className="flex justify-center gap-2 mb-6">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setSelectedRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="focus:outline-none transform transition-transform hover:scale-110"
                >
                  <svg 
                    className={`w-12 h-12 transition-colors ${
                      star <= (hoverRating || selectedRating) 
                        ? 'text-yellow-400 fill-yellow-400' 
                        : 'text-gray-600 fill-gray-600'
                    }`}
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                </button>
              ))}
            </div>
            
            <div className="text-center text-gray-400 mb-6">
              {selectedRating === 0 && "Chọn số sao"}
              {selectedRating === 1 && "Rất tệ"}
              {selectedRating === 2 && "Tệ"}
              {selectedRating === 3 && "Bình thường"}
              {selectedRating === 4 && "Tốt"}
              {selectedRating === 5 && "Xuất sắc!"}
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={() => setShowRatingModal(false)}
                className="flex-1 py-3 px-4 rounded-lg border border-gray-600 text-gray-300 hover:bg-gray-700 transition-colors"
              >
                Để sau
              </button>
              <button
                onClick={handleSubmitRating}
                disabled={selectedRating === 0 || submittingRating}
                className="flex-1 py-3 px-4 rounded-lg bg-cta-600 hover:bg-cta-700 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {submittingRating ? "Đang gửi..." : "Gửi đánh giá"}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
         <div className="h-16 bg-gray-800 border-b border-gray-700 flex items-center px-6 justify-between flex-shrink-0">
             <div className="flex items-center gap-4">
                 <Link to={`/courses/${lesson.course_id}`} className="text-gray-400 hover:text-white">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                 </Link>
                 <h1 className="text-lg font-semibold truncate max-w-xl">{lesson.title}</h1>
                 
                 {/* Rating Display (Course Level) */}
                 {course?.total_ratings > 0 && (
                   <div className="flex items-center gap-1 ml-4 text-sm" title="Course Rating">
                     <svg className="w-4 h-4 text-yellow-400 fill-yellow-400" viewBox="0 0 24 24">
                       <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                     </svg>
                     <span className="text-yellow-400 font-medium">{course.average_rating}</span>
                     <span className="text-gray-500">({course.total_ratings})</span>
                   </div>
                 )}
             </div>
             <div>
                {/* User's rating indicator */}
                {userRating && (
                  <div className="flex items-center gap-1 text-sm text-gray-400">
                    <span>Đánh giá của bạn:</span>
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <svg 
                          key={star}
                          className={`w-4 h-4 ${star <= userRating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600 fill-gray-600'}`}
                          viewBox="0 0 24 24"
                        >
                          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                        </svg>
                      ))}
                    </div>
                  </div>
                )}
             </div>
         </div>

         <div className="flex-1 overflow-y-auto custom-scrollbar">
             {/* Video Player Container */}
             <div className="w-full bg-black aspect-video max-h-[70vh] flex items-center justify-center relative shadow-xl">
                 {embedUrl ? (
                     <iframe 
                        src={embedUrl} 
                        title={lesson.title}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                     ></iframe>
                 ) : (
                     <div className="text-center p-10 text-gray-500">
                         <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                         <p>No video available for this lesson</p>
                     </div>
                 )}
             </div>

             {/* Tabs & Content */}
             <div className="max-w-5xl mx-auto px-6 py-8">
                 <div className="flex border-b border-gray-700 mb-6">
                     <button 
                        onClick={() => setActiveTab('info')}
                        className={`pb-3 px-4 font-medium text-sm transition-colors relative ${activeTab === 'info' ? 'text-cta-400' : 'text-gray-400 hover:text-gray-200'}`}
                     >
                         Overview
                         {activeTab === 'info' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-cta-500"></div>}
                     </button>
                     <button 
                        onClick={() => setActiveTab('comments')}
                        className={`pb-3 px-4 font-medium text-sm transition-colors relative ${activeTab === 'comments' ? 'text-cta-400' : 'text-gray-400 hover:text-gray-200'}`}
                     >
                         Q&A ({comments.length})
                         {activeTab === 'comments' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-cta-500"></div>}
                     </button>
                 </div>

                 {activeTab === 'info' && (
                     <div className="prose prose-invert max-w-none">
                         <h2 className="text-2xl font-bold mb-4">{lesson.title}</h2>
                         {lesson.content ? (
                             <div dangerouslySetInnerHTML={{ __html: lesson.content }} />
                         ) : (
                             <p className="text-gray-500 italic">No description provided.</p>
                         )}
                     </div>
                 )}

                 {activeTab === 'comments' && (
                     <div className="max-w-3xl">
                         <form onSubmit={handlePostComment} className="mb-8 flex gap-4">
                             <img 
                                src={user?.avatar_url || user?.avatar || `https://ui-avatars.com/api/?name=${user?.name || 'User'}`} 
                                alt="Avatar" 
                                className="w-10 h-10 rounded-full" 
                             />
                             <div className="flex-1">
                                 <textarea 
                                    className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-sm focus:ring-1 focus:ring-cta-500 focus:outline-none transition-all"
                                    placeholder="Ask a question or share your thoughts..."
                                    rows="3"
                                    value={newComment}
                                    onChange={(e) => setNewComment(e.target.value)}
                                 ></textarea>
                                 <div className="flex justify-end mt-2">
                                     <button 
                                        type="submit"
                                        disabled={!newComment.trim()}
                                        className="bg-cta-600 hover:bg-cta-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                                     >
                                         Comment
                                     </button>
                                 </div>
                             </div>
                         </form>

                         <div className="space-y-6">
                             {comments.map(comment => (
                                 <CommentItem 
                                    key={comment.id} 
                                    comment={comment} 
                                    currentUser={user} 
                                    onReply={handlePostReply}
                                    onDelete={handleDeleteComment}
                                    replyingTo={replyingTo}
                                    setReplyingTo={setReplyingTo}
                                    replyContent={replyContent}
                                    setReplyContent={setReplyContent}
                                 />
                             ))}
                             {comments.length === 0 && (
                                 <div className="text-center py-10 text-gray-500">
                                     Be the first to comment!
                                 </div>
                             )}
                         </div>
                     </div>
                 )}
             </div>
         </div>
         
         {/* Footer Navigation */}
         <div className="h-16 bg-gray-800 border-t border-gray-700 flex items-center justify-between px-6 flex-shrink-0 z-20">
             <div>
                 {prevLesson && (
                     <button 
                        onClick={() => navigate(`/lessons/${prevLesson.id}`)}
                        className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
                     >
                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                         Previous Lesson
                     </button>
                 )}
             </div>
             
             {!completedLessonIds.includes(lesson.id) ? (
                 <button 
                    onClick={markComplete}
                    className="bg-cta-600 hover:bg-cta-700 text-white px-6 py-2 rounded-full font-bold shadow-lg shadow-cta-500/30 transition-all transform hover:scale-105"
                 >
                     Mark as Complete
                 </button>
             ) : (
                 <button 
                    disabled
                    className="flex items-center gap-2 bg-gray-700 text-gray-400 font-semibold px-6 py-2 rounded-full cursor-not-allowed"
                 >
                     <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                     Completed
                 </button>
             )}

             <div>
                 {nextLesson && !isLessonLocked(currentLessonIndex + 1) && (
                     <button 
                        onClick={() => navigate(`/lessons/${nextLesson.id}`)}
                        className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
                     >
                         Next Lesson
                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                     </button>
                 )}
             </div>
         </div>
      </div>

      {/* Sidebar: Course Content - Ensure visible on md screens */}
      <div className="w-80 bg-gray-900 border-l border-gray-800 flex flex-col hidden md:flex flex-shrink-0">
          <div className="p-4 border-b border-gray-800">
              <h3 className="font-bold text-gray-300 uppercase text-xs tracking-wider mb-2">Course Content</h3>
              <div className="text-sm font-semibold truncate text-white">{course?.title}</div>
          </div>
          
          <div className="flex-1 overflow-y-auto custom-scrollbar">
              {lessons.map((l, idx) => {
                  const isActive = l.id === lesson.id;
                  const isCompleted = completedLessonIds.includes(l.id);
                  const isLocked = isLessonLocked(idx);

                  return (
                      <div 
                        key={l.id}
                        onClick={() => !isLocked && navigate(`/lessons/${l.id}`)}
                        className={`group px-4 py-3 border-b border-gray-800 cursor-pointer transition-colors relative
                            ${isActive ? 'bg-gray-800' : 'hover:bg-gray-800/50'}
                            ${isLocked ? 'opacity-50 cursor-not-allowed' : ''}
                        `}
                      >
                          {isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-cta-500"></div>}
                          <div className="flex items-start gap-3">
                              <div className="mt-0.5">
                                  {isCompleted ? (
                                      <div className="w-5 h-5 rounded-full bg-green-500/20 text-green-500 flex items-center justify-center">
                                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                      </div>
                                  ) : isLocked ? (
                                      <div className="w-5 h-5 rounded-full bg-gray-700 flex items-center justify-center">
                                          <svg className="w-3 h-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                                      </div>
                                  ) : (
                                      <div className="w-5 h-5 rounded-full border-2 border-gray-600"></div>
                                  )}
                              </div>
                              <div>
                                  <div className={`text-sm font-medium ${isActive ? 'text-white' : 'text-gray-400 group-hover:text-gray-200'}`}>
                                      {idx + 1}. {l.title}
                                  </div>
                                  <div className="text-xs text-gray-600 mt-1">{l.duration ? `${l.duration} min` : '0 min'}</div>
                              </div>
                          </div>
                      </div>
                  );
              })}
          </div>
      </div>
    </div>
  );
};

// Comment Item Subcomponent
const CommentItem = ({ 
    comment, 
    currentUser, 
    onReply, 
    onDelete, 
    replyingTo, 
    setReplyingTo, 
    replyContent, 
    setReplyContent,
    depth = 0,
    rootId = null
}) => {
    const isReplying = replyingTo === comment.id;
    const canDelete = currentUser?.id === comment.user_id || currentUser?.role === 'admin';

    // Helper for avatar
    const getAvatar = (u) => u?.avatar_url || u?.avatar || `https://ui-avatars.com/api/?name=${u?.name || 'User'}`;

    return (
        <div className="flex gap-4">
            <img 
                src={getAvatar(comment.user)} 
                alt={comment.user.name} 
                className="w-10 h-10 rounded-full bg-gray-700"
            />
            <div className="flex-1">
                <div className="bg-gray-800 rounded-lg p-4 relative group">
                     {canDelete && (
                         <button 
                            onClick={() => onDelete(comment.id)} 
                            className="absolute top-2 right-2 text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                         >
                             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                         </button>
                     )}
                     <div className="flex items-center gap-2 mb-1">
                         <span className="font-semibold text-sm text-white">{comment.user.name}</span>
                         <span className="text-xs text-gray-500">{new Date(comment.created_at).toLocaleDateString()}</span>
                     </div>
                     <p className="text-gray-300 text-sm whitespace-pre-wrap">{comment.content}</p>
                </div>
                
                <div className="mt-1 ml-1">
                     <button 
                        onClick={() => {
                            setReplyingTo(isReplying ? null : comment.id);
                            if (!isReplying) {
                                // If replying to a sub-comment (depth > 0), tag the user
                                if (depth > 0) {
                                    setReplyContent(`@${comment.user.name} `);
                                } else {
                                    setReplyContent('');
                                }
                            }
                        }}
                        className="text-xs font-semibold text-gray-500 hover:text-gray-300"
                     >
                         Reply
                     </button>
                </div>

                {isReplying && (
                    <div className="mt-2 flex gap-3">
                         <div className="w-8 h-8 rounded-full bg-gray-700 flex-shrink-0"></div>
                         <div className="flex-1">
                              <textarea 
                                 className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-sm focus:ring-1 focus:ring-cta-500 focus:outline-none"
                                 placeholder="Write a reply..."
                                 rows="2"
                                 value={replyContent}
                                 onChange={(e) => setReplyContent(e.target.value)}
                                 autoFocus
                             ></textarea>
                             <div className="flex justify-end gap-2 mt-1">
                                 <button 
                                    onClick={() => setReplyingTo(null)}
                                    className="text-xs text-gray-400 hover:text-white px-2 py-1"
                                 >
                                     Cancel
                                 </button>
                                 <button 
                                    onClick={() => {
                                         // Flattening Logic:
                                         // If depth == 0 (Root), reply to this comment (ID)
                                         // If depth > 0 (Child), reply to the Root Parent (rootId)
                                         const targetId = depth === 0 ? comment.id : rootId;
                                         onReply(targetId);
                                     }}
                                    disabled={!replyContent.trim()}
                                    className="bg-cta-600 hover:bg-cta-700 text-white text-xs px-3 py-1 rounded"
                                 >
                                     Reply
                                 </button>
                             </div>
                         </div>
                    </div>
                )}

                {/* Nested Replies */}
                {comment.replies && comment.replies.length > 0 && (
                    <div className="mt-4 space-y-4">
                        {comment.replies.map(reply => (
                            <CommentItem 
                                key={reply.id} 
                                comment={reply} 
                                currentUser={currentUser}
                                onReply={onReply}
                                onDelete={onDelete}
                                replyingTo={replyingTo}
                                setReplyingTo={setReplyingTo}
                                replyContent={replyContent}
                                setReplyContent={setReplyContent}
                                depth={depth + 1}
                                rootId={depth === 0 ? comment.id : rootId}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default LessonDetail;
