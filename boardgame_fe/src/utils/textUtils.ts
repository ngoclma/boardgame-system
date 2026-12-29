export const cleanDescription = (text: string): string => {
  if (!text) return "";

  const htmlText = text
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<\/div>/gi, "\n");

  const doc = new DOMParser().parseFromString(htmlText, "text/html");
  let cleanText = doc.body.textContent || "";

  cleanText = cleanText
    .replace(/&#(\d+);?/g, (_, codePoint: string) => {
      const value = Number(codePoint);
      return Number.isFinite(value) ? String.fromCodePoint(value) : "";
    })
    .replace(/&#x([0-9a-f]+);?/gi, (_, codePoint: string) => {
      const value = parseInt(codePoint, 16);
      return Number.isFinite(value) ? String.fromCodePoint(value) : "";
    })
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ");

  return cleanText
    .replace(/\r\n?/g, "\n")
    .replace(/[\t ]+\n/g, "\n")
    .replace(/\n[\t ]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};
