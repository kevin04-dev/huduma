import defaultKB from '../data/kb.json';
import type { NLPAnalysisResult } from './NLPEngine';

export type KnowledgeBaseData = Omit<typeof defaultKB, 'rules'> & {
  rules: ProductionRule[];
};

export interface RuleCondition {
  fact: string;
  op: '==' | '!=';
  value: boolean | string | number;
}

export interface ProductionRule {
  id: string;
  name: string;
  category: string;
  priority: number;
  cf: number;
  conditions: RuleCondition[];
  conclusion: {
    fact: string;
    value: boolean | string | number;
  };
  explanation: string;
}

export interface WorkingFact {
  fact: string;
  value: boolean | string | number;
  cf: number;
  source: string;
}

export interface FiredRuleTrace {
  step: number;
  ruleId: string;
  ruleName: string;
  category: string;
  specificity: number;
  ruleCF: number;
  premiseCF: number;
  combinedConclusionCF: number;
  conclusionFact: string;
  conclusionValue: boolean | string | number;
  explanation: string;
  conflictCandidates: string[];
  /** True when this rule was skipped by the refractory check because its
   *  conclusion was already established with the same value (shown in the
   *  Rule Trace so the trace tells the whole truth about what fired). */
  blockedByRefractory?: boolean;
  /** Result of trying to fire this rule: `fired` (conclusion written or CF
   *  combined) or `suppressed` (conclusion already proven, rule was skipped). */
  resolution?: 'fired' | 'suppressed';
}

export interface SlotQuestion {
  fact: string;
  label: string;
  en: string;
  sw: string;
  yesHint: string;
  noHint: string;
}

export interface InferenceResult {
  targetAgency: 'NRB' | 'KRA' | 'NTSA' | 'DCI' | 'SHA' | null;
  goalId: string | null;
  goalTitle: string | null;
  goalSwTitle: string | null;
  goalCF: number;
  eligibilityState: 'ELIGIBLE' | 'BLOCKED' | 'NEEDS_INFO' | 'NO_MATCH';
  eligibilityCF: number;
  advice: string;
  missingSlots: SlotQuestion[];
  activeQuestion: SlotQuestion | null;
  filledSlots: Array<{ fact: string; label: string; value: boolean | string | number; cf: number }>;
  firedRules: FiredRuleTrace[];
  goalStack: string[];
  workingMemory: WorkingFact[];
}

export class InferenceEngine {
  private kb: KnowledgeBaseData;

  constructor(customKB?: KnowledgeBaseData) {
    this.kb = customKB
      ? structuredClone(customKB)
      : (structuredClone(defaultKB) as unknown as KnowledgeBaseData);
  }

  public getKB(): KnowledgeBaseData {
    return this.kb;
  }

  public updateKB(nextKB: KnowledgeBaseData): void {
    this.kb = structuredClone(nextKB);
  }

  public updateRule(ruleId: string, patch: Partial<ProductionRule>): boolean {
    const idx = this.kb.rules.findIndex((r) => r.id === ruleId);
    if (idx === -1) return false;
    this.kb.rules[idx] = { ...this.kb.rules[idx], ...patch };
    return true;
  }

  public addRule(rule: ProductionRule): void {
    const existingIdx = this.kb.rules.findIndex((r) => r.id === rule.id);
    if (existingIdx >= 0) {
      this.kb.rules[existingIdx] = rule;
    } else {
      this.kb.rules.push(rule);
    }
  }

  /**
   * MYCIN Certainty Factor combination formula
   */
  private combineCF(cf1: number, cf2: number): number {
    if (cf1 >= 0 && cf2 >= 0) {
      return Number((cf1 + cf2 * (1 - cf1)).toFixed(4));
    }
    if (cf1 < 0 && cf2 < 0) {
      return Number((cf1 + cf2 * (1 + cf1)).toFixed(4));
    }
    const denom = 1 - Math.min(Math.abs(cf1), Math.abs(cf2));
    if (denom === 0) return 0;
    return Number(((cf1 + cf2) / denom).toFixed(4));
  }

  private evaluateCondition(
    cond: RuleCondition,
    wm: Map<string, WorkingFact>
  ): { satisfied: boolean; cf: number } {
    const factEntry = wm.get(cond.fact);
    if (!factEntry) return { satisfied: false, cf: 0 };

    const match =
      cond.op === '==' ? factEntry.value === cond.value : factEntry.value !== cond.value;

    if (!match) return { satisfied: false, cf: 0 };
    // The premise CF is the *magnitude* of belief in the fact; the sign of the
    // final conclusion is carried by the rule's own CF (a negative rule CF is
    // a negative constraint, e.g. "missing OB abstract -> BLOCKED").
    return { satisfied: true, cf: Math.abs(factEntry.cf) };
  }

  /**
   * Runs Forward-Intent Deduction + Backward-Chaining Goal & Slot Verification
   * with explicit Conflict Resolution.
   */
  public infer(
    nlpResult: NLPAnalysisResult,
    dialogueSlotAnswers: Record<string, boolean | string | number> = {}
  ): InferenceResult {
    // 1. Seed Working Memory from NLP Pipeline + Dialogue Slot Answers
    const wm = new Map<string, WorkingFact>();

    for (const [fact, data] of Object.entries(nlpResult.inferredFacts)) {
      wm.set(fact, {
        fact,
        value: data.value,
        cf: data.cf,
        source: data.source,
      });
    }

    for (const [fact, val] of Object.entries(dialogueSlotAnswers)) {
      wm.set(fact, {
        fact,
        value: val,
        cf: 0.99,
        source: 'Backward-Chaining Dialogue Slot',
      });
    }

    const firedIds = new Set<string>();
    const firedRules: FiredRuleTrace[] = [];
    const goalStack: string[] = [
      'GOAL_0: Resolve Citizen Service Intent (service_goal)',
    ];

    // 2. Conflict Resolution Loop (Intent Routing & Fallback Rules)
    // Helper: true when any intent-routing rule is currently satisfied and
    // has not been fired yet. Used to decide whether TF-IDF fallback rules may
    // compete in the conflict set.
    const hasEligibleRoutingRule = (wm: Map<string, WorkingFact>): boolean => {
      for (const rule of this.kb.rules as ProductionRule[]) {
        if (rule.category !== 'INTENT_ROUTING') continue;
        if (firedIds.has(rule.id)) continue;
        let allMet = true;
        for (const cond of rule.conditions) {
          if (!this.evaluateCondition(cond, wm).satisfied) {
            allMet = false;
            break;
          }
        }
        if (allMet) return true;
      }
      return false;
    };

    // One rule fires per cycle; eligible rules are sorted by specificity,
    // priority and |CF|. A rule whose conclusion (fact + value) is already
    // proven is refractory: skipped for the rest of the pass and reported in
    // the trace as `suppressed`.
    let step = 0;
    let progress = true;
    while (progress && step < 40) {
      progress = false;

      // Gather eligible rules (not already fired).
      // Phased resolution: a goal-routing pass resolves `service_goal` first
      // (INTENT_ROUTING rules only); the TF-IDF fallback rules (category
      // TFIDF_FALLBACK) are only allowed to compete when no routing rule
      // matches; after the goal is resolved only ELIGIBILITY_CHECK rules run.
      // A BLOCKED eligibility is a hard constraint: it is never overwritten by
      // an ELIGIBLE corroboration of the same fact in a later cycle.
      const currentGoal = wm.get('service_goal');
      const goalResolved = currentGoal !== undefined;
      const eligibilityResolved = wm.has('eligibility_status');
      const allowFallback = !goalResolved && !hasEligibleRoutingRule(wm);
      const conflictSet: Array<{ rule: ProductionRule; premiseCF: number }> = [];

      for (const rule of this.kb.rules as ProductionRule[]) {
        if (firedIds.has(rule.id)) continue;
        if (rule.category === 'TFIDF_FALLBACK' && !allowFallback) continue;
        if (rule.category === 'INTENT_ROUTING' && goalResolved) continue;
        if (rule.category === 'TFIDF_FALLBACK' && goalResolved) continue;
        // Service-goal routing and eligibility checks are separate phases.
        // Once a goal is known, only rules for that specific goal may resolve.
        if (rule.category === 'ELIGIBILITY_CHECK' && !goalResolved) continue;
        if (rule.category === 'ELIGIBILITY_CHECK' && eligibilityResolved) continue;

        let minPremiseCF = 1.0;
        let allMet = true;
        for (const cond of rule.conditions) {
          const res = this.evaluateCondition(cond, wm);
          if (!res.satisfied) {
            allMet = false;
            break;
          }
          minPremiseCF = Math.min(minPremiseCF, res.cf);
        }

        if (!allMet) continue;

        // Refractory elimination: an already-proven conclusion (same fact and
        // same value) does not fire again. A conflicting value (e.g. a later
        // BLOCKED rule after ELIGIBLE) is a genuine conflict and still fires.
        const proven = wm.get(rule.conclusion.fact);
        if (proven && proven.value === rule.conclusion.value) {
          continue;
        }
        // A TF-IDF fallback rule must never replace a goal that a symbolic
        // routing rule has already established.
        if (
          rule.category === 'TFIDF_FALLBACK' &&
          rule.conclusion.fact === 'service_goal' &&
          wm.has('service_goal')
        ) {
          continue;
        }

        conflictSet.push({ rule, premiseCF: minPremiseCF });
      }

      if (conflictSet.length === 0) break;

      // Explicit Conflict Resolution:
      // 1) Specificity (condition count descending)
      // 2) Priority descending
      // 3) |CF| descending
      // 4) Declaration order tie-breaker
      conflictSet.sort((a, b) => {
        // Hard negative eligibility constraints take precedence over positive
        // readiness rules when both are satisfied (e.g. missing Parent ID even
        // though age and birth certificate are present).
        const aBlocked = a.rule.category === 'ELIGIBILITY_CHECK' && a.rule.conclusion.value === 'BLOCKED';
        const bBlocked = b.rule.category === 'ELIGIBILITY_CHECK' && b.rule.conclusion.value === 'BLOCKED';
        if (aBlocked !== bBlocked) return aBlocked ? -1 : 1;
        if (b.rule.conditions.length !== a.rule.conditions.length) {
          return b.rule.conditions.length - a.rule.conditions.length;
        }
        if (b.rule.priority !== a.rule.priority) {
          return b.rule.priority - a.rule.priority;
        }
        return Math.abs(b.rule.cf) - Math.abs(a.rule.cf);
      });

      const winner = conflictSet[0];
      firedIds.add(winner.rule.id);
      step++;
      progress = true;

      const propagatedCF = Number((winner.premiseCF * winner.rule.cf).toFixed(4));
      const conclusionKey = winner.rule.conclusion.fact;
      const conclusionVal = winner.rule.conclusion.value;

      const existing = wm.get(conclusionKey);
      let finalCF = propagatedCF;

      if (existing && existing.value === conclusionVal) {
        // Should be unreachable thanks to the refractory check above, but the
        // MYCIN combination stays here for any custom rule that bypasses it.
        finalCF = this.combineCF(existing.cf, propagatedCF);
        wm.set(conclusionKey, {
          fact: conclusionKey,
          value: conclusionVal,
          cf: finalCF,
          source: `${existing.source} + ${winner.rule.id}`,
        });
      } else {
        // New conclusion, or a genuine conflict with a different value. Winner
        // of the conflict set always replaces the contradicted value.
        wm.set(conclusionKey, {
          fact: conclusionKey,
          value: conclusionVal,
          cf: propagatedCF,
          source: `Rule ${winner.rule.id}`,
        });
      }

      firedRules.push({
        step,
        ruleId: winner.rule.id,
        ruleName: winner.rule.name,
        category: winner.rule.category,
        specificity: winner.rule.conditions.length,
        ruleCF: winner.rule.cf,
        premiseCF: Number(winner.premiseCF.toFixed(4)),
        combinedConclusionCF: finalCF,
        conclusionFact: conclusionKey,
        conclusionValue: conclusionVal,
        explanation: winner.rule.explanation,
        conflictCandidates: conflictSet.map((c) => c.rule.id),
        resolution: 'fired',
      });
    }

    // Trailing refractory rules: eligible rules that were never fired because
    // their conclusion was already established (same fact + identical value).
    // They are reported in the trace as `suppressed` so the XAI panel shows
    // the full picture. A goal rule is also suppressed when a routing rule
    // already resolved the goal (R21/R22/R46-R52 are only a fallback).
    const traceGoalResolved = wm.has('service_goal');
    const traceEligibilityResolved = wm.has('eligibility_status');
    for (const rule of this.kb.rules as ProductionRule[]) {
      if (firedIds.has(rule.id)) continue;

      let minPremiseCF = 1.0;
      let allMet = true;
      for (const cond of rule.conditions) {
        const res = this.evaluateCondition(cond, wm);
        if (!res.satisfied) {
          allMet = false;
          break;
        }
        minPremiseCF = Math.min(minPremiseCF, res.cf);
      }
      if (!allMet) continue;
      if (rule.category === 'ELIGIBILITY_CHECK' && !traceGoalResolved) continue;
      if (rule.category === 'ELIGIBILITY_CHECK' && traceEligibilityResolved) continue;
      if (rule.category === 'INTENT_ROUTING' && traceGoalResolved) continue;
      if (rule.category === 'TFIDF_FALLBACK' && traceGoalResolved) continue;

      const proven = wm.get(rule.conclusion.fact);
      const sameConclusion = Boolean(proven && proven.value === rule.conclusion.value);
      const fallbackBlocked =
        rule.category === 'TFIDF_FALLBACK' &&
        rule.conclusion.fact === 'service_goal' &&
        wm.has('service_goal');
      if (!sameConclusion && !fallbackBlocked) continue;

      firedRules.push({
        step: firedRules.length + 1,
        ruleId: rule.id,
        ruleName: rule.name,
        category: rule.category,
        specificity: rule.conditions.length,
        ruleCF: rule.cf,
        premiseCF: Number(minPremiseCF.toFixed(4)),
        combinedConclusionCF: proven?.cf ?? Number((minPremiseCF * rule.cf).toFixed(4)),
        conclusionFact: rule.conclusion.fact,
        conclusionValue: rule.conclusion.value,
        explanation: fallbackBlocked
          ? `Suppressed fallback: ${rule.conclusion.fact} = ${String(
              rule.conclusion.value
            )} was already resolved by a symbolic routing rule.`
          : `Suppressed by refractory elimination: ${rule.conclusion.fact} = ${String(
              rule.conclusion.value
            )} was already established by a higher-ranked rule.`,
        conflictCandidates: [rule.id],
        blockedByRefractory: true,
        resolution: 'suppressed',
      });
    }

    // 3. Determine Resolved Goal
    const goalFact = wm.get('service_goal');
    let goalId = goalFact ? String(goalFact.value) : null;
    let goalCF = goalFact ? goalFact.cf : 0;

    // If no symbolic rule fired, fall back to top TF-IDF intent if meaningful (>= 0.16)
    if (!goalId && nlpResult.intentScores.length > 0 && nlpResult.intentScores[0].combinedScore >= 0.16) {
      const top = nlpResult.intentScores[0];
      goalId = top.intentId;
      goalCF = Number((0.45 + top.combinedScore * 0.4).toFixed(4));
      goalStack.push(`FALLBACK_TFIDF: Selected ${goalId} via Cosine Similarity (${top.combinedScore})`);
    }

    const goalsMap = this.kb.goals as Record<
      string,
      {
        agency: 'NRB' | 'KRA' | 'NTSA' | 'DCI' | 'SHA';
        title: string;
        swTitle: string;
        requiredSlots: string[];
        adviceReady: string;
        adviceBlocked: string;
      }
    >;

    const goalMeta = goalId ? goalsMap[goalId] : null;
    if (!goalMeta) {
      return {
        targetAgency: null,
        goalId: null,
        goalTitle: null,
        goalSwTitle: null,
        goalCF: 0,
        eligibilityState: 'NO_MATCH',
        eligibilityCF: 0,
        advice:
          'Describe your Huduma Centre service request in Kiswahili, English, or Sheng (e.g., "Nataka ku-renew ID yangu imepotea" or "I need a KRA PIN").',
        missingSlots: [],
        activeQuestion: null,
        filledSlots: [],
        firedRules,
        goalStack,
        workingMemory: Array.from(wm.values()),
      };
    }

    goalStack.push(`GOAL_1: Verify Prerequisites for ${goalId} (${goalMeta.agency})`);

    // 4. Backward-Chaining Slot-Filling Inspection
    const slotQuestionsMap = this.kb.slotQuestions as Record<string, SlotQuestion>;
    const missingSlots: SlotQuestion[] = [];
    const filledSlots: Array<{ fact: string; label: string; value: boolean | string | number; cf: number }> = [];

    for (const reqFact of goalMeta.requiredSlots) {
      const wf = wm.get(reqFact);
      const qMeta = slotQuestionsMap[reqFact];
      if (!wf) {
        if (qMeta) {
          missingSlots.push(qMeta);
          goalStack.push(`SUBGOAL_MISSING: Need attribute '${reqFact}' -> Query citizen`);
        }
      } else {
        filledSlots.push({
          fact: reqFact,
          label: qMeta?.label ?? reqFact,
          value: wf.value,
          cf: wf.cf,
        });
        goalStack.push(`SUBGOAL_SATISFIED: '${reqFact}' = ${String(wf.value)} (CF ${wf.cf})`);
      }
    }

    // 5. Evaluate Final Eligibility Status
    const eligFact = wm.get('eligibility_status');
    let eligibilityState: InferenceResult['eligibilityState'] = 'NEEDS_INFO';
    let eligibilityCF = 0;

    if (eligFact) {
      eligibilityCF = Math.abs(eligFact.cf);
      if (eligFact.value === 'BLOCKED') {
        eligibilityState = 'BLOCKED';
      } else if (eligFact.value === 'ELIGIBLE') {
        eligibilityState = 'ELIGIBLE';
      }
    } else if (missingSlots.length === 0) {
      // All declared prerequisites are satisfied, even if the KB does not need
      // a dedicated positive rule for this particular goal.
      eligibilityState = 'ELIGIBLE';
      eligibilityCF = Number(Math.max(0.75, goalCF).toFixed(4));
    } else {
      // A false prerequisite is a hard block; unanswered prerequisites remain
      // a dialogue question. Avoid inferring eligibility while required facts
      // are missing from working memory.
      const falseRequiredSlot = goalMeta.requiredSlots
        .map((fact) => wm.get(fact))
        .find((fact) => fact?.value === false);
      if (falseRequiredSlot) {
        eligibilityState = 'BLOCKED';
        eligibilityCF = Math.abs(falseRequiredSlot.cf);
      }
    }

    let advice = '';
    if (eligibilityState === 'ELIGIBLE') {
      advice = goalMeta.adviceReady;
    } else if (eligibilityState === 'BLOCKED') {
      advice = goalMeta.adviceBlocked;
    } else {
      advice = `Identified ${goalMeta.title} (${goalMeta.agency}). Please answer ${missingSlots.length} quick eligibility question${missingSlots.length > 1 ? 's' : ''} below to verify your documents.`;
    }

    return {
      targetAgency: goalMeta.agency,
      goalId,
      goalTitle: goalMeta.title,
      goalSwTitle: goalMeta.swTitle,
      goalCF,
      eligibilityState,
      eligibilityCF,
      advice,
      missingSlots,
      activeQuestion: eligibilityState === 'NEEDS_INFO' && missingSlots.length > 0 ? missingSlots[0] : null,
      filledSlots,
      firedRules,
      goalStack,
      workingMemory: Array.from(wm.values()),
    };
  }
}
