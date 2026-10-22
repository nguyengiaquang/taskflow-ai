"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GroupController = void 0;
const group_service_1 = require("../services/group.service");
const apiResponse_1 = require("../utils/apiResponse");
const paramParser_1 = require("../utils/paramParser");
class GroupController {
    static async getAllGroups(_req, res, next) {
        try {
            const groups = await group_service_1.GroupService.getAllGroups();
            return apiResponse_1.ApiResponse.success(res, groups, 'Lấy danh sách nhóm thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async getGroupById(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            const group = await group_service_1.GroupService.getGroupById(id);
            return apiResponse_1.ApiResponse.success(res, group, 'Lấy thông tin nhóm thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async createGroup(req, res, next) {
        try {
            const newGroup = await group_service_1.GroupService.createGroup(req.body);
            return apiResponse_1.ApiResponse.created(res, newGroup, 'Tạo nhóm mới thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async updateGroup(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            const updatedGroup = await group_service_1.GroupService.updateGroup(id, req.body);
            return apiResponse_1.ApiResponse.success(res, updatedGroup, 'Cập nhật nhóm thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async deleteGroup(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            await group_service_1.GroupService.deleteGroup(id);
            return apiResponse_1.ApiResponse.success(res, null, 'Xóa nhóm thành công');
        }
        catch (error) {
            return next(error);
        }
    }
}
exports.GroupController = GroupController;
