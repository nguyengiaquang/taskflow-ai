"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateUserSettingsSchema = void 0;
const zod_1 = require("zod");
exports.updateUserSettingsSchema = zod_1.z.object({
    body: zod_1.z.object({
        gemini_api_key: zod_1.z.string().optional().nullable(),
        system_instruction: zod_1.z.string().optional().nullable(),
    }),
});
