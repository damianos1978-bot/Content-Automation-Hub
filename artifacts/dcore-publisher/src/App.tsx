import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import Dashboard from "@/pages/dashboard";
import UploadPage from "@/pages/upload";
import ProjectsPage from "@/pages/projects";
import ProjectDetailPage from "@/pages/project-detail";
import CalendarPage from "@/pages/calendar";
import TemplatesPage from "@/pages/templates";
import IntegrationsPage from "@/pages/integrations";
import StatusBoardPage from "@/pages/status-board";
import ContactsPage from "@/pages/contacts";
import PlanningLeadsPage from "@/pages/planning-leads";
import CampaignsPage from "@/pages/campaigns";
import LettersPage from "@/pages/letters";
import BrandAssetsPage from "@/pages/brand-assets";
import EstimatorPage from "@/pages/estimator";
import GoogleDrivePage from "@/pages/google-drive";
import IntegrationAuthPage from "@/pages/integration-auth";
import SchedulerSettingsPage from "@/pages/scheduler-settings";
import WebsiteBridgePage from "@/pages/website-bridge";
import EcosystemPage from "@/pages/ecosystem";
import SetupGuidePage from "@/pages/setup-guide";
import LeadIntakePage from "@/pages/lead-intake";
import DeploymentStatusPage from "@/pages/deployment-status";
import SmtpSettingsPage from "@/pages/smtp-settings";
import QuickSetupPage from "@/pages/quick-setup";
import MetaConnectPage from "@/pages/meta-connect";
import ProjectLogPage from "@/pages/project-log";
import AIHubPage from "@/pages/ai-hub";
import EcosystemAuditPage from "@/pages/ecosystem-audit";
import JobsPage from "@/pages/jobs";
import AdsPlanner from "@/pages/ads-planner";
import DocumentsPage from "@/pages/documents";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/upload" component={UploadPage} />
        <Route path="/projects" component={ProjectsPage} />
        <Route path="/projects/:id" component={ProjectDetailPage} />
        <Route path="/calendar" component={CalendarPage} />
        <Route path="/templates" component={TemplatesPage} />
        <Route path="/integrations" component={IntegrationsPage} />
        <Route path="/status-board" component={StatusBoardPage} />
        <Route path="/contacts" component={ContactsPage} />
        <Route path="/planning-leads" component={PlanningLeadsPage} />
        <Route path="/campaigns" component={CampaignsPage} />
        <Route path="/letters" component={LettersPage} />
        <Route path="/brand-assets" component={BrandAssetsPage} />
        <Route path="/estimator" component={EstimatorPage} />
        <Route path="/google-drive" component={GoogleDrivePage} />
        <Route path="/integration-auth" component={IntegrationAuthPage} />
        <Route path="/scheduler" component={SchedulerSettingsPage} />
        <Route path="/website-bridge" component={WebsiteBridgePage} />
        <Route path="/ecosystem" component={EcosystemPage} />
        <Route path="/setup-guide" component={SetupGuidePage} />
        <Route path="/lead-intake" component={LeadIntakePage} />
        <Route path="/deployment-status" component={DeploymentStatusPage} />
        <Route path="/smtp-settings" component={SmtpSettingsPage} />
        <Route path="/quick-setup" component={QuickSetupPage} />
        <Route path="/meta-connect" component={MetaConnectPage} />
        <Route path="/project-log" component={ProjectLogPage} />
        <Route path="/ai-hub" component={AIHubPage} />
        <Route path="/ecosystem-audit" component={EcosystemAuditPage} />
        <Route path="/jobs" component={JobsPage} />
        <Route path="/ads-planner" component={AdsPlanner} />
        <Route path="/documents" component={DocumentsPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
