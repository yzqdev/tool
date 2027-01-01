import { describe, expect, test } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { addLanguageIdentity, addLanguageToMarkdown } from "../src/actions/md";

describe("addLanguageIdentity", () => {
  test("keeps titled fenced block closing fence untouched and labels next unlabeled block", () => {
    const input = [
      '```js title="example.js"',
      "const x = 1",
      "```",
      "",
      "Next example",
      "",
      "```",
      "let y = 2",
      "```",
      "",
    ].join("\n");

    const expected = [
      '```js title="example.js"',
      "const x = 1",
      "```",
      "",
      "Next example",
      "",
      "```ts",
      "let y = 2",
      "```",
      "",
    ].join("\n");

    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "tool-md-test-"));
    const tempFile = path.join(tempDir, "example.md");
    try {
      fs.writeFileSync(tempFile, input, "utf8");
      addLanguageIdentity(tempFile, "ts");
      expect(fs.readFileSync(tempFile, "utf8")).toBe(expected);
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  test("preserves CRLF line endings and indentation", () => {
    const input = '```js title="a.js"\r\nconst a = 1\r\n```\r\n\r\n  ```\r\nlet b = 2\r\n  ```\r\n';
    const expected = '```js title="a.js"\r\nconst a = 1\r\n```\r\n\r\n  ```ts\r\nlet b = 2\r\n  ```\r\n';
    expect(addLanguageToMarkdown(input, "ts")).toBe(expected);
  });

  test("does not match inner shorter fences or inline code backticks", () => {
    const input = [
      "````markdown",
      "```",
      "inner code",
      "```",
      "````",
      "",
      "```inline```",
      "",
      "```",
      "outer",
      "```",
    ].join("\n");

    const expected = [
      "````markdown",
      "```",
      "inner code",
      "```",
      "````",
      "",
      "```inline```",
      "",
      "```py",
      "outer",
      "```",
    ].join("\n");

    expect(addLanguageToMarkdown(input, "py")).toBe(expected);
  });

  test("labels unlabeled block from tests/lang.md fixture", () => {
    const content = fs.readFileSync("./tests/lang.md", "utf8");
    const result = addLanguageToMarkdown(content, "js");
    expect(result).toContain("\n```js\nlet name =");
    expect(result.trimEnd().endsWith("\n```")).toBe(true);
  });
});
