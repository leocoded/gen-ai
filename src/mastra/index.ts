import { Mastra } from "@mastra/core/mastra";
import { PinoLogger } from "@mastra/loggers";
import { LibSQLStore } from "@mastra/libsql";
import { commercialWorkflow } from "./workflows/commercial-workflow";
import { commercialAgent } from "./agents/commercial-agent";
import { scorers as commercialScorers } from "./scorers/commercial-scorer";

export const mastra = new Mastra({
  workflows: {
    commercialWorkflow,
  },
  agents: {
    commercialAgent,
  },
  scorers: {
    dataAccuracyScorer: commercialScorers.dataAccuracyScorer,
    commercialCompletenessScorer: commercialScorers.completenessScorer,
    customerServiceScorer: commercialScorers.customerServiceScorer,
  },
  storage: new LibSQLStore({
    // stores observability, scores, ... into memory storage, if it needs to persist, change to file:../mastra.db
    url: ":memory:",
  }),
  logger: new PinoLogger({
    name: "Mastra",
    level: "info",
  }),
  telemetry: {
    // Telemetry is deprecated and will be removed in the Nov 4th release
    enabled: false,
  },
  observability: {
    // Enables DefaultExporter and CloudExporter for AI tracing
    default: { enabled: true },
  },
});
