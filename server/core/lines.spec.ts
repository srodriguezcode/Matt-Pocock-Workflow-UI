import { describe, expect, it } from 'vitest';
import { splitLines } from './lines.ts';

async function linesOf(...chunks: string[]): Promise<string[]> {
  async function* source() {
    yield* chunks;
  }
  const lines: string[] = [];
  for await (const line of splitLines(source())) lines.push(line);
  return lines;
}

describe('splitting a stream into lines', () => {
  it('joins a line that spans several chunks', async () => {
    expect(await linesOf('one\ntw', 'o', '-more\nthree')).toEqual(['one', 'two-more', 'three']);
  });

  it('keeps empty lines and adds none after a final newline', async () => {
    expect(await linesOf('one\n', '\ntwo\n')).toEqual(['one', '', 'two']);
  });

  it('leaves the Unicode line separators inside a line', async () => {
    expect(await linesOf('"a\u2028b\u2029c"\n')).toEqual(['"a\u2028b\u2029c"']);
  });
});
