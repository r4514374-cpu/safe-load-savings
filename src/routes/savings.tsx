import { createFileRoute } from "@tanstack/react-router";

import { SavingsPage } from "@/components/planner/savings-page";

const TITLE = "Savings Planner | Power Planner";
const DESCRIPTION = "Compare electricity use and estimated energy charges for your billing period with a lower-hours plan.";

export const Route = createFileRoute("/savings")({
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
  component: SavingsPage,
});