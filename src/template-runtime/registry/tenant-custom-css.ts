/** Validates tenant CSS as a bounded set of rules scoped to one template root. */
export function validateTenantCustomCss(templateId: string, css: string): string {
  if (typeof templateId !== "string" || !/^[a-z][a-z0-9-]*$/.test(templateId)) {
    throw new Error("A valid template ID is required");
  }
  if (typeof css !== "string" || css.length > 32768) {
    throw new Error("Custom CSS must be a string of at most 32 KiB");
  }
  const source = css.trim();
  if (!source) return "";
  if (/@|url\s*\(|expression\s*\(|javascript\s*:|behavior\s*:|-moz-binding|\\[0-9a-f]{1,6}\s?|<\/style|\\\\/i.test(source)) {
    throw new Error("Custom CSS contains a forbidden construct");
  }
  const withoutComments = source.replace(/\/\*[\s\S]*?\*\//g, "");
  if (withoutComments.includes("/*") || withoutComments.includes("*/")) {
    throw new Error("Custom CSS contains an invalid comment");
  }
  const rules = [...withoutComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const residue = withoutComments.replace(/([^{}]+)\{([^{}]*)\}/g, "").trim();
  if (!rules.length || residue || /[{}]/.test(residue)) {
    throw new Error("Custom CSS must contain flat CSS rules only");
  }
  const root = ".bee-template-" + templateId;
  for (const rule of rules) {
    const selectors = rule[1]!.trim().split(",");
    if (!rule[2]!.trim() || selectors.some(selector => {
      const value = selector.trim();
      return !value.startsWith(root) || !/^(?:$|[\s.#:[>+~])/.test(value.slice(root.length));
    })) {
      throw new Error("Every custom CSS selector must be scoped to " + root);
    }
  }
  return source;
}
