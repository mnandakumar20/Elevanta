const FREQUENT_TECHNICAL_QUESTIONS = [
  {
    context: "You are discussing a real project that is relevant to the position.",
    question: "Walk me through a project you worked on: what problem did it solve, what did you own, and what technical decision are you proud of?",
    answer: "Give a concise problem and user context, identify your personal contribution, explain one decision and its alternatives, then state a verifiable result or lesson. Be precise about what you built yourself versus what the team delivered; students can use a course or personal project.",
    tradeoffQuestion: "What alternative did you consider for that project decision, and why did you not choose it?",
    tradeoffAnswer: "State the constraints first, compare the alternatives on maintainability, performance, delivery risk, and user impact, then explain why the selected option fit. Acknowledge what evidence could change your decision.",
    verificationQuestion: "If you revisited the project today, what would you measure or improve first?",
    verificationAnswer: "Choose an improvement based on observed evidence, such as user feedback, error rates, query cost, or implementation friction. Describe how you would measure the baseline and verify the change instead of claiming an unmeasured improvement.",
    example: "For a job application flow, describe how you prevented duplicate submissions and verified the stored application belonged to the correct student and job.",
  },
  {
    context: "A team is deciding whether to build a complex browser application with React or plain JavaScript.",
    question: "Why might you choose React over plain JavaScript for a complex application, and when would you avoid it?",
    answer: "React gives the team a declarative rendering model, reusable component boundaries, and a mature ecosystem for complex interactive interfaces. It is not automatically the right choice for a small static page: weigh bundle cost, accessibility, team experience, and maintenance needs against the application's interaction complexity.",
    tradeoffQuestion: "What costs would you include in that decision besides writing the first version?",
    tradeoffAnswer: "Compare initial bundle and tooling costs, learning and upgrade effort, testing strategy, accessibility requirements, and the likely amount of shared interactive UI. Prefer the least complex option that can meet current requirements without making expected growth expensive.",
    verificationQuestion: "How would you validate that the chosen approach improves the product rather than just changing the stack?",
    verificationAnswer: "Prototype the highest-risk interaction, measure load and interaction performance, check accessibility, and compare the effort of implementing a representative change. Use those results and the maintenance constraints to make the decision.",
    example: "A multi-route recruiting portal with forms, dashboards, and reusable application cards can benefit from components; a single informational page may not need a client framework.",
  },
  {
    context: "A browser application needs to preserve a user's preference and a temporary workflow value.",
    question: "When would you use localStorage instead of sessionStorage, and what data should never be stored in either?",
    answer: "localStorage persists across browser sessions, while sessionStorage is scoped to a tab's page session. Choose based on the required lifetime, clear stale values, and treat both as accessible to JavaScript. Do not store secrets or sensitive data there; an XSS issue can expose it.",
    tradeoffQuestion: "How would you decide the lifetime and cleanup behavior for a value in browser storage?",
    tradeoffAnswer: "Define whether the value should survive a reload, a tab close, or a new browser session, then choose the narrowest storage lifetime that meets the requirement. Add expiry or versioning where stale values could cause incorrect behavior.",
    verificationQuestion: "How would you test that stored state behaves correctly across refreshes and tabs?",
    verificationAnswer: "Test a reload, a second tab, a tab close, and an expired or malformed value. Verify that the application handles missing or invalid data safely and does not rely on browser storage as an authorization control.",
    example: "A non-sensitive theme preference may persist in localStorage; temporary multi-step form state may be better scoped to sessionStorage.",
  },
  {
    context: "A frontend request to an authenticated API returns a network error or a non-success status.",
    question: "What should happen in the application when an API request fails?",
    answer: "Distinguish network failure, timeout, authentication failure, validation error, and server error. Keep loading state accurate, show a useful safe message, preserve user input when possible, and offer a retry only when the operation is safe to repeat.",
    tradeoffQuestion: "When is an automatic retry appropriate, and when can it create a second problem?",
    tradeoffAnswer: "Retry transient failures with bounded backoff when the operation is idempotent or protected by an idempotency key. Do not blindly retry a non-idempotent create or payment operation; reconcile its result first.",
    verificationQuestion: "Which failure cases would you cover in a test for this request?",
    verificationAnswer: "Cover a timeout or offline response, a validation response, an expired session, a server error, and a successful retry. Assert that the loading indicator stops and that sensitive server details are not shown to users.",
    example: "A job application form can retain the entered answers after a 503 and allow a deliberate retry without creating a duplicate application.",
  },
  {
    context: "A user's signed JWT expires while they are using the application.",
    question: "How would you handle an expired JWT in a frontend and backend application?",
    answer: "The backend should reject the expired token with 401. The client should stop treating the session as authenticated and either use a securely designed refresh-token flow or clear the session and ask the user to sign in again. Never extend trust based only on a client-side expiry check.",
    tradeoffQuestion: "What are the security and UX trade-offs of refreshing a token versus requiring sign-in?",
    tradeoffAnswer: "A refresh flow can reduce interruptions but adds token storage, rotation, revocation, and CSRF considerations. Reauthentication is simpler and safer for some applications. Use short-lived access tokens and a server-validated refresh design only when the product's threat model supports it.",
    verificationQuestion: "How would you verify that expiry handling does not create an infinite request loop?",
    verificationAnswer: "Test a 401 from a normal API call, a failed refresh, and a successful refresh. Ensure the original request is retried at most once, the user is redirected or notified when refresh fails, and tokens are never written to logs.",
    example: "A shared API client can handle one refresh attempt for an expired access token, then clear the session and route to login if refresh is rejected.",
  },
  {
    context: "A user can click a form's submit button repeatedly while the first request is still in progress.",
    question: "How would you prevent duplicate form submissions?",
    answer: "Disable or guard the submit action while pending for immediate feedback, but enforce correctness on the server too. Use a unique business constraint or idempotency key and return a clear conflict or the existing result when the same operation is repeated.",
    tradeoffQuestion: "Why is disabling the button alone not enough?",
    tradeoffAnswer: "Requests can be repeated from another tab, a retry, a script, or a network replay. Client state improves usability; server-side uniqueness or idempotency protects the data invariant.",
    verificationQuestion: "How would you test two concurrent submissions for the same operation?",
    verificationAnswer: "Send two requests concurrently with the same user and resource, then verify that only one durable record exists and that both responses have predictable outcomes. Also test a retry after the first response is lost.",
    example: "A unique index on student and job can prevent two application documents even if two Apply requests arrive together.",
  },
  {
    context: "A React page becomes noticeably slower after new features and data were added.",
    question: "How would you investigate and improve a slow React application?",
    answer: "Reproduce the slow interaction and measure it with browser performance tools and React profiling. Separate network, rendering, and computation costs; then fix the measured bottleneck, for example by reducing state scope, virtualizing a large list, splitting a route, or caching an expensive derived result.",
    tradeoffQuestion: "When can memoization make a React application harder without making it faster?",
    tradeoffAnswer: "Memoization adds comparison and maintenance cost and may fail when props are recreated every render. Use it only after profiling identifies repeated expensive work and verify the result with the same workload.",
    verificationQuestion: "What measurements would you compare before and after the change?",
    verificationAnswer: "Compare the same route, dataset, device profile, and interaction. Check render duration, long tasks, network payload, and user-visible response time, then confirm correctness and accessibility remain intact.",
    example: "For thousands of rows, virtualizing visible rows often has more impact than wrapping every row in memoization.",
  },
  {
    context: "The MongoDB service is temporarily unreachable while the application receives requests.",
    question: "How should an application handle MongoDB being temporarily unavailable?",
    answer: "Fail readiness or affected operations explicitly, use bounded connection and request timeouts, return a service-unavailable response when persistence is required, and avoid reporting a write as successful before it is durable. Retry transient connection failures with bounded backoff; do not spin indefinitely.",
    tradeoffQuestion: "When would you queue a write for later instead of returning an error?",
    tradeoffAnswer: "Queue only when the operation can safely be delayed, the product has a durable queue and idempotency strategy, and the user is told the work is pending. For a synchronous workflow that promises immediate persistence, return a clear failure rather than pretending it succeeded.",
    verificationQuestion: "How would you test recovery after the database returns?",
    verificationAnswer: "Simulate connection loss and recovery. Confirm requests fail quickly while unavailable, retries are bounded, health status changes accurately, and no acknowledged write is lost or duplicated after recovery.",
    example: "A health endpoint can distinguish process liveness from database readiness so orchestration does not route persistence-dependent traffic to an unready instance.",
  },
  {
    context: "An endpoint must return a large collection that can grow substantially over time.",
    question: "How would you implement pagination for a large dataset?",
    answer: "Apply pagination on the server, enforce a maximum page size, use a stable sort, and return a clear cursor or page summary. Offset pagination can be simple for small datasets; cursor pagination with an indexed sort key is often more predictable for deep pages and concurrent inserts.",
    tradeoffQuestion: "What consistency issue can occur when records change during offset pagination?",
    tradeoffAnswer: "Inserts or deletes before the current offset can shift records, causing duplicates or omissions across pages. A stable cursor based on an indexed field and a unique tie-breaker reduces that movement.",
    verificationQuestion: "How would you validate pagination correctness and query cost?",
    verificationAnswer: "Test first, middle, and final pages, invalid cursors, maximum limits, and records with equal sort values. Inspect the database query plan and verify the index supports the filter and ordering.",
    example: "Sort by createdAt and _id, then pass the last pair as a cursor for the next page.",
  },
  {
    context: "A Node.js server receives many requests at the same time, including slow I/O operations.",
    question: "What happens when multiple requests arrive simultaneously in Node.js?",
    answer: "Node.js runs JavaScript callbacks on an event loop and can make progress on other I/O while asynchronous operations wait. That does not make CPU-heavy synchronous work parallel; it can block the event loop. Use non-blocking I/O and move CPU-bound work to workers or a separate service when needed.",
    tradeoffQuestion: "How would you decide whether a task belongs in a worker thread or a background service?",
    tradeoffAnswer: "Use a worker for bounded CPU work that benefits from local parallelism; use a background service or queue for durable, long-running, retryable work that must be isolated or scaled separately. Account for serialization, operational complexity, and failure handling.",
    verificationQuestion: "How would you detect event-loop blocking under realistic load?",
    verificationAnswer: "Measure event-loop delay and request latency while generating representative concurrent traffic. Profile CPU hotspots and compare tail latency before and after moving or optimizing the blocking work.",
    example: "A synchronous loop over a very large dataset can delay unrelated API responses even when those requests are waiting on the database.",
  },
  {
    context: "An API works on a developer's machine but fails after deployment.",
    question: "How would you debug an API that works locally but fails after deployment?",
    answer: "Start with the exact failing request and status. Check browser network details, deployed API base URL, DNS and TLS, CORS, proxy routing, request headers, and server logs. Compare required environment configuration by name without exposing values, then reproduce against the deployed environment.",
    tradeoffQuestion: "How do you diagnose a configuration mismatch without leaking secrets?",
    tradeoffAnswer: "Log whether required configuration is present and validated, not its value. Compare environment names, types, and non-sensitive feature flags; use a secret manager or deployment console for authorized value inspection.",
    verificationQuestion: "What would you verify after fixing the deployment issue?",
    verificationAnswer: "Repeat the original request from the same client, test a health/readiness check, inspect safe structured logs, and run a smoke test for the affected user flow. Confirm the fix did not weaken CORS or authentication.",
    example: "A frontend may still point to localhost after build, or a reverse proxy may omit the Authorization header.",
  },
];

const CODING_CHALLENGES = [
  {
    id: "reverse-string",
    title: "Reverse a string",
    problemStatement: "Return the input string with its Unicode code points in reverse order without calling Array.prototype.reverse().",
    expectedInput: 'reverseString("Elevanta")',
    expectedOutput: '"atnavelE"',
    solution: `function reverseString(value) {
  return Array.from(value).reduce(
    (result, character) => character + result,
    "",
  );
}`,
    logic: "Array.from iterates Unicode code points. reduce prepends each character, so the result is reversed without mutating an array. This does not preserve multi-code-point grapheme clusters such as some emoji sequences.",
    timeComplexity: "O(n^2) character copying in the worst case because strings are immutable.",
    spaceComplexity: "O(n) for the returned string and intermediate values.",
    variant: "Also explain the Unicode edge case and how you would preserve user-perceived grapheme clusters if the product required it.",
  },
  {
    id: "find-duplicates",
    title: "Find duplicate values in an array",
    problemStatement: "Return each repeated primitive value once, in the order it first becomes a duplicate.",
    expectedInput: "findDuplicates([4, 2, 4, 3, 2, 2])",
    expectedOutput: "[4, 2]",
    solution: `function findDuplicates(values) {
  const seen = new Set();
  const duplicates = new Set();

  for (const value of values) {
    if (seen.has(value)) duplicates.add(value);
    else seen.add(value);
  }

  return [...duplicates];
}`,
    logic: "Track values seen once and collect repeated values in a second Set. Set preserves insertion order and prevents reporting the same duplicate more than once.",
    timeComplexity: "O(n) expected.",
    spaceComplexity: "O(n) in the worst case.",
    variant: "Extend the discussion to values that are objects: explain why Set compares object identity and how a stable key would change the implementation.",
  },
  {
    id: "second-largest",
    title: "Find the second-largest distinct number",
    problemStatement: "Return the second-largest distinct finite number, or null when fewer than two distinct finite values exist.",
    expectedInput: "secondLargest([8, 3, 8, -2, 5])",
    expectedOutput: "5",
    solution: `function secondLargest(values) {
  let largest = -Infinity;
  let second = -Infinity;

  for (const value of values) {
    if (!Number.isFinite(value)) continue;
    if (value > largest) {
      second = largest;
      largest = value;
    } else if (value < largest && value > second) {
      second = value;
    }
  }

  return second === -Infinity ? null : second;
}`,
    logic: "Maintain the two greatest distinct values in one pass. The strict comparison avoids treating a repeated maximum as the second-largest value.",
    timeComplexity: "O(n).",
    spaceComplexity: "O(1).",
    variant: "Walk through empty input, repeated maximum values, negative numbers, and an array with only one distinct value.",
  },
  {
    id: "palindrome",
    title: "Check whether a phrase is a palindrome",
    problemStatement: "Return true when an ASCII alphanumeric phrase reads the same forward and backward, ignoring case and non-alphanumeric characters.",
    expectedInput: 'isPalindrome("A man, a plan, a canal: Panama")',
    expectedOutput: "true",
    solution: `function isPalindrome(value) {
  let left = 0;
  let right = value.length - 1;
  const isAlphaNumeric = (character) => /[a-z0-9]/i.test(character);

  while (left < right) {
    if (!isAlphaNumeric(value[left])) {
      left++;
    } else if (!isAlphaNumeric(value[right])) {
      right--;
    } else {
      if (value[left].toLowerCase() !== value[right].toLowerCase()) {
        return false;
      }
      left++;
      right--;
    }
  }

  return true;
}`,
    logic: "Two pointers skip punctuation and compare normalized characters from both ends. The implementation uses constant auxiliary space.",
    timeComplexity: "O(n).",
    spaceComplexity: "O(1).",
    variant: "Explain how the result should change if the requirement includes Unicode letters and grapheme clusters rather than ASCII.",
  },
  {
    id: "unique-values",
    title: "Remove duplicate values while preserving order",
    problemStatement: "Return the first occurrence of every primitive value, preserving its original order.",
    expectedInput: "uniqueValues([3, 1, 3, 2, 1])",
    expectedOutput: "[3, 1, 2]",
    solution: `function uniqueValues(values) {
  return [...new Set(values)];
}`,
    logic: "A Set stores each value once and preserves insertion order; spreading it creates a new array without mutating the input.",
    timeComplexity: "O(n) expected.",
    spaceComplexity: "O(n).",
    variant: "Discuss how you would deduplicate objects by a selected property instead of primitive identity.",
  },
  {
    id: "character-frequency",
    title: "Count character frequencies",
    problemStatement: "Return a count for each case-sensitive Unicode code point in the input string.",
    expectedInput: 'characterFrequency("level")',
    expectedOutput: '{"l":2,"e":2,"v":1}',
    solution: `function characterFrequency(value) {
  const counts = new Map();

  for (const character of value) {
    counts.set(character, (counts.get(character) || 0) + 1);
  }

  return Object.fromEntries(counts);
}`,
    logic: "Iterating a string visits Unicode code points. A Map accumulates counts, then Object.fromEntries returns a plain object for the result.",
    timeComplexity: "O(n) expected.",
    spaceComplexity: "O(k), where k is the number of distinct code points.",
    variant: "Explain how you would make the count case-insensitive while preserving the original string unchanged.",
  },
  {
    id: "flatten-array",
    title: "Flatten a nested array",
    problemStatement: "Flatten an arbitrarily nested array of values without using Array.prototype.flat(). Preserve left-to-right order.",
    expectedInput: "flattenArray([1, [2, [3]], [], 4])",
    expectedOutput: "[1, 2, 3, 4]",
    solution: `function flattenArray(values) {
  const stack = [...values].reverse();
  const flattened = [];

  while (stack.length) {
    const value = stack.pop();
    if (Array.isArray(value)) {
      for (let index = value.length - 1; index >= 0; index--) {
        stack.push(value[index]);
      }
    } else {
      flattened.push(value);
    }
  }

  return flattened;
}`,
    logic: "An explicit stack avoids recursion-depth limits. Children are pushed in reverse so popping preserves the original left-to-right order.",
    timeComplexity: "O(n), where n is the total number of nested values.",
    spaceComplexity: "O(n) including the output and explicit stack.",
    variant: "Explain why pushing nested values in their original order would reverse the order of the flattened result.",
  },
  {
    id: "missing-number",
    title: "Find a missing number from zero through n",
    problemStatement: "The input contains distinct integers from 0 through n with exactly one value missing. Return the missing value.",
    expectedInput: "missingNumber([3, 0, 1])",
    expectedOutput: "2",
    solution: `function missingNumber(values) {
  let missing = values.length;

  for (let index = 0; index < values.length; index++) {
    missing ^= index ^ values[index];
  }

  return missing;
}`,
    logic: "XOR cancels matching values because x ^ x is zero. Starting with n accounts for the complete range endpoint without summing large values.",
    timeComplexity: "O(n).",
    spaceComplexity: "O(1).",
    variant: "State the assumptions this solution relies on and how you would validate untrusted input before using it.",
  },
  {
    id: "sort-objects",
    title: "Sort objects by a numeric property",
    problemStatement: "Return a sorted copy of an array of objects ordered by a numeric property; do not mutate the input.",
    expectedInput: 'sortByNumber([{name:"B",score:4},{name:"A",score:2}], "score")',
    expectedOutput: '[{name:"A",score:2},{name:"B",score:4}]',
    solution: `function sortByNumber(items, property) {
  return [...items].sort((left, right) => left[property] - right[property]);
}`,
    logic: "Copy the array before sorting so callers retain their original ordering. The comparator orders numeric property values.",
    timeComplexity: "O(n log n).",
    spaceComplexity: "O(n) for the copied array.",
    variant: "How would you define and validate behavior when a property is missing or two objects have the same value?",
  },
  {
    id: "debounce",
    title: "Implement a debounce function",
    problemStatement: "Return a wrapper that delays invoking a function until no new call has arrived for the specified wait period. Preserve this and the latest arguments.",
    expectedInput: 'const search = debounce((query) => calls.push(query), 200); search("r"); search("react");',
    expectedOutput: 'After 200 ms without another call: calls is ["react"].',
    solution: `function debounce(callback, wait) {
  let timer;

  return function (...args) {
    const context = this;
    clearTimeout(timer);
    timer = setTimeout(() => callback.apply(context, args), wait);
  };
}`,
    logic: "Each call cancels the previous timer and schedules the callback with the latest arguments and receiver.",
    timeComplexity: "O(1) scheduling work per call, excluding callback execution.",
    spaceComplexity: "O(1) timer state plus the latest retained arguments.",
    variant: "Explain how clearing the prior timer, retaining the latest arguments, and preserving this affect correctness when calls arrive rapidly.",
  },
  {
    id: "two-sum",
    title: "Find two indices whose values add to a target",
    problemStatement: "Return indices of two different array elements whose sum equals target, or null if no pair exists.",
    expectedInput: "twoSum([2, 7, 11, 15], 9)",
    expectedOutput: "[0, 1]",
    solution: `function twoSum(values, target) {
  const indexByValue = new Map();

  for (let index = 0; index < values.length; index++) {
    const needed = target - values[index];
    if (indexByValue.has(needed)) {
      return [indexByValue.get(needed), index];
    }
    indexByValue.set(values[index], index);
  }

  return null;
}`,
    logic: "For each value, look up its complement among earlier values. Store the current value only after checking, so an element is not paired with itself.",
    timeComplexity: "O(n) expected.",
    spaceComplexity: "O(n).",
    variant: "How would you change the result if the interviewer asks for every unique value-pair rather than the first index pair?",
  },
  {
    id: "balanced-brackets",
    title: "Validate balanced brackets",
    problemStatement: "Given a string containing only (), [], and {}, return whether every opener is closed by the correct type in the correct order.",
    expectedInput: 'isBalanced("({[]})")',
    expectedOutput: "true",
    solution: `function isBalanced(value) {
  const closingFor = new Map([
    [")", "("],
    ["]", "["],
    ["}", "{"],
  ]);
  const stack = [];

  for (const character of value) {
    if (character === "(" || character === "[" || character === "{") {
      stack.push(character);
    } else if (stack.pop() !== closingFor.get(character)) {
      return false;
    }
  }

  return stack.length === 0;
}`,
    logic: "A stack records unmatched opening brackets. Each closer must match the most recent opener, and no opener may remain afterward.",
    timeComplexity: "O(n).",
    spaceComplexity: "O(n) in the worst case.",
    variant: "Extend the specification to ignore brackets inside quoted strings, and describe the state you would add to the parser.",
  },
  {
    id: "merge-intervals",
    title: "Merge overlapping intervals",
    problemStatement: "Return a new list with overlapping or touching numeric intervals merged. Do not mutate the input.",
    expectedInput: "mergeIntervals([[1, 3], [2, 6], [8, 10], [10, 12]])",
    expectedOutput: "[[1, 6], [8, 12]]",
    solution: `function mergeIntervals(intervals) {
  const sorted = intervals
    .map(([start, end]) => [start, end])
    .sort((left, right) => left[0] - right[0]);
  const merged = [];

  for (const interval of sorted) {
    const last = merged[merged.length - 1];
    if (!last || interval[0] > last[1]) {
      merged.push(interval);
    } else {
      last[1] = Math.max(last[1], interval[1]);
    }
  }

  return merged;
}`,
    logic: "Sort by start, then either append a disjoint interval or extend the last merged interval to include the overlap.",
    timeComplexity: "O(n log n) due to sorting.",
    spaceComplexity: "O(n) for the sorted copy and result.",
    variant: "What input validation and policy decisions are needed for reversed, empty, or non-numeric intervals?",
  },
  {
    id: "group-by",
    title: "Group records by a property",
    problemStatement: "Return a new object whose keys are stringified property values and whose values are arrays of matching records. Do not mutate input.",
    expectedInput: 'groupBy([{team:"A",name:"M"},{team:"B",name:"N"},{team:"A",name:"P"}], "team")',
    expectedOutput: '{"A":[{"team":"A","name":"M"},{"team":"A","name":"P"}],"B":[{"team":"B","name":"N"}]}',
    solution: `function groupBy(items, property) {
  return items.reduce((groups, item) => {
    const key = String(item[property]);
    if (!Object.hasOwn(groups, key)) groups[key] = [];
    groups[key].push(item);
    return groups;
  }, Object.create(null));
}`,
    logic: "Use a null-prototype object so keys such as __proto__ are treated as data. Add each item to the array for its stringified key.",
    timeComplexity: "O(n) expected.",
    spaceComplexity: "O(n) for the grouped output.",
    variant: "Explain how missing values, object-valued keys, and serialization requirements affect the grouping contract.",
  },
  {
    id: "chunk-array",
    title: "Split an array into fixed-size chunks",
    problemStatement: "Return consecutive subarrays of at most size elements. Return an empty array for empty input and reject a non-positive or non-integer size.",
    expectedInput: "chunkArray([1, 2, 3, 4, 5], 2)",
    expectedOutput: "[[1, 2], [3, 4], [5]]",
    solution: `function chunkArray(values, size) {
  if (!Number.isInteger(size) || size <= 0) {
    throw new RangeError("size must be a positive integer");
  }

  const chunks = [];
  for (let index = 0; index < values.length; index += size) {
    chunks.push(values.slice(index, index + size));
  }
  return chunks;
}`,
    logic: "Advance by the requested chunk size and use slice to create each part without modifying the source array.",
    timeComplexity: "O(n) across all copied elements.",
    spaceComplexity: "O(n) for the returned chunks.",
    variant: "How would you adapt this for an iterable or a streaming dataset that should not be fully copied into memory?",
  },
  {
    id: "binary-search",
    title: "Search a sorted array with binary search",
    problemStatement: "Return the index of target in an ascending sorted numeric array, or -1 when absent.",
    expectedInput: "binarySearch([1, 3, 5, 7, 9], 7)",
    expectedOutput: "3",
    solution: `function binarySearch(values, target) {
  let low = 0;
  let high = values.length - 1;

  while (low <= high) {
    const middle = low + Math.floor((high - low) / 2);
    if (values[middle] === target) return middle;
    if (values[middle] < target) low = middle + 1;
    else high = middle - 1;
  }

  return -1;
}`,
    logic: "Each comparison discards half of the remaining search interval. Computing the midpoint from the bounds avoids adding two potentially large indices first.",
    timeComplexity: "O(log n).",
    spaceComplexity: "O(1).",
    variant: "If duplicates exist, modify the requirement to return the first matching index and explain the boundary change.",
  },
  {
    id: "rotate-array",
    title: "Rotate an array to the right",
    problemStatement: "Return a copy rotated right by k positions; support k values larger than the array length and empty input.",
    expectedInput: "rotateRight([1, 2, 3, 4, 5], 2)",
    expectedOutput: "[4, 5, 1, 2, 3]",
    solution: `function rotateRight(values, steps) {
  if (values.length === 0) return [];
  const shift = ((steps % values.length) + values.length) % values.length;
  return values.slice(-shift).concat(values.slice(0, -shift));
}`,
    logic: "Normalize the shift with modulo, including negative values, then concatenate the suffix and prefix. This returns a new array.",
    timeComplexity: "O(n).",
    spaceComplexity: "O(n).",
    variant: "Discuss how to rotate in place and what trade-off that makes in readability and mutation behavior.",
  },
  {
    id: "first-unique-character",
    title: "Find the first non-repeating character",
    problemStatement: "Return the first Unicode code point that appears once, or null when every code point repeats.",
    expectedInput: 'firstUniqueCharacter("swiss")',
    expectedOutput: '"w"',
    solution: `function firstUniqueCharacter(value) {
  const counts = new Map();
  for (const character of value) {
    counts.set(character, (counts.get(character) || 0) + 1);
  }
  for (const character of value) {
    if (counts.get(character) === 1) return character;
  }
  return null;
}`,
    logic: "Count each code point in one pass, then scan in input order to find the first count of one.",
    timeComplexity: "O(n).",
    spaceComplexity: "O(k), where k is the number of distinct code points.",
    variant: "Explain how the result changes if comparisons should ignore case or normalize canonically equivalent Unicode text.",
  },
  {
    id: "valid-anagram",
    title: "Check whether two strings are anagrams",
    problemStatement: "For lowercase English letters, return whether both strings contain exactly the same character counts.",
    expectedInput: 'areAnagrams("listen", "silent")',
    expectedOutput: "true",
    solution: `function areAnagrams(left, right) {
  if (left.length !== right.length) return false;
  const counts = new Map();

  for (const character of left) {
    counts.set(character, (counts.get(character) || 0) + 1);
  }
  for (const character of right) {
    const count = counts.get(character);
    if (!count) return false;
    if (count === 1) counts.delete(character);
    else counts.set(character, count - 1);
  }

  return counts.size === 0;
}`,
    logic: "Count the first string, decrement for the second, and fail as soon as a character is absent or overused.",
    timeComplexity: "O(n).",
    spaceComplexity: "O(k), where k is the number of distinct characters.",
    variant: "Define normalization rules before extending this to spaces, punctuation, case, or Unicode.",
  },
  {
    id: "array-intersection",
    title: "Find the unique intersection of two arrays",
    problemStatement: "Return primitive values present in both arrays once, in the order they first occur in the left array.",
    expectedInput: "intersection([1, 2, 2, 3], [2, 2, 4])",
    expectedOutput: "[2]",
    solution: `function intersection(left, right) {
  const rightValues = new Set(right);
  const result = new Set();

  for (const value of left) {
    if (rightValues.has(value)) result.add(value);
  }

  return [...result];
}`,
    logic: "Index the right array in a Set for expected constant-time membership checks and collect matching left values in a Set to preserve unique order.",
    timeComplexity: "O(n + m) expected.",
    spaceComplexity: "O(m + r), where r is the number of returned values.",
    variant: "How would you return the multiset intersection, where a value appears as many times as it occurs in both inputs?",
  },
];

const PRACTICAL_SCENARIOS = [
  {
    scenario: "The React frontend receives 401 responses from a protected backend endpoint.",
    question: "How would you investigate the 401 and decide whether the problem is in the client or server?",
    answer: "Inspect the failing request's URL, method, Authorization header presence, and response body in the network panel without copying token values into logs. Check whether the session has expired, the expected Bearer format is used, and the backend verifies the correct signing algorithm and subject. Compare with a known-good request, then fix the actual contract mismatch.",
    reasoning: "This separates missing credentials, expired credentials, malformed tokens, and server configuration without leaking secrets.",
    followup: "How would you test the fix and prevent a regression?",
    followupAnswer: "Add API-client tests for absent and present tokens, middleware tests for invalid and expired tokens, and a protected-route integration test. Confirm the frontend handles 401 once and does not retry indefinitely.",
    prevention: "What would you monitor after deployment?",
    preventionAnswer: "Track aggregate 401 rates by route and deployment version, not token contents. Alert on unexpected changes and keep authentication failures distinct from authorization denials.",
  },
  {
    scenario: "A student clicks Apply several times while the first application request is still pending.",
    question: "How would you prevent duplicate job applications under rapid or concurrent submissions?",
    answer: "Disable the button while the request is pending for user feedback, then enforce the invariant in the backend with a unique student/job constraint or an idempotency key. Handle duplicate-key responses predictably and return the existing application when that matches product behavior.",
    reasoning: "Only a server-side invariant protects against separate tabs, retries, or genuinely concurrent requests.",
    followup: "What would you do if the client times out but the server may have saved the application?",
    followupAnswer: "Do not blindly create again. Query the student's applications or retry with the same idempotency key, reconcile the saved result, and show a clear status.",
    prevention: "Which tests would prove the behavior?",
    preventionAnswer: "Submit two requests concurrently for the same student and job, then assert one document exists. Also test a repeated idempotency key and a normal application to a different job.",
  },
  {
    scenario: "An API works locally but fails after deployment.",
    question: "Walk through how you would isolate a deployment-only API failure.",
    answer: "Capture the exact status and failing request, then check the deployed API base URL, DNS/TLS, reverse-proxy route, CORS origin, and whether required headers reach the server. Compare configuration names and validation state without logging secret values; inspect safe server logs and reproduce against the deployed environment.",
    reasoning: "The goal is to identify the failing boundary before changing security or application code.",
    followup: "How would you distinguish CORS from an API or network failure?",
    followupAnswer: "Inspect the browser console and network panel for the preflight and actual request. A CORS rejection is enforced by the browser and often includes an OPTIONS failure or missing response headers; compare using an authorized non-browser client only to isolate the server response, not as proof the browser flow works.",
    prevention: "What deployment check would you add?",
    preventionAnswer: "Add a smoke test for the deployed health endpoint and one authenticated non-destructive flow, validate required environment variables at startup, and verify the built frontend uses the intended public API URL.",
  },
  {
    scenario: "A page becomes slow when rendering thousands of records.",
    question: "Which changes would you consider, and how would you prioritize them?",
    answer: "Measure rendering and request costs first. Paginate or filter at the server, add indexes for the query, select only required fields, and virtualize the visible client list. Avoid loading every record and avoid memoizing components before profiling shows that rendering is the bottleneck.",
    reasoning: "Reducing transferred and rendered data usually matters more than micro-optimizing each row.",
    followup: "How would you preserve a useful user experience while data is loading?",
    followupAnswer: "Use explicit loading, empty, and error states; retain filters and page position where safe; and provide stable sorting so pagination does not repeat or skip records.",
    prevention: "What measurements would show that the solution worked?",
    preventionAnswer: "Compare response size, query execution plan, time to first useful content, interaction latency, and memory use with a representative dataset. Verify pagination boundaries and accessibility after virtualization.",
  },
  {
    scenario: "A student account can access an endpoint intended only for company accounts.",
    question: "How would you investigate and close this authorization gap?",
    answer: "Reproduce with a student token in a controlled environment and identify the route's middleware chain. Enforce role authorization on the server before business logic, then check record ownership for resource-level access. Do not rely on hiding buttons or routes in the frontend.",
    reasoning: "Authentication proves identity; role and ownership checks decide whether that identity may perform the action.",
    followup: "What is the difference between role authorization and ownership authorization here?",
    followupAnswer: "Role authorization can restrict an endpoint to company accounts; ownership authorization must also ensure the company may access only its own job or application records.",
    prevention: "Which tests should be added?",
    preventionAnswer: "Test missing and invalid tokens, student and company roles, and a company trying to access another company's record. Assert denial occurs before any protected write or disclosure.",
  },
  {
    scenario: "MongoDB becomes temporarily unavailable while the application is serving requests.",
    question: "How should the application behave during the outage and recovery?",
    answer: "Fail readiness for persistence-dependent traffic, use bounded timeouts, return a clear 503 for operations that cannot proceed, and never report an uncommitted write as successful. Use bounded backoff for transient reconnection; avoid tight retry loops and preserve request idempotency.",
    reasoning: "A predictable failure is safer than success-shaped responses or requests that hang indefinitely.",
    followup: "Would you queue requests for later?",
    followupAnswer: "Only if the workflow allows delayed completion and a durable queue, idempotency, expiry, and user-visible pending state exist. Otherwise return an explicit failure and let the client retry safely.",
    prevention: "What recovery signals and tests would you add?",
    preventionAnswer: "Test loss and restoration of connectivity, readiness transitions, bounded retry behavior, and duplicate prevention after recovery. Monitor connection pool errors and request failures without logging sensitive payloads.",
  },
  {
    scenario: "Typing in a React search field causes visible lag as results and components update.",
    question: "How would you debug and improve this interaction?",
    answer: "Profile the interaction and determine whether latency comes from synchronous filtering, a large render tree, or network requests. Keep input state responsive, debounce remote search where appropriate, cancel or disregard stale requests, and virtualize large result lists. Optimize only measured expensive computations.",
    reasoning: "A responsive input and a reliable results state are separate concerns and can be improved independently.",
    followup: "How would you prevent an older response replacing newer search results?",
    followupAnswer: "Abort the previous request where supported or associate each request with a sequence/query identity and ignore results that no longer match the current query.",
    prevention: "How would you confirm the UI remains correct?",
    preventionAnswer: "Test rapid query changes, empty results, server errors, keyboard navigation, and a large dataset. Measure interaction latency on a representative device profile.",
  },
  {
    scenario: "A dataset grows and offset-based pages become slow or inconsistent as new records are inserted.",
    question: "How would you redesign pagination for this endpoint?",
    answer: "Use a stable indexed sort with a unique tie-breaker and cursor pagination for deep or changing datasets. Enforce page-size limits, validate cursor values, and return the next cursor only when more results exist. Keep filtering and projection in the database.",
    reasoning: "A cursor avoids scanning and shifting through increasingly large offsets, although it requires a stable ordering contract.",
    followup: "How would you handle records with identical timestamps?",
    followupAnswer: "Use a compound order such as createdAt plus _id and encode both values in the cursor; compare both fields in the next-page predicate.",
    prevention: "How would you verify performance and correctness?",
    preventionAnswer: "Use query plans with representative data, then test equal sort values, insertions between pages, invalid cursors, and page boundaries for duplicates or omissions.",
  },
  {
    scenario: "A user continues using the app after the access token expires.",
    question: "What should happen on the next protected request?",
    answer: "The API should reject the expired token with 401. The client should either perform one server-validated refresh flow or clear the expired session and prompt for login. Make refresh attempts bounded and avoid exposing tokens in logs or URLs.",
    reasoning: "The server is authoritative for token validity; client timers are only a UX aid.",
    followup: "How would you avoid a burst of simultaneous refresh requests?",
    followupAnswer: "Coordinate refresh so concurrent 401 responses await one in-flight refresh operation, then retry their original safe requests once. If refresh fails, clear the session consistently.",
    prevention: "Which security details matter if refresh tokens are introduced?",
    preventionAnswer: "Use rotation and revocation, protect the refresh credential with an appropriate secure cookie strategy, validate CSRF protections where relevant, and keep it out of JavaScript-accessible storage when the threat model requires that.",
  },
  {
    scenario: "Two company users attempt to schedule an interview for the same application at nearly the same time.",
    question: "How would you prevent duplicate active interview records?",
    answer: "Treat the backend as authoritative: check for an existing active interview and enforce the invariant with a database-level unique constraint or an atomic transaction/conditional write where the schema supports it. Return a conflict or the existing scheduled interview, and update application status only after scheduling succeeds.",
    reasoning: "A frontend check can improve UX but cannot prevent a race between independent requests.",
    followup: "What should happen if interview creation succeeds but the application status update fails?",
    followupAnswer: "Use a transaction when both writes must be atomic, or implement an explicit recovery/compensation path and make the operation idempotent. Return success only when the workflow's persistence contract is met.",
    prevention: "How would you test the race?",
    preventionAnswer: "Issue concurrent authenticated requests for the same application and verify there is at most one active interview, the status is consistent, and a repeat request has a deterministic response.",
  },
];

function expandQuestion(item, role, category) {
  return [
    {
      scenario: `${item.context} Consider the constraints of a ${role} role.`,
      question: item.question,
      answer: item.answer,
      explanation: "A strong response states assumptions, weighs alternatives, and ties the decision to product and operational constraints.",
      example: item.example,
      conceptId: item.context,
    },
    {
      scenario: `${item.context} Consider the constraints of a ${role} role.`,
      question: item.tradeoffQuestion,
      answer: item.tradeoffAnswer,
      explanation: "Interviewers are looking for explicit trade-offs rather than a universal rule.",
      example: item.example,
      conceptId: item.context,
    },
    {
      scenario: `${item.context} Consider the constraints of a ${role} role.`,
      question: item.verificationQuestion,
      answer: item.verificationAnswer,
      explanation: "A reliable engineering answer includes a way to verify the result.",
      example: item.example,
      conceptId: item.context,
    },
  ].map((question) => ({ ...question, category }));
}

export function buildFrequentQuestions(role) {
  return FREQUENT_TECHNICAL_QUESTIONS.flatMap((item) =>
    expandQuestion(item, role, "frequent"),
  );
}

export function buildCodingQuestions() {
  return CODING_CHALLENGES.flatMap((item) =>
    [
      {
        question: `Implement the coding challenge: ${item.title}.`,
        problemStatement: item.problemStatement,
      },
      {
        question: item.variant,
        problemStatement: `${item.problemStatement} Follow-up: ${item.variant}`,
      },
    ].map((variant) => ({
      ...variant,
      answer: item.logic,
      explanation: "The code below is a reference solution. State assumptions, explain edge cases, and be ready to discuss an alternative.",
      expectedInput: item.expectedInput,
      expectedOutput: item.expectedOutput,
      solution: item.solution,
      logic: item.logic,
      timeComplexity: item.timeComplexity,
      spaceComplexity: item.spaceComplexity,
      codingProblemId: item.id,
      category: "coding",
    })),
  );
}

export function buildScenarioQuestions() {
  return PRACTICAL_SCENARIOS.flatMap((item) => [
    {
      scenario: item.scenario,
      question: item.question,
      answer: item.answer,
      reasoning: item.reasoning,
      conceptId: item.scenario,
      category: "scenario",
    },
    {
      scenario: item.scenario,
      question: item.followup,
      answer: item.followupAnswer,
      reasoning: "A good follow-up answer addresses failure modes and explains its assumptions.",
      conceptId: item.scenario,
      category: "scenario",
    },
    {
      scenario: item.scenario,
      question: item.prevention,
      answer: item.preventionAnswer,
      reasoning: "The best solutions include verification and a plan to prevent the same failure from recurring.",
      conceptId: item.scenario,
      category: "scenario",
    },
  ]);
}
