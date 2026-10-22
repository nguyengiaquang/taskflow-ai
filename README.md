# Task & Time Management Backend API (with RAG Module)

Hệ thống Backend REST API phục vụ ứng dụng Quản lý công việc (Task Management), Theo dõi thời gian (Time Tracking), Quản lý Ghi chú cấu trúc Block (Task Notes) và **Module RAG (Retrieval-Augmented Generation)** tích hợp Vector Database và Google Gemini Embedding (`text-embedding-004`).

---

## 🛠️ Công nghệ sử dụng
- **Ngôn ngữ**: Node.js & TypeScript
- **Framework**: Express.js
- **Cơ sở dữ liệu**: PostgreSQL
- **ORM**: Prisma ORM
- **AI & Vector Embedding**: Google Gemini SDK (`@google/generative-ai`), model `text-embedding-004` (768 chiều vector)
- **Vector Search**: Cosine Similarity Engine với bộ lọc phạm vi (Scope Filter: All / Group / Tag / Task)
- **Validation**: Zod
- **Logger**: Morgan
- **Bảo mật & CORS**: CORS middleware

---

## 📁 Cấu trúc thư mục

```
d:/Project/TTTN/
├── prisma/
│   ├── schema.prisma            # Database Schema (Groups, Tags, Tasks, Notes, TimeLogs, DocumentChunks, UserSettings)
│   └── seed.ts                  # Mock data seed vào PostgreSQL
├── src/
│   ├── config/
│   │   └── prisma.ts            # Prisma Client singleton
│   ├── rag/                     # Module RAG (Retrieval-Augmented Generation)
│   │   ├── rag.types.ts         # Types, Interfaces cho RAG
│   │   ├── chunking.service.ts  # Tách đoạn 300-500 từ, sentence-boundary aware, block parser
│   │   ├── embedding.service.ts # Gemini text-embedding-004 API + Smart Fallback
│   │   ├── vectorStore.service.ts # Cosine Similarity Engine & Scope Filter
│   │   └── rag.service.ts       # Điều phối Indexing & Retrieval
│   ├── controllers/             # HTTP Controllers
│   │   ├── group.controller.ts
│   │   ├── tag.controller.ts
│   │   ├── task.controller.ts   # CRUD Task + Time Tracking + Notes
│   │   ├── note.controller.ts
│   │   ├── timeLog.controller.ts
│   │   ├── userSettings.controller.ts
│   │   └── rag.controller.ts    # RAG Search & Indexing endpoints
│   ├── services/                # Nghiệp vụ kinh doanh (Business Logic)
│   ├── routes/                  # Định tuyến REST API
│   │   ├── rag.routes.ts        # Routes cho module RAG
│   │   └── ...
│   ├── middlewares/             # Error Handler & Zod Validator
│   ├── schemas/                 # Zod validation schemas
│   ├── utils/                   # ApiError, ApiResponse, paramParser
│   ├── app.ts                   # Express app setup
│   └── server.ts                # Server startup & Graceful shutdown
├── test-endpoints.ts            # Kiểm thử Time Tracking & Task Notes
├── test-rag.ts                  # Kiểm thử toàn diện Module RAG
└── package.json
```

---

## 🚀 Hướng dẫn cài đặt & khởi chạy

### 1. Cài đặt dependencies
```bash
npm install
```

### 2. Thiết lập cơ sở dữ liệu
Cấu hình chuỗi kết nối PostgreSQL trong `.env`:
```env
DATABASE_URL="postgresql://postgres:123456@localhost:5432/tttn_task_db?schema=public"
PORT=5000
NODE_ENV=development
CLIENT_URL="http://localhost:3000"
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
```

Đồng bộ schema và gieo dữ liệu mẫu:
```bash
# Đồng bộ schema vào PostgreSQL (tạo bảng document_chunks)
npm run prisma:push

# Gieo dữ liệu mẫu ban đầu
npm run prisma:seed
```

### 3. Chạy Server
```bash
# Development mode (Hot-reload với tsx watch)
npm run dev

# Production build & start
npm run build
npm start
```

### 4. Chạy kiểm thử tự động
```bash
# Kiểm thử Time Tracking & Task Notes
npm run test:api

# Kiểm thử Module RAG (Chunking, Embedding, Cosine Search, Re-indexing)
npm run test:rag
```

---

## 🧠 Chi tiết Module RAG (Retrieval-Augmented Generation)

### 1. Bảng dữ liệu Vector (`DocumentChunks`)
Bảng `document_chunks` trong PostgreSQL lưu trữ các vector embedding và metadata:
- `id`: Int autoincrement
- `task_id`: Khóa ngoại tham chiếu `Task`
- `tag_id`: Metadata nhãn công việc
- `group_id`: Metadata nhóm công việc
- `task_title`: Tiêu đề task snapshot để tăng ngữ cảnh
- `content_chunk`: Nội dung đoạn trích xuất (~300-500 từ)
- `embedding`: Vector Float[] (768 chiều tương ứng `text-embedding-004`)
- `created_at`: Thời gian tạo

### 2. Logic Chunking & Indexing
- **Trích xuất văn bản**: Tự động hợp nhất cả chuỗi văn bản thô `content_text` và các cấu trúc khối `content_json` (Editor.js, Tiptap blocks như paragraph, heading, list items).
- **Tách đoạn (Chunking)**: Phân rã văn bản theo ranh giới câu và đoạn văn tự nhiên thành các chunks từ **300 - 500 từ**, có độ chồng lấp nhẹ (overlap ~ 40 từ) để duy trì sự liền mạch ngữ nghĩa.
- **Tạo Vector Embedding**: Gọi Google Gemini `text-embedding-004` để biến đổi các chunks thành Vector 768 chiều.
- **Tự động kích hoạt & Reset cờ RAG**:
  - Khi người dùng chỉnh sửa Note qua `PUT /api/tasks/:id/note`: Tự động kích hoạt `is_indexed = false`.
  - Khi chạy Indexing: Lưu vector vào `DocumentChunks` và đánh dấu `is_indexed = true`.

### 3. Search Engine (Truy vấn tương đồng)
- Chuyển đổi câu hỏi (Query) thành Vector 768 chiều.
- Lọc theo **Scope**:
  - `all`: Tìm kiếm trong toàn bộ cơ sở dữ liệu.
  - `tag`: Chỉ tìm kiếm trong các ghi chú thuộc `tag_id` cụ thể.
  - `group`: Chỉ tìm kiếm trong các ghi chú thuộc `group_id` cụ thể.
  - `task`: Chỉ tìm kiếm trong các ghi chú thuộc `task_id` cụ thể.
- Tính điểm **Cosine Similarity**:
  $$\text{Cosine Similarity} = \frac{A \cdot B}{\|A\| \|B\|}$$
- Trả về Top 3 - 5 Chunks có điểm tương đồng cao nhất kèm trích đoạn và điểm số tương quan.

---

## 📡 Danh sách API Endpoints Module RAG

| Phương thức | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `POST` | `/api/rag/search` | Tìm kiếm tương đồng ngữ nghĩa bằng câu hỏi tự nhiên kèm Scope Filter. |
| `POST` | `/api/rag/index-task/:taskId` | Lập chỉ mục Vector cho ghi chú của một task cụ thể. |
| `POST` | `/api/rag/index-pending` | Quét và lập chỉ mục tự động cho toàn bộ các ghi chú đang có cờ `is_indexed = false`. |
| `GET` | `/api/rag/status` | Xem thống kê số lượng vector chunks, số notes đã indexed vs pending. |

### Ví dụ Request & Response API RAG:

#### 1. Tìm kiếm tương đồng ngữ nghĩa:
`POST /api/rag/search`
```json
{
  "query": "Database Schema quan hệ 1-N Prisma PostgreSQL",
  "scope_filter": {
    "scope": "all"
  },
  "top_k": 3
}
```

**Response:**
```json
{
  "success": true,
  "message": "Truy vấn tương đồng ngữ nghĩa thành công",
  "data": {
    "query": "Database Schema quan hệ 1-N Prisma PostgreSQL",
    "scope_filter": { "scope": "all" },
    "top_k": 3,
    "total_chunks_matched": 2,
    "results": [
      {
        "id": 1,
        "task_id": 6,
        "tag_id": 9,
        "group_id": 5,
        "task_title": "Thiết kế Database Schema PostgreSQL & cấu hình Prisma ORM",
        "content_chunk": "[Công việc: Thiết kế Database Schema PostgreSQL & cấu hình Prisma ORM] [Nhãn: PostgreSQL & Prisma] ...",
        "similarity_score": 0.2178,
        "created_at": "2026-10-21T16:02:50.000Z"
      }
    ]
  }
}
```

#### 2. Lọc phạm vi theo Tag ID:
`POST /api/rag/search`
```json
{
  "query": "Thiết kế API REST Express",
  "scope_filter": {
    "scope": "tag",
    "tag_id": 6
  },
  "top_k": 3
}
```

#### 3. Kiểm tra trạng thái RAG:
`GET /api/rag/status`
```json
{
  "success": true,
  "message": "Lấy trạng thái module RAG thành công",
  "data": {
    "vector_database": {
      "total_chunks": 3,
      "embedding_model": "text-embedding-004",
      "embedding_dimension": 768
    },
    "notes_status": {
      "total_notes": 3,
      "indexed_notes": 3,
      "pending_notes": 0
    }
  }
}
```
