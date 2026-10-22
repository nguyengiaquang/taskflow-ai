"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const rag_controller_1 = require("../controllers/rag.controller");
const validate_1 = require("../middlewares/validate");
const rag_schema_1 = require("../schemas/rag.schema");
const router = (0, express_1.Router)();
// GET /api/rag/status - Xem trạng thái thống kê RAG và Vector Store
router.get('/status', rag_controller_1.RagController.getStatus);
// POST /api/rag/search - Truy vấn các đoạn tương đồng ngữ nghĩa (Cosine Similarity)
router.post('/search', (0, validate_1.validate)(rag_schema_1.searchRagSchema), rag_controller_1.RagController.search);
// POST /api/rag/index-task/:taskId - Lập chỉ mục Vector cho ghi chú của 1 task
router.post('/index-task/:taskId', (0, validate_1.validate)(rag_schema_1.indexTaskParamSchema), rag_controller_1.RagController.indexTask);
// POST /api/rag/index-pending - Quét và lập chỉ mục cho toàn bộ ghi chú có is_indexed = false
router.post('/index-pending', rag_controller_1.RagController.indexPending);
exports.default = router;
