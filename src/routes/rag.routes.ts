import { Router } from 'express';
import { RagController } from '../controllers/rag.controller';
import { validate } from '../middlewares/validate';
import { searchRagSchema, indexTaskParamSchema, chatRagSchema } from '../schemas/rag.schema';

const router = Router();

// GET /api/rag/status - Xem trạng thái thống kê RAG và Vector Store
router.get('/status', RagController.getStatus);

// POST /api/rag/search - Truy vấn các đoạn tương đồng ngữ nghĩa (Cosine Similarity)
router.post('/search', validate(searchRagSchema), RagController.search);

// POST /api/rag/chat - Hỏi đáp thông minh cùng AI kết hợp ngữ cảnh ghi chú
router.post('/chat', validate(chatRagSchema), RagController.chat);

// POST /api/rag/index-task/:taskId - Lập chỉ mục Vector cho ghi chú của 1 task
router.post('/index-task/:taskId', validate(indexTaskParamSchema), RagController.indexTask);

// POST /api/rag/index-pending - Quét và lập chỉ mục cho toàn bộ ghi chú có is_indexed = false
router.post('/index-pending', RagController.indexPending);

export default router;
