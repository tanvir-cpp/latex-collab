export type MessageSegment =
  | { type: "text"; value: string }
  | { type: "math"; value: string }
  | { type: "mention"; value: string; isAssistant: boolean };

const MATH = /\$([^$\n]+)\$/g;
const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function splitMessage(
  body: string,
  memberNames: string[],
): MessageSegment[] {
  const mention = mentionPattern(memberNames);
  const segments: MessageSegment[] = [];
  let position = 0;
  for (const match of body.matchAll(MATH)) {
    segments.push(...splitMentions(body.slice(position, match.index), mention));
    segments.push({ type: "math", value: match[1] });
    position = match.index + match[0].length;
  }
  segments.push(...splitMentions(body.slice(position), mention));
  return segments;
}

function mentionPattern(memberNames: string[]) {
  const names = ["AI", ...memberNames]
    .sort((first, second) => second.length - first.length)
    .map(escapeRegExp);
  return new RegExp(`(?<![\\w@])@(${names.join("|")})(?![\\w])`, "gi");
}

function splitMentions(text: string, mention: RegExp): MessageSegment[] {
  const segments: MessageSegment[] = [];
  let position = 0;
  for (const match of text.matchAll(mention)) {
    if (match.index > position) {
      segments.push({ type: "text", value: text.slice(position, match.index) });
    }
    segments.push({
      type: "mention",
      value: match[0],
      isAssistant: match[1].toLowerCase() === "ai",
    });
    position = match.index + match[0].length;
  }
  if (position < text.length) {
    segments.push({ type: "text", value: text.slice(position) });
  }
  return segments;
}

export const isAssistantQuestion = (body: string) =>
  /^@ai\b/i.test(body.trim());
