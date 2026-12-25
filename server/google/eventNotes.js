import { MAX_NOTES_LENGTH } from "../models/taskModel.js";

/** Far more than fits, so that a huge description can't keep Tasker busy. */
const MAX_HTML_LENGTH = 50_000;

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

const decodeEntities = (text) =>
  text.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]+));/gi, (match, ...codes) => {
    const [decimal, hex, name] = codes;
    if (name) return ENTITIES[name.toLowerCase()] ?? match;
    const code = decimal ? Number(decimal) : parseInt(hex, 16);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });

//Tags only, as e.g. <sam@example.com> has to stay. Stops at every bracket, so
//that a broken description doesn't take long.
const TAG = /<(\/?)([a-z][a-z\d]*)(?=[\s/>])([^<>]*)>/gi;
//E.g. the "Converted from text/plain format" that Outlook adds. Stops at the
//next one that starts, for the same reason.
const COMMENT = /<!--(?:(?!<!--)[\s\S])*?-->/g;
const HIDDEN_TAGS = new Set(["script", "style"]);
const BLOCK_TAGS = new Set(["p", "div", "ul", "ol", "tr", "h1", "h2", "h3", "h4", "h5", "h6"]);

//A link keeps its address, unless its text says the same.
const toLinkText = (label, address) => {
  const text = label.trim();
  if (!/^https?:/i.test(address) || text === address) return text;
  return text ? `${text} (${address})` : address;
};

const removeTags = (html) => {
  let text = "";
  let link = null;
  let hiddenTag = null;
  let position = 0;

  for (const { 0: tag, 1: slash, 2: tagName, 3: attributes, index } of html.matchAll(TAG)) {
    if (!hiddenTag) text += html.slice(position, index);
    position = index + tag.length;
    const name = tagName.toLowerCase();
    const isEnd = slash !== "";

    if (hiddenTag) {
      if (isEnd && name === hiddenTag) hiddenTag = null;
    } else if (HIDDEN_TAGS.has(name) && !isEnd) {
      hiddenTag = name;
    } else if (name === "a") {
      if (link) text = text.slice(0, link.start) + toLinkText(text.slice(link.start), link.address);
      const address = /\bhref="([^"]*)"/i.exec(attributes)?.[1];
      link = !isEnd && address ? { start: text.length, address } : null;
    } else if (name === "li" && !isEnd) {
      text += text === "" || text.endsWith("\n") ? "- " : "\n- ";
    } else if (name === "br" || (isEnd && BLOCK_TAGS.has(name))) {
      text += "\n";
    }
  }
  return hiddenTag ? text : text + html.slice(position);
};

/**
 * Turns the description of an event, which can contain HTML, into plain text.
 * Line breaks, list items and the addresses of links are kept.
 */
export const toNotes = (description) => {
  const html = (description ?? "").slice(0, MAX_HTML_LENGTH);
  const text = decodeEntities(removeTags(html))
    // After decoding, as comments can be escaped too.
    .replace(COMMENT, "")
    .split(/\r\n?|\n/)
    .map((line) => line.trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (text.length <= MAX_NOTES_LENGTH) return text;
  // Without half an emoji at the end.
  const start = text.slice(0, MAX_NOTES_LENGTH - 1);
  return `${start.replace(/[\uD800-\uDBFF]$/, "").trimEnd()}…`;
};
