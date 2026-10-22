"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TagController = void 0;
const tag_service_1 = require("../services/tag.service");
const apiResponse_1 = require("../utils/apiResponse");
const paramParser_1 = require("../utils/paramParser");
class TagController {
    static async getAllTags(req, res, next) {
        try {
            const groupId = req.query.group_id ? parseInt(req.query.group_id, 10) : undefined;
            const tags = await tag_service_1.TagService.getAllTags(groupId);
            return apiResponse_1.ApiResponse.success(res, tags, 'Lấy danh sách nhãn thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async getTagById(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            const tag = await tag_service_1.TagService.getTagById(id);
            return apiResponse_1.ApiResponse.success(res, tag, 'Lấy thông tin nhãn thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async createTag(req, res, next) {
        try {
            const newTag = await tag_service_1.TagService.createTag(req.body);
            return apiResponse_1.ApiResponse.created(res, newTag, 'Tạo nhãn mới thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async updateTag(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            const updatedTag = await tag_service_1.TagService.updateTag(id, req.body);
            return apiResponse_1.ApiResponse.success(res, updatedTag, 'Cập nhật nhãn thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async deleteTag(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            await tag_service_1.TagService.deleteTag(id);
            return apiResponse_1.ApiResponse.success(res, null, 'Xóa nhãn thành công');
        }
        catch (error) {
            return next(error);
        }
    }
}
exports.TagController = TagController;
