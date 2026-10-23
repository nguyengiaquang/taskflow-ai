import { Request, Response, NextFunction } from 'express';
import { RagService } from '../rag/rag.service';
import { ApiResponse } from '../utils/apiResponse';
import { parseId } from '../utils/paramParser';

export class RagController {
  /**
   * POST /api/rag/search
   * Tìm kiếm các đoạn chunks có độ tương đồng cao nhất
   */
  static async search(req: Request, res: Response, next: NextFunction) {
    try {
      const { query, scope_filter, top_k } = req.body;
      const results = await RagService.searchRelevantChunks(
        query,
        scope_filter,
        top_k || 5,
        req.user?.id
      );
      return ApiResponse.success(res, results, 'Truy vấn tương đồng ngữ nghĩa thành công');
    } catch (error) {
      return next(error);
    }
  }

  /**
   * POST /api/rag/chat
   * Trò chuyện và nhận câu trả lời AI từ Gemini kết hợp ngữ cảnh RAG
   */
  static async chat(req: Request, res: Response, next: NextFunction) {
    try {
      const { query, scope_filter, history } = req.body;
      const result = await RagService.chatWithAi(query, scope_filter, history, req.user?.id);
      return ApiResponse.success(res, result, 'Trợ lý AI đã trả lời thành công');
    } catch (error) {
      return next(error);
    }
  }

  /**
   * POST /api/rag/index-task/:taskId
   * Lập chỉ mục Vector cho 1 task cụ thể
   */
  static async indexTask(req: Request, res: Response, next: NextFunction) {
    try {
      const taskId = parseId(req.params.taskId);
      const result = await RagService.indexTaskNote(taskId);
      return ApiResponse.success(res, result, result.message);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * POST /api/rag/index-pending
   * Lập chỉ mục cho tất cả các note đang chờ (is_indexed = false)
   */
  static async indexPending(_req: Request, res: Response, next: NextFunction) {
    try {
      const result = await RagService.indexAllPendingNotes();
      return ApiResponse.success(
        res,
        result,
        `Đã lập chỉ mục xong cho ${result.successfully_indexed_notes}/${result.total_pending_notes} ghi chú`
      );
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/rag/status
   * Xem thống kê Vector Database và RAG
   */
  static async getStatus(_req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await RagService.getRagStatus();
      return ApiResponse.success(res, stats, 'Lấy trạng thái module RAG thành công');
    } catch (error) {
      return next(error);
    }
  }
}
