import { createFileRoute } from "@tanstack/react-router";

import { LoadPage } from "@/components/planner/load-page";

const TITLE = "Load Safety Checker | Power Planner";
const DESCRIPTION = "Estimate the combined power demand of household appliances running at the same time.";

export const Route = createFileRoute("/load")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoadPage,
});