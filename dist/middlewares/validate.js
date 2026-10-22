"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = void 0;
const zod_1 = require("zod");
const apiError_1 = require("../utils/apiError");
const validate = (schema) => {
    return async (req, _res, next) => {
        try {
            const parsed = await schema.parseAsync({
                body: req.body,
                query: req.query,
                params: req.params,
            });
            // Trong Express 5, req.body có thể gán lại, trong khi query/params là getter
            if (parsed.body) {
                req.body = parsed.body;
            }
            return next();
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                const formattedErrors = error.errors.map((err) => ({
                    field: err.path.join('.'),
                    message: err.message,
                }));
                return next(new apiError_1.ApiError(400, 'Dữ liệu không hợp lệ', formattedErrors));
            }
            return next(error);
        }
    };
};
exports.validate = validate;
