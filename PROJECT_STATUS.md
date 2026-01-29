# LMS Project Status Report

**Date:** 2026-01-28
**Status:** Alpha Release (Active/Inactive Status & Admin Enhancements)

## 1. Implemented Features

### Authentication & Security

- **Lark OAuth2 Integration**: Seamless login using Lark/Feishu accounts.
- **Unified Callback Handler**: Single endpoint (`/api/auth/lark/callback`) handles both Event Verification (POST) and User Login (GET).
- **Role-Based Access Control (RBAC)**:
  - [user](file:///d:/Lark/LMS_webapp_python/lms-project/backend/app/routers/admin_users.py#21-42): Default role for new sign-ups.
  - [admin](file:///d:/Lark/LMS_webapp_python/lms-project/backend/make_admin.py#6-30): Elevated privileges (manually assigned or via Dev Login).
- **Security**: JWT-based session management, environment variable protection for secrets.
- **Access Control**:
  - **Account Deactivation**: Admins can now Deactivate/Activate users.
  - **Inactive User Enforcement**: API middleware blocks access to learning content for deactivated users.

### Course Management

- **Courses**: Browse, Search, View Details.
- **Lessons**: Structured content delivery within courses.
- **Course Ratings**: Consistent aggregated rating display across Course List and Lesson View.
- **Admin Dashboard**:
  - Real-time statistics (Users, Active/Inactive, Enrollments).
  - User management table with status toggle.

### Gamification & Progress

- **Progress Tracking**: System tracks completed lessons per user.
- **Leaderboard**: Global ranking based on user progress/score.

### User Interface

- **Modern Design**: Responsive UI built with TailwindCSS.
- **Polished UX**: Smooth transitions, loading states, and error handling.
- **Status Badges**: Visual indicators for Active/Inactive status on Profile and Dashboard.

## 2. Critical Configuration Notes (Lark Console)

To ensure the application runs correctly, the **Lark Developer Console** must be configured exactly as follows:

| Setting Section         | Field Name    | Value                                                       |
| :---------------------- | :------------ | :---------------------------------------------------------- |
| **Event Subscriptions** | Request URL   | `https://son-blue.tail639b4a.ts.net/api/auth/lark/callback` |
| **Security Settings**   | Redirect URLs | `https://son-blue.tail639b4a.ts.net/api/auth/lark/callback` |

> **Important**: Both fields use the SAME URL, but they are in DIFFERENT sections of the console. Both must be set.

## 3. Known Issues & Workarounds

- **Terminal Logs**: `uvicorn` logs may not appear in some VSCode terminals. Use file-based logging (`backend/debug_auth.log`) if debugging is needed again.
- **Dev Login**: A "Bypass" button exists on the login page for local development without internet/Lark access.

## 4. Next Steps

- Notification System (Lark Bot)
- Media Uploads (Video/Images)
- Docker Deployment

## 5. Video Learning Phase (Latest Update: 2026-01-27)

### Core Features (Video & Learn)

- **Video Player**: Tích hợp YouTube Embed với giao diện responsive.
- **Sequential Unlocking**:
  - Bài học kế tiếp chỉ mở khóa khi bài trước đó hoàn thành.
  - Sidebar trực quan hóa trạng thái: 🟢 Completed, ⚪ Available, ⚫ Locked.
- **Optimistic Progress**: Nút "Mark as Complete" phản hồi tức thì, tự động sync với backend.
  - **Fix**: Sửa lỗi crash server khi đánh dấu hoàn thành lần đầu (vấn đề `NoneType` khi cộng điểm).

### Interactive Comment System

- **Nested Comments**: Hỗ trợ trả lời bình luận (Reply).
- **Flattened UI**:
  - Giới hạn hiển thị tối đa **2 cấp** (Root -> Reply).
  - Các reply cấp sâu hơn sẽ được đưa về cấp 2 và gắn thẻ `@User` (như Facebook/Instagram) để giữ giao diện gọn gàng.
- **Real-time UX**: Comment mới xuất hiện ngay lập tức mà không cần reload trang.

### Infrastructure & Deployment Improvements

- **Ngrok Support**:
  - Cấu hình lại `.env` Frontend/Backend để hỗ trợ chạy qua Ngrok public URL.
  - Hỗ trợ biến môi trường `VITE_API_URL` động, loại bỏ hardcode `localhost`.
- **CORS & Security**:
  - Backend cho phép `allow_origins=["*"]` để hỗ trợ linh hoạt giữa Localhost, Tailscale và Ngrok.
  - Sửa lỗi `Redirect URI` thừa dấu gạch chéo (`//`) gây lỗi 20029 trên Lark.
- **Python 3.13 Compatibility**:
  - Nâng cấp `SQLAlchemy` lên phiên bản `2.0.46` để khắc phục lỗi khởi động `AssertionError`.
  - Bổ sung thư viện `passlib[bcrypt]` bị thiếu.

### Known Issues & Fixed Bugs

- [x] **White Screen**: Đã sửa lỗi màn hình trắng do import sai.
- [x] **Login Loop**: Đã sửa lỗi vòng lặp đăng nhập trên thiết bị iOS/Safari.
- [x] **Backend Crash**: Đã sửa lỗi crash khi khởi động do không tương thích phiên bản Python.
- [x] **Network Error**: Đã sửa lỗi frontend không gọi được backend trên mạng LAN/Ngrok do hardcode URL.

## 6. Active/Inactive Status & Admin Enhancements (Latest Update: 2026-01-28)

### Core Features

- **User Status Management**:
  - [Backend] New dependency `get_active_user` enforces access control.
  - [Frontend] "Account Deactivated" full-screen error UI in `Courses.jsx`.
  - [Frontend] `Home.jsx` auto-syncs profile data to update status badge.
  - [Frontend] `Profile.jsx` displays Active/Inactive badge.

### UX Improvements

- **Course Rating Consistency**:
  - Fixed discrepancy where Lesson View showed lesson-specific rating in the header. Now displays Course Average like the main list.
- **Admin Dashboard**:
  - Replaced dummy data with real API calls for Dashboard stats and User list.
- **Bug Fixes**:
  - Fixed Backend Startup Error (`sqlalchemy` compatibility).
  - Fixed Frontend White Screen crashes.
  - Fixed Lint errors.

### Infrastructure

- **Stability**: Backend fixed for Python 3.13 compatibility context.

---

**Next Actions**:

- Triển khai thông báo qua Lark Bot khi có Comment mới.
- Tối ưu hóa Database Query cho danh sách bài học lớn.
