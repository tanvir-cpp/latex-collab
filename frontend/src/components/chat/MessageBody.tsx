import katex from "katex";
import "katex/dist/katex.min.css";
import { splitMessage } from "@/lib/chat-format";

function renderMath(expression: string) {
  return katex.renderToString(expression, {
    throwOnError: false,
    trust: false,
    output: "html",
  });
}

export function MessageBody({
  body,
  memberNames,
}: {
  body: string;
  memberNames: string[];
}) {
  return (
    <p className="text-sm break-words whitespace-pre-wrap">
      {splitMessage(body, memberNames).map((segment, index) => {
        if (segment.type === "math") {
          return (
            <span
              key={index}
              dangerouslySetInnerHTML={{ __html: renderMath(segment.value) }}
            />
          );
        }
        if (segment.type === "mention") {
          return (
            <strong
              key={index}
              className={segment.isAssistant ? "text-accent" : "text-ink"}
            >
              {segment.value}
            </strong>
          );
        }
        return <span key={index}>{segment.value}</span>;
      })}
    </p>
  );
}
