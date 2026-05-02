import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { eq, or } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { LoginBody, LoginResponse, GetMeResponse } from "@workspace/api-zod";
import crypto from "crypto";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";

const router: IRouter = Router();

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "autoviral_salt").digest("hex");
}

function userToResponse(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    plan: user.plan ?? null,
    status: user.status,
    permissions: {
      canAccessNicheManager: user.canAccessNicheManager,
      canAccessAnalytics: user.canAccessAnalytics,
    },
    avatarUrl: user.avatarUrl ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}

// ── Google OAuth setup ────────────────────────────────────────────────────
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const googleEnabled = !!(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET);

if (googleEnabled) {
  const callbackURL =
    process.env.GOOGLE_CALLBACK_URL ??
    `https://${process.env.REPLIT_DEV_DOMAIN}/api/auth/google/callback`;

  passport.use(
    new GoogleStrategy(
      { clientID: GOOGLE_CLIENT_ID!, clientSecret: GOOGLE_CLIENT_SECRET!, callbackURL },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          const googleId = profile.id;
          const name = profile.displayName || email || "Google User";
          const avatarUrl = profile.photos?.[0]?.value ?? null;

          if (!email) return done(new Error("No email from Google profile"), undefined);

          // Find existing user by googleId or email
          const [existing] = await db
            .select()
            .from(usersTable)
            .where(or(eq(usersTable.googleId, googleId), eq(usersTable.email, email)));

          if (existing) {
            if (!existing.googleId) {
              await db
                .update(usersTable)
                .set({ googleId, avatarUrl: avatarUrl ?? existing.avatarUrl ?? null })
                .where(eq(usersTable.id, existing.id));
            }
            return done(null, existing);
          }

          // Create new Google user (no password)
          const [newUser] = await db
            .insert(usersTable)
            .values({ name, email, googleId, avatarUrl, role: "user", status: "active" })
            .returning();

          return done(null, newUser);
        } catch (err) {
          return done(err as Error, undefined);
        }
      },
    ),
  );

  passport.serializeUser((user: Express.User, done) => done(null, (user as any).id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
      done(null, user ?? null);
    } catch (err) {
      done(err);
    }
  });
}

// ── Google OAuth status ───────────────────────────────────────────────────
router.get("/auth/google/status", (_req: Request, res: Response): void => {
  res.json({ enabled: googleEnabled });
});

// ── Google OAuth initiate ─────────────────────────────────────────────────
router.get("/auth/google", (req: Request, res: Response, next: NextFunction): void => {
  if (!googleEnabled) {
    res.status(501).json({ error: "Google OAuth is not configured on this server." });
    return;
  }
  passport.authenticate("google", { scope: ["profile", "email"] })(req, res, next);
});

// ── Google OAuth callback ─────────────────────────────────────────────────
router.get("/auth/google/callback", (req: Request, res: Response, next: NextFunction): void => {
  if (!googleEnabled) {
    res.redirect("/?error=google_not_configured");
    return;
  }

  const handler = passport.authenticate(
    "google",
    { session: false },
    async (err: Error | null, user: (typeof usersTable.$inferSelect) | undefined) => {
      if (err || !user) {
        req.log?.error({ err }, "Google OAuth error");
        res.redirect("/?error=google_auth_failed");
        return;
      }
      if (user.status === "suspended") {
        res.redirect("/?error=account_suspended");
        return;
      }
      (req.session as unknown as Record<string, unknown>).userId = user.id;
      const dest = user.role === "user" ? "/tools" : "/dashboard";
      res.redirect(dest);
    },
  );
  handler(req, res, next);
});

// ── Email / password login ────────────────────────────────────────────────
router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { email, password } = parsed.data;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));

  if (!user || !user.passwordHash || user.passwordHash !== hashPassword(password)) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  if (user.status === "suspended") {
    res.status(403).json({ error: "Account suspended" });
    return;
  }

  (req.session as unknown as Record<string, unknown>).userId = user.id;

  const response = LoginResponse.parse({
    user: userToResponse(user),
    token: `session_${user.id}`,
  });

  res.json(response);
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  req.session?.destroy?.(() => {});
  res.json({ message: "Logged out" });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const userId = (req.session as unknown as Record<string, unknown>)?.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }

  const response = GetMeResponse.parse(userToResponse(user));
  res.json(response);
});

export { hashPassword, userToResponse };
export default router;
