"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const group_routes_1 = __importDefault(require("./group.routes"));
const tag_routes_1 = __importDefault(require("./tag.routes"));
const task_routes_1 = __importDefault(require("./task.routes"));
const note_routes_1 = __importDefault(require("./note.routes"));
const timeLog_routes_1 = __importDefault(require("./timeLog.routes"));
const userSettings_routes_1 = __importDefault(require("./userSettings.routes"));
const rag_routes_1 = __importDefault(require("./rag.routes"));
const router = (0, express_1.Router)();
// Gắn các routes nghiệp vụ
router.use('/groups', group_routes_1.default);
router.use('/tags', tag_routes_1.default);
router.use('/tasks', task_routes_1.default);
router.use('/notes', note_routes_1.default);
router.use('/time-logs', timeLog_routes_1.default);
router.use('/settings', userSettings_routes_1.default);
router.use('/rag', rag_routes_1.default);
exports.default = router;
