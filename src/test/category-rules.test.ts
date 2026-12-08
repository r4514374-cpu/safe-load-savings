import { describe, expect, it } from "vitest";

import { canDeleteCategory, categoryNameExists } from "@/lib/category-rules";

describe("category rules", () => {
  it("rejects an existing category name despite case and surrounding spaces", () => {
    const categories = [{ id: "cooling", name: "Cooling" }];
    expect(categoryNameExists(" cooling ", categories, "en")).toBe(true);
    expect(categoryNameExists("Garden", categories, "en")).toBe(false);
  });

  it("allows a category to retain its own name while blocking another category’s duplicate", () => {
    const categories = [
      { id: "cooling", name: "Cooling" },
      { id: "water", name: "Water" },
    ];
    expect(categoryNameExists("Cooling", categories, "en", "cooling")).toBe(false);
    expect(categoryNameExists("Cooling", categories, "en", "water")).toBe(true);
  });

  it("blocks removing a category while an appliance still uses it", () => {
    expect(canDeleteCategory("cooling", [{ categoryId: "cooling" }])).toBe(false);
    expect(canDeleteCategory("cooling", [])).toBe(true);
  });
});