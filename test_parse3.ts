const text = "כאן [הספר שערי קדושה](sefaria://Sha'arei Kedushah, Part II_6.2?quote=המשתמש בשמות הקדש)";
let cleaned = text.replace(/\[([^\]]+)\]\(sefaria:\/\/([^\)]+)\)/g, (match, label, url) => {
  let ref = url;
  let quote = "";
  if (url.includes("?quote=")) {
    [ref, quote] = url.split("?quote=");
  }
  const encodedSlug = encodeURIComponent(ref.trim().replace(/\s+/g, "_"));
  const encodedQuote = encodeURIComponent(quote.trim());
  return `[${label}](sefaria://${encodedSlug}?quote=${encodedQuote})`;
});
console.log(cleaned);
