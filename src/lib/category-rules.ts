export interface NamedCategory {
  id: string;
  name: string;
}

export interface CategorizedAppliance {
  categoryId: string;
}

export function categoryNameExists(
  candidate: string,
  categories: NamedCategory[],
  locale: string,
  ignoredId?: string,
): boolean {
  const normalized = candidate.trim().toLocaleLowerCase(locale);
  if (!normalized) return false;
  return categories.some(
    (category) => category.id !== ignoredId && category.name.toLocaleLowerCase(locale) === normalized,
  );
}

export function canDeleteCategory(categoryId: string, appliances: CategorizedAppliance[]): boolean {
  return !appliances.some((appliance) => appliance.categoryId === categoryId);
}