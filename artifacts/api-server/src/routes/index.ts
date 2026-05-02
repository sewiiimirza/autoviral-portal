import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import dashboardRouter from "./dashboard";
import nichesRouter from "./niches";
import analyticsRouter from "./analytics";
import toolsRouter from "./tools";
import billingRouter from "./billing";
import usersRouter from "./users";
import profileRouter from "./profile";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(dashboardRouter);
router.use(nichesRouter);
router.use(analyticsRouter);
router.use(toolsRouter);
router.use(billingRouter);
router.use(usersRouter);
router.use(profileRouter);

export default router;
