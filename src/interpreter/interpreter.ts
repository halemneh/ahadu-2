/**
 * The evaluator: AST → values and effects (LANGUAGE.md §4–9).
 *
 * Three things shape it:
 *
 * 1. **`ተመላሽ` returns from anywhere**, by throwing a `ReturnSignal` the call
 *    catches. Deciding once, syntactically, whether a function returns is
 *    what made v1-py discard early returns (CHANGES C17).
 * 2. **Nothing escapes into the host.** Every failure is an `AhaduError`
 *    carrying a diagnostic, caught at the top of `run`. Runaway recursion and
 *    endless loops hit `AH3017` and `AH3018` rather than taking the host down.
 * 3. **No implicit anything.** No truthiness, no coercion, no copying. A
 *    condition must be `እውነታ`; an operator takes the types §6.2 lists; a
 *    list passed to a function is the caller's list.
 */

import type { Diagnostic } from '../diagnostics.js';
import {
  AH3001,
  AH3002,
  AH3003,
  AH3004,
  AH3005,
  AH3006,
  AH3007,
  AH3008,
  AH3009,
  AH3010,
  AH3011,
  AH3012,
  AH3013,
  AH3014,
  AH3015,
  AH3017,
  AH3018,
  AH3019,
  AH3020,
  AH3021,
  AH3022,
  internalError,
} from '../diagnostics.js';
import { MAX_GEEZ, parseNumericText, trimText, writeGeezNumeral } from '../numeric.js';
import {
  ETHIOPIC_MONTHS,
  ethiopicFromUnixMillis,
  gregorianToEthiopic,
  isRealGregorianDate,
} from '../ethiopic.js';
import type {
  AssignTarget,
  AttributeDeclaration,
  BinaryExpression,
  Block,
  ClassDeclaration,
  DeclaredType,
  Expression,
  FunctionDeclaration,
  Program,
  Statement,
  TypedDeclaration,
  UnaryExpression,
} from '../parser/index.js';
import * as err from './errors.js';
import { AhaduError, InputPending, ReturnSignal, runtimeDiagnostic } from './errors.js';
import type { Frame } from './errors.js';
import { Scope, findMethod } from './scope.js';
import type { ClassValue, ListValue, ObjectValue, Site, StringValue, Value } from './values.js';
import {
  NOTHING,
  bool,
  codePoints,
  compareStrings,
  declaredTypeName,
  list,
  matchesDeclaredType,
  num,
  render,
  str,
  stringLength,
  typeName,
  valuesEqual,
} from './values.js';

/** What the interpreter needs from whatever is running it (TOOLING.md §2.3). */
export interface Host {
  /** Receives `ጻፍ` output, newline included. */
  write: (text: string) => void;
  /** Supplies one line for `አንብብ`, without its line break. */
  readLine: (prompt: string | null) => string;
}

export interface RunOptions {
  /** Call-stack limit before `AH3017`. Default 1,000. */
  readonly maxDepth?: number;
  /** Evaluation-step budget before `AH3018`. Unlimited by default. */
  readonly maxSteps?: number;
  /**
   * Starting seed for `ዘፈቀደ_ቁጥር` (§8).
   *
   * Fixed by default, so a program that draws random numbers prints the same
   * thing every time unless a host asks for otherwise. That direction is
   * deliberate: the website runs every snippet at build time and fails the
   * build when the output is not what the page claims (SITE.md §2), so a host
   * that forgets this option gets a verifiable program, not a flaky one. The
   * playground and the CLI opt into variation explicitly.
   */
  readonly seed?: number;
  /**
   * The instant `ዛሬ` reports, in Unix milliseconds.
   *
   * Fixed by default, for the same reason `seed` is: the website runs every
   * snippet at build time and fails the build when the output is not what the
   * page claims (SITE.md §2), so a host that forgets this option gets a
   * reproducible program rather than one whose output changes at midnight.
   * The CLI and the playground pass the real clock.
   */
  readonly now?: number;
  /**
   * Called for each statement worth showing, with its line, the value worth
   * showing for it, and how deep in calls it ran. This is what `ahadu trace`
   * prints, so a learner can watch a loop actually loop (TOOLING.md §1.1).
   *
   * "Worth showing" is not the statement's own value: an assignment evaluates
   * to `ምንም` by design (§7.1), but what a learner wants to see is the value
   * that was assigned.
   */
  readonly onStatement?: (line: number, value: Value, depth: number) => void;
}

export interface RunResult {
  /** The value of the last statement, which the REPL prints (TOOLING.md §1.2). */
  readonly value: Value;
  readonly diagnostic: Diagnostic | null;
  /** The call stack when the error happened, outermost first (§9.1). */
  readonly frames: readonly Frame[];
  /**
   * Set when the host's `readLine` had no answer yet (`InputPending`): the
   * run stopped at `አንብብ`, with this prompt, and nothing went wrong.
   */
  readonly waiting?: { readonly prompt: string | null };
}

/** The deepest line the interpreter was working on, for an error with no site. */
function deepestLine(frames: readonly Frame[]): number {
  return frames.at(-1)?.line ?? 1;
}

/** The global scope's name, as tracebacks show it (§5.3). */
export const GLOBAL_SCOPE_NAME = 'ዋና ፕሮግራም';

/**
 * The default call-depth limit.
 *
 * Each Ahadu call costs a dozen or so JavaScript frames, so the ceiling has
 * to sit well below whatever the host's own stack allows — and that is not
 * knowable from here, since it varies by runtime and by how deeply nested the
 * expressions being evaluated are. 200 is far from any host's cliff and far
 * deeper than a teaching program goes; `run` also catches a genuine stack
 * overflow, so a host with a smaller stack still gets an Ahadu error rather
 * than a crash.
 */
const DEFAULT_MAX_DEPTH = 200;

/**
 * The longest a string or list may get, in UTF-16 units or elements (§4.3,
 * §4.5). The step budget counts operations, not memory, so without this a
 * loop of forty doublings — eighty steps — asks the host for a trillion
 * elements and kills it outright, a crash no `try` can catch.
 */
export const MAX_LENGTH = 10_000_000;

/**
 * The seed `ዘፈቀደ_ቁጥር` starts from when no host supplies one.
 *
 * Any constant would do; 1 is the one the spec names so a second
 * implementation can match it.
 */
const DEFAULT_SEED = 1;

/**
 * The instant `ዛሬ` reports when no host supplies one: the Unix epoch.
 *
 * Any constant would do, and this one has the advantage of being obviously
 * not a real time — a program printing 1962 has clearly not been given a
 * clock, which is easier to diagnose than a plausible-looking wrong date.
 */
const DEFAULT_NOW = 0;

/**
 * One step of the generator behind `ዘፈቀደ_ቁጥር` — mulberry32.
 *
 * Chosen because it is nine lines, has no dependencies, and is fully
 * determined by a 32-bit state, so "the same seed gives the same sequence" is
 * a property of the arithmetic rather than a promise about a library. Quality
 * beyond that does not matter here: this draws dice rolls for a learner, and
 * nothing in Ahadu should ever be used for anything that needs a real CSPRNG.
 *
 * Returns the next state and a fraction in [0, 1).
 */
function mulberry32(state: number): { readonly state: number; readonly fraction: number } {
  const next = (state + 0x6d2b79f5) | 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { state: next, fraction: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

/**
 * Turns a seed into generator state.
 *
 * A seed is an ordinary Ahadu `ቁጥር`, so it can be negative, fractional or
 * enormous; the state is 32 bits. Truncating toward zero and wrapping means
 * every seed is usable and `ዘር(1)` matches the default. Two seeds can collide
 * — `ዘር(1)` and `ዘር(1.5)` are the same run — which is a fair trade for never
 * rejecting a number someone chose.
 */
function seedState(seed: number): number {
  return Number.isFinite(seed) ? Math.trunc(seed) | 0 : 0;
}

/** Amharic names for the operations named in `AH3002` messages (§6.2). */
const OPERATION_NAMES: Record<string, string> = {
  ADD: 'መደመር',
  SUB: 'መቀነስ',
  MUL: 'ማባዛት',
  DIV: 'ማካፈል',
  MOD: 'ቀሪ ማግኘት',
  POW: 'ፓወር ማስላት',
  LT: 'ማወዳደር',
  LTE: 'ማወዳደር',
  GT: 'ማወዳደር',
  GTE: 'ማወዳደር',
  NEG: 'መቀነስ',
  NOT: 'መቃረን',
};

export class Interpreter {
  readonly globals = new Scope(null, GLOBAL_SCOPE_NAME);
  private readonly frames: Frame[] = [{ name: GLOBAL_SCOPE_NAME, line: 1 }];

  /** The call stack as it stands, for an error raised outside `fail`. */
  get callStack(): readonly Frame[] {
    return [...this.frames];
  }
  private steps = 0;
  private readonly maxDepth: number;
  /*
   * Not `readonly`: `runLibrary` lifts it while the prelude loads. §8.5 says
   * the learner's step budget is theirs, and a budget the library has already
   * spent part of is not.
   */
  private maxSteps: number;
  /* Not `readonly`: `runLibrary` silences it. See there. */
  private onStatement: RunOptions['onStatement'];
  /** The generator's 32-bit state, which `ዘር` resets and `ዘፈቀደ_ቁጥር` advances. */
  private randomState: number;
  /**
   * The names that were pre-bound as built-ins (§8).
   *
   * Kept so `AH3013` can tell a learner what actually happened. Built-ins are
   * shadowable by design, and several of them are nouns — `ርዝመት`, `ቅጂ_አድርግ`,
   * `አይነት`, `ዘር` — which are exactly the words someone reaches for as a
   * variable name. Without this set, `ርዝመት = 5` followed by `ርዝመት("ሀ")`
   * reports only "a number cannot be called", which is true and useless.
   *
   * The standard library's names join it through `notePreBound`, because a
   * learner shadowing `ደምር` deserves the same answer as one shadowing `ርዝመት`
   * — the fact that one is written in Ahadu and the other in TypeScript is
   * not something they can see or should have to care about (§8.5).
   */
  private readonly preBoundNames = new Set<string>();
  /**
   * Set while the standard library's prelude is running, so the functions it
   * declares are marked as library code (§8.5).
   */
  private loadingLibrary = false;
  /** The instant `ዛሬ` reports, in Unix milliseconds (§8.8). */
  private readonly now: number;

  constructor(
    readonly host: Host,
    options: RunOptions = {},
  ) {
    this.maxDepth = options.maxDepth ?? DEFAULT_MAX_DEPTH;
    this.maxSteps = options.maxSteps ?? Number.POSITIVE_INFINITY;
    this.onStatement = options.onStatement;
    this.randomState = seedState(options.seed ?? DEFAULT_SEED);
    this.now = options.now ?? DEFAULT_NOW;
    for (const [name, value] of createBuiltins(this)) {
      this.globals.define(name, value);
      this.preBoundNames.add(name);
    }
  }

  // =========================================================================
  // Randomness (§8)
  // =========================================================================

  /**
   * Records names that arrived pre-bound rather than from the learner's own
   * program, so `AH3013` can say so (§8.2).
   */
  notePreBound(names: Iterable<string>): void {
    for (const name of names) this.preBoundNames.add(name);
  }

  /**
   * Runs the standard library's prelude, marking what it declares.
   *
   * Only `loadLibrary` calls this. It is a separate method rather than a flag
   * a caller sets and clears because leaving the flag on would silently mark
   * the learner's own functions as library code.
   */
  runLibrary(program: Program): RunResult {
    this.loadingLibrary = true;
    // The budget is lifted, not merely reset. `tryRun` zeroes the counter,
    // but the prelude's own statements would still be charged against the
    // learner's limit — and with a small one they exhaust it before the
    // learner's first line runs. Verified: `ጻፍ(1)` under `maxSteps: 7` failed
    // with "the standard library failed to run".
    const budget = this.maxSteps;
    const trace = this.onStatement;
    this.maxSteps = Number.POSITIVE_INFINITY;
    // And no tracing. `ahadu trace` renders each reported line by looking it
    // up in the *learner's* source, so the prelude's lines came out as blank
    // or unrelated statements before their program had run a step.
    this.onStatement = undefined;
    // In a scope of its own, holding the built-ins, and only then copied
    // into the globals. The library's functions close over that scope, so
    // when `ደርድር` calls `ርዝመት` it reaches the built-in even after a
    // learner has defined a `ርዝመት` of their own — shadowing one pre-bound
    // name must not quietly break another (§8.5): it never could for the
    // ones written in TypeScript.
    const own = new Scope(null, GLOBAL_SCOPE_NAME);
    for (const name of this.globals.ownNames()) {
      const binding = this.globals.resolve(name);
      if (binding !== null) own.define(name, binding.value);
    }
    const before = new Set(own.ownNames());
    try {
      const result = this.tryRun(program, own);
      for (const name of own.ownNames()) {
        if (before.has(name)) continue;
        const binding = own.resolve(name);
        if (binding !== null) this.globals.define(name, binding.value);
      }
      return result;
    } finally {
      this.loadingLibrary = false;
      this.maxSteps = budget;
      this.onStatement = trace;
    }
  }

  /** Restarts the generator, which is what `ዘር` does. */
  reseed(seed: number): void {
    this.randomState = seedState(seed);
  }

  /**
   * Draws an integer in `[low, high]`, both ends included.
   *
   * Inclusive because `ዘፈቀደ_ቁጥር(1፣ 6)` has to be a die. A half-open range is the
   * right default for a library and the wrong one for a first program: every
   * learner who writes `ዘፈቀደ_ቁጥር(1፣ 6)` means six faces, and an exclusive upper
   * bound would hand them five and no error.
   */
  nextInt(low: number, high: number): number {
    const { state, fraction } = mulberry32(this.randomState);
    this.randomState = state;
    return low + Math.floor(fraction * (high - low + 1));
  }

  /** The instant `ዛሬ` reports (§8.8). */
  get instant(): number {
    return this.now;
  }

  // =========================================================================
  // Failing
  // =========================================================================

  /**
   * Raises a runtime error. Always throws; the return type lets callers
   * `return this.fail(...)`.
   *
   * A failure inside a standard-library function is reported at the line that
   * **called** it, not at the line inside the library (§8.5). The library's
   * line numbers belong to a file the learner cannot open: pointing at one
   * makes the diagnostic frame a line of their program that has nothing to do
   * with the error, or — if their program is shorter than the prelude — a
   * blank line with carets under nothing. The library frame stays in the
   * traceback, so the detail is not lost, and the message says which library
   * function was running.
   */
  fail(code: string, at: Site, message?: string): never {
    const innermost = this.frames.at(-1);
    if (innermost?.fromLibrary === true) {
      // Not the frame's own line: `execute` keeps rewriting that to whichever
      // statement is running, so by now it is a line *inside* the library.
      // The learner's line is the deepest frame they wrote, and the global
      // frame is always one of those, so this search always finds something.
      const caller = [...this.frames].reverse().find((f) => f.fromLibrary !== true);
      const site = { line: caller?.line ?? at.line, startCol: 1, endCol: 1 };
      const inside = err.insideLibrary(innermost.name, message ?? '');
      throw new AhaduError(runtimeDiagnostic(code, site, inside), [...this.frames]);
    }
    throw new AhaduError(runtimeDiagnostic(code, at, message), [...this.frames]);
  }

  /** Counts a step, so an endless loop ends in an Ahadu error (§9.2). */
  private step(at: Site): void {
    this.steps += 1;
    if (this.steps > this.maxSteps) {
      this.fail(AH3018, at, err.stepLimitExceeded(this.maxSteps));
    }
  }

  // =========================================================================
  // Program and statements
  // =========================================================================

  runProgram(program: Program, scope: Scope = this.globals): Value {
    let last: Value = NOTHING;
    for (const statement of program.body) {
      last = this.execute(statement, scope);
    }
    return last;
  }

  /**
   * Runs a program and returns the outcome instead of throwing.
   *
   * Separate from `runProgram` so the REPL can feed one interpreter many
   * programs and keep its bindings between them (TOOLING.md §1.2). The step
   * budget is per call, so a long session is not slowly starved of it.
   */
  tryRun(program: Program, scope: Scope = this.globals): RunResult {
    this.steps = 0;
    try {
      return { value: this.runProgram(program, scope), diagnostic: null, frames: [] };
    } catch (thrown) {
      if (thrown instanceof AhaduError) {
        return { value: NOTHING, diagnostic: thrown.diagnosticValue, frames: thrown.frames };
      }
      if (thrown instanceof ReturnSignal) {
        // The parser reports AH2005 for a return outside a function, so this
        // is only reachable if a program was run with diagnostics outstanding.
        return { value: thrown.value, diagnostic: null, frames: [] };
      }
      if (thrown instanceof InputPending) {
        return {
          value: NOTHING,
          diagnostic: null,
          frames: this.callStack,
          waiting: { prompt: thrown.prompt },
        };
      }
      if (thrown instanceof RangeError) {
        // The host gave out. Still an Ahadu error — nothing escapes — but an
        // honest one: a stack overflow is AH3017 without a number (the
        // frames have already unwound, so any count would be wrong), and
        // anything else, like a string too long to allocate, is AH3006.
        // Every route to either that a program can take on purpose is
        // caught earlier, with a precise message; this is the backstop.
        const frames = this.callStack;
        const stack = /call stack/i.test(thrown.message);
        return {
          value: NOTHING,
          diagnostic: runtimeDiagnostic(
            stack ? AH3017 : AH3006,
            { line: deepestLine(frames), startCol: 1, endCol: 1 },
            stack ? err.STACK_EXHAUSTED : err.HOST_TOO_LARGE,
          ),
          frames,
        };
      }
      // Anything else is a bug in the interpreter, not in the program — or a
      // host callback that threw. AH9001, in Amharic, never a stack trace.
      const frames = this.callStack;
      return {
        value: NOTHING,
        diagnostic: internalError('runtime', thrown, deepestLine(frames)),
        frames,
      };
    }
  }

  /** Runs a block in the scope it was reached from: blocks get no scope (§5.3). */
  private executeBlock(block: Block, scope: Scope): Value {
    let last: Value = NOTHING;
    for (const statement of block.statements) {
      last = this.execute(statement, scope);
    }
    return last;
  }

  /**
   * Reports a statement to the trace hook.
   *
   * Control flow is deliberately not reported: its body statements are, and
   * reporting the `እስከሆነ ድረስ` line as well would print it once, after the
   * loop, reading as though the loop ran at the end.
   */
  private trace(line: number, value: Value): void {
    // Not from inside the library. The hook reports line numbers, and a
    // host reads them against the learner's source — so a statement in
    // `ደምር` showed up as lines 13 to 16 of a program that had none (§8.5).
    // The call to `ደምር` itself is still the learner's statement.
    if (this.frames[this.frames.length - 1]?.fromLibrary === true) return;
    this.onStatement?.(line, value, this.frames.length - 1);
  }

  private execute(statement: Statement, scope: Scope): Value {
    this.step(statement);
    this.atLine(statement.line);

    switch (statement.type) {
      case 'ExpressionStatement': {
        const value = this.evaluate(statement.expression, scope);
        this.trace(statement.line, value);
        return value;
      }

      case 'AssignmentStatement': {
        // The value is computed before the target is bound, so `ቆጣሪ = ቆጣሪ + 1`
        // in a function reads the outer one and creates a local (§7.1).
        const value = this.evaluate(statement.value, scope);
        this.assign(statement.target, value, scope);
        this.trace(statement.line, value);
        return NOTHING;
      }

      case 'TypedDeclaration':
        return this.declare(statement, scope);

      case 'ReturnStatement': {
        const value = statement.value === null ? NOTHING : this.evaluate(statement.value, scope);
        // Reported before unwinding, or a return would never appear in a
        // trace at all — and it is the most interesting line in a function.
        this.trace(statement.line, value);
        throw new ReturnSignal(value);
      }

      case 'IfStatement': {
        if (this.condition(statement.condition, scope)) {
          return this.executeBlock(statement.consequent, scope);
        }
        for (const branch of statement.elifs) {
          if (this.condition(branch.condition, scope)) {
            return this.executeBlock(branch.body, scope);
          }
        }
        if (statement.alternate !== null) {
          return this.executeBlock(statement.alternate, scope);
        }
        return NOTHING;
      }

      case 'WhileStatement': {
        while (this.condition(statement.condition, scope)) {
          this.executeBlock(statement.body, scope);
        }
        return NOTHING;
      }

      case 'ForEachStatement': {
        const items = this.iterable(statement.collection, scope);
        for (const item of items) {
          // The enclosing scope, not a child: a block introduces no scope
          // anywhere in Ahadu (§5.3), and making this one name the exception
          // would be a special case a learner has to be told about. Bound
          // as an assignment is: a pinned type is checked, and inside a
          // method an attribute's name assigns the attribute (§7.2, §7.6).
          this.assignName(statement.name, item, scope, statement.collection);
          this.executeBlock(statement.body, scope);
        }
        return NOTHING;
      }

      case 'FunctionDeclaration':
        scope.define(statement.name, this.makeFunction(statement, scope));
        this.trace(statement.line, NOTHING);
        return NOTHING;

      case 'ClassDeclaration':
        scope.define(statement.name, this.makeClass(statement, scope));
        this.trace(statement.line, NOTHING);
        return NOTHING;
    }
  }

  /**
   * Evaluates what `ለእያንዳንዱ` walks, as a fixed sequence of values (§7.4).
   *
   * Fixed — a copy, not the live list — on purpose. Walking by live index is
   * the obvious implementation and it has two failure modes a beginner cannot
   * debug: `ጨምር` in the body never terminates, and `ሰርዝ` in the body
   * silently skips the next element. Both are easy to write by accident while
   * filtering a list, and neither is a lesson worth teaching. The list stays
   * mutable and shared (§4.5); only the iteration is fixed.
   *
   * A `ጽሁፍ` walks its code points, which is the breadth `ርዝመት` and `x[i]`
   * already have: indexing a string but not being able to walk it would be
   * arbitrary.
   */
  private iterable(expression: Expression, scope: Scope): readonly Value[] {
    const value = this.evaluate(expression, scope);
    if (value.kind === 'list') return [...value.items];
    if (value.kind === 'string') return codePoints(value.value).map((ch) => str(ch));
    return this.fail(AH3002, expression, err.illegalUnary('"ለእያንዳንዱ"', typeName(value)));
  }

  /** Evaluates a condition, which must be `እውነታ` — there is no truthiness (§4.4). */
  /**
   * Records that the innermost frame is now running `line`, so an error —
   * or a library error, or a traceback — names it.
   *
   * Rebuilt rather than mutated, so `callStack` hands out frozen copies.
   * Everything on the frame other than the line must be carried across:
   * dropping `fromLibrary` here is what makes a library error point at a
   * line the learner never wrote (§8.5).
   */
  private atLine(line: number): void {
    const current = this.frames[this.frames.length - 1];
    this.frames[this.frames.length - 1] = {
      name: current?.name ?? GLOBAL_SCOPE_NAME,
      line,
      ...(current?.fromLibrary === true ? { fromLibrary: true as const } : {}),
    };
  }

  private condition(expression: Expression, scope: Scope): boolean {
    // A condition is not a statement of its own, so nothing else moves the
    // frame to its line: a loop's condition, checked again after its body,
    // and a `ግን` branch's, both used to report errors on whichever line ran
    // last — inside the body, or the `ከሆነ` above.
    this.atLine(expression.line);
    const value = this.evaluate(expression, scope);
    if (value.kind !== 'boolean') {
      this.fail(AH3005, expression, err.nonBooleanCondition(typeName(value)));
    }
    return value.value;
  }

  private declare(statement: TypedDeclaration, scope: Scope): Value {
    const value = this.evaluate(statement.value, scope);

    // Inside a method, an attribute's name is in scope directly (§7.6), so a
    // typed declaration of it assigns the attribute, as plain assignment
    // does — checked against the annotation here and the attribute's own.
    if (!scope.hasOwn(statement.name) && scope.self?.attributes.has(statement.name) === true) {
      if (!matchesDeclaredType(value, statement.declaredType)) {
        this.fail(
          AH3009,
          statement.value,
          err.typeMismatch(
            statement.name,
            declaredTypeName(statement.declaredType),
            typeName(value),
          ),
        );
      }
      this.setAttribute(scope.self, statement.name, value, statement.value);
      this.trace(statement.line, value);
      return NOTHING;
    }

    // A name already declared here keeps the type it was given: re-typing
    // shows up as a mismatch against the first annotation, which says more
    // than "declared twice" would (§7.2).
    const pinned = scope.hasOwn(statement.name) ? scope.declaredTypeOf(statement.name) : null;
    const effective: DeclaredType = pinned ?? statement.declaredType;

    if (!matchesDeclaredType(value, effective)) {
      this.fail(
        AH3009,
        statement.value,
        err.typeMismatch(statement.name, declaredTypeName(effective), typeName(value)),
      );
    }

    scope.pinType(statement.name, effective);
    scope.define(statement.name, value);
    this.trace(statement.line, value);
    return NOTHING;
  }

  // =========================================================================
  // Assignment (§7.1)
  // =========================================================================

  private assign(target: AssignTarget, value: Value, scope: Scope): void {
    if (target.type === 'Identifier') {
      this.assignName(target.name, value, scope, target);
      return;
    }

    if (target.type === 'MemberAccess') {
      const object = this.evaluate(target.object, scope);
      if (object.kind !== 'object') {
        this.fail(AH3014, target, err.noMembers(typeName(object)));
      }
      this.setAttribute(object, target.property, value, target);
      return;
    }

    // An index target. Strings cannot be changed in place; lists can (§6.5).
    const container = this.evaluate(target.target, scope);
    if (container.kind === 'string') {
      this.fail(AH3015, target);
    }
    if (container.kind !== 'list') {
      this.fail(AH3002, target, err.illegalUnary('መቀየር', typeName(container)));
    }

    const index = this.indexOf(target.index, container.items.length, scope, false);
    container.items[index] = value;
  }

  private assignName(name: string, value: Value, scope: Scope, at: Site): void {
    // Rebinding a name this scope already holds.
    if (scope.hasOwn(name)) {
      this.checkPinned(name, value, scope.declaredTypeOf(name), at);
      scope.define(name, value);
      return;
    }

    // Inside a method, a bare name that is one of the object's attributes
    // assigns the attribute — that is what makes `ስም = ስም_` work (§7.6).
    if (scope.self !== null && scope.self.attributes.has(name)) {
      this.setAttribute(scope.self, name, value, at);
      return;
    }

    // Otherwise a new local. Assignment never reaches up to rebind an outer
    // variable (§5.3), so no parent is consulted here.
    scope.define(name, value);
  }

  private setAttribute(object: ObjectValue, name: string, value: Value, at: Site): void {
    if (!object.attributes.has(name)) {
      this.fail(AH3012, at, err.undeclaredAttribute(name, object.cls.name));
    }
    this.checkPinned(name, value, object.attributeTypes.get(name) ?? null, at);
    object.attributes.set(name, value);
  }

  private checkPinned(name: string, value: Value, declared: DeclaredType | null, at: Site): void {
    if (declared === null) return;
    if (matchesDeclaredType(value, declared)) return;
    this.fail(AH3009, at, err.typeMismatch(name, declaredTypeName(declared), typeName(value)));
  }

  // =========================================================================
  // Expressions
  // =========================================================================

  evaluate(expression: Expression, scope: Scope): Value {
    this.step(expression);

    switch (expression.type) {
      case 'NumberLiteral':
        // A literal of four hundred nines lexes to Infinity, which is not a
        // value Ahadu has (§4.2): it is AH3006 like every other route there.
        return this.finite(expression.value, expression);
      case 'StringLiteral':
        return str(expression.value);
      case 'BooleanLiteral':
        return bool(expression.value);
      case 'NothingLiteral':
        return NOTHING;

      case 'ListLiteral':
        return list(expression.elements.map((element) => this.evaluate(element, scope)));

      case 'Identifier': {
        const found = scope.resolve(expression.name);
        if (found === null) {
          this.fail(AH3001, expression, err.undefinedVariable(expression.name));
        }
        return found.value;
      }

      case 'MemberAccess': {
        const object = this.evaluate(expression.object, scope);
        if (object.kind !== 'object') {
          this.fail(AH3014, expression, err.noMembers(typeName(object)));
        }
        const attribute = object.attributes.get(expression.property);
        if (attribute !== undefined) return attribute;
        const method = findMethod(object, expression.property);
        if (method !== null) return method;
        this.fail(
          AH3012,
          expression,
          err.undeclaredAttribute(expression.property, object.cls.name),
        );
      }

      case 'IndexAccess': {
        const container = this.evaluate(expression.target, scope);
        if (container.kind === 'list') {
          const index = this.indexOf(expression.index, container.items.length, scope, false);
          return container.items[index] as Value;
        }
        if (container.kind === 'string') {
          const chars = codePoints(container.value);
          const index = this.indexOf(expression.index, chars.length, scope, false);
          return str(chars[index] as string);
        }
        this.fail(AH3002, expression, err.illegalUnary('ቦታ መምረጥ', typeName(container)));
      }

      case 'SliceAccess':
        return this.slice(expression, scope);

      case 'CallExpression': {
        const callee = this.evaluate(expression.callee, scope);
        const args = expression.args.map((argument) => this.evaluate(argument, scope));
        const written =
          expression.callee.type === 'Identifier' ? expression.callee.name : undefined;
        return this.call(callee, args, expression, written);
      }

      case 'UnaryExpression':
        return this.unary(expression, scope);

      case 'BinaryExpression':
        return this.binary(expression, scope);

      case 'InvalidExpression':
        // Unreachable: a program with parse diagnostics is never run (§9.3).
        this.fail(AH3002, expression, 'ያልተነበበ ዋጋ');
    }
  }

  // =========================================================================
  // Indexing and slicing (§6.5)
  // =========================================================================

  /**
   * Resolves an index expression against a length.
   *
   * A negative index counts from the end, so the effective index is
   * `i < 0 ? n + i : i`, stated outright rather than borrowed from the host
   * language — v1-py leaned on Python's negative indexing while bounds-checking
   * the absolute value, and so rejected `x[-n]` while accepting `x[-1]`
   * (CHANGES C27).
   */
  private indexOf(expression: Expression, length: number, scope: Scope, clamp: boolean): number {
    const value = this.evaluate(expression, scope);
    if (value.kind !== 'number') {
      this.fail(AH3007, expression, err.nonIntegerIndex(typeName(value)));
    }
    if (!Number.isInteger(value.value)) {
      this.fail(AH3007, expression, err.nonIntegerIndex(render(value)));
    }

    const effective = value.value < 0 ? length + value.value : value.value;
    if (clamp) return Math.max(0, Math.min(length, effective));
    if (effective < 0 || effective >= length) {
      this.fail(AH3008, expression, err.indexOutOfRange(value.value, length));
    }
    return effective;
  }

  /**
   * `x[a:b]` — from `a` inclusive to `b` exclusive, defaulting to `0` and
   * **`n`**, so `x[:]` is a full copy. v1-py defaulted the end to `n-1` and
   * silently dropped the last element (CHANGES C16).
   *
   * Slice bounds clamp, so slicing never fails on range.
   */
  private slice(expression: Extract<Expression, { type: 'SliceAccess' }>, scope: Scope): Value {
    const container = this.evaluate(expression.target, scope);

    const length =
      container.kind === 'list'
        ? container.items.length
        : container.kind === 'string'
          ? stringLength(container.value)
          : this.fail(AH3002, expression, err.illegalUnary('ማቁረጥ', typeName(container)));

    const from = expression.from === null ? 0 : this.indexOf(expression.from, length, scope, true);
    const to = expression.to === null ? length : this.indexOf(expression.to, length, scope, true);
    const end = Math.max(from, to);

    if (container.kind === 'list') return list(container.items.slice(from, end));
    return str(
      codePoints((container as StringValue).value)
        .slice(from, end)
        .join(''),
    );
  }

  // =========================================================================
  // Operators (§6.2)
  // =========================================================================

  private unary(expression: UnaryExpression, scope: Scope): Value {
    const operand = this.evaluate(expression.operand, scope);

    if (expression.operator === 'NEG') {
      if (operand.kind !== 'number') {
        this.fail(
          AH3002,
          expression,
          err.illegalUnary(OPERATION_NAMES.NEG as string, typeName(operand)),
        );
      }
      return num(-operand.value);
    }

    if (operand.kind !== 'boolean') {
      this.fail(AH3002, expression, err.nonBooleanOperand('ተቃርኖ', typeName(operand)));
    }
    return bool(!operand.value);
  }

  private binary(expression: BinaryExpression, scope: Scope): Value {
    const { operator } = expression;

    // `እና` and `ወይም` short-circuit, so the right operand is neither evaluated
    // nor type-checked when the left settles the answer (§6.2).
    if (operator === 'AND' || operator === 'OR') {
      const left = this.booleanOperand(expression.left, operator, scope);
      if (operator === 'AND' && !left) return bool(false);
      if (operator === 'OR' && left) return bool(true);
      return bool(this.booleanOperand(expression.right, operator, scope));
    }

    const left = this.evaluate(expression.left, scope);
    const right = this.evaluate(expression.right, scope);

    if (operator === 'EQ') return bool(valuesEqual(left, right));
    if (operator === 'NEQ') return bool(!valuesEqual(left, right));

    if (left.kind === 'number' && right.kind === 'number') {
      return this.numeric(operator, left.value, right.value, expression);
    }

    if (operator === 'ADD' && left.kind === 'string' && right.kind === 'string') {
      this.fits(left.value.length + right.value.length, expression);
      return str(left.value + right.value);
    }
    if (operator === 'ADD' && left.kind === 'list' && right.kind === 'list') {
      // Concatenation into a new list. v1-py appended the right operand as a
      // single element, so `[1] + [2]` gave `[1, [2]]` (CHANGES C15).
      this.fits(left.items.length + right.items.length, expression);
      return list([...left.items, ...right.items]);
    }
    if (operator === 'MUL' && left.kind === 'string') {
      return this.repeat(left.value, right, expression);
    }

    if (left.kind === 'string' && right.kind === 'string') {
      const order = compareStrings(left.value, right.value);
      const compared = this.order(operator, order);
      if (compared !== null) return bool(compared);
    }

    this.fail(
      AH3002,
      expression,
      err.illegalBinary(OPERATION_NAMES[operator] ?? operator, typeName(left), typeName(right)),
    );
  }

  private booleanOperand(expression: Expression, operation: string, scope: Scope): boolean {
    const value = this.evaluate(expression, scope);
    if (value.kind !== 'boolean') {
      this.fail(
        AH3002,
        expression,
        err.nonBooleanOperand(operation === 'AND' ? 'እና' : 'ወይም', typeName(value)),
      );
    }
    return value.value;
  }

  /** Maps a comparison operator onto a three-way ordering, or null if it is not one. */
  private order(operator: string, ordering: number): boolean | null {
    switch (operator) {
      case 'LT':
        return ordering < 0;
      case 'LTE':
        return ordering <= 0;
      case 'GT':
        return ordering > 0;
      case 'GTE':
        return ordering >= 0;
      default:
        return null;
    }
  }

  private numeric(operator: string, a: number, b: number, at: Site): Value {
    const compared = this.order(operator, a === b ? 0 : a < b ? -1 : 1);
    if (compared !== null) return bool(compared);

    switch (operator) {
      case 'ADD':
        return this.finite(a + b, at);
      case 'SUB':
        return this.finite(a - b, at);
      case 'MUL':
        return this.finite(a * b, at);
      case 'DIV':
        if (b === 0) this.fail(AH3003, at, err.divisionByZero('DIV'));
        return this.finite(a / b, at);
      case 'MOD':
        if (b === 0) this.fail(AH3003, at, err.divisionByZero('MOD'));
        // JavaScript's % already takes the sign of the left operand (§6.2).
        return this.finite(a % b, at);
      case 'POW': {
        // A negative base with a fractional exponent has no real result, and
        // v1-py quietly returned a complex number for it (CHANGES C38).
        if (a < 0 && !Number.isInteger(b)) {
          this.fail(AH3004, at, err.undefinedPower(a, b));
        }
        return this.finite(a ** b, at);
      }
      default:
        return this.fail(AH3002, at, OPERATION_NAMES[operator] ?? operator);
    }
  }

  /** `NaN` and `±Infinity` are not reachable values: every route to one errors (§4.2). */
  private finite(value: number, at: Site): Value {
    if (!Number.isFinite(value)) this.fail(AH3006, at, err.OVERFLOW);
    return num(value);
  }

  private repeat(text: string, count: Value, at: Site): Value {
    if (count.kind !== 'number' || !Number.isInteger(count.value) || count.value < 0) {
      this.fail(
        AH3002,
        at,
        err.repeatCount(count.kind === 'number' ? render(count) : typeName(count)),
      );
    }
    // Checked before repeating, not after: `"ab" * 10^12` would ask the host
    // for the memory first and never get as far as the check.
    this.fits(text.length * count.value, at);
    return str(text.repeat(count.value));
  }

  /** AH3006 unless a string or list of `length` is within MAX_LENGTH. */
  fits(length: number, at: Site): void {
    if (length > MAX_LENGTH) this.fail(AH3006, at, err.tooLarge(MAX_LENGTH));
  }

  // =========================================================================
  // Functions (§7.5)
  // =========================================================================

  private makeFunction(declaration: FunctionDeclaration, scope: Scope): Value {
    return {
      kind: 'function',
      name: declaration.name,
      params: declaration.params,
      body: declaration.body,
      closure: scope,
      boundTo: null,
      ...(this.loadingLibrary ? { fromLibrary: true as const } : {}),
    };
  }

  /**
   * Calls a function, a built-in, or a class (which constructs).
   *
   * `name` is the source spelling the callee was written as, when there was
   * one. It is only used to improve `AH3013`, so a host calling a function
   * value it looked up may leave it out.
   */
  call(callee: Value, args: readonly Value[], at: Site, name?: string): Value {
    if (callee.kind === 'builtin') return callee.call(args, at);
    if (callee.kind === 'class') return this.construct(callee, args, at);

    if (callee.kind !== 'function') {
      // A shadowed built-in is the one case where the plain message hides the
      // cause rather than reporting it (§8).
      const shadowed = name !== undefined && this.preBoundNames.has(name);
      this.fail(
        AH3013,
        at,
        shadowed ? err.shadowedBuiltin(name, typeName(callee)) : err.notCallable(typeName(callee)),
      );
    }

    if (args.length !== callee.params.length) {
      this.fail(AH3010, at, err.argumentCount(callee.name, callee.params.length, args.length));
    }

    const scope = callee.closure.child(callee.name, callee.boundTo);
    callee.params.forEach((param, i) => {
      scope.define(param, args[i] as Value);
    });

    return this.invoke(callee.name, callee.body, scope, at, callee.fromLibrary === true);
  }

  /** Runs a body with a frame pushed, catching the `ተመላሽ` that leaves it. */
  private invoke(name: string, body: Block, scope: Scope, at: Site, fromLibrary = false): Value {
    if (this.frames.length >= this.maxDepth) {
      this.fail(AH3017, at, err.callDepthExceeded(this.maxDepth));
    }

    this.frames.push({
      name,
      line: at.line,
      ...(fromLibrary ? { fromLibrary: true as const } : {}),
    });
    try {
      this.executeBlock(body, scope);
      // Falling off the end returns ምንም (§7.5).
      return NOTHING;
    } catch (signal) {
      if (signal instanceof ReturnSignal) return signal.value;
      throw signal;
    } finally {
      this.frames.pop();
    }
  }

  // =========================================================================
  // Classes (§7.6)
  // =========================================================================

  private makeClass(declaration: ClassDeclaration, scope: Scope): Value {
    let parent: ClassValue | null = null;
    if (declaration.parent !== null) {
      const found = scope.get(declaration.parent);
      if (found === null || found.kind !== 'class') {
        this.fail(AH3011, declaration, err.unknownParent(declaration.parent));
      }
      parent = found;
    }

    const methods = new Map<string, FunctionDeclaration>();
    for (const method of declaration.methods) methods.set(method.name, method);

    return {
      kind: 'class',
      // Methods are built from the declaration on demand by `findMethod`,
      // which never goes through `makeFunction`, so the class carries it.
      ...(this.loadingLibrary ? { fromLibrary: true as const } : {}),
      name: declaration.name,
      parent,
      attributes: declaration.attributes,
      constructorDeclaration: declaration.constructor,
      methods,
      scope,
    };
  }

  /** The attribute declarations of a class chain, from the root down (§7.6). */
  private attributeChain(
    cls: ClassValue,
  ): { cls: ClassValue; declaration: AttributeDeclaration }[] {
    const chain: ClassValue[] = [];
    for (let current: ClassValue | null = cls; current !== null; current = current.parent) {
      chain.unshift(current);
    }
    return chain.flatMap((owner) =>
      owner.attributes.map((declaration) => ({ cls: owner, declaration })),
    );
  }

  private construct(cls: ClassValue, args: readonly Value[], at: Site): Value {
    const attributes = new Map<string, Value>();
    const attributeTypes = new Map<string, DeclaredType>();

    // Defaults are evaluated afresh for each object, in the scope the class
    // was declared in. Evaluating them once at declaration would give every
    // object of the class the same list (§7.6).
    for (const { cls: owner, declaration } of this.attributeChain(cls)) {
      const value = this.evaluate(declaration.value, owner.scope);
      // A typed default is held to its type, as a typed declaration
      // anywhere else is (§7.2): `ቁጥር ስ = "x"` is AH3009, in a class too.
      if (
        declaration.declaredType !== null &&
        !matchesDeclaredType(value, declaration.declaredType)
      ) {
        this.fail(
          AH3009,
          declaration.value,
          err.typeMismatch(
            declaration.name,
            declaredTypeName(declaration.declaredType),
            typeName(value),
          ),
        );
      }
      attributes.set(declaration.name, value);
      if (declaration.declaredType !== null) {
        attributeTypes.set(declaration.name, declaration.declaredType);
      } else {
        attributeTypes.delete(declaration.name);
      }
    }

    const object: ObjectValue = { kind: 'object', cls, attributes, attributeTypes };

    // A class with no ፍጠር inherits its parent's (§7.6).
    let owner: ClassValue | null = cls;
    while (owner !== null && owner.constructorDeclaration === null) owner = owner.parent;

    if (owner === null) {
      if (args.length > 0) this.fail(AH3010, at, err.argumentCount(cls.name, 0, args.length));
      return object;
    }

    const declaration = owner.constructorDeclaration as NonNullable<
      ClassValue['constructorDeclaration']
    >;
    if (args.length !== declaration.params.length) {
      this.fail(AH3010, at, err.argumentCount(cls.name, declaration.params.length, args.length));
    }

    const scope = owner.scope.child(`${cls.name}.ፍጠር`, object);
    declaration.params.forEach((param, i) => {
      scope.define(param, args[i] as Value);
    });

    this.invoke(`${cls.name}.ፍጠር`, declaration.body, scope, at, cls.fromLibrary === true);
    return object;
  }
}

// ===========================================================================
// Built-in functions (§8)
// ===========================================================================

/**
 * The twelve globals.
 *
 * They are ordinary bindings, not keywords, so user code may shadow them.
 * v1-py made `ጻፍ`, `ጨምር` and `ሰርዝ` keywords and then implemented only the
 * first, so calling either other one crashed the interpreter (CHANGES C13).
 *
 * `ጨምር`, `ሰርዝ` and `ዘር` are imperatives in Amharic, so they change
 * something and return `ምንም`: `ዝ = ጨምር(ዝ፣ 4)` then leaves `ዝ` holding
 * `ምንም`, which fails loudly instead of looking like it worked (§4.5).
 */
function createBuiltins(interpreter: Interpreter): Map<string, Value> {
  const builtins = new Map<string, Value>();

  const define = (name: string, call: (args: readonly Value[], at: Site) => Value): void => {
    builtins.set(name, { kind: 'builtin', name, call });
  };

  /** Checks arity for a built-in that takes a fixed number of arguments. */
  const arity = (name: string, args: readonly Value[], expected: number, at: Site): void => {
    if (args.length !== expected) {
      interpreter.fail(AH3010, at, err.argumentCount(name, expected, args.length));
    }
  };

  const expectList = (name: string, args: readonly Value[], at: Site): ListValue => {
    const value = args[0] as Value;
    if (value.kind !== 'list') {
      interpreter.fail(AH3002, at, err.illegalUnary(`"${name}"`, typeName(value)));
    }
    return value;
  };

  define('ጻፍ', (args, _at) => {
    interpreter.host.write(`${args.map((value) => render(value)).join(' ')}\n`);
    return NOTHING;
  });

  define('ርዝመት', (args, at) => {
    arity('ርዝመት', args, 1, at);
    const value = args[0] as Value;
    if (value.kind === 'string') return num(stringLength(value.value));
    if (value.kind === 'list') return num(value.items.length);
    interpreter.fail(AH3002, at, err.illegalUnary('"ርዝመት"', typeName(value)));
  });

  define('ጨምር', (args, at) => {
    arity('ጨምር', args, 2, at);
    expectList('ጨምር', args, at).items.push(args[1] as Value);
    return NOTHING;
  });

  define('ሰርዝ', (args, at) => {
    arity('ሰርዝ', args, 2, at);
    const target = expectList('ሰርዝ', args, at);
    const index = args[1] as Value;
    if (index.kind !== 'number' || !Number.isInteger(index.value)) {
      interpreter.fail(AH3007, at, err.nonIntegerIndex(typeName(index)));
    }
    const effective = index.value < 0 ? target.items.length + index.value : index.value;
    if (effective < 0 || effective >= target.items.length) {
      interpreter.fail(AH3008, at, err.indexOutOfRange(index.value, target.items.length));
    }
    target.items.splice(effective, 1);
    return NOTHING;
  });

  define('ቅጂ_አድርግ', (args, at) => {
    arity('ቅጂ_አድርግ', args, 1, at);
    // Shallow: a nested list is still shared (§4.5).
    return list([...expectList('ቅጂ_አድርግ', args, at).items]);
  });

  define('አይነት', (args, at) => {
    arity('አይነት', args, 1, at);
    return str(typeName(args[0] as Value));
  });

  define('አንብብ', (args, at) => {
    if (args.length > 1) {
      interpreter.fail(AH3010, at, err.argumentCount('አንብብ', 1, args.length));
    }
    const prompt = args.length === 1 ? render(args[0] as Value) : null;
    return str(interpreter.host.readLine(prompt));
  });

  // -------------------------------------------------------------------------
  // Conversion
  //
  // `አንብብ` hands back `ጽሁፍ`, and `+` refuses to mix a `ጽሁፍ` with a `ቁጥር`
  // (§6.2). Without these three, nothing a learner types at a prompt can be
  // counted, compared or added — a calculator cannot add its own inputs. The
  // type keywords `ቁጥር` and `ጽሁፍ` are reserved (§3.3), so the conversions are
  // named for the direction they go in.
  // -------------------------------------------------------------------------

  define('ወደ_ቁጥር', (args, at) => {
    arity('ወደ_ቁጥር', args, 1, at);
    const value = args[0] as Value;
    if (value.kind === 'number') return value;
    if (value.kind !== 'string') {
      interpreter.fail(AH3002, at, err.illegalUnary('"ወደ_ቁጥር"', typeName(value)));
    }
    const parsed = parseNumericText(value.value);
    // Loudly, not as `ምንም`: a calculator that quietly computed with nothing
    // would print an answer, and the learner would believe it.
    if (parsed === null) interpreter.fail(AH3019, at, err.notNumericText(value.value));
    return num(parsed);
  });

  define('ወደ_ጽሁፍ', (args, at) => {
    arity('ወደ_ጽሁፍ', args, 1, at);
    // Exactly what `ጻፍ` would have printed, so there is one rendering to learn.
    return str(render(args[0] as Value));
  });

  define('ቁጥር_ነው', (args, at) => {
    arity('ቁጥር_ነው', args, 1, at);
    const value = args[0] as Value;
    if (value.kind === 'number') return bool(true);
    if (value.kind !== 'string') return bool(false);
    // Never fails, for anything: its whole job is to be the guard in front of
    // `ወደ_ቁጥር`, and a guard that can itself raise is no guard.
    return bool(parseNumericText(value.value) !== null);
  });

  // -------------------------------------------------------------------------
  // Randomness
  //
  // Seeded, always. `ዘር` is the only way a program changes the sequence; the
  // starting seed comes from the host and is fixed unless the host says
  // otherwise, which is what lets the website run every snippet at build time
  // and check its output (SITE.md §2).
  // -------------------------------------------------------------------------

  define('ዘፈቀደ_ቁጥር', (args, at) => {
    arity('ዘፈቀደ_ቁጥር', args, 2, at);
    const low = args[0] as Value;
    const high = args[1] as Value;
    if (low.kind !== 'number' || high.kind !== 'number') {
      interpreter.fail(AH3002, at, err.illegalBinary('መምረጥ', typeName(low), typeName(high)));
    }
    if (!Number.isInteger(low.value) || !Number.isInteger(high.value) || low.value > high.value) {
      interpreter.fail(AH3020, at, err.badRandomRange(render(low), render(high)));
    }
    // A range wider than a number can count — `0 - 10^308` to `10^308` —
    // overflowed to Infinity inside the draw and printed `Infinity`.
    if (!Number.isSafeInteger(high.value - low.value + 1)) {
      interpreter.fail(AH3020, at, err.RANDOM_RANGE_TOO_WIDE);
    }
    return num(interpreter.nextInt(low.value, high.value));
  });

  // -------------------------------------------------------------------------
  // Whole numbers
  //
  // Host built-ins rather than library source because the obvious Ahadu
  // definition of a floor is `ቁ - (ቁ % 1)`, and `7.6 % 1` is
  // `0.5999999999999996`. A learner reading that in the library would be
  // reading a lie about arithmetic (§8.5).
  // -------------------------------------------------------------------------

  /** Shared shape for the one-number built-ins. */
  const numeric = (name: string, apply: (value: number) => number): void => {
    define(name, (args, at) => {
      arity(name, args, 1, at);
      const value = args[0] as Value;
      if (value.kind !== 'number') {
        interpreter.fail(AH3002, at, err.illegalUnary(`"${name}"`, typeName(value)));
      }
      return num(apply(value.value));
    });
  };

  numeric('ወለል_ዋጋ', Math.floor);
  numeric('ጣሪያ_ዋጋ', Math.ceil);
  // Half goes up, toward positive infinity, so ቅርብ_ሙሉ_ቁጥር(2.5) is 3 and
  // ቅርብ_ሙሉ_ቁጥር(0 - 2.5) is -2. Documented in §8.7 rather than left to be discovered.
  numeric('ቅርብ_ሙሉ_ቁጥር', Math.round);
  numeric('ፍጹም_ዋጋ', Math.abs);

  // -------------------------------------------------------------------------
  // Text
  // -------------------------------------------------------------------------

  define('ከፋፍል', (args, at) => {
    if (args.length < 1 || args.length > 2) {
      interpreter.fail(AH3010, at, err.argumentCount('ከፋፍል', 2, args.length));
    }
    const text = args[0] as Value;
    if (text.kind !== 'string') {
      interpreter.fail(AH3002, at, err.illegalUnary('"ከፋፍል"', typeName(text)));
    }

    // One argument: split on runs of whitespace and drop the empties, which is
    // what reading words off a line of input wants. Leading and trailing
    // spaces then cost nothing, as they do for `ወደ_ቁጥር` (§8.3).
    if (args.length === 1) {
      const trimmed = trimText(text.value);
      return list(
        trimmed.length === 0 ? [] : trimmed.split(/[\s\u00a0]+/u).map((part) => str(part)),
      );
    }

    const separator = args[1] as Value;
    if (separator.kind !== 'string') {
      interpreter.fail(AH3002, at, err.illegalUnary('"ከፋፍል"', typeName(separator)));
    }
    // An empty separator gives the code points, matching how `ርዝመት` counts
    // and how `ለእያንዳንዱ` walks a `ጽሁፍ` (§4.3).
    if (separator.value.length === 0) {
      return list(codePoints(text.value).map((ch) => str(ch)));
    }
    return list(text.value.split(separator.value).map((part) => str(part)));
  });

  define('ጽሁፍ_አድርግ', (args, at) => {
    if (args.length < 1 || args.length > 2) {
      interpreter.fail(AH3010, at, err.argumentCount('ጽሁፍ_አድርግ', 2, args.length));
    }
    const items = expectList('ጽሁፍ_አድርግ', args, at).items;

    let separator = ' ';
    if (args.length === 2) {
      const given = args[1] as Value;
      if (given.kind !== 'string') {
        interpreter.fail(AH3002, at, err.illegalUnary('"ጽሁፍ_አድርግ"', typeName(given)));
      }
      separator = given.value;
    }

    // Elements are rendered as `ጻፍ` would print them, so a list of numbers
    // joins without a conversion step and there is one rendering to learn
    // (§8.1). The default separator is a space for the same reason: it is
    // what `ጻፍ` puts between its arguments.
    let length = 0;
    const parts = items.map((item, i) => {
      const part = render(item);
      length += part.length + (i > 0 ? separator.length : 0);
      interpreter.fits(length, at);
      return part;
    });
    return str(parts.join(separator));
  });

  define('ከርክም', (args, at) => {
    arity('ከርክም', args, 1, at);
    const text = args[0] as Value;
    if (text.kind !== 'string') {
      interpreter.fail(AH3002, at, err.illegalUnary('"ከርክም"', typeName(text)));
    }
    return str(trimText(text.value));
  });

  define('ወደ_ግዕዝ', (args, at) => {
    arity('ወደ_ግዕዝ', args, 1, at);
    const value = args[0] as Value;
    if (value.kind !== 'number') {
      interpreter.fail(AH3002, at, err.illegalUnary('"ወደ_ግዕዝ"', typeName(value)));
    }
    const written = writeGeezNumeral(value.value);
    // §3.4.1 reads Ge'ez numerals; this is the other direction, so the
    // language can show a number in Amharic's own numerals and not only read
    // them. The two are round-trip tested against each other.
    if (written === null) {
      interpreter.fail(AH3021, at, err.noGeezSpelling(render(value), MAX_GEEZ));
    }
    return str(written);
  });

  // -------------------------------------------------------------------------
  // The Ethiopian calendar (§8.8)
  //
  // Thirteen months, and a year seven or eight behind the Gregorian one. A
  // date is a three-element `ስብስብ` rather than a new value type, so nothing
  // in §4.1 changes and `ለእያንዳንዱ`, indexing and `ጻፍ` all already work on it.
  // -------------------------------------------------------------------------

  /** Reads a date argument that must be a whole number. */
  const whole = (name: string, args: readonly Value[], index: number, at: Site): number => {
    const value = args[index] as Value;
    if (value.kind !== 'number') {
      interpreter.fail(AH3002, at, err.illegalUnary(`"${name}"`, typeName(value)));
    }
    return value.value;
  };

  const dateList = (date: { year: number; month: number; day: number }): Value =>
    list([num(date.year), num(date.month), num(date.day)]);

  define('ዛሬ', (args, at) => {
    arity('ዛሬ', args, 0, at);
    // Read in UTC, so the same program prints the same date on every machine
    // and a snippet's output can be checked at build time at all.
    return dateList(ethiopicFromUnixMillis(interpreter.instant));
  });

  define('ከግሪጎሪ', (args, at) => {
    arity('ከግሪጎሪ', args, 3, at);
    const year = whole('ከግሪጎሪ', args, 0, at);
    const month = whole('ከግሪጎሪ', args, 1, at);
    const day = whole('ከግሪጎሪ', args, 2, at);

    // Converted and converted back, which is the only honest check: the
    // forward formula computes a day number for 31 February perfectly
    // happily, and that number is a real day — 2 or 3 March. Returning the
    // wrong date silently is worse than refusing.
    if (!isRealGregorianDate({ year, month, day })) {
      interpreter.fail(
        AH3022,
        at,
        err.badGregorianDate(render(num(year)), render(num(month)), render(num(day))),
      );
    }
    return dateList(gregorianToEthiopic({ year, month, day }));
  });

  define('ወር_መጠሪያ', (args, at) => {
    arity('ወር_መጠሪያ', args, 1, at);
    const month = whole('ወር_መጠሪያ', args, 0, at);
    if (!Number.isInteger(month) || month < 1 || month > 13) {
      interpreter.fail(AH3022, at, err.badMonthNumber(render(num(month))));
    }
    return str(ETHIOPIC_MONTHS[month - 1] as string);
  });

  define('ዘር', (args, at) => {
    arity('ዘር', args, 1, at);
    const seed = args[0] as Value;
    if (seed.kind !== 'number') {
      interpreter.fail(AH3002, at, err.illegalUnary('"ዘር"', typeName(seed)));
    }
    // An imperative, like `ጨምር` and `ሰርዝ`: it changes something and hands
    // back `ምንም`, so `ሀ = ዘር(5)` fails loudly instead of looking useful.
    interpreter.reseed(seed.value);
    return NOTHING;
  });

  return builtins;
}

// ===========================================================================
// Entry point
// ===========================================================================

/**
 * Runs a program.
 *
 * Stops at the first runtime error and hands it back with the call stack as it
 * stood; 2.0 has no exception handling (§9.3). Never throws.
 */
export function run(program: Program, host: Host, options: RunOptions = {}): RunResult {
  return new Interpreter(host, options).tryRun(program);
}
