"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseId = void 0;
/**
 * Parse route param id an toàn cho Express 5 (hỗ trợ cả string và string[])
 */
const parseId = (param) => {
    if (!param)
        return 0;
    const val = Array.isArray(param) ? param[0] : param;
    return parseInt(val, 10);
};
exports.parseId = parseId;
