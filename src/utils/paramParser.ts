/**
 * Parse route param id an toàn cho Express 5 (hỗ trợ cả string và string[])
 */
export const parseId = (param: string | string[] | undefined): number => {
  if (!param) return 0;
  const val = Array.isArray(param) ? param[0] : param;
  return parseInt(val, 10);
};
