import { Router, type IRouter } from "express";
import healthRouter from "./health";
import projectsRouter from "./projects";
import dashboardRouter from "./dashboard";
import templatesRouter from "./templates";
import contactsRouter from "./contacts";
import planningLeadsRouter from "./planning-leads";
import campaignsRouter from "./campaigns";
import lettersRouter from "./letters";
import estimatesRouter from "./estimates";
import emailRouter from "./email";
import gdriveRouter from "./gdrive";
import schedulerRouter from "./scheduler";
import brandAssetsRouter from "./brand-assets";
import metaRouter from "./meta";
import aiRouter from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(projectsRouter);
router.use(dashboardRouter);
router.use(templatesRouter);
router.use(contactsRouter);
router.use(planningLeadsRouter);
router.use(campaignsRouter);
router.use(lettersRouter);
router.use(estimatesRouter);
router.use(emailRouter);
router.use(gdriveRouter);
router.use(schedulerRouter);
router.use(brandAssetsRouter);
router.use(metaRouter);
router.use(aiRouter);

export default router;
