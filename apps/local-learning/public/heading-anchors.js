export function headingIdentity(text, usedIds) {
  const explicit = text.match(/\s*<!-- learning-atlas: ([a-z0-9-]+) -->/)?.[1];
  const title = text.replace(/<!--.*?-->/g, "").trim();
  const base = explicit || title.replace(/<[^>]+>/g, "").replace(/[`*_]/g, "")
    .normalize("NFKC").toLowerCase().replace(/[^\p{Letter}\p{Number}]+/gu, "-").replace(/^-+|-+$/g, "") || "section";
  const seen = usedIds.get(base) ?? 0;
  usedIds.set(base, seen + 1);
  return { id: seen ? `${base}-${seen + 1}` : base, title, explicit };
}

export function markdownSections(markdown) {
  const sections = [];
  const usedIds = new Map();
  let offset = 0, fence = "", fenceLength = 0;
  for (const line of markdown.split("\n")) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (marker) {
      if (!fence) { fence = marker[1][0]; fenceLength = marker[1].length; }
      else if (marker[1][0] === fence && marker[1].length >= fenceLength && !marker[2].trim()) fence = "";
    } else if (!fence) {
      const match = line.match(/^ {0,3}(#{1,6})[ \t]+(.+?)(?:[ \t]+#+[ \t]*)?$/);
      if (match) sections.push({ ...headingIdentity(match[2], usedIds), level: match[1].length, start: offset });
    }
    offset += line.length + 1;
  }
  return sections.map((section, index) => ({ ...section, markdown: markdown.slice(section.start, sections[index + 1]?.start ?? markdown.length) }));
}
