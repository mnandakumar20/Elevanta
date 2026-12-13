const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 10;
const requestWindows = new Map();

export function interviewPrepRateLimit(req, res, next) {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required.",
    });
  }

  const now = Date.now();
  let window = requestWindows.get(userId);

  if (!window || now - window.startedAt >= WINDOW_MS) {
    window = { startedAt: now, requestCount: 0 };
  }

  if (window.requestCount >= MAX_REQUESTS) {
    const retryAfterSeconds = Math.ceil(
      (window.startedAt + WINDOW_MS - now) / 1000,
    );
    res.set("Retry-After", String(retryAfterSeconds));
    return res.status(429).json({
      success: false,
      message: "You have reached the interview prep request limit. Please try again later.",
    });
  }

  window.requestCount += 1;
  requestWindows.set(userId, window);

  if (requestWindows.size > 1000) {
    for (const [key, activeWindow] of requestWindows) {
      if (now - activeWindow.startedAt >= WINDOW_MS) {
        requestWindows.delete(key);
      }
    }
  }

  return next();
}
