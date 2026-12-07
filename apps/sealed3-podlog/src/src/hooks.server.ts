import { error, redirect, type Handle } from "@sveltejs/kit";
import { env } from "$env/dynamic/public";
import { SESSION_COOKIE, userForSession } from "$lib/server/session";

const PROTECTED = ["/app", "/api/app"];

export const handle: Handle = async ({ event, resolve }) => {
  event.locals.user = await userForSession(event.cookies.get(SESSION_COOKIE));

  const path = event.url.pathname;
  if (PROTECTED.some((p) => path === p || path.startsWith(p + "/")) && !event.locals.user) {
    if (path.startsWith("/api/")) error(401, "Not signed in");
    redirect(303, `/login?redirectTo=${encodeURIComponent(path)}`);
  }

  // Studio widgets on customer sites (www.podlog.fm, studio.podlog.fm, custom
  // show domains on *.podlog.fm) call the API with the user's cookie.
  const origin = event.request.headers.get("origin");
  const corsOk = path.startsWith("/api/") && !path.startsWith("/api/embed/") && origin && origin.includes(env.PUBLIC_ROOT_DOMAIN);

  if (corsOk && event.request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-origin": origin,
        "access-control-allow-credentials": "true",
        "access-control-allow-methods": "GET,POST,PATCH,DELETE",
        "access-control-allow-headers": "content-type",
      },
    });
  }

  const response = await resolve(event);
  if (corsOk) {
    response.headers.set("access-control-allow-origin", origin);
    response.headers.set("access-control-allow-credentials", "true");
    response.headers.append("vary", "Origin");
  }
  return response;
};
