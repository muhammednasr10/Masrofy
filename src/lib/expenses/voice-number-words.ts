const NUMBER_WORDS: Record<string, number> = {
  صفر: 0,
  واحد: 1,
  واحدة: 1,
  واحده: 1,
  اتنين: 2,
  اثنين: 2,
  اتنينن: 2,
  تلاتة: 3,
  ثلاثة: 3,
  تلاته: 3,
  اربعة: 4,
  أربعة: 4,
  اربعه: 4,
  خمسة: 5,
  خمسه: 5,
  ستة: 6,
  سته: 6,
  سبعة: 7,
  سبعه: 7,
  تمانية: 8,
  ثمانية: 8,
  تمانيه: 8,
  تسعة: 9,
  تسعه: 9,
  عشرة: 10,
  عشره: 10,
  عشر: 10,
  حداشر: 11,
  احداشر: 11,
  اتناشر: 12,
  اثناشر: 12,
  تلاتاشر: 13,
  تلتاشر: 13,
  اربعتاشر: 14,
  خمستاشر: 15,
  ستاشر: 16,
  سبعتاشر: 17,
  تمنتاشر: 18,
  تسعتاشر: 19,
  عشرين: 20,
  تلاتين: 30,
  ثلاثين: 30,
  اربعين: 40,
  أربعين: 40,
  خمسين: 50,
  ستين: 60,
  سبعين: 70,
  تمانين: 80,
  ثمانين: 80,
  تسعين: 90,
  مية: 100,
  مائه: 100,
  مئة: 100,
  ميه: 100,
  ميتين: 200,
  مئتين: 200,
  تلتمية: 300,
  تلاتمية: 300,
  ربعمية: 400,
  خمسمية: 500,
  ستمية: 600,
  سبعمية: 700,
  تمنمية: 800,
  تسعمية: 900,
  الف: 1000,
  ألف: 1000,
  الفين: 2000,
  ألفين: 2000,
};

function foldNumberWord(token: string) {
  return token
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/^و/, "");
}

const FOLDED_NUMBER_WORDS = Object.fromEntries(
  Object.entries(NUMBER_WORDS).map(([word, value]) => [foldNumberWord(word), value]),
);

function numberValue(token: string) {
  const stripped = token.replace(/^ب/, "");
  const candidates = [token, stripped, foldNumberWord(token), foldNumberWord(stripped)];

  for (const candidate of candidates) {
    if (!candidate) {
      continue;
    }

    if (NUMBER_WORDS[candidate] != null) {
      return NUMBER_WORDS[candidate];
    }

    if (FOLDED_NUMBER_WORDS[candidate] != null) {
      return FOLDED_NUMBER_WORDS[candidate];
    }
  }

  return null;
}

function parseNumberPhrase(tokens: string[], start: number) {
  let total = 0;
  let current = 0;
  let index = start;
  let consumed = 0;

  while (index < tokens.length) {
    const raw = tokens[index] ?? "";
    if (raw === "و") {
      if (consumed === 0) {
        break;
      }
      index += 1;
      continue;
    }

    const value = numberValue(raw);
    if (value == null) {
      break;
    }

    if (value >= 1000) {
      current = (current || 1) * value;
      total += current;
      current = 0;
    } else {
      current += value;
    }

    consumed += 1;
    index += 1;
  }

  if (consumed === 0) {
    return null;
  }

  return { value: total + current, next: index };
}

/** Turn spoken Egyptian amounts like "مية وعشرين" into digits before parsing. */
export function replaceSpokenArabicNumbers(text: string) {
  const tokens = text.split(/\s+/).filter(Boolean);
  const output: string[] = [];

  for (let index = 0; index < tokens.length; ) {
    const parsed = parseNumberPhrase(tokens, index);
    if (parsed && parsed.value > 0) {
      output.push(String(parsed.value));
      index = parsed.next;
      continue;
    }

    output.push(tokens[index] ?? "");
    index += 1;
  }

  return output.join(" ");
}
