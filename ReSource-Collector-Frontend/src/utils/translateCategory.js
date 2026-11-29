export function translateCategory(categoryName, t) {
  if (!categoryName) return "";
  const key = `categories.${categoryName}`;
  const result = t(key);
  return result && result !== key ? result : categoryName;
}
