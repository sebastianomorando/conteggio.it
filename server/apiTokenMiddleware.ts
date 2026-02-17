import type { Middleware } from "../lib/Bundana";
import User from "../entities/User";

export const apiTokenMiddleware: Middleware<unknown> = async (
  req,
  _server,
  next
) => {
  const apiToken = req.headers.get("API-Token");
  if (!apiToken) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await User.getUserByApiToken(apiToken);
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  (req as Bun.BunRequest & { apiUser?: User }).apiUser = user;
  return next();
};

export default apiTokenMiddleware;
