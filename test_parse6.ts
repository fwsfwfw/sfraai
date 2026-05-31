const testStr = `כאן [הספר שערי קדושה](sefaria://Sha'arei_Kedushah%2C_Part_II_6.2?quote=%D7)
ויש מקור בסוף )](sefaria://SomeBadRef)** 
ותראו גם את 
[SefariaRef: Berakhot.2a|מאימתי]
וגם raw url sefaria://Berakhot.2a`;

const citationStarters = [
  "במסכת", "מסכת", "בספר", "ספר", "בפרק", "פרק", "בפסוק", "פסוק", "בסימן", "סימן", "בסעיף", "סעיף", "הלכות", "הלכה", "בגמרא",
  "ברכות", "שבת", "עירובין", "פסחים", "שקלים", "יומא", "סוכה", "ביצה", "ראש השנה", "תענית", "מגילה", "מועד קטן", "חגיגה",
  "יבמות", "כתובות", "נדרים", "נזיר", "סוטה", "גיטין", "קידושין", "בבא קמא", "בבא מציעא", "בבא בתרא", "סנהדרין", "מכות",
  "שבועות", "עבודה זרה", "הוריות", "זבחים", "מנחות", "חולין", "בכורות", "ערכין", "תמורה", "כריתות", "מעילה", "תמיד", "נידה",
  "בראשית", "שמות", "ויקרא", "במדבר", "דברים", "יהושע", "שופטים", "שמואל", "מלכים", "ישעיהו", "ירמיהו", "יחזקאל", "הושע",
  "יואל", "עמוס", "עובדיה", "יונה", "מיכה", "נחום", "חבקוק", "צפניה", "חגי", "זכריה", "מלאכי", "תהילים", "משלי", "איוב",
  "שיר השירים", "רות", "איכה", "קהלת", "אסתר", "דניאל", "עזרא", "נחמיה", "דברי הימים", "שולחן ערוך", "רמב״ם", "רמב\"ם", "משנה תורה",
  "אורח חיים", "יורה דעה", "אבן העזר", "חושן משפט", "זוהר"
];

const extractCitationFromPrecedingText = (precedingText) => {
  const trimmed = precedingText.trimEnd();
  let bestIndex = -1;
  for (const starter of citationStarters) {
    const index = trimmed.lastIndexOf(starter);
    if (index > bestIndex && trimmed.length - index < 120) {
      const beforeChar = trimmed[index - 1];
      const isWordBoundaryBefore = index === 0 || /[\s,.:\-();"'\s\*]/.test(beforeChar);
      if (isWordBoundaryBefore) bestIndex = index;
    }
  }

  if (bestIndex !== -1) {
    let citation = trimmed.slice(bestIndex).replace(/\*+$/, "");
    if (citation.length <= 100) {
      let prefixIdx = bestIndex;
      if (trimmed[bestIndex - 1] === "*" && trimmed[bestIndex - 2] === "*") prefixIdx = bestIndex - 2;
      else if (trimmed[bestIndex - 1] === "*") prefixIdx = bestIndex - 1;
      return { citationLabel: citation.trim(), prefixText: precedingText.slice(0, prefixIdx) };
    }
  }

  const match = trimmed.match(/([\u0590-\u05FF0-9׳״\s"'\(\)\-\:\,\.\/\*]+)$/);
  if (match) {
    let candidate = match[1].trim().replace(/\*+$/, "").replace(/^\*+/, "");
    const words = candidate.split(/\s+/);
    if (words.length > 8) candidate = words.slice(-8).join(" ");
    if (/[\u0590-\u05FF]/.test(candidate) && candidate.length >= 3) {
      const idx = precedingText.lastIndexOf(candidate);
      if (idx !== -1) return { citationLabel: candidate, prefixText: precedingText.slice(0, idx) };
    }
  }
  return { citationLabel: "", prefixText: precedingText };
};
const beautifySefariaSlug = (s) => s;

const preprocessMessageText = (text) => {
  if (!text) return "";

  const pattern = /\[SefariaRef:\s*([^|\]]+)\s*\|\s*([^\]]+)\]/g;
  let lastIndex = 0;
  let result = "";
  let match;

  while ((match = pattern.exec(text)) !== null) {
    const slug = match[1].trim();
    const quote = match[2].trim();
    const tagIndex = match.index;
    const precedingText = text.slice(lastIndex, tagIndex);
    
    const { citationLabel, prefixText } = extractCitationFromPrecedingText(precedingText);
    const finalLabel = citationLabel || beautifySefariaSlug(slug);
    const encodedSlug = encodeURIComponent(slug.replace(/\s+/g, "_"));
    const encodedQuote = encodeURIComponent(quote);
    
    result += prefixText + `**[${finalLabel}](sefaria://${encodedSlug}?quote=${encodedQuote})**`;
    lastIndex = pattern.lastIndex;
  }
  
  result += text.slice(lastIndex);
  
  // Fix stray markdown sefaria links that might have spaces or invalid encoding
  result = result.replace(/\[([^\]]+)\]\(sefaria:\/\/([^)]+)\)/g, (match, label, url) => {
    let ref = url;
    let quote = "";
    if (url.includes("?quote=")) {
      const parts = url.split("?quote=");
      ref = parts[0];
      quote = parts.slice(1).join("?quote=");
    }
    const safeSlug = encodeURIComponent(ref.trim().replace(/\s+/g, "_"));
    const safeQuote = encodeURIComponent(quote.trim());
    return `[${label}](sefaria://${safeSlug}?quote=${safeQuote})`;
  });

  // Hide raw sefaria links that are not part of a markdown link
  const validLinks = [];
  let tempResult = result.replace(/\[([^\]]+)\]\(sefaria:\/\/([^)]+)\)/g, (match) => {
    validLinks.push(match);
    return `###VALID_LINK_${validLinks.length - 1}###`;
  });
  
  // Now remove any remaining stray closing brackets and sefaria links
  tempResult = tempResult.replace(/\]?\(?sefaria:\/\/[^\s\)]+\)?\*?/g, '');
  
  // Restore valid links
  result = tempResult.replace(/###VALID_LINK_(\d+)###/g, (match, index) => {
    return validLinks[parseInt(index, 10)] || match;
  });

  console.log('VALID_LINKS:', validLinks);
  return result;
};

console.log(preprocessMessageText(testStr));
