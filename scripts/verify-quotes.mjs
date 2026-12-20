#!/usr/bin/env node
/**
 * Offline quotation checker for NovelCritic reports.
 *
 * It verifies quoted spans in a report against one or more supplied source
 * texts. Matching is exact after decoding selected report-text Markdown
 * escapes outside code and folding whitespace: wording, case, numbers, and
 * punctuation must stay unchanged. It does not render Markdown (hard breaks
 * or HTML entities), implement every escape context, check whether a
 * quotation supports the reviewer's interpretation, or use fuzzy matching.
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { parse, postprocess, preprocess } from 'micromark';
import { parse as parseHtml, Tokenizer, TokenizerMode } from 'parse5';

const QUOTE_PAIRS = new Map([
  ['“', { kind: 'curly', role: 'open' }],
  ['”', { kind: 'curly', role: 'close' }],
  ['「', { kind: 'corner', role: 'open' }],
  ['」', { kind: 'corner', role: 'close' }],
  ['"', { kind: 'ascii', role: 'toggle' }],
]);

function readText(file) {
  const bytes = fs.readFileSync(file);
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error(`file is not valid UTF-8: ${file}`);
  }
  if (text.includes('\0')) throw new Error(`file contains NUL bytes and is not supported UTF-8 text: ${file}`);
  return text.replace(/^\uFEFF/, '');
}

function markRange(mask, start, end) {
  for (let index = start; index < end; index += 1) {
    if (mask[index] !== '\n' && mask[index] !== '\r') mask[index] = ' ';
  }
}

const CODE_TOKENS = new Set(['codeFenced', 'codeIndented', 'codeText']);
const TEXT_BLOCK_TOKENS = new Set(['paragraph', 'atxHeading', 'setextHeading']);
const INLINE_OPAQUE_SYNTAX_TOKENS = new Set(['htmlText', 'autolink']);
const HTML_RAW_TEXT_ELEMENTS = new Set([
  'script', 'style', 'xmp', 'iframe', 'noembed', 'noframes', 'plaintext', 'noscript',
]);
// Fragment parsing reports these even when token/source ranges are reliable.
const BENIGN_HTML_PARSE_ERRORS = new Set([
  'missing-doctype',
  'non-conforming-doctype',
  'unexpected-question-mark-instead-of-tag-name',
  'cdata-in-html-content',
]);

function isOnlyOrphanEndTagSyntax(fragment) {
  const endTags = [];
  let parseError = false;
  const tokenizer = new Tokenizer({
    sourceCodeLocationInfo: true,
    onParseError: () => { parseError = true; },
  }, {
    onStartTag() {},
    onEndTag(token) { endTags.push(token.location); },
    onComment() {},
    onDoctype() {},
    onCharacter() {},
    onNullCharacter() {},
    onWhitespaceCharacter() {},
    onEof() {},
  });
  tokenizer.write(fragment, true);
  if (parseError || endTags.length === 0) return false;
  const covered = new Array(fragment.length).fill(false);
  for (const location of endTags) {
    if (!location) return false;
    for (let index = location.startOffset; index < location.endOffset; index += 1) covered[index] = true;
  }
  for (let index = 0; index < fragment.length; index += 1) {
    if (fragment[index].trim() !== '' && !covered[index]) return false;
  }
  return true;
}

function collectHtmlFlowSyntax(text, flow, syntaxRanges, unsupportedRanges, textBlocks) {
  const source = text.slice(flow.start, flow.end);
  const parseErrors = [];
  let document;
  try {
    document = parseHtml(source, {
      sourceCodeLocationInfo: true,
      onParseError: (error) => parseErrors.push(error.code),
    });
  } catch {
    unsupportedRanges.push({ ...flow, reason: 'html_parse_failure' });
    syntaxRanges.push(flow);
    return;
  }
  if (parseErrors.some((code) => !BENIGN_HTML_PARSE_ERRORS.has(code))) {
    // The tree may be missing or moving raw source. Do not guess which parts
    // are text: hide the whole flow and mark coverage incomplete.
    unsupportedRanges.push({ ...flow, reason: 'unsupported_html_parse_error' });
    syntaxRanges.push(flow);
    return;
  }
  const keptTextRanges = [];
  const knownSyntaxRanges = [];
  const localUnsupported = [];
  const shifted = (location) => ({
    start: flow.start + location.startOffset,
    end: flow.start + location.endOffset,
  });
  const markUnsupported = (range, reason) => {
    syntaxRanges.push(range);
    localUnsupported.push({ ...range, reason });
  };
  function walk(node) {
    if (node.nodeName === '#text') {
      const location = node.sourceCodeLocation;
      if (!location) {
        if (node.value) markUnsupported({ ...flow }, 'html_text_without_location');
        return;
      }
      const range = shifted(location);
      const rawText = source.slice(location.startOffset, location.endOffset).replace(/\r\n?/g, '\n');
      if (rawText === node.value) keptTextRanges.push(range);
      else markUnsupported(range, 'html_text_source_mismatch');
      return;
    }
    if (HTML_RAW_TEXT_ELEMENTS.has(node.tagName)) {
      const location = node.sourceCodeLocation;
      if (location?.startTag) {
        markUnsupported({
          start: flow.start + location.startTag.startOffset,
          end: location.endTag ? flow.start + location.endTag.endOffset : flow.end,
        }, `raw_text:${node.tagName}`);
      } else {
        markUnsupported({ ...flow }, `raw_text_without_location:${node.tagName}`);
      }
      return;
    }
    const location = node.sourceCodeLocation;
    if (node.tagName && location) {
      if (location.startTag) knownSyntaxRanges.push(shifted(location.startTag));
      if (location.endTag) knownSyntaxRanges.push(shifted(location.endTag));
    } else if ((node.nodeName === '#comment' || node.nodeName === '#documentType') && location) {
      knownSyntaxRanges.push(shifted(location));
    }
    for (const child of node.childNodes ?? []) walk(child);
    if (node.content) walk(node.content);
  }
  walk(document);
  syntaxRanges.push(...knownSyntaxRanges);
  keptTextRanges.sort((left, right) => left.start - right.start);
  textBlocks.push(...keptTextRanges);
  const accounted = [...keptTextRanges, ...knownSyntaxRanges, ...localUnsupported]
    .sort((left, right) => left.start - right.start || right.end - left.end);
  let cursor = flow.start;
  for (const part of accounted) {
    if (part.end <= flow.start || part.start >= flow.end) continue;
    const start = Math.max(cursor, part.start);
    const end = Math.min(flow.end, part.end);
    if (end <= start) continue;
    if (start > cursor) {
      const gap = { start: cursor, end: start };
      syntaxRanges.push(gap);
      const gapText = text.slice(gap.start, gap.end);
      if (gapText.trim() !== '' && !isOnlyOrphanEndTagSyntax(gapText)) {
        localUnsupported.push({ ...gap, reason: 'unrecognized_html_source' });
      }
    }
    cursor = end;
  }
  if (cursor < flow.end) {
    const gap = { start: cursor, end: flow.end };
    syntaxRanges.push(gap);
    const gapText = text.slice(gap.start, gap.end);
    if (gapText.trim() !== '' && !isOnlyOrphanEndTagSyntax(gapText)) {
      localUnsupported.push({ ...gap, reason: 'unrecognized_html_source' });
    }
  }
  unsupportedRanges.push(...localUnsupported);
}

function collectInlineHtmlSyntax(text, markdownBlocks, maskedRanges, syntaxRanges, unsupportedRanges) {
  const mask = text.split('');
  for (const range of maskedRanges) markRange(mask, range.start, range.end);
  // Markdown backslash escapes prevent the following '<' from opening HTML.
  for (let index = 0; index < mask.length; index += 1) {
    if (mask[index] !== '<') continue;
    let slashes = 0;
    for (let before = index - 1; before >= 0 && mask[before] === '\\'; before -= 1) slashes += 1;
    if (slashes % 2 === 1) mask[index] = ' ';
  }
  const maskedText = mask.join('');

  for (const block of markdownBlocks) {
    const fragment = maskedText.slice(block.start, block.end);
    if (fragment.trim() === '') continue;

    // parse5's tree builder is used only to detect tags it keeps. Tags emitted
    // by the tokenizer but ignored by the tree builder are unsupported.
    const astStarts = new Set();
    let astFailed = false;
    try {
      const document = parseHtml(fragment, { sourceCodeLocationInfo: true });
      function collectAstRanges(node) {
        const location = node.sourceCodeLocation;
        if (node.tagName && location) {
          if (location.startTag) astStarts.add(location.startTag.startOffset);
        }
        for (const child of node.childNodes ?? []) collectAstRanges(child);
        if (node.content) collectAstRanges(node.content);
      }
      collectAstRanges(document);
    } catch {
      astFailed = true;
    }

    const tokens = [];
    const errors = [];
    const rawRanges = [];
    let activeRaw = null;
    let rawStart = null;
    let tokenizer;
    const addToken = (kind, token) => tokens.push({
      kind,
      start: token.location.startOffset,
      end: token.location.endOffset,
      name: token.tagName,
    });
    tokenizer = new Tokenizer({ sourceCodeLocationInfo: true }, {
      onParseError(error) {
        errors.push({ start: error.startOffset, end: error.endOffset });
      },
      onStartTag(token) {
        addToken('startTag', token);
        if (HTML_RAW_TEXT_ELEMENTS.has(token.tagName) || token.tagName === 'plaintext') {
          activeRaw = token.tagName;
          rawStart = token.location.startOffset;
          tokenizer.state = token.tagName === 'script'
            ? TokenizerMode.SCRIPT_DATA
            : token.tagName === 'plaintext'
              ? TokenizerMode.PLAINTEXT
              : TokenizerMode.RAWTEXT;
        }
      },
      onEndTag(token) {
        addToken('endTag', token);
        if (activeRaw === token.tagName) {
          rawRanges.push({ start: rawStart, end: token.location.endOffset, name: activeRaw });
          activeRaw = null;
          rawStart = null;
          tokenizer.state = TokenizerMode.DATA;
        }
      },
      onComment(token) { addToken('comment', token); },
      onDoctype(token) { addToken('doctype', token); },
      onCharacter() {},
      onNullCharacter() {},
      onWhitespaceCharacter() {},
      onEof() {},
    });
    tokenizer.write(fragment, true);
    if (activeRaw) rawRanges.push({ start: rawStart, end: fragment.length, name: activeRaw });

    for (const raw of rawRanges) {
      const range = { start: block.start + raw.start, end: block.start + raw.end };
      syntaxRanges.push(range);
      unsupportedRanges.push({ ...range, reason: `inline_raw_text:${raw.name}` });
    }
    for (const token of tokens) {
      const range = { start: block.start + token.start, end: block.start + token.end };
      syntaxRanges.push(range);
      const hasError = errors.some((error) => error.start >= token.start && error.start <= token.end);
      // Orphan end tags contain no attributes we need to trust beyond the
      // tokenizer range already masked; tokenizer errors still make them
      // unsupported. Ignored start tags, in contrast, may carry attributes
      // that the tree builder discarded, so they are fail-closed.
      const ignoredByTree = astFailed
        || (token.kind === 'startTag' && !astStarts.has(token.start));
      if (hasError || ignoredByTree) {
        unsupportedRanges.push({
          ...range,
          reason: hasError ? `inline_html_parse_error:${token.name ?? token.kind}` : `inline_html_tree_ignored:${token.name ?? token.kind}`,
        });
      }
    }
  }
}

/**
 * Collect micromark's actual token ranges for code, quotation-opaque syntax
 * (raw HTML and autolinks), and text blocks. Offsets are UTF-16 string
 * positions in the original report; the rest of this module owns quotation
 * and matching policy rather than Markdown grammar.
 */
function findMarkdownRanges(text) {
  const codeRanges = [];
  const textBlocks = [];
  const syntaxRanges = [];
  const htmlFlows = [];
  const blockquoteRanges = [];
  const autolinkRanges = [];
  const resourceRanges = [];
  const definitionRanges = [];
  const referenceRanges = [];
  const unsupportedRanges = [];
  let unclosedCodeFence = false;
  const events = postprocess(parse().document().write(preprocess()(text, undefined, true)));
  for (const [kind, token] of events) {
    if (kind === 'enter' && CODE_TOKENS.has(token.type)) {
      codeRanges.push({ start: token.start.offset, end: token.end.offset });
    } else if (kind === 'enter' && TEXT_BLOCK_TOKENS.has(token.type)) {
      textBlocks.push({ start: token.start.offset, end: token.end.offset });
    } else if (kind === 'enter' && token.type === 'htmlFlow') {
      htmlFlows.push({ start: token.start.offset, end: token.end.offset });
    } else if (kind === 'enter' && token.type === 'blockQuote') {
      blockquoteRanges.push({ start: token.start.offset, end: token.end.offset });
    } else if (kind === 'enter' && token.type === 'htmlText') {
      syntaxRanges.push({ start: token.start.offset, end: token.end.offset });
    } else if (kind === 'enter' && token.type === 'definition') {
      const range = { start: token.start.offset, end: token.end.offset };
      syntaxRanges.push(range);
      definitionRanges.push(range);
    } else if (kind === 'enter' && token.type === 'reference') {
      const range = { start: token.start.offset, end: token.end.offset };
      syntaxRanges.push(range);
      referenceRanges.push(range);
    } else if (kind === 'enter' && token.type === 'resource') {
      const range = { start: token.start.offset, end: token.end.offset };
      syntaxRanges.push(range);
      resourceRanges.push(range);
    } else if (kind === 'enter' && INLINE_OPAQUE_SYNTAX_TOKENS.has(token.type)) {
      const range = { start: token.start.offset, end: token.end.offset };
      syntaxRanges.push(range);
      autolinkRanges.push(range);
    }
  }
  for (const [kind, token] of events) {
    if (kind !== 'enter' || token.type !== 'codeFenced') continue;
    const fences = events.filter(([eventKind, child]) => eventKind === 'enter'
      && child.type === 'codeFencedFence'
      && child.start.offset >= token.start.offset
      && child.end.offset <= token.end.offset);
    if (fences.length < 2) unclosedCodeFence = true;
  }
  const markdownBlocks = textBlocks.slice();
  for (const flow of htmlFlows) {
    const inBlockquote = blockquoteRanges.some((blockquote) => blockquote.start <= flow.start
      && flow.end <= blockquote.end);
    if (inBlockquote) {
      // micromark offsets include blockquote continuation markers inside the
      // flow slice. They are Markdown container syntax, not HTML source.
      syntaxRanges.push(flow);
      unsupportedRanges.push({ ...flow, reason: 'html_flow_in_blockquote' });
    } else {
      collectHtmlFlowSyntax(text, flow, syntaxRanges, unsupportedRanges, textBlocks);
    }
  }
  collectInlineHtmlSyntax(
    text,
    markdownBlocks,
    [
      ...codeRanges,
      ...autolinkRanges,
      ...resourceRanges,
      ...definitionRanges,
      ...referenceRanges,
    ],
    syntaxRanges,
    unsupportedRanges,
  );
  codeRanges.sort((left, right) => left.start - right.start || right.end - left.end);
  textBlocks.sort((left, right) => left.start - right.start || right.end - left.end);
  syntaxRanges.sort((left, right) => left.start - right.start || right.end - left.end);
  unsupportedRanges.sort((left, right) => left.start - right.start || right.end - left.end);
  const mergedUnsupported = [];
  for (const range of unsupportedRanges) {
    const previous = mergedUnsupported.at(-1);
    if (previous && range.start <= previous.end) previous.end = Math.max(previous.end, range.end);
    else mergedUnsupported.push({ ...range });
  }
  return {
    codeRanges,
    textBlocks,
    syntaxRanges,
    unsupportedRanges: mergedUnsupported,
    unclosedCodeFence,
  };
}

function maskNonQuotationSyntax(text, ranges) {
  const mask = text.split('');
  for (const range of ranges) markRange(mask, range.start, range.end);
  return mask.join('');
}

const ASCII_PUNCTUATION = new Set("!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~");

function decodeTextSegment(text, start, end) {
  let decoded = '';
  for (let index = start; index < end; index += 1) {
    if (text[index] === '\\' && index + 1 < end && ASCII_PUNCTUATION.has(text[index + 1])) {
      decoded += text[index + 1];
      index += 1;
    } else {
      decoded += text[index];
    }
  }
  return decoded;
}

/**
 * Decode ASCII-punctuation escapes outside Markdown code tokens. This is not
 * a complete CommonMark escape-context implementation: raw HTML and autolinks
 * are masked only for delimiter detection and are not distinguished here.
 */
function decodeMarkdownEscapes(text, start, end, codeRanges) {
  let decoded = '';
  let cursor = start;
  for (const range of codeRanges) {
    if (range.end <= cursor) continue;
    if (range.start >= end) break;
    const codeStart = Math.max(cursor, range.start);
    const codeEnd = Math.min(end, range.end);
    if (codeEnd <= codeStart) continue;
    if (codeStart > cursor) decoded += decodeTextSegment(text, cursor, codeStart);
    decoded += text.slice(codeStart, codeEnd);
    cursor = codeEnd;
  }
  if (cursor < end) decoded += decodeTextSegment(text, cursor, end);
  return decoded;
}

function positionAt(lineStarts, index) {
  let low = 0;
  let high = lineStarts.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (lineStarts[middle] <= index) low = middle;
    else high = middle - 1;
  }
  return { line: low + 1, column: index - lineStarts[low] + 1 };
}

function scanReport(reportText) {
  if (typeof reportText !== 'string') throw new TypeError('report text must be a string');
  const {
    codeRanges,
    textBlocks,
    syntaxRanges,
    unsupportedRanges,
    unclosedCodeFence,
  } = findMarkdownRanges(reportText);
  const masked = maskNonQuotationSyntax(reportText, [...codeRanges, ...syntaxRanges]);
  const lineStarts = [0];
  for (let index = 0; index < reportText.length; index += 1) {
    if (reportText[index] === '\r') {
      if (reportText[index + 1] === '\n') index += 1;
      lineStarts.push(index + 1);
    } else if (reportText[index] === '\n') {
      lineStarts.push(index + 1);
    }
  }
  const stack = [];
  const spans = [];
  const asciiCandidates = [];
  const issues = [];
  function makeSpan(frame, index, quote) {
    return {
      text: reportText.slice(frame.index + 1, index),
      quote,
      ...positionAt(lineStarts, frame.index),
      endLine: positionAt(lineStarts, index).line,
      contentStart: frame.index + 1,
      contentEnd: index,
    };
  }
  for (let index = 0; index < masked.length; index += 1) {
    const symbol = masked[index];
    const quote = QUOTE_PAIRS.get(symbol);
    if (!quote) continue;
    if (quote.kind === 'ascii') {
      let slashes = 0;
      for (let before = index - 1; before >= 0 && masked[before] === '\\'; before -= 1) slashes += 1;
      if (slashes % 2 === 1) continue;
      if (stack.length > 0 && stack.at(-1).kind === 'ascii') {
        const frame = stack.pop();
        if (stack.length === 0) asciiCandidates.push(makeSpan(frame, index, 'ascii'));
      } else {
        stack.push({ kind: 'ascii', index });
      }
      continue;
    }
    if (quote.role === 'open') {
      stack.push({ kind: quote.kind, index });
      continue;
    }
    if (stack.length > 0 && stack.at(-1).kind === quote.kind) {
      const frame = stack.pop();
      if (stack.length === 0) spans.push(makeSpan(frame, index, quote.kind));
    } else {
      issues.push({
        kind: 'unpaired_closing_quote',
        quote: quote.kind,
        symbol,
        ...positionAt(lineStarts, index),
        excerpt: reportText.slice(index, index + 80),
      });
    }
  }
  for (const frame of stack) {
    issues.push({
      kind: 'unclosed_quote',
      quote: frame.kind,
      symbol: frame.kind === 'curly' ? '“' : frame.kind === 'corner' ? '「' : '"',
      ...positionAt(lineStarts, frame.index),
      excerpt: reportText.slice(frame.index, Math.min(reportText.length, frame.index + 80)),
    });
  }

  // Unescaped ASCII quotes cannot be nested reliably. Top-level candidates are
  // grouped by the Markdown paragraph/heading that must contain both of their
  // delimiters. A candidate crossing a block boundary, or outside any text
  // block, is rejected rather than checked as a fragment.
  // Within a group, only nonempty, unwrapped adjacent spans separated by
  // whitespace are unambiguous. Anything else could be an unclosed outer
  // quotation containing an empty/whitespace or prose inner quotation.
  const asciiGroups = new Map();
  for (const candidate of asciiCandidates) {
    const opening = candidate.contentStart - 1;
    const closing = candidate.contentEnd;
    const blockIndex = textBlocks.findIndex((block) => block.start <= opening
      && closing < block.end);
    const key = blockIndex === -1 ? 'outside-text-blocks' : blockIndex;
    if (!asciiGroups.has(key)) asciiGroups.set(key, []);
    asciiGroups.get(key).push(candidate);
  }
  for (const [key, group] of asciiGroups) {
    const ambiguous = key === 'outside-text-blocks' || (group.length > 1 && (group.some((candidate) => {
      const trimmed = candidate.text.trim();
      return trimmed === '' || trimmed !== candidate.text;
    }) || group.some((candidate, index) => index > 0
      && reportText.slice(group[index - 1].contentEnd + 1, candidate.contentStart - 1).trim() !== '')));
    if (ambiguous) {
      const first = group[0];
      issues.push({
        kind: 'ambiguous_ascii_quote_sequence',
        quote: 'ascii',
        symbol: '"',
        ...positionAt(lineStarts, first.contentStart - 1),
        excerpt: reportText.slice(first.contentStart - 1, Math.min(reportText.length, first.contentStart - 1 + 80)),
      });
    } else {
      spans.push(...group);
    }
  }
  spans.sort((left, right) => left.line - right.line || left.column - right.column);
  issues.sort((left, right) => left.line - right.line || left.column - right.column);
  return { spans, issues, codeRanges, unsupportedRanges, unclosedCodeFence };
}

/**
 * Extract outer quoted spans from a Markdown report. Supported quotation
 * forms are “...”, 「...」 and paired straight ASCII double quotes. Fenced
 * code, inline code, and single quotation marks/apostrophes are ignored.
 */
export function extractQuotedSpans(reportText) {
  const { spans, issues } = scanReport(reportText);
  return {
    spans: spans.map(({ contentStart, contentEnd, ...span }) => span),
    issues,
  };
}

/**
 * Normalize only whitespace (including line wrapping). Case, wording, numbers,
 * and punctuation remain significant, matching NovelCritic's quotation rule.
 */
export function normalizeForQuoteMatch(text) {
  if (typeof text !== 'string') throw new TypeError('text must be a string');
  return text.replace(/\s+/gu, ' ').trim();
}

/**
 * Verify all extracted outer quotations against any supplied source.
 * Returned evidence never includes source text; only report spans and source
 * indices are reported.
 */
export function verifyQuotes(reportText, sources) {
  if (typeof reportText !== 'string') throw new TypeError('report text must be a string');
  const sourceList = Array.isArray(sources) ? sources : [sources];
  if (sourceList.length === 0) throw new TypeError('at least one source text is required');
  if (sourceList.some((source) => typeof source !== 'string')) {
    throw new TypeError('source texts must be strings');
  }
  const normalizedSources = sourceList.map(normalizeForQuoteMatch);
  if (normalizedSources.some((source) => source === '')) {
    throw new TypeError('source text must not be empty after whitespace normalization');
  }
  const {
    spans,
    issues,
    codeRanges,
    unsupportedRanges,
    unclosedCodeFence,
  } = scanReport(reportText);
  const quotes = spans.map((span) => {
    const decoded = decodeMarkdownEscapes(reportText, span.contentStart, span.contentEnd, codeRanges);
    const normalized = normalizeForQuoteMatch(decoded);
    const matchedSources = [];
    if (normalized !== '') {
      normalizedSources.forEach((source, index) => {
        if (source.includes(normalized)) matchedSources.push(index);
      });
    }
    return {
      text: span.text,
      quote: span.quote,
      line: span.line,
      column: span.column,
      endLine: span.endLine,
      normalized,
      matched: matchedSources.length > 0,
      matchedSources,
    };
  });
  const unmatched = quotes.filter((quote) => !quote.matched);
  const incompleteReasons = [];
  if (codeRanges.length > 0) incompleteReasons.push('code_regions');
  if (unclosedCodeFence) incompleteReasons.push('unclosed_code_fence');
  if (unsupportedRanges.length > 0) incompleteReasons.push('unsupported_html_content');
  const failed = issues.length > 0 || unmatched.length > 0;
  const status = failed
    ? 'failed'
    : incompleteReasons.length > 0
      ? 'incomplete'
      : quotes.length > 0 ? 'verified' : 'no_quotes_found';
  return {
    ok: !failed,
    status,
    coverage: {
      complete: incompleteReasons.length === 0,
      codeRegions: codeRanges.length,
      unsupportedHtmlRegions: unsupportedRanges.length,
      unclosedCodeFence,
    },
    incompleteReasons,
    semanticVerification: 'not-performed',
    normalization: 'Markdown ASCII punctuation escapes decoded outside code; code backslashes and sources remain literal; inline HTML tokenized locally per Markdown block with tokenizer/tree audit; flow HTML text source-validated; code/autolink/resource/definition/reference/HTML syntax hidden from delimiter scanning; blockquote-contained HTML flows and raw-text unsupported; raw HTML/autolink escape contexts limited; hard breaks and HTML entities not rendered; Unicode whitespace collapsed; case, wording, numbers and punctuation significant.',
    totals: {
      quotes: quotes.length,
      matched: quotes.length - unmatched.length,
      unmatched: unmatched.length,
      issues: issues.length,
      sources: sourceList.length,
    },
    quotes,
    unmatched,
    issues,
  };
}

function usage() {
  return [
    'Usage:',
    '  node scripts/verify-quotes.mjs --source <file> [--source <file> ...] --report <file> [--json]',
    '',
    'Checks raw quotation spans in a Markdown report against source text; it is not a renderer.',
    'Whitespace is collapsed before exact, case-sensitive substring matching; wording,',
    'numbers and punctuation must match a supplied source.',
    'micromark identifies Markdown code, HTML/autolink syntax and text blocks;',
    'parse5 validates top-level HTML-flow text; per Markdown block, Tokenizer ranges plus tree audit parse inline HTML.',
    'Markdown definitions, inline resources and hidden second reference labels are masked; first visible labels remain.',
    'Blockquote-contained HTML-flow slices are masked conservatively and reported incomplete.',
    'Markdown punctuation escapes outside code are decoded; code backslashes and sources stay literal.',
    'ASCII candidates need both delimiters in one paragraph/heading; ambiguous sequences fail closed.',
    'HTML syntax quotes are ignored; inline raw-text (including unclosed through block end) is unsupported.',
    'HTML text nodes/gaps must reconcile with source; ignored start tags and tag errors are incomplete.',
    'Raw HTML/autolink escape contexts remain limited.',
    'Line-end backslash hard breaks and HTML entities are not rendered or decoded.',
    'Both files must be UTF-8.',
    'status is verified, failed, incomplete, or no_quotes_found. ok/exit 0 alone does not mean',
    'a quotation was verified: check status === "verified". Exit 1 means failed/invalid input;',
    'incomplete and no_quotes_found exit 0 and are not successful verification claims.',
    'This never verifies semantic support.',
  ].join('\n');
}

function parseArgs(argv) {
  const options = { sources: [], report: null, json: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') return { help: true };
    if (arg === '--json') {
      options.json = true;
      continue;
    }
    if (arg === '--source' || arg === '--report') {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith('--')) throw new Error(`${arg} needs a file path`);
      if (arg === '--source') options.sources.push(value);
      else {
        if (options.report !== null) throw new Error('--report may only be specified once');
        options.report = value;
      }
      index += 1;
      continue;
    }
    if (arg.startsWith('-')) throw new Error(`unknown option: ${arg}`);
    throw new Error(`unexpected positional argument: ${arg}`);
  }
  if (options.sources.length === 0) throw new Error('--source is required');
  if (options.report === null) throw new Error('--report is required');
  return options;
}

function renderText(result) {
  const headings = {
    verified: 'PASS',
    failed: 'FAIL',
    incomplete: 'INCOMPLETE',
    no_quotes_found: 'NO QUOTES FOUND',
  };
  const lines = [`Quote verification: ${headings[result.status]}`];
  if (result.status === 'no_quotes_found') {
    lines.push('No verifiable quotations were found; no quotation presence was verified.');
  } else {
    lines.push(
      `Quotes: ${result.totals.matched}/${result.totals.quotes} matched across `
      + `${result.totals.sources} source(s); ${result.totals.issues} issue(s).`,
    );
  }
  if (!result.coverage.complete) {
    const skipped = [];
    if (result.coverage.codeRegions > 0) skipped.push(`${result.coverage.codeRegions} code region(s)`);
    if (result.coverage.unsupportedHtmlRegions > 0) {
      skipped.push(`${result.coverage.unsupportedHtmlRegions} unsupported HTML region(s)`);
    }
    if (result.coverage.unclosedCodeFence) skipped.push('unclosed code fence');
    lines.push(`Coverage: INCOMPLETE (${skipped.join(', ')}); skipped content was not fully verified.`);
  }
  for (const quote of result.unmatched) {
    lines.push(`UNMATCHED line ${quote.line}, column ${quote.column}: ${quote.quote === 'curly' ? '“' : quote.quote === 'corner' ? '「' : '"'}${quote.text}${quote.quote === 'curly' ? '”' : quote.quote === 'corner' ? '」' : '"'}`);
  }
  for (const issue of result.issues) {
    lines.push(`${issue.kind.toUpperCase()} line ${issue.line}, column ${issue.column}: ${issue.excerpt}`);
  }
  lines.push('Semantic support was not checked; this script verifies textual presence only.');
  return lines.join('\n');
}

async function main(argv) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`novelcritic quotes: ${error.message}\n`);
    process.exitCode = 1;
    return;
  }
  if (options.help) {
    process.stdout.write(`${usage()}\n`);
    return;
  }
  try {
    const reportText = readText(path.resolve(options.report));
    const sources = options.sources.map((file) => readText(path.resolve(file)));
    const result = verifyQuotes(reportText, sources);
    process.stdout.write(`${options.json ? JSON.stringify(result, null, 2) : renderText(result)}\n`);
    if (!result.ok) process.exitCode = 1;
  } catch (error) {
    process.stderr.write(`novelcritic quotes: ${error.message}\n`);
    process.exitCode = 1;
  }
}

const isMain = (() => {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return fs.realpathSync(entry) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isMain) await main(process.argv.slice(2));
