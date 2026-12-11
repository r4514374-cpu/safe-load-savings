import { createFileRoute } from "@tanstack/react-router";

import { CalculatorPage } from "@/components/planner/calculator-page";

const TITLE = "Electricity Calculator | Power Planner";
const DESCRIPTION = "Estimate household electricity use and energy charges for your billing period from your appliances and tariff.";

export const Route = createFileRoute("/")({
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
  component: CalculatorPage,
});