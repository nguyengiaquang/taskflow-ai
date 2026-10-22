"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RagController = void 0;
const rag_service_1 = require("../rag/rag.service");
const apiResponse_1 = require("../utils/apiResponse");
const paramParser_1 = require("../utils/paramParser");
class RagController {
    /**
     * POST /api/rag/search
     * Tìm kiếm các đoạn chunks có độ tương đồng cao nhất
     */
    static async search(req, res, next) {
        try {
            const { query, scope_filter, top_k } = req.body;
            const results = await rag_service_1.RagService.searchRelevantChunks(query, scope_filter, top_k || 5);
            return apiResponse_1.ApiResponse.success(res, results, 'Truy vấn tương đồng ngữ nghĩa thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    /**
     * POST /api/rag/index-task/:taskId
     * Lập chỉ mục Vector cho 1 task cụ thể
     */
    static async indexTask(req, res, next) {
        try {
            const taskId = (0, paramParser_1.parseId)(req.params.taskId);
            const result = await rag_service_1.RagService.indexTaskNote(taskId);
            return apiResponse_1.ApiResponse.success(res, result, result.message);
        }
        catch (error) {
            return next(error);
        }
    }
    /**
     * POST /api/rag/index-pending
     * Lập chỉ mục cho tất cả các note đang chờ (is_indexed = false)
     */
    static async indexPending(_req, res, next) {
        try {
            const result = await rag_service_1.RagService.indexAllPendingNotes();
            return apiResponse_1.ApiResponse.success(res, result, `Đã lập chỉ mục xong cho ${result.successfully_indexed_notes}/${result.total_pending_notes} ghi chú`);
        }
        catch (error) {
            return next(error);
        }
    }
    /**
     * GET /api/rag/status
     * Xem thống kê Vector Database và RAG
     */
    static async getStatus(_req, res, next) {
        try {
            const stats = await rag_service_1.RagService.getRagStatus();
            return apiResponse_1.ApiResponse.success(res, stats, 'Lấy trạng thái module RAG thành công');
        }
        catch (error) {
            return next(error);
        }
    }
}
exports.RagController = RagController;
