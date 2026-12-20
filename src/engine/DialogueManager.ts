import type { NLPAnalysisResult } from "./NLPEngine";

/**
 * Backward-chaining slot-filling dialogue helper.
 *
 * While the inference engine is waiting for a missing slot fact, the kiosk must
 * treat the citizen's next message as an ANSWER to that question, whether the
 * citizen tapped a Yes/No button or simply typed "ndiyo" / "yes I have it".
 *
 * The only exception: a message that is clearly a brand-new service request
 * (it names a different agency/document or asks for a different action AND is
 * not a direct polarity word) should start a new conversation. That decision is
 * delegated to the caller via `startNewQueryRegex` so the dialogue manager stays
 * independent of the regex details.
 */

export type SlotAnswer = { fact: string; value: boolean };

const AFFIRMATIVE =
  /^(?:yes|yeah|yep|yup|sure|ok|okay|ndiyo|ndio|nina|niko(?:\s+na)?|iko|ipo|nipo|tayari|ready|true|sawa|na\s+ndiyo|ndiyo\s+nina|yes\s+i\s+have|i\s+have)\b/i;

const NEGATIVE =
  /^(?:no|nope|nah|hapana|hapana\s+bado|sina|la|bado|si\s+jabeba|sijabeba|not\s+yet|don['’]?t|dont|do\s+not|not|false|missing|hakuna|haiko|sipo|sina\s+bado)\b/i;

/**
 * Returns a boolean polarity for a short yes/no answer, or `null` when the
 * message is not a direct answer.
 *
 * The whole message is inspected (not just the first words and not just the
 * first six words) so natural sentences such as
 * "Yes I know my ID number and I also want to go to KRA" are still treated as
 * an answer to the active slot question.
 */
export function parsePolarityAnswer(text: string): boolean | null {
  const t = text.trim();
  if (!t) return null;

  // A message containing both a negative and an affirmative trigger is
  // ambiguous - the first polarity word wins (e.g. "no, I don't have it").
  const firstAff = t.search(AFFIRMATIVE);
  const firstNeg = t.search(NEGATIVE);

  if (firstNeg !== -1 && (firstAff === -1 || firstNeg < firstAff)) return false;
  if (firstAff !== -1) return true;
  return null;
}

/**
 * `true` when the message should be treated as an answer to the currently
 * active slot question rather than a new service query.
 */
export function isSlotAnswer(text: string): boolean {
  return parsePolarityAnswer(text) !== null;
}

/**
 * Builds the `dialogueSlotAnswers` record for the active question. Returns
 * `null` when the message is not an answer (caller should start a new query).
 */
export function answerSlot(
  text: string,
  activeQuestion: { fact: string } | null,
): SlotAnswer | null {
  if (!activeQuestion) return null;
  const polarity = parsePolarityAnswer(text);
  if (polarity === null) return null;
  return { fact: activeQuestion.fact, value: polarity };
}

/**
 * Convenience wrapper: applies the slot answer to the existing slot map.
 * Exported so `App.tsx` stays thin and testable.
 */
export function applySlotAnswer(
  slots: Record<string, boolean>,
  answer: SlotAnswer,
): Record<string, boolean> {
  return { ...slots, [answer.fact]: answer.value };
}

export type { NLPAnalysisResult };
