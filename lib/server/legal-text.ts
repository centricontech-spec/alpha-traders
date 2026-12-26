import type { LegalBlock, LegalDoc, LegalSection } from "@/lib/legal";

// Policy pages as plain text, so they can be edited in one box:
//   "## Heading" starts a section, a blank line ends a paragraph, "- " makes a list item,
//   and "- Term: text" makes the term bold. Text before the first heading is the introduction.

export function docToText(doc: LegalDoc) {
  const block = (b: LegalBlock) =>
    b.type === "p" ? b.text : b.items.map((i) => `- ${i.term ? `${i.term}: ` : ""}${i.text}`).join("\n");
  return [...doc.intro, ...doc.sections.map((s) => [`## ${s.heading}`, ...s.blocks.map(block)].join("\n\n"))].join("\n\n");
}

export function textToDoc(text: string): Pick<LegalDoc, "intro" | "sections"> {
  const intro: string[] = [];
  const sections: LegalSection[] = [];
  for (const chunk of text.replace(/\r/g, "").split(/\n\s*\n|\n(?=## )|(?<=^## .*)\n/m)) {
    const part = chunk.trim();
    if (!part) continue;
    if (part.startsWith("## ")) {
      sections.push({ heading: part.slice(3).trim(), blocks: [] });
      continue;
    }
    const section = sections.at(-1);
    if (!section) intro.push(part.replace(/\n/g, " "));
    else if (part.startsWith("- ")) {
      const items = part.split(/\n(?=- )/).map((line) => {
        const body = line.slice(2).replace(/\n/g, " ").trim();
        const term = body.match(/^([^:.]{1,60}): (.+)$/);
        return term ? { term: term[1], text: term[2] } : { text: body };
      });
      section.blocks.push({ type: "ul", items });
    } else section.blocks.push({ type: "p", text: part.replace(/\n/g, " ") });
  }
  return { intro, sections };
}
