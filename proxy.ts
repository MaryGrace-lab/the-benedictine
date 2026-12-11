// proxy.ts — Route Protection, Rate Limiting & API Authorization
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET environment variable is required");
}

const secret = new TextEncoder().encode(process.env.JWT_SECRET);

const hasRedisConfig = Boolean(
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
);

const redis = hasRedisConfig ? Redis.fromEnv() : null;

const authRatelimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(
        process.env.NODE_ENV === "production" ? 10 : 50,
        "15 m"
      ),
      analytics: true,
      prefix: "ratelimit:auth",
    })
  : null;

const publicRatelimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(15, "1 h"),
      analytics: true,
      prefix: "ratelimit:public",
    })
  : null;

const chatRatelimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(20, "1 m"),
      analytics: true,
      prefix: "ratelimit:chat",
    })
  : null;

type TokenPayload = {
  userId: string;
  role: "ADMIN" | "TEACHER" | "STUDENT";
  assignedClass?: string | null;
};

async function verifyRoleToken(
  token: string | undefined,
  expectedRole?: "ADMIN" | "TEACHER" | "STUDENT"
): Promise<TokenPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });
    if (
      typeof payload.userId !== "string" ||
      !payload.userId ||
      (payload.role !== "ADMIN" &&
        payload.role !== "TEACHER" &&
        payload.role !== "STUDENT")
    ) {
      return null;
    }
    if (typeof payload.purpose === "string" && payload.purpose.length > 0) {
      return null;
    }
    if (expectedRole && payload.role !== expectedRole) {
      return null;
    }
    return {
      userId: payload.userId,
      role: payload.role,
      assignedClass:
        typeof payload.assignedClass === "string" ? payload.assignedClass : null,
    };
  } catch {
    return null;
  }
}

function extractClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "anonymous";
}

function applySecurityHeaders(
  response: NextResponse,
  options?: { noIndex?: boolean }
): NextResponse {
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  if (options?.noIndex !== false) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), interest-cohort=()"
  );

  if (process.env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains; preload"
    );
  }

  response.headers.set(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https:",
      "frame-ancestors 'none'",
    ].join("; ")
  );

  return response;
}

// Auth routes that should be rate-limited per IP (login, password change)
// Logout & verify-pin are excluded from strict IP-only limits so shared school NAT/Wi-Fi
// networks never self-DoS; verify-pin enforces dedicated per-student rate limiting instead.
const RATE_LIMITED_AUTH_ROUTES = [
  "/api/auth/admin-login",
  "/api/auth/teacher-login",
  "/api/auth/student-login",
  "/api/auth/change-password",
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Case-sensitive permanent redirect for lowercase /faq -> /FAQ
  if (pathname === "/faq") {
    return NextResponse.redirect(new URL("/FAQ", request.url), 308);
  }
  if (pathname === "/FAQ") {
    return NextResponse.next();
  }

  const ip = extractClientIp(request);

  // ─────────────────────────────────────────────
  // PORTAL ROUTE PROTECTION
  // ─────────────────────────────────────────────

  // ── ADMIN PORTAL ──
  if (
    pathname.startsWith("/admin-portal") &&
    !pathname.startsWith("/admin-portal/login") &&
    pathname !== "/admin-portal"
  ) {
    const token = request.cookies.get("admin-token")?.value;
    const payload = await verifyRoleToken(token, "ADMIN");

    if (!payload) {
      const loginUrl = new URL("/admin-portal/login", request.url);
      loginUrl.searchParams.set("redirect", `${pathname}${request.nextUrl.search}`);
      const response = NextResponse.redirect(loginUrl);
      if (token) response.cookies.delete("admin-token");
      return applySecurityHeaders(response);
    }
  }

  // ── TEACHER PORTAL ──
  if (
    pathname.startsWith("/teacher-portal") &&
    !pathname.startsWith("/teacher-portal/login") &&
    pathname !== "/teacher-portal"
  ) {
    const token = request.cookies.get("teacher-token")?.value;
    const payload = await verifyRoleToken(token, "TEACHER");

    if (!payload) {
      const loginUrl = new URL("/teacher-portal/login", request.url);
      loginUrl.searchParams.set("redirect", `${pathname}${request.nextUrl.search}`);
      const response = NextResponse.redirect(loginUrl);
      if (token) response.cookies.delete("teacher-token");
      return applySecurityHeaders(response);
    }
  }

  // ── STUDENT PORTAL ──
  if (
    pathname.startsWith("/student-portal") &&
    !pathname.startsWith("/student-portal/login") &&
    pathname !== "/student-portal"
  ) {
    const token = request.cookies.get("student-token")?.value;
    const payload = await verifyRoleToken(token, "STUDENT");

    if (!payload) {
      const loginUrl = new URL("/student-portal/login", request.url);
      loginUrl.searchParams.set("redirect", `${pathname}${request.nextUrl.search}`);
      const response = NextResponse.redirect(loginUrl);
      if (token) response.cookies.delete("student-token");
      return applySecurityHeaders(response);
    }
  }

  // ─────────────────────────────────────────────
  // API ROUTE PROTECTION
  // ─────────────────────────────────────────────
  if (pathname.startsWith("/api/")) {
    // ── AUTH ENDPOINTS ──
    if (pathname.startsWith("/api/auth/")) {
      if (
        request.method === "POST" &&
        RATE_LIMITED_AUTH_ROUTES.some((route) => pathname === route)
      ) {
        if (authRatelimit) {
          try {
            const { success, limit, reset, remaining } =
              await authRatelimit.limit(`${pathname}:${ip}`);

            if (!success) {
              return applySecurityHeaders(
                NextResponse.json(
                  { error: "Too many attempts. Please try again later." },
                  {
                    status: 429,
                    headers: {
                      "Retry-After": String(
                        Math.max(1, Math.ceil((reset - Date.now()) / 1000))
                      ),
                      "X-RateLimit-Limit": String(limit),
                      "X-RateLimit-Remaining": String(remaining),
                      "X-RateLimit-Reset": String(reset),
                    },
                  }
                )
              );
            }
          } catch (error) {
            console.error("Auth rate limiter error:", error);
            if (process.env.NODE_ENV === "production") {
              return applySecurityHeaders(
                NextResponse.json(
                  {
                    error:
                      "Authentication temporarily unavailable. Please try again later.",
                  },
                  { status: 503 }
                )
              );
            }
          }
        }
      }

      return applySecurityHeaders(NextResponse.next());
    }

    // ── CHAT ENDPOINT ──
    if (pathname === "/api/chat" && request.method === "POST") {
      if (chatRatelimit) {
        try {
          const { success, limit, reset, remaining } =
            await chatRatelimit.limit(ip);
          if (!success) {
            return applySecurityHeaders(
              NextResponse.json(
                {
                  error:
                    "You are sending too many messages. Please wait a moment.",
                },
                {
                  status: 429,
                  headers: {
                    "Retry-After": String(
                      Math.max(1, Math.ceil((reset - Date.now()) / 1000))
                    ),
                    "X-RateLimit-Limit": String(limit),
                    "X-RateLimit-Remaining": String(remaining),
                  },
                }
              )
            );
          }
        } catch (error) {
          console.error("Chat rate limiter error:", error);
        }
      }
      return applySecurityHeaders(NextResponse.next());
    }

    // ── PUBLIC ENDPOINTS (exact path matching to prevent subpath bypass) ──
    const publicEndpoints = [
      "/api/contact",
      "/api/admission/submit",
      "/api/admission/applications",
      "/api/admission/upload",
      "/api/chat",
    ];

    if (publicEndpoints.includes(pathname)) {
      const isPublicTrackingLookup =
        pathname === "/api/admission/applications" &&
        request.method === "GET" &&
        (request.nextUrl.searchParams.has("registrationNumber") ||
          request.nextUrl.searchParams.has("email"));

      if ((request.method === "POST" || isPublicTrackingLookup) && publicRatelimit) {
        try {
          const { success, reset } = await publicRatelimit.limit(
            `${pathname}:${request.method}:${ip}`
          );
          if (!success) {
            return applySecurityHeaders(
              NextResponse.json(
                { error: "Too many requests. Please try again later." },
                {
                  status: 429,
                  headers: {
                    "Retry-After": String(
                      Math.max(1, Math.ceil((reset - Date.now()) / 1000))
                    ),
                  },
                }
              )
            );
          }
        } catch (error) {
          console.error("Public rate limiter error:", error);
        }
      }
      return applySecurityHeaders(NextResponse.next());
    }

    // ── PROTECTED API ENDPOINTS ──
    // Verify each role cookie independently so a stale cookie for one role
    // never invalidates a valid active session for another role.
    const [adminPayload, teacherPayload, studentPayload] = await Promise.all([
      verifyRoleToken(request.cookies.get("admin-token")?.value, "ADMIN"),
      verifyRoleToken(request.cookies.get("teacher-token")?.value, "TEACHER"),
      verifyRoleToken(request.cookies.get("student-token")?.value, "STUDENT"),
    ]);

    if (!adminPayload && !teacherPayload && !studentPayload) {
      return applySecurityHeaders(
        NextResponse.json(
          { error: "Authentication required" },
          { status: 401 }
        )
      );
    }

    // Admin-only endpoints (all non-public /api/admission/* routes are Admin-only)
    const adminOnlyPaths = [
      "/api/teachers",
      "/api/sessions",
      "/api/subjects",
      "/api/students/create",
      "/api/students/bulk-create",
      "/api/students/delete",
      "/api/students/edit",
      "/api/students/password",
      "/api/students/promote",
      "/api/admission/",
    ];

    if (adminOnlyPaths.some((path) => pathname.startsWith(path))) {
      // Allow GET /api/sessions and GET /api/subjects for teachers as well
      const teacherAllowedRead =
        request.method === "GET" &&
        (pathname === "/api/sessions" || pathname === "/api/subjects");

      if (teacherAllowedRead) {
        if (!adminPayload && !teacherPayload) {
          return applySecurityHeaders(
            NextResponse.json(
              { error: "Teacher or Admin access required" },
              { status: 403 }
            )
          );
        }
      } else if (!adminPayload) {
        return applySecurityHeaders(
          NextResponse.json(
            { error: "Admin access required" },
            { status: 403 }
          )
        );
      }
    }

    // Results API: Students may read /api/results/sessions & /api/results/view (own only);
    // all other results endpoints require Admin or Teacher.
    if (pathname.startsWith("/api/results")) {
      const studentAllowedResultsRead =
        request.method === "GET" &&
        (pathname === "/api/results/sessions" ||
          pathname === "/api/results/view");

      if (studentAllowedResultsRead) {
        if (!adminPayload && !teacherPayload && !studentPayload) {
          return applySecurityHeaders(
            NextResponse.json({ error: "Authentication required" }, { status: 401 })
          );
        }
      } else if (!adminPayload && !teacherPayload) {
        return applySecurityHeaders(
          NextResponse.json(
            { error: "Teacher or Admin access required" },
            { status: 403 }
          )
        );
      }
    }

    // Students API (including /api/students/profile): strictly Admin or Teacher
    if (pathname.startsWith("/api/students")) {
      if (!adminPayload && !teacherPayload) {
        return applySecurityHeaders(
          NextResponse.json(
            { error: "Teacher or Admin access required" },
            { status: 403 }
          )
        );
      }
    }
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    "/faq",
    "/admin-portal/:path*",
    "/teacher-portal/:path*",
    "/student-portal/:path*",
    "/api/:path*",
  ],
};
